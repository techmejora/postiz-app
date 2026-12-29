import { createHmac, timingSafeEqual } from 'crypto';

export function razorpaySignature(body: string, secret: string) {
  return createHmac('sha256', secret).update(body).digest('hex');
}

export function razorpaySignatureMatches(
  body: string,
  secret: string,
  header?: string | null
) {
  if (!header || !secret) {
    return false;
  }
  const expected = Buffer.from(razorpaySignature(body, secret));
  const received = Buffer.from(header);
  if (expected.length !== received.length) {
    return false;
  }
  return timingSafeEqual(expected, received);
}

export interface RazorpaySubscriptionResult {
  id: string;
  short_url?: string;
  status?: string;
  customer_id?: string;
}

// Calls Razorpay only when the caller passes keys and a fetch implementation.
// This module does not read credentials and does not call the network itself.
export async function createRazorpaySubscription(input: {
  keyId: string;
  keySecret: string;
  planId: string;
  organizationId: string;
  tier: string;
  period?: 'MONTHLY' | 'YEARLY';
  currency?: 'INR' | 'USD';
  fetchImpl: typeof fetch;
}) {
  const auth = Buffer.from(`${input.keyId}:${input.keySecret}`).toString(
    'base64'
  );
  const response = await input.fetchImpl(
    'https://api.razorpay.com/v1/subscriptions',
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        plan_id: input.planId,
        total_count: 120,
        customer_notify: 1,
        notes: {
          organizationId: input.organizationId,
          tier: input.tier,
          period: input.period || 'MONTHLY',
          currency: input.currency || 'INR',
        },
      }),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      (data as { error?: { description?: string } })?.error?.description ||
      'Razorpay subscription was not created';
    throw new Error(message);
  }
  return data as RazorpaySubscriptionResult;
}

export async function updateRazorpaySubscription(input: {
  keyId: string;
  keySecret: string;
  subscriptionId: string;
  planId: string;
  tier?: string;
  currency?: 'INR' | 'USD';
  fetchImpl: typeof fetch;
}) {
  const auth = Buffer.from(`${input.keyId}:${input.keySecret}`).toString(
    'base64'
  );
  const response = await input.fetchImpl(
    `https://api.razorpay.com/v1/subscriptions/${input.subscriptionId}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        plan_id: input.planId,
        schedule_change_at: 'now',
        customer_notify: 1,
        notes: {
          ...(input.tier ? { tier: input.tier } : {}),
          ...(input.currency ? { currency: input.currency } : {}),
        },
      }),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      (data as { error?: { description?: string } })?.error?.description ||
      'Razorpay subscription was not updated';
    throw new Error(message);
  }
  return data as { id?: string; status?: string; plan_id?: string };
}

export async function cancelRazorpaySubscription(input: {
  keyId: string;
  keySecret: string;
  subscriptionId: string;
  fetchImpl: typeof fetch;
}) {
  const auth = Buffer.from(`${input.keyId}:${input.keySecret}`).toString(
    'base64'
  );
  const response = await input.fetchImpl(
    `https://api.razorpay.com/v1/subscriptions/${input.subscriptionId}/cancel`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ cancel_at_cycle_end: 1 }),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      (data as { error?: { description?: string } })?.error?.description ||
      'Razorpay subscription was not cancelled';
    throw new Error(message);
  }
  return data as { id?: string; status?: string; current_end?: number };
}
