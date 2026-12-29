import { LegalPage, BUSINESS } from '@gitroom/frontend/components/legal/legal.page';

export default function RefundPage() {
  return (
    <LegalPage title="Refund and Cancellation">
      <p>
        Mejora Social plans are monthly. You can cancel from Billing at any
        time. Cancellation stops the next renewal. You keep access until the
        current paid month ends.
      </p>
      <p>
        Fees already charged for the current month are not refunded, except
        where required by law or when a charge was made in error. If a payment
        fails, we keep access for a short grace period while Razorpay retries
        the charge.
      </p>
      <p>
        To ask about a refund or cancellation, contact {BUSINESS.name} at{' '}
        {BUSINESS.email} or {BUSINESS.phone}.
      </p>
    </LegalPage>
  );
}
