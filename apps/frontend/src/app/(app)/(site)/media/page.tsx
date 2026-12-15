import { MediaLayoutComponent } from '@gitroom/frontend/components/new-layout/layout.media.component';
import { OurMediaTools } from '@gitroom/frontend/components/media/our.media.tools';
import { Metadata } from 'next';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Mejora Social' : 'Gitroom'} Media`,
  description: '',
};

export default async function Page() {
  return (
    <>
      <OurMediaTools />
      <MediaLayoutComponent />
    </>
  );
}
