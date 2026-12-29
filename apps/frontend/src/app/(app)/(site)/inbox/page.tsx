export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { InboxActivity } from '@gitroom/frontend/components/inbox/inbox.activity';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Mejora Social' : 'Gitroom'} Inbox`,
  description: '',
};

export default async function InboxPage() {
  return (
    <div className="bg-newBgColor flex-1 flex-col flex p-[24px] mobile:p-[14px] gap-[16px]">
      <InboxActivity />
    </div>
  );
}
