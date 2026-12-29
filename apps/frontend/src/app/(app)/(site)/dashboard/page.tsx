export const dynamic = 'force-dynamic';
import { DashboardPage } from '@gitroom/frontend/components/dashboard/dashboard.page';
import { Metadata } from 'next';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Mejora Social' : 'Gitroom'} Dashboard`,
  description: '',
};

export default function Page() {
  return <DashboardPage />;
}
