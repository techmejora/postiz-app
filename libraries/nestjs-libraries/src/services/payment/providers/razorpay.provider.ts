import { HttpException, Logger } from '@nestjs/common';
import { pricing } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { BillingSubscribeDto } from '@gitroom/nestjs-libraries/dtos/billing/billing.subscribe.dto';
import {
  PaymentPlatform,
  PaymentProvider,
  PaymentProviderAbstract,
} from '@gitroom/nestjs-libraries/services/payment/payment.provider.interface';
import { RAZORPAY_PROVIDER } from '@gitroom/nestjs-libraries/services/payment/payment.providers';
import { razorpayConfigured } from '@gitroom/helpers/utils/billing.enabled';
import {
  INR_CHECKOUT_TIERS,
  INR_PLAN_LABELS,
  inrMonthlyPrice,
  inrYearlyPrice,
  isInrCheckoutTier,
  razorpayPlanId,
} from '@gitroom/nestjs-libraries/services/mejora/inr.pricing';
import {
  createRazorpaySubscription,
  razorpaySignatureMatches,
} from '@gitroom/nestjs-libraries/services/mejora/razorpay.client';

// Monthly Razorpay subscriptions. No request leaves this process unless
// RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and a plan id are all set.
@PaymentProvider({ provider: RAZORPAY_PROVIDER })
export class RazorpayProvider extends PaymentProviderAbstract {
  platform: PaymentPlatform = 'web';
  private readonly _logger = new Logger(RazorpayProvider.name);

  constructor(private _subscriptionService: SubscriptionService) {
    super();
  }

  validateWebhook(
    rawBody: Buffer,
    headers: Record<string, string | string[] | undefined>
  ) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const header = headers['x-razorpay-signature'];
    const signature = Array.isArray(header) ? header[0] : header;
    if (
      !secret ||
      !razorpaySignatureMatches(rawBody.toString('utf8'), secret, signature)
    ) {
      throw new HttpException('Invalid webhook signature', 400);
    }

    return JSON.parse(rawBody.toString('utf8'));
  }

  // Billing webhooks must not throw: a thrown handler leaves the subscription
  // half-applied. A bad signature is rejected in validateWebhook instead.
  async processWebhook(event: any) {
    try {
      const type = event?.event as string;
      const subscription = event?.payload?.subscription?.entity;
      if (!subscription) {
        return { ok: true };
      }

      const organizationId = subscription?.notes?.organizationId as
        | string
        | undefined;
      const tier = isInrCheckoutTier(subscription?.notes?.tier)
        ? subscription.notes.tier
        : 'STANDARD';
      const active = [
        'subscription.activated',
        'subscription.charged',
        'subscription.resumed',
      ].includes(type);
      const ended = [
        'subscription.cancelled',
        'subscription.completed',
        'subscription.halted',
      ].includes(type);

      if (active && organizationId) {
        await this._subscriptionService.createOrUpdateSubscriptionByOrg(
          false,
          organizationId,
          RAZORPAY_PROVIDER,
          subscription.id,
          pricing[tier].channel || 0,
          tier,
          subscription?.notes?.period === 'YEARLY' ? 'YEARLY' : 'MONTHLY',
          null
        );
        if (subscription.customer_id) {
          await this._subscriptionService.updateCustomerId(
            organizationId,
            subscription.customer_id
          );
        }
      }

      if (ended && organizationId) {
        await this._subscriptionService.deleteSubscriptionByOrgId(
          organizationId,
          RAZORPAY_PROVIDER
        );
      }

      return { ok: true };
    } catch (err) {
      this._logger.error('Razorpay webhook could not be applied', err as Error);
      return { ok: false };
    }
  }

  override async getPackages() {
    return INR_CHECKOUT_TIERS.map((tier) => ({
      name: tier,
      label: INR_PLAN_LABELS[tier],
      currency: 'INR',
      month_price: inrMonthlyPrice(tier),
      year_price: inrYearlyPrice(tier),
      yearlyAvailable: !!razorpayPlanId(tier, 'YEARLY'),
      channels: pricing[tier].channel,
      seats: pricing[tier].seats,
      plan_id: razorpayPlanId(tier, 'MONTHLY') || null,
    }));
  }

  override async subscribe(
    _uniqueId: string,
    organizationId: string,
    _userId: string,
    body: BillingSubscribeDto,
    _allowTrial: boolean
  ) {
    if (!razorpayConfigured()) {
      throw new HttpException('Billing is not configured', 400);
    }
    if (body.period !== 'MONTHLY' && body.period !== 'YEARLY') {
      throw new HttpException('Unknown billing period', 400);
    }
    if (!isInrCheckoutTier(body.billing)) {
      throw new HttpException('Unknown plan', 400);
    }
    const planId = razorpayPlanId(body.billing, body.period);
    if (body.period === 'YEARLY' && !planId) {
      throw new HttpException('Yearly billing is not configured', 400);
    }
    if (!planId) {
      throw new HttpException(
        `Set ${body.billing} Razorpay plan id before checkout`,
        400
      );
    }

    const created = await createRazorpaySubscription({
      keyId: process.env.RAZORPAY_KEY_ID!,
      keySecret: process.env.RAZORPAY_KEY_SECRET!,
      planId,
      organizationId,
      tier: body.billing,
      period: body.period,
      fetchImpl: fetch,
    });

    return {
      provider: RAZORPAY_PROVIDER,
      id: created.id,
      url: created.short_url,
    };
  }

  override async checkSubscription(
    organizationId: string,
    subscriptionId: string
  ) {
    return this._subscriptionService.checkSubscription(
      organizationId,
      subscriptionId
    );
  }

  override async portalLink() {
    return { url: 'https://dashboard.razorpay.com' };
  }
}
