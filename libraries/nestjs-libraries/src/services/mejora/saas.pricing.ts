import {
  INR_CHECKOUT_TIERS,
  INR_PLAN_LABELS,
  isInrCheckoutTier,
  type InrCheckoutTier,
} from './inr.pricing';

export type BillingCurrency = 'INR' | 'USD';

export const SAAS_CHANNELS: Record<InrCheckoutTier, number> = {
  STANDARD: 7,
  TEAM: 15,
  PRO: 40,
};

export const INR_MONTHLY_DEFAULTS: Record<InrCheckoutTier, number> = {
  STANDARD: 499,
  TEAM: 999,
  PRO: 1999,
};

export const USD_MONTHLY_DEFAULTS: Record<InrCheckoutTier, number> = {
  STANDARD: 7,
  TEAM: 14,
  PRO: 29,
};

const INR_PRICE_ENV: Record<InrCheckoutTier, string> = {
  STANDARD: 'RAZORPAY_PRICE_STANDARD_MONTHLY',
  TEAM: 'RAZORPAY_PRICE_TEAM_MONTHLY',
  PRO: 'RAZORPAY_PRICE_PRO_MONTHLY',
};

const USD_PRICE_ENV: Record<InrCheckoutTier, string> = {
  STANDARD: 'RAZORPAY_PRICE_STANDARD_MONTHLY_USD',
  TEAM: 'RAZORPAY_PRICE_TEAM_MONTHLY_USD',
  PRO: 'RAZORPAY_PRICE_PRO_MONTHLY_USD',
};

const INR_PLAN_ENV: Record<InrCheckoutTier, string> = {
  STANDARD: 'RAZORPAY_PLAN_STANDARD_MONTHLY',
  TEAM: 'RAZORPAY_PLAN_TEAM_MONTHLY',
  PRO: 'RAZORPAY_PLAN_PRO_MONTHLY',
};

const USD_PLAN_ENV: Record<InrCheckoutTier, string> = {
  STANDARD: 'RAZORPAY_PLAN_STANDARD_MONTHLY_USD',
  TEAM: 'RAZORPAY_PLAN_TEAM_MONTHLY_USD',
  PRO: 'RAZORPAY_PLAN_PRO_MONTHLY_USD',
};

export const BUSINESS = {
  name: process.env.BUSINESS_NAME || 'TECH MEJORA',
  email: process.env.BUSINESS_EMAIL || 'thetechmejora@gmail.com',
  phone: process.env.BUSINESS_PHONE || '+91 9894899550',
};

export const GRACE_DAYS = 3;

function priceFromEnv(name: string, fallback: number, env: NodeJS.ProcessEnv) {
  const parsed = Number(env[name]);
  if (Number.isFinite(parsed) && parsed >= 0) {
    return parsed;
  }
  return fallback;
}

export function normalizeCurrency(value?: string | null): BillingCurrency {
  return value === 'USD' ? 'USD' : 'INR';
}

export function countryFromHeaders(
  headers: Record<string, string | string[] | undefined>
) {
  const raw =
    headers['cf-ipcountry'] ||
    headers['x-vercel-ip-country'] ||
    headers['x-country-code'] ||
    headers['cloudfront-viewer-country'];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return (value || '').trim().toUpperCase();
}

export function currencyForCountry(country?: string | null): BillingCurrency {
  return (country || '').toUpperCase() === 'IN' ? 'INR' : 'USD';
}

export function razorpayMockEnabled(env: NodeJS.ProcessEnv = process.env) {
  return env.RAZORPAY_MOCK === 'true';
}

export function monthlyPrice(
  tier: string,
  currency: BillingCurrency,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!isInrCheckoutTier(tier)) {
    return 0;
  }
  if (currency === 'USD') {
    return priceFromEnv(USD_PRICE_ENV[tier], USD_MONTHLY_DEFAULTS[tier], env);
  }
  return priceFromEnv(INR_PRICE_ENV[tier], INR_MONTHLY_DEFAULTS[tier], env);
}

export function monthlyPlanId(
  tier: string,
  currency: BillingCurrency,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!isInrCheckoutTier(tier)) {
    return undefined;
  }
  const value = env[currency === 'USD' ? USD_PLAN_ENV[tier] : INR_PLAN_ENV[tier]];
  return value || undefined;
}

export function tierFromPlanId(
  planId?: string | null,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!planId) {
    return undefined;
  }
  for (const tier of INR_CHECKOUT_TIERS) {
    if (
      monthlyPlanId(tier, 'INR', env) === planId ||
      monthlyPlanId(tier, 'USD', env) === planId
    ) {
      return tier;
    }
  }
  return undefined;
}

export function publicPlans(
  currency: BillingCurrency,
  env: NodeJS.ProcessEnv = process.env
) {
  return INR_CHECKOUT_TIERS.map((tier) => ({
    name: tier,
    label: INR_PLAN_LABELS[tier],
    currency,
    month_price: monthlyPrice(tier, currency, env),
    channels: SAAS_CHANNELS[tier],
    plan_id: monthlyPlanId(tier, currency, env) || null,
  }));
}
