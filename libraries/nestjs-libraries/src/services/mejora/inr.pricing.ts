export const INR_PLAN_TIERS = ['STANDARD', 'TEAM', 'PRO', 'ULTIMATE'] as const;
export type InrPlanTier = (typeof INR_PLAN_TIERS)[number];

const PLAN_ENV: Record<InrPlanTier, string> = {
  STANDARD: 'RAZORPAY_PLAN_STANDARD_MONTHLY',
  TEAM: 'RAZORPAY_PLAN_TEAM_MONTHLY',
  PRO: 'RAZORPAY_PLAN_PRO_MONTHLY',
  ULTIMATE: 'RAZORPAY_PLAN_ULTIMATE_MONTHLY',
};

const PRICE_ENV: Record<InrPlanTier, string> = {
  STANDARD: 'RAZORPAY_PRICE_STANDARD_MONTHLY',
  TEAM: 'RAZORPAY_PRICE_TEAM_MONTHLY',
  PRO: 'RAZORPAY_PRICE_PRO_MONTHLY',
  ULTIMATE: 'RAZORPAY_PRICE_ULTIMATE_MONTHLY',
};

// Display prices in rupees. Override with the RAZORPAY_PRICE_* variables.
export const INR_PRICE_DEFAULTS: Record<InrPlanTier, number> = {
  STANDARD: 2499,
  TEAM: 3299,
  PRO: 4199,
  ULTIMATE: 8299,
};

export function isInrPlanTier(value: string): value is InrPlanTier {
  return (INR_PLAN_TIERS as readonly string[]).includes(value);
}

export function inrMonthlyPrice(
  tier: string,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!isInrPlanTier(tier)) {
    return 0;
  }
  const parsed = Number(env[PRICE_ENV[tier]]);
  if (Number.isFinite(parsed) && parsed >= 0) {
    return parsed;
  }
  return INR_PRICE_DEFAULTS[tier];
}

export function razorpayPlanId(
  tier: string,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!isInrPlanTier(tier)) {
    return undefined;
  }
  const value = env[PLAN_ENV[tier]];
  return value || undefined;
}
