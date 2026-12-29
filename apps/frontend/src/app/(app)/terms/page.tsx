import { LegalPage, BUSINESS } from '@gitroom/frontend/components/legal/legal.page';

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms govern use of Mejora Social, operated by {BUSINESS.name}. By
        creating an account you agree to pay for a monthly plan before using the
        product.
      </p>
      <p>
        Plans are billed monthly in INR or USD. Channel limits apply to each
        workspace. You may upgrade, downgrade, or cancel from Billing. Access
        continues until the end of the paid period after cancellation.
      </p>
      <p>
        You are responsible for the social accounts you connect and for the
        content you schedule. We may suspend a workspace that breaks these terms
        or the rules of a connected platform.
      </p>
      <p>
        Mejora Social is offered under the AGPL-3.0 license. Source code is
        available at https://github.com/techmejora/postiz-app.
      </p>
    </LegalPage>
  );
}
