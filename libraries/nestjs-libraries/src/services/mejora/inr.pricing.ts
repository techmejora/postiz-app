// Customer checkout plans. ULTIMATE stays in the database for organizations
// that already have it, and is not offered on the Razorpay billing screen.
export const INR_CHECKOUT_TIERS = ['STANDARD', 'TEAM', 'PRO'] as const;
export type InrCheckoutTier = (typeof INR_CHECKOUT_TIERS)[number];

const MONTH_PLAN_ENV: Record<InrCheckoutTier, string> = {
  STANDARD: 'RAZORPAY_PLAN_STANDARD_MONTHLY',
  TEAM: 'RAZORPAY_PLAN_TEAM_MONTHLY',
  PRO: 'RAZORPAY_PLAN_PRO_MONTHLY',
};

const YEAR_PLAN_ENV: Record<InrCheckoutTier, string> = {
  STANDARD: 'RAZORPAY_PLAN_STANDARD_YEARLY',
  TEAM: 'RAZORPAY_PLAN_TEAM_YEARLY',
  PRO: 'RAZORPAY_PLAN_PRO_YEARLY',
};

const MONTH_PRICE_ENV: Record<InrCheckoutTier, string> = {
  STANDARD: 'RAZORPAY_PRICE_STANDARD_MONTHLY',
  TEAM: 'RAZORPAY_PRICE_TEAM_MONTHLY',
  PRO: 'RAZORPAY_PRICE_PRO_MONTHLY',
};

const YEAR_PRICE_ENV: Record<InrCheckoutTier, string> = {
  STANDARD: 'RAZORPAY_PRICE_STANDARD_YEARLY',
  TEAM: 'RAZORPAY_PRICE_TEAM_YEARLY',
  PRO: 'RAZORPAY_PRICE_PRO_YEARLY',
};

// Rupees, at or below Turrboo's India prices (Dec 15, 2026).
export const INR_PRICE_DEFAULTS: Record<InrCheckoutTier, number> = {
  STANDARD: 799,
  TEAM: 1499,
  PRO: 3499,
};

export const INR_YEAR_PRICE_DEFAULTS: Record<InrCheckoutTier, number> = {
  STANDARD: 6420,
  TEAM: 11988,
  PRO: 28140,
};

export const INR_PLAN_LABELS: Record<InrCheckoutTier, string> = {
  STANDARD: 'Essentials',
  TEAM: 'Team',
  PRO: 'Agency',
};

export function isInrCheckoutTier(value: string): value is InrCheckoutTier {
  return (INR_CHECKOUT_TIERS as readonly string[]).includes(value);
}

function priceFromEnv(name: string | undefined, fallback: number, env: NodeJS.ProcessEnv) {
  const parsed = Number(name ? env[name] : undefined);
  if (Number.isFinite(parsed) && parsed >= 0) {
    return parsed;
  }
  return fallback;
}

export function inrMonthlyPrice(
  tier: string,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!isInrCheckoutTier(tier)) {
    return 0;
  }
  return priceFromEnv(MONTH_PRICE_ENV[tier], INR_PRICE_DEFAULTS[tier], env);
}

export function inrYearlyPrice(
  tier: string,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!isInrCheckoutTier(tier)) {
    return 0;
  }
  return priceFromEnv(YEAR_PRICE_ENV[tier], INR_YEAR_PRICE_DEFAULTS[tier], env);
}

export function razorpayPlanId(
  tier: string,
  period: 'MONTHLY' | 'YEARLY' = 'MONTHLY',
  env: NodeJS.ProcessEnv = process.env
) {
  if (!isInrCheckoutTier(tier)) {
    return undefined;
  }
  const value =
    env[period === 'YEARLY' ? YEAR_PLAN_ENV[tier] : MONTH_PLAN_ENV[tier]];
  return value || undefined;
}
