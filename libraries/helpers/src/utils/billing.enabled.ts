// Razorpay is the checkout that turns billing on. Stripe keys alone do not.
export function razorpayConfigured(env: NodeJS.ProcessEnv = process.env) {
  return Boolean(
    env.RAZORPAY_KEY_ID &&
      env.RAZORPAY_KEY_SECRET &&
      env.RAZORPAY_WEBHOOK_SECRET
  );
}

// Limits apply only to organizations created while Razorpay is configured.
// Existing rows keep billingRequired false and their current access.
export function billingLimitsApply(billingRequired?: boolean | null) {
  return razorpayConfigured() && !!billingRequired;
}
