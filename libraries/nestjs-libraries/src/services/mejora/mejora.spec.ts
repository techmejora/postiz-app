import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  engagementFromAnalytics,
  suggestBestTimes,
} from './best.time.ts';
import { inrMonthlyPrice, inrYearlyPrice, razorpayPlanId } from './inr.pricing.ts';
import { totpCode, verifyTotp } from './totp.ts';
import { sentimentOf, suggestReply } from './sentiment.ts';
import { localCaptions, localHashtags } from './local.copy.ts';
import { renderTextPdf, toCsv } from './report.document.ts';
import {
  createRazorpaySubscription,
  razorpaySignature,
  razorpaySignatureMatches,
} from './razorpay.client.ts';
import {
  billingLimitsApply,
  razorpayConfigured,
  workspaceHasAccess,
} from '../../../../helpers/src/utils/billing.enabled.ts';
import {
  currencyForCountry,
  monthlyPrice,
  publicPlans,
  tierFromPlanId,
} from './saas.pricing.ts';

describe('best time', () => {
  it('says there is not enough history under three posts', () => {
    const result = suggestBestTimes({
      posts: [{ at: '2026-01-05T04:30:00.000Z' }],
      timezoneOffsetHours: 5.5,
    });
    assert.equal(result.source, 'insufficient');
    assert.equal(result.sampleSize, 1);
  });

  it('ranks publish hours when no engagement is stored', () => {
    const posts = [
      { at: '2026-01-05T04:00:00.000Z' },
      { at: '2026-01-12T04:00:00.000Z' },
      { at: '2026-01-06T15:00:00.000Z' },
    ];
    const result = suggestBestTimes({ posts, timezoneOffsetHours: 0 });
    assert.equal(result.source, 'publish_history');
    assert.equal(result.slots[0].hour, 4);
    assert.equal(result.slots[0].posts, 2);
  });

  it('uses cached engagement when it is present', () => {
    const result = suggestBestTimes({
      posts: [
        { at: '2026-01-05T04:00:00.000Z', engagement: 10 },
        { at: '2026-01-06T15:00:00.000Z', engagement: 80 },
        { at: '2026-01-07T15:00:00.000Z', engagement: 5 },
      ],
      timezoneOffsetHours: 0,
    });
    assert.equal(result.source, 'engagement');
    assert.equal(result.slots[0].hour, 15);
    assert.equal(
      engagementFromAnalytics([{ total: '12' }, { total: '3' }]),
      15
    );
  });
});

describe('local tools', () => {
  it('scores sentiment and writes a reply without a model', () => {
    assert.equal(sentimentOf('this is great'), 'positive');
    assert.equal(sentimentOf('this is terrible'), 'negative');
    assert.equal(sentimentOf('hello there'), 'neutral');
    const saved = suggestReply('thanks', [{ title: 'thanks', body: 'Saved line' }]);
    assert.equal(saved.text, 'Saved line');
    assert.equal(saved.source, 'saved_reply');
  });

  it('builds captions and hashtags from the topic', () => {
    const tags = localHashtags('Launch week for social teams');
    assert.ok(tags.some((tag) => tag.startsWith('#')));
    const captions = localCaptions('Launch week');
    assert.equal(captions.length, 3);
    assert.match(captions[0].post, /Launch week/);
  });
});

describe('reports', () => {
  it('escapes csv fields', () => {
    const csv = toCsv([
      { channel: 'A, B', text: 'say "hi"' },
    ]);
    assert.match(csv, /"A, B"/);
    assert.match(csv, /"say ""hi"""/);
  });

  it('builds a pdf document', () => {
    const pdf = renderTextPdf('Mejora Social', ['Monday, 3 posts']);
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    assert.match(pdf.toString('latin1'), /Mejora Social/);
  });
});

describe('razorpay', () => {
  it('checks the webhook signature', () => {
    const body = '{"event":"subscription.activated"}';
    const secret = 'whsec_test';
    const signature = razorpaySignature(body, secret);
    assert.equal(razorpaySignatureMatches(body, secret, signature), true);
    assert.equal(razorpaySignatureMatches(body, secret, 'nope'), false);
  });

  it('reads configurable inr prices and does not call razorpay without a fetch', async () => {
    const env = {
      RAZORPAY_PRICE_PRO_MONTHLY: '5100',
      RAZORPAY_PLAN_PRO_MONTHLY: 'plan_pro',
    } as NodeJS.ProcessEnv;
    assert.equal(inrMonthlyPrice('PRO', env), 5100);
    assert.equal(inrMonthlyPrice('STANDARD', env), 499);
    assert.equal(inrMonthlyPrice('TEAM', env), 999);
    assert.equal(inrMonthlyPrice('PRO', {} as NodeJS.ProcessEnv), 1999);
    assert.equal(inrYearlyPrice('STANDARD', env), 6420);
    assert.equal(inrYearlyPrice('PRO', env), 28140);
    assert.equal(monthlyPrice('STANDARD', 'INR'), 499);
    assert.equal(monthlyPrice('TEAM', 'USD'), 14);
    assert.equal(monthlyPrice('PRO', 'USD'), 29);
    assert.equal(currencyForCountry('IN'), 'INR');
    assert.equal(currencyForCountry('US'), 'USD');
    assert.equal(publicPlans('USD')[0].channels, 7);
    assert.equal(
      tierFromPlanId('plan_team_usd', {
        RAZORPAY_PLAN_TEAM_MONTHLY_USD: 'plan_team_usd',
      } as NodeJS.ProcessEnv),
      'TEAM'
    );
    assert.equal(razorpayPlanId('PRO', 'MONTHLY', env), 'plan_pro');
    assert.equal(razorpayPlanId('PRO', 'YEARLY', env), undefined);

    let called = 0;
    const result = await createRazorpaySubscription({
      keyId: 'rzp_test',
      keySecret: 'secret',
      planId: 'plan_pro',
      organizationId: 'org_1',
      tier: 'PRO',
      fetchImpl: async () => {
        called += 1;
        return {
          ok: true,
          json: async () => ({ id: 'sub_1', short_url: 'https://rzp.io/i/example' }),
        } as Response;
      },
    });
    assert.equal(called, 1);
    assert.equal(result.id, 'sub_1');
  });

  it('keeps billing off unless razorpay is configured and the org is new', () => {
    const env = {} as NodeJS.ProcessEnv;
    assert.equal(razorpayConfigured(env), false);
    const previous = {
      KEY: process.env.RAZORPAY_KEY_ID,
      SECRET: process.env.RAZORPAY_KEY_SECRET,
      HOOK: process.env.RAZORPAY_WEBHOOK_SECRET,
    };
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    assert.equal(billingLimitsApply(true), false);
    process.env.RAZORPAY_KEY_ID = 'rzp_test';
    process.env.RAZORPAY_KEY_SECRET = 'secret';
    process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec';
    assert.equal(billingLimitsApply(false), false);
    assert.equal(billingLimitsApply(true), true);
    assert.equal(
      billingLimitsApply({ billingRequired: true, complimentary: true }),
      false
    );
    assert.equal(
      workspaceHasAccess({ billingRequired: true, complimentary: true }),
      true
    );
    assert.equal(workspaceHasAccess({ billingRequired: true }), false);
    const secret = 'JBSWY3DPEHPK3PXP';
    const code = totpCode(secret, 1_700_000_000_000);
    assert.equal(verifyTotp(secret, code, 1_700_000_000_000), true);
    assert.equal(verifyTotp(secret, '000000', 1_700_000_000_000), false);
    for (const [key, value] of [
      ['RAZORPAY_KEY_ID', previous.KEY],
      ['RAZORPAY_KEY_SECRET', previous.SECRET],
      ['RAZORPAY_WEBHOOK_SECRET', previous.HOOK],
    ] as const) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });
});
