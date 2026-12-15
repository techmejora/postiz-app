export const dynamic = 'force-dynamic';
import { LaunchesComponent } from '@gitroom/frontend/components/launches/launches.component';
import { ShareBanner } from '@gitroom/frontend/components/launches/share.banner';
import { Metadata } from 'next';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Mejora Social Calendar' : 'Gitroom Launches'}`,
  description: '',
};
export default async function Index() {
  return (
    <>
      <ShareBanner />
      <LaunchesComponent />
    </>
  );
}
