export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
import { ReviewActions } from '@gitroom/frontend/components/preview/review.actions';
import dayjs from 'dayjs';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Mejora Social' : 'Gitroom'} Review`,
  description: '',
};

export default async function ReviewPage(props: {
  params: Promise<{ token: string }>;
}) {
  const params = await props.params;
  const response = await fetch(
    `${process.env.BACKEND_INTERNAL_URL}/public/review/${params.token}`,
    { cache: 'no-store' }
  );
  if (!response.ok) {
    return (
      <div className="bg-newBgColor text-textColor min-h-screen p-[32px]">
        This review link is not available.
      </div>
    );
  }
  const post = await response.json();
  return (
    <div className="bg-newBgColor text-textColor min-h-screen p-[32px] flex flex-col gap-[16px]">
      <div className="text-[13px] uppercase tracking-wide text-textItemBlur">
        Mejora Social
      </div>
      <div className="text-[24px] font-[600]">Review post</div>
      <div className="text-[14px] text-textItemBlur">
        {post.integration?.name} · {post.integration?.providerIdentifier} ·{' '}
        {dayjs(post.publishDate).format('D MMM YYYY HH:mm')}
      </div>
      <div className="max-w-[680px] whitespace-pre-wrap bg-newBgColorInner border border-newTableBorder rounded-[12px] p-[16px]">
        {post.content}
      </div>
      <ReviewActions
        token={params.token}
        backendUrl={process.env.NEXT_PUBLIC_BACKEND_URL || ''}
        status={post.approvalStatus}
      />
    </div>
  );
}
