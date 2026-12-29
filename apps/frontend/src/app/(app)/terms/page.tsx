import { LegalPage } from '@gitroom/frontend/components/legal/legal.page';

export default function Page() {
  return (
    <LegalPage title="Terms of service">
      <p>
        These terms cover use of Mejora Social, operated by TECH MEJORA. By creating a workspace you agree to pay the monthly plan you choose before using the product.
      </p>
      <p>
        You are responsible for the channels you connect and the posts you schedule. Do not use the service for unlawful content or to break a social network&apos;s rules.
      </p>
      <p>
        Plans renew monthly until you cancel. Channel limits follow the plan on the billing page. Complimentary workspaces granted by an administrator are not charged.
      </p>
      <p>
        The software is offered under the AGPL-3.0 license. Source code is linked in the footer.
      </p>
    </LegalPage>
  );
}
