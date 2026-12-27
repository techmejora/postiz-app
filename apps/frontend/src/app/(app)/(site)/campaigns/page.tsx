export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { CampaignsComponent } from '@gitroom/frontend/components/campaigns/campaigns.component';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Mejora Social' : 'Gitroom'} Campaigns`,
  description: '',
};

export default async function CampaignsPage() {
  return (
    <div className="bg-newBgColor flex-1 flex-col flex p-[24px] mobile:p-[14px] gap-[16px]">
      <CampaignsComponent />
    </div>
  );
}
