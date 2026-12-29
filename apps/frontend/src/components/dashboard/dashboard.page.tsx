'use client';

import { useCallback, useMemo } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import dayjs from 'dayjs';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useAddProvider } from '@gitroom/frontend/components/launches/add.provider.component';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import {
  expandPosts,
  expandPostsList,
} from '@gitroom/helpers/utils/posts.list.minify';

type PostRow = {
  id: string;
  content?: string;
  publishDate?: string;
  state?: string;
  approvalStatus?: string | null;
  integration?: { name?: string; providerIdentifier?: string };
};

const useApi = (path: string) => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    const data = await (await fetch(path)).json();
    if (path.startsWith('/posts/list')) {
      return expandPostsList(data);
    }
    if (path.startsWith('/posts?')) {
      return expandPosts(data);
    }
    return data;
  }, [fetch, path]);
  return useSWR(path, load, { revalidateOnFocus: false });
};

function plainText(value?: string) {
  return (value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export const DashboardPage = () => {
  const user = useUser();
  const addChannel = useAddProvider(() => undefined);
  const integrationsQuery = useIntegrationList();
  const publishedQuery = useApi('/posts/list?page=0&limit=20&state=published');
  const scheduledQuery = useApi('/posts/list?page=0&limit=20&state=scheduled');
  const draftQuery = useApi('/posts/list?page=0&limit=20&state=draft');
  const todayStart = dayjs().startOf('day').toISOString();
  const todayEnd = dayjs().endOf('day').toISOString();
  const todayQuery = useApi(
    `/posts?startDate=${encodeURIComponent(todayStart)}&endDate=${encodeURIComponent(todayEnd)}&customer=`
  );

  const integrations = Array.isArray(integrationsQuery.data)
    ? integrationsQuery.data
    : [];
  const published: PostRow[] = publishedQuery.data?.posts || [];
  const scheduled: PostRow[] = scheduledQuery.data?.posts || [];
  const drafts: PostRow[] = draftQuery.data?.posts || [];
  const todayPosts: PostRow[] = todayQuery.data?.posts || [];

  const publishedToday = todayPosts.filter(
    (post) => post.state === 'PUBLISHED'
  ).length;
  const queuedToday = todayPosts.filter((post) => post.state === 'QUEUE').length;
  const errorPosts = todayPosts.filter((post) => post.state === 'ERROR').length;
  const waiting = scheduled.filter(
    (post) => post.approvalStatus === 'PENDING'
  );

  const loading =
    integrationsQuery.isLoading ||
    publishedQuery.isLoading ||
    scheduledQuery.isLoading ||
    draftQuery.isLoading;

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const flags = user as {
    complimentary?: boolean;
    tier?: string | { current?: string };
    name?: string;
  } | null;
  const planLabel = flags?.complimentary
    ? 'Complimentary'
    : typeof flags?.tier === 'string'
    ? flags.tier
    : flags?.tier?.current || 'Plan';

  return (
    <div className="flex flex-col gap-[16px] p-[24px] mobile:p-[14px] flex-1">
      <div className="flex flex-wrap items-center gap-[12px] justify-between">
        <div>
          <h2 className="text-[28px] mobile:text-[22px] font-[700] tracking-[-0.03em]">
            {greeting}
            {flags?.name ? `, ${flags.name}` : ''}
          </h2>
          <p className="text-[14px] text-textItemBlur mt-[4px]">
            Here is what is happening in this workspace today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[8px]">
          <div className="h-[44px] px-[14px] rounded-[12px] border border-newBorder bg-newBgColorInner flex items-center text-[14px] font-[600]">
            {String(planLabel)}
          </div>
          <Link
            href="/billing"
            className="h-[44px] px-[14px] rounded-[12px] bg-btnPrimary text-white flex items-center text-[14px] font-[600]"
          >
            Billing
          </Link>
        </div>
      </div>

      {loading && (
        <div className="ms-card p-[18px] text-[14px] text-textItemBlur">
          Loading workspace activity…
        </div>
      )}

      <div className="grid grid-cols-4 gap-[12px] mobile:grid-cols-2">
        {[
          ['Published today', publishedToday],
          ['Queued today', queuedToday],
          ['Saved drafts', draftQuery.data?.total ?? drafts.length],
          ['Error posts today', errorPosts],
        ].map(([label, value]) => (
          <div key={String(label)} className="ms-card p-[16px]">
            <div className="text-[13px] text-textItemBlur">{label}</div>
            <div className="text-[28px] font-[700] mt-[6px]">{value}</div>
          </div>
        ))}
      </div>

      <section className="ms-card p-[18px] overflow-x-auto">
        <div className="text-[18px] font-[700] mb-[12px]">Channels</div>
        {integrations.length === 0 ? (
          <div className="flex flex-col gap-[10px]">
            <p className="text-[14px] text-textItemBlur">
              No channels yet. Connect your first channel to start scheduling.
            </p>
            <button
              type="button"
              onClick={() => addChannel()}
              className="self-start h-[44px] px-[14px] rounded-[12px] bg-btnPrimary text-white text-[14px] font-[600]"
            >
              Connect your first channel
            </button>
          </div>
        ) : (
          <table className="w-full text-[14px] mobile:hidden">
            <thead>
              <tr className="text-left text-textItemBlur">
                <th className="py-[8px] font-[600]">Channel</th>
                <th className="py-[8px] font-[600]">Network</th>
                <th className="py-[8px] font-[600]">Status</th>
              </tr>
            </thead>
            <tbody>
              {integrations.map((channel: any) => (
                <tr key={channel.id} className="border-t border-newBorder">
                  <td className="py-[10px]">{channel.name}</td>
                  <td className="py-[10px]">{channel.identifier}</td>
                  <td className="py-[10px]">
                    {channel.disabled
                      ? 'Disabled'
                      : channel.refreshNeeded
                      ? 'Needs reconnect'
                      : 'Connected'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {integrations.length > 0 && (
          <div className="hidden mobile:flex flex-col gap-[8px]">
            {integrations.map((channel: any) => (
              <div
                key={channel.id}
                className="rounded-[12px] border border-newBorder px-[12px] py-[10px]"
              >
                <div className="font-[600]">{channel.name}</div>
                <div className="text-[13px] text-textItemBlur">
                  {channel.identifier} ·{' '}
                  {channel.disabled
                    ? 'Disabled'
                    : channel.refreshNeeded
                    ? 'Needs reconnect'
                    : 'Connected'}
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-[13px] text-textItemBlur mt-[10px]">
          Follower and reach numbers appear on Analytics after a channel returns
          them. This table only shows channels stored in the workspace.
        </p>
      </section>

      <div className="grid grid-cols-3 gap-[12px] mobile:grid-cols-1">
        <PostColumn
          title="Recent posts"
          empty="No published posts yet."
          posts={published.slice(0, 5)}
        />
        <PostColumn
          title="Scheduled posts"
          empty="Nothing is scheduled."
          posts={scheduled.slice(0, 5)}
        />
        <PostColumn
          title="Waiting for approval"
          empty="No posts are waiting for approval."
          posts={waiting.slice(0, 5)}
        />
      </div>
    </div>
  );
};

function PostColumn({
  title,
  empty,
  posts,
}: {
  title: string;
  empty: string;
  posts: PostRow[];
}) {
  return (
    <section className="ms-card p-[18px] flex flex-col gap-[10px] min-h-[180px]">
      <div className="text-[16px] font-[700]">{title}</div>
      {posts.length === 0 ? (
        <p className="text-[14px] text-textItemBlur">{empty}</p>
      ) : (
        posts.map((post) => (
          <div
            key={post.id}
            className="rounded-[12px] border border-newBorder px-[12px] py-[10px]"
          >
            <div className="text-[13px] text-textItemBlur">
              {post.integration?.name || 'Channel'}
              {post.publishDate
                ? ` · ${dayjs(post.publishDate).format('MMM D, HH:mm')}`
                : ''}
            </div>
            <div className="text-[14px] mt-[4px] line-clamp-2">
              {plainText(post.content) || 'No text'}
            </div>
          </div>
        ))
      )}
    </section>
  );
}
