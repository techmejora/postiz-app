import { HttpException, Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import {
  PaymentPlatform,
  PaymentProviderAbstract,
} from '@gitroom/nestjs-libraries/services/payment/payment.provider.interface';
import { RAZORPAY_PROVIDER } from '@gitroom/nestjs-libraries/services/payment/payment.providers';
import { razorpayConfigured } from '@gitroom/helpers/utils/billing.enabled';

@Injectable()
export class PaymentProviderManager {
  constructor(private _moduleRef: ModuleRef) {}

  private metadata(): { target: any; provider: string }[] {
    return (
      Reflect.getMetadata('payment-provider', PaymentProviderAbstract) || []
    );
  }

  getProvider(provider: string): PaymentProviderAbstract {
    const found = this.metadata().find((m) => m.provider === provider);

    if (!found) {
      throw new HttpException(`Payment provider ${provider} not found`, 400);
    }

    return this._moduleRef.get(found.target, { strict: false });
  }

  getProviders(): { name: string; provider: PaymentProviderAbstract }[] {
    return this.metadata().map((m) => ({
      name: m.provider,
      provider: this._moduleRef.get(m.target, { strict: false }),
    }));
  }

  // New web subscriptions use Razorpay when it is configured. Stripe stays
  // registered for organizations that already have a Stripe subscription.
  getDefaultProvider(platform: PaymentPlatform) {
    const providers = this.getProviders().filter(
      (p) => p.provider.platform === platform
    );
    const razorpay = providers.find((p) => p.name === RAZORPAY_PROVIDER);
    if (platform === 'web' && razorpay && razorpayConfigured()) {
      return razorpay;
    }
    const found = providers[0];

    if (!found) {
      throw new Error(`No payment provider registered for ${platform}`);
    }

    return found;
  }
}
