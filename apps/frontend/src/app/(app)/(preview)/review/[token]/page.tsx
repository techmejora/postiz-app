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
      <div className="bg-newBgColor text-newTextColor min-h-screen p-[24px] flex items-center justify-center">
        <div className="ms-card w-full max-w-[520px] p-[28px] flex flex-col gap-[12px]">
          <img
            src="/mejora-social-logo.png"
            alt="Mejora Social"
            className="h-[56px] w-auto object-contain object-left"
          />
          <div className="text-[24px] font-[700] tracking-[-0.03em]">
            Review link unavailable
          </div>
          <div className="text-[14px] text-textItemBlur">
            This review link is not available.
          </div>
        </div>
      </div>
    );
  }
  const post = await response.json();
  return (
    <div className="bg-newBgColor text-newTextColor min-h-screen p-[24px] flex items-start justify-center">
      <div className="ms-card w-full max-w-[720px] p-[28px] flex flex-col gap-[16px]">
        <img
          src="/mejora-social-logo.png"
          alt="Mejora Social"
          className="h-[56px] w-auto object-contain object-left"
        />
        <div className="text-[13px] uppercase tracking-[0.08em] text-textItemBlur">
          Client review
        </div>
        <div className="text-[28px] font-[700] tracking-[-0.03em]">Review post</div>
        <div className="text-[14px] text-textItemBlur">
          {post.integration?.name} · {post.integration?.providerIdentifier} ·{' '}
          {dayjs(post.publishDate).format('D MMM YYYY HH:mm')}
        </div>
        <div className="whitespace-pre-wrap bg-newBgColor border border-newTableBorder rounded-[16px] p-[18px] text-[15px] leading-[1.6]">
          {post.content}
        </div>
        <ReviewActions
          token={params.token}
          backendUrl={process.env.NEXT_PUBLIC_BACKEND_URL || ''}
          status={post.approvalStatus}
        />
        <div className="text-[12px] text-textItemBlur">
          <a
            href="https://github.com/techmejora/postiz-app"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Source code
          </a>
          <span> · AGPL-3.0</span>
        </div>
      </div>
    </div>
  );
}
