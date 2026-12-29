// Razorpay is the checkout that turns billing on. Stripe keys alone do not.
export function razorpayConfigured(env: NodeJS.ProcessEnv = process.env) {
  return Boolean(
    env.RAZORPAY_KEY_ID &&
      env.RAZORPAY_KEY_SECRET &&
      env.RAZORPAY_WEBHOOK_SECRET
  );
}

export function razorpayMock(env: NodeJS.ProcessEnv = process.env) {
  return env.RAZORPAY_MOCK === 'true';
}

export type BillingFlags = {
  billingRequired?: boolean | null;
  complimentary?: boolean | null;
  graceUntil?: Date | string | null;
};

export const COMPLIMENTARY_EMAILS = [
  'thetechmejora@gmail.com',
  'ksnentclinic@gmail.com',
  'toothdoctor.in@gmail.com',
  'hospitalsrsp@gmail.com',
] as const;

export function isComplimentaryEmail(email?: string | null) {
  return COMPLIMENTARY_EMAILS.includes(
    (email || '').trim().toLowerCase() as (typeof COMPLIMENTARY_EMAILS)[number]
  );
}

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

function asFlags(
  billingRequiredOrFlags?: boolean | null | BillingFlags
): BillingFlags {
  if (billingRequiredOrFlags && typeof billingRequiredOrFlags === 'object') {
    return billingRequiredOrFlags;
  }
  return { billingRequired: !!billingRequiredOrFlags };
}

// Limits apply to billed organizations. Complimentary workspaces keep their
// current access. A short grace window after a failed charge does not lift
// plan limits; it only keeps the workspace signed in until the grace ends.
export function billingLimitsApply(
  billingRequiredOrFlags?: boolean | null | BillingFlags,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!razorpayConfigured(env)) {
    return false;
  }
  const flags = asFlags(billingRequiredOrFlags);
  if (flags.complimentary) {
    return false;
  }
  return !!flags.billingRequired;
}

export function workspaceHasAccess(
  flags?: (BillingFlags & { subscription?: unknown }) | null,
  env: NodeJS.ProcessEnv = process.env
) {
  if (!billingLimitsApply(flags || false, env)) {
    return true;
  }
  const subscription = flags?.subscription as
    | { deletedAt?: Date | string | null }
    | null
    | undefined;
  if (subscription && !subscription.deletedAt) {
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
