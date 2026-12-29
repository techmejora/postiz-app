export const dynamic = 'force-dynamic';
import { SaasBillingComponent } from '@gitroom/frontend/components/billing/saas.billing.component';
import { Metadata } from 'next';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Mejora Social' : 'Gitroom'} Billing`,
  description: '',
};
export default async function Page() {
  return (
    <div className="bg-newBgColor flex-1 flex-col flex p-[24px] mobile:p-[14px] gap-[16px]">
      <SaasBillingComponent />
    </div>
  );
}
