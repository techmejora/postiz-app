import { HttpException, Logger } from '@nestjs/common';
import { pricing } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { BillingSubscribeDto } from '@gitroom/nestjs-libraries/dtos/billing/billing.subscribe.dto';
import {
  PaymentInvoice,
  PaymentPlatform,
  PaymentProvider,
  PaymentProviderAbstract,
} from '@gitroom/nestjs-libraries/services/payment/payment.provider.interface';
import { RAZORPAY_PROVIDER } from '@gitroom/nestjs-libraries/services/payment/payment.providers';
import {
  razorpayConfigured,
  razorpayMock,
} from '@gitroom/helpers/utils/billing.enabled';
import { isInrCheckoutTier } from '@gitroom/nestjs-libraries/services/mejora/inr.pricing';
import {
  GRACE_DAYS,
  monthlyPlanId,
  monthlyPrice,
  normalizeCurrency,
  publicPlans,
  razorpayMockEnabled,
  tierFromPlanId,
} from '@gitroom/nestjs-libraries/services/mejora/saas.pricing';
import {
  cancelRazorpaySubscription,
  createRazorpaySubscription,
  razorpaySignatureMatches,
  updateRazorpaySubscription,
} from '@gitroom/nestjs-libraries/services/mejora/razorpay.client';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';

// Monthly Razorpay subscriptions. No request leaves this process unless
// RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and a plan id are all set.
@PaymentProvider({ provider: RAZORPAY_PROVIDER })
export class RazorpayProvider extends PaymentProviderAbstract {
  platform: PaymentPlatform = 'web';
  private readonly _logger = new Logger(RazorpayProvider.name);

  constructor(
    private _subscriptionService: SubscriptionService,
    private _prisma: PrismaService
  ) {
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
      const payment = event?.payload?.payment?.entity;
      const organizationId = await this.organizationIdFor(subscription, payment);
      const existing = organizationId
        ? await this._subscriptionService.getSubscriptionByOrganizationId(
            organizationId
          )
        : null;
      const chargedPlanId =
        subscription?.plan_id || payment?.plan_id || undefined;
      const planTier = tierFromPlanId(chargedPlanId);
      const notedTier = isInrCheckoutTier(subscription?.notes?.tier)
        ? subscription.notes.tier
        : isInrCheckoutTier(payment?.notes?.tier)
        ? payment.notes.tier
        : undefined;
      const tier = planTier
        ? planTier
        : isInrCheckoutTier(existing?.subscriptionTier || '')
        ? existing!.subscriptionTier
        : notedTier
        ? notedTier
        : 'STANDARD';

      const active = [
        'subscription.activated',
        'subscription.charged',
        'subscription.resumed',
        'payment.captured',
      ].includes(type);
      const failed = [
        'payment.failed',
        'subscription.pending',
      ].includes(type);
      const halted = type === 'subscription.halted';
      const ended = [
        'subscription.cancelled',
        'subscription.completed',
      ].includes(type);

      if (active && organizationId) {
        await this._subscriptionService.createOrUpdateSubscriptionByOrg(
          false,
          organizationId,
          RAZORPAY_PROVIDER,
          subscription.id,
          pricing[tier].channel || 0,
          tier,
          'MONTHLY',
          null
        );
        await this._prisma.organization.update({
          where: { id: organizationId },
          data: { graceUntil: null },
          select: { id: true },
        });
        if (subscription.customer_id) {
          await this._subscriptionService.updateCustomerId(
            organizationId,
            subscription.customer_id
          );
        }
      }

      if (failed && organizationId && existing) {
        const graceUntil = new Date(
          Date.now() + GRACE_DAYS * 24 * 60 * 60 * 1000
        );
        await this._prisma.organization.update({
          where: { id: organizationId },
          data: { graceUntil },
          select: { id: true },
        });
      }

      if (halted && organizationId) {
        const org = await this._prisma.organization.findUnique({
          where: { id: organizationId },
          select: { graceUntil: true },
        });
        const graceOpen =
          !!org?.graceUntil && org.graceUntil.getTime() > Date.now();
        if (!graceOpen) {
          await this._subscriptionService.deleteSubscriptionByOrgId(
            organizationId,
            RAZORPAY_PROVIDER
          );
        }
      }

      if (ended && organizationId) {
        await this._subscriptionService.deleteSubscriptionByOrgId(
          organizationId,
          RAZORPAY_PROVIDER
        );
        await this._prisma.organization.update({
          where: { id: organizationId },
          data: { graceUntil: null },
          select: { id: true },
        });
      }

      if (organizationId && (payment?.id || subscription?.id)) {
        await this.recordReceipt(organizationId, type, payment, subscription);
      }

      return { ok: true };
    } catch (err) {
      this._logger.error('Razorpay webhook could not be applied', err as Error);
      return { ok: false };
    }
  }

  private async organizationIdFor(subscription: any, payment: any) {
    const fromNotes =
      subscription?.notes?.organizationId || payment?.notes?.organizationId;
    if (fromNotes) {
      return fromNotes as string;
    }
    const identifier = subscription?.id || payment?.subscription_id;
    if (!identifier) {
      return undefined;
    }
    const row = await this._prisma.subscription.findFirst({
      where: { identifier, deletedAt: null },
      select: { organizationId: true },
    });
    return row?.organizationId;
  }

  private async recordReceipt(
    organizationId: string,
    type: string,
    payment: any,
    subscription: any
  ) {
    const amount = Number(payment?.amount || 0);
    if (!amount) {
      return;
    }
    const externalId = payment?.id || `${type}:${subscription?.id || 'unknown'}`;
    const currency = payment?.currency || subscription?.notes?.currency || 'INR';
    try {
      await this._prisma.billingReceipt.upsert({
        where: {
          provider_externalId: {
            provider: RAZORPAY_PROVIDER,
            externalId,
          },
        },
        create: {
          organizationId,
          provider: RAZORPAY_PROVIDER,
          externalId,
          amount: Number.isFinite(amount) ? amount : 0,
          currency,
          status: type,
        },
        update: {
          status: type,
        },
      });
    } catch (err) {
      this._logger.error('Razorpay receipt could not be saved', err as Error);
    }
  }

  override async getPackages(currency?: string) {
    return publicPlans(normalizeCurrency(currency));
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
    if (body.period && body.period !== 'MONTHLY') {
      throw new HttpException('Only monthly plans are offered', 400);
    }
    if (!isInrCheckoutTier(body.billing)) {
      throw new HttpException('Unknown plan', 400);
    }
    const currency = normalizeCurrency(body.currency);
    const existing =
      await this._subscriptionService.getSubscriptionByOrganizationId(
        organizationId
      );

    if (razorpayMock()) {
      const identifier = existing?.identifier || `mock_${makeId(12)}`;
      if (existing?.identifier) {
        await this._subscriptionService.createOrUpdateSubscriptionByOrg(
          false,
          organizationId,
          RAZORPAY_PROVIDER,
          identifier,
          pricing[body.billing].channel || 0,
          body.billing,
          'MONTHLY',
          null
        );
        return {
          provider: RAZORPAY_PROVIDER,
          id: identifier,
          url: `${process.env.FRONTEND_URL || ''}/billing?paid=1`,
        };
      }
      return {
        provider: RAZORPAY_PROVIDER,
        id: identifier,
        url: `${process.env.FRONTEND_URL || ''}/billing/mock?tier=${
          body.billing
        }&currency=${currency}&id=${identifier}`,
      };
    }

    const planId = monthlyPlanId(body.billing, currency);
    if (!planId && !razorpayMockEnabled()) {
      throw new HttpException(
        `Set the ${currency} Razorpay plan id for ${body.billing} before checkout`,
        400
      );
    }

    if (existing?.identifier && existing.provider === RAZORPAY_PROVIDER) {
      await updateRazorpaySubscription({
        keyId: process.env.RAZORPAY_KEY_ID!,
        keySecret: process.env.RAZORPAY_KEY_SECRET!,
        subscriptionId: existing.identifier,
        planId: planId!,
        tier: body.billing,
        currency,
        fetchImpl: fetch,
      });
      return {
        provider: RAZORPAY_PROVIDER,
        id: existing.identifier,
        pending: true,
      };
    }

    const created = await createRazorpaySubscription({
      keyId: process.env.RAZORPAY_KEY_ID!,
      keySecret: process.env.RAZORPAY_KEY_SECRET!,
      planId: planId!,
      organizationId,
      tier: body.billing,
      period: 'MONTHLY',
      currency,
      fetchImpl: fetch,
    });

    return {
      provider: RAZORPAY_PROVIDER,
      id: created.id,
      url: created.short_url,
    };
  }

  async activateMock(
    organizationId: string,
    tier: string,
    currency: string,
    identifier: string
  ) {
    if (!razorpayMock() || !isInrCheckoutTier(tier)) {
      throw new HttpException('Mock checkout is not available', 400);
    }
    await this._subscriptionService.createOrUpdateSubscriptionByOrg(
      false,
      organizationId,
      RAZORPAY_PROVIDER,
      identifier,
      pricing[tier].channel || 0,
      tier,
      'MONTHLY',
      null
    );
    const amount = monthlyPrice(tier, normalizeCurrency(currency)) * 100;
    await this._prisma.billingReceipt.upsert({
      where: {
        provider_externalId: {
          provider: RAZORPAY_PROVIDER,
          externalId: `mock_pay_${identifier}`,
        },
      },
      create: {
        organizationId,
        provider: RAZORPAY_PROVIDER,
        externalId: `mock_pay_${identifier}`,
        amount,
        currency: normalizeCurrency(currency),
        status: 'subscription.charged',
      },
      update: { status: 'subscription.charged' },
    });
    return { ok: true };
  }

  override async setToCancel(organizationId: string, cancel: boolean) {
    const subscription = await this._subscriptionService.getSubscriptionByOrganizationId(
      organizationId
    );
    if (!subscription?.identifier) {
      throw new HttpException('No subscription found', 400);
    }
    if (!cancel) {
      return { cancel_at: subscription.cancelAt, unchanged: true };
    }
    if (razorpayMock() || razorpayMockEnabled()) {
      const cancelAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await this._prisma.subscription.update({
        where: { organizationId },
        data: { cancelAt },
        select: { id: true },
      });
      return { cancel_at: cancelAt, unchanged: false };
    }
    const result = await cancelRazorpaySubscription({
      keyId: process.env.RAZORPAY_KEY_ID!,
      keySecret: process.env.RAZORPAY_KEY_SECRET!,
      subscriptionId: subscription.identifier,
      fetchImpl: fetch,
    });
    const cancelAt = result.current_end
      ? new Date(result.current_end * 1000)
      : new Date();
    await this._prisma.subscription.update({
      where: { organizationId },
      data: { cancelAt },
      select: { id: true },
    });
    return { cancel_at: cancelAt, unchanged: false };
  }

  override async checkSubscription(
    organizationId: string,
    subscriptionId: string
  ) {
    const row = await this._subscriptionService.checkSubscription(
      organizationId,
      subscriptionId
    );
    return row ? 2 : 0;
  }

  override async getInvoices(organizationId: string): Promise<PaymentInvoice[]> {
    const rows = await this._prisma.billingReceipt.findMany({
      where: { organizationId, amount: { gt: 0 } },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        amount: true,
        currency: true,
        status: true,
        createdAt: true,
        externalId: true,
      },
    });
    return rows.map((row) => {
      const failed = /fail|halt/i.test(row.status);
      const paid = /charged|captured|activated|paid/i.test(row.status);
      return {
        id: row.id,
        number: row.externalId,
        tier: null,
        period: 'MONTHLY',
        description: 'Monthly subscription',
        amount: row.amount,
        currency: row.currency,
        created: Math.floor(row.createdAt.getTime() / 1000),
        periodEnd: Math.floor(row.createdAt.getTime() / 1000),
        status: (failed ? 'failed' : paid ? 'paid' : 'pending') as PaymentInvoice['status'],
        downloadUrl: null,
        viewUrl: null,
      };
    });
  }

  override async portalLink() {
    return { url: `${process.env.FRONTEND_URL || ''}/billing` };
  }
}
