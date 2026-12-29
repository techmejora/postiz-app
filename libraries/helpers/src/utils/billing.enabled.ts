// Razorpay is the checkout that turns billing on. Stripe keys alone do not.
export function razorpayConfigured(env: NodeJS.ProcessEnv = process.env) {
  return Boolean(
    env.RAZORPAY_KEY_ID &&
      env.RAZORPAY_KEY_SECRET &&
      env.RAZORPAY_WEBHOOK_SECRET
  );
}

export type BillingFlags = {
  billingRequired?: boolean | null;
  complimentary?: boolean | null;
  graceUntil?: Date | string | null;
};

export function graceIsActive(
  graceUntil?: Date | string | null,
  now: Date = new Date()
) {
  if (!graceUntil) {
    return false;
  }
  const until = graceUntil instanceof Date ? graceUntil : new Date(graceUntil);
  return Number.isFinite(until.getTime()) && until.getTime() > now.getTime();
}

// Limits apply to billed organizations. Complimentary workspaces, and a short
// grace window after a failed charge, keep their current access.
export function billingLimitsApply(
  billingRequiredOrFlags?: boolean | null | BillingFlags,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!razorpayConfigured(env)) {
    return false;
  }
  if (
    billingRequiredOrFlags &&
    typeof billingRequiredOrFlags === 'object'
  ) {
    if (billingRequiredOrFlags.complimentary) {
      return false;
    }
    return !!billingRequiredOrFlags.billingRequired;
  }
  return !!billingRequiredOrFlags;
}

export function workspaceHasAccess(flags?: BillingFlags | null) {
  if (!billingLimitsApply(flags || false)) {
    return true;
  }
  return graceIsActive(flags?.graceUntil);
}

// API keys and MCP need a paid or complimentary workspace. A grace window
// only keeps access while the paid subscription row is still present.
export function workspaceApiAllowed(
  org?:
    | (BillingFlags & {
        subscription?: { deletedAt?: Date | string | null } | null;
      })
    | null
) {
  if (!org) {
    return false;
  }
  if (!billingLimitsApply(org)) {
    return true;
  }
  return !!org.subscription && !org.subscription.deletedAt;
}
