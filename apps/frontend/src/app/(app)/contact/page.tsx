import { LegalPage, BUSINESS } from '@gitroom/frontend/components/legal/legal.page';

export default function ContactPage() {
  return (
    <LegalPage title="Contact">
      <p>
        For billing, refunds, or account help, contact {BUSINESS.name}.
      </p>
      <p>
        Email: {BUSINESS.email}
        <br />
        Phone: {BUSINESS.phone}
      </p>
      <p>We reply to billing questions on business days.</p>
    </LegalPage>
  );
}
