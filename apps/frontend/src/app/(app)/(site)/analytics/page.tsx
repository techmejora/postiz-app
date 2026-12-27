export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { PlatformAnalytics } from '@gitroom/frontend/components/platform-analytics/platform.analytics';
import { BestTimePanel } from '@gitroom/frontend/components/timing/best.time.panel';
import { ReportTools } from '@gitroom/frontend/components/reports/report.tools';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Mejora Social' : 'Gitroom'} Analytics`,
  description: '',
};
export default async function Index() {
  return (
    <div className="flex flex-col gap-[16px] p-[24px] mobile:p-[14px] flex-1">
      <BestTimePanel />
      <ReportTools />
      <PlatformAnalytics />
    </div>
  );
}
