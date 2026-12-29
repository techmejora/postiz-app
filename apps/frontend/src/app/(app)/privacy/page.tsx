import { LegalPage, BUSINESS } from '@gitroom/frontend/components/legal/legal.page';

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        {BUSINESS.name} operates Mejora Social. We collect account details,
        workspace content, connected channel tokens, and billing records needed
        to run the service.
      </p>
      <p>
        Payments are processed by Razorpay. We store subscription status and
        payment receipts. We do not store full card numbers.
      </p>
      <p>
        We use your data to provide scheduling, publishing, analytics, and
        support. We do not sell personal data. You can ask us to correct or
        delete account data by writing to {BUSINESS.email}.
      </p>
    </LegalPage>
  );
}
