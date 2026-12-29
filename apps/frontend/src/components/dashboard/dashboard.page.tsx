'use client';

import { useCallback, useMemo } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import {
  fromUtc,
  newDayjs,
} from '@gitroom/frontend/components/layout/set.timezone';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useAddProvider } from '@gitroom/frontend/components/launches/add.provider.component';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import {
  AnalyticsMetric,
  formatMetric,
  metricTotal,
} from '@gitroom/frontend/components/platform-analytics/analytics.metric';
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
  integration?: { id?: string; name?: string; providerIdentifier?: string };
};

type ChannelRow = {
  id: string;
  name?: string;
  identifier?: string;
  disabled?: boolean;
  refreshNeeded?: boolean;
  analyticsDays?: number[];
};

type HealthRow = {
  id: string;
  metrics: AnalyticsMetric[] | null;
};

const PLAN_LABELS: Record<string, string> = {
  FREE: 'Free',
  STANDARD: 'Essentials',
  TEAM: 'Team',
  PRO: 'Agency',
  ULTIMATE: 'Ultimate',
};

const usePostsApi = (path: string) => {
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

const loadPostPages = async (
  fetch: ReturnType<typeof useFetch>,
  state: 'published' | 'scheduled' | 'draft'
) => {
  const posts: PostRow[] = [];
  let page = 0;
  let total = 0;
  let hasMore = true;
  while (hasMore && page < 100) {
    const data = expandPostsList(
      await (
        await fetch(`/posts/list?page=${page}&limit=100&state=${state}`)
      ).json()
    );
    posts.push(...(data.posts || []));
    total = data.total || posts.length;
    hasMore = !!data.hasMore;
    page += 1;
  }
  return { posts, total };
};

const usePublishedPosts = () => {
  const fetch = useFetch();
  const load = useCallback(async () => loadPostPages(fetch, 'published'), [fetch]);
  return useSWR('/dashboard/published-posts', load, {
    revalidateOnFocus: false,
  });
};

const useScheduledPosts = () => {
  const fetch = useFetch();
  const load = useCallback(async () => loadPostPages(fetch, 'scheduled'), [fetch]);
  return useSWR('/dashboard/scheduled-posts', load, {
    revalidateOnFocus: false,
  });
};

const useDraftPosts = () => {
  const fetch = useFetch();
  const load = useCallback(async () => loadPostPages(fetch, 'draft'), [fetch]);
  return useSWR('/dashboard/draft-posts', load, {
    revalidateOnFocus: false,
  });
};

const useChannelHealth = (idsKey: string) => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    const ids = idsKey ? idsKey.split(',').filter(Boolean) : [];
    return Promise.all(
      ids.map(async (id): Promise<HealthRow> => {
        try {
          const response = await fetch(`/analytics/${id}?date=7`);
          if (!response.ok) {
            return { id, metrics: null };
          }
          const data = await response.json();
          return { id, metrics: Array.isArray(data) ? data : null };
        } catch {
          return { id, metrics: null };
        }
      })
    );
  }, [fetch, idsKey]);
  return useSWR(idsKey ? `/dashboard/health:${idsKey}` : null, load, {
    revalidateOnFocus: false,
  });
};

function plainText(value?: string) {
  return (value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findMetric(
  metrics: AnalyticsMetric[] | null | undefined,
  matchers: Array<(label: string) => boolean>
) {
  if (!metrics) {
    return null;
  }
  for (const match of matchers) {
    const found = metrics.find((metric) =>
      match((metric.label || '').toLowerCase())
    );
    if (found) {
      return found;
    }
  }
  return null;
}

function followerMetric(metrics: AnalyticsMetric[] | null | undefined) {
  const found = findMetric(metrics, [
    (label) =>
      label === 'followers' || label === 'fans' || label === 'subscribers',
  ]);
  // A summed series is a gain, not the current follower total.
  if (!found || found.aggregation === 'sum') {
    return null;
  }
  return found;
}

function followerValue(metric: AnalyticsMetric) {
  if (metric.aggregation === 'latest') {
    return metricTotal(metric);
  }
  const values = (metric.data || [])
    .map((point) => Number(point.total))
    .filter((point) => Number.isFinite(point));
  if (values.length) {
    return values[values.length - 1];
  }
  return metricTotal(metric);
}

function healthMetrics(metrics: AnalyticsMetric[] | null | undefined) {
  return {
    followers: followerMetric(metrics),
    newFollowers: findMetric(metrics, [
      (label) =>
        label.includes('new follower') ||
        label.includes('gained') ||
        label === 'organic followers' ||
        label === 'paid followers' ||
        label === 'page followers' ||
        label === 'follower count',
    ]),
    reach: findMetric(metrics, [
      (label) => label.includes('reach'),
      (label) => label.includes('impression'),
      (label) =>
        label === 'views' || label === 'page views' || label === 'media views',
    ]),
    engagements: findMetric(metrics, [
      (label) => label.includes('engagement'),
      (label) => label === 'accounts engaged' || label === 'interactions',
      (label) => label.includes('reaction'),
    ]),
  };
}

function showMetric(
  metric: AnalyticsMetric | null | undefined,
  loading?: boolean,
  stock = false
) {
  if (loading) {
    return '…';
  }
  if (!metric) {
    return '—';
  }
  return formatMetric(stock ? followerValue(metric) : metricTotal(metric), metric);
}

function EmptyArt() {
  return (
    <svg
      width="72"
      height="56"
      viewBox="0 0 72 56"
      fill="none"
      aria-hidden="true"
      className="text-btnPrimary"
    >
      <rect
        x="10"
        y="8"
        width="52"
        height="40"
        rx="10"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M22 22h28M22 30h18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="52" cy="40" r="8" fill="currentColor" opacity="0.16" />
      <path
        d="M49 40h6M52 37v6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const DashboardPage = () => {
  const user = useUser();
  const addChannel = useAddProvider(() => undefined);
  const integrationsQuery = useIntegrationList();
  const publishedQuery = usePublishedPosts();
  const scheduledQuery = useScheduledPosts();
  const draftQuery = useDraftPosts();
  const todayStart = newDayjs().startOf('day').utc().format();
  const todayEnd = newDayjs().endOf('day').utc().format();
  const todayQuery = usePostsApi(
    `/posts?startDate=${encodeURIComponent(
      todayStart
    )}&endDate=${encodeURIComponent(todayEnd)}&customer=`
  );
  const monthStart = newDayjs().subtract(30, 'day').startOf('day').utc().format();
  const monthQuery = usePostsApi(
    `/posts?startDate=${encodeURIComponent(
      monthStart
    )}&endDate=${encodeURIComponent(todayEnd)}&customer=`
  );

  const integrations: ChannelRow[] = Array.isArray(integrationsQuery.data)
    ? integrationsQuery.data
    : [];
  const analyticsIds = integrations
    .filter((channel) => channel.analyticsDays?.length)
    .map((channel) => channel.id)
    .sort()
    .join(',');
  const healthQuery = useChannelHealth(analyticsIds);

  const published: PostRow[] = useMemo(
    () => publishedQuery.data?.posts || [],
    [publishedQuery.data]
  );
  const scheduled: PostRow[] = scheduledQuery.data?.posts || [];
  const drafts: PostRow[] = draftQuery.data?.posts || [];
  const todayPosts: PostRow[] = todayQuery.data?.posts || [];
  const monthPosts: PostRow[] = monthQuery.data?.posts || [];

  const publishedToday = todayPosts.filter(
    (post) => post.state === 'PUBLISHED'
  ).length;
  const queuedToday = todayPosts.filter((post) => post.state === 'QUEUE').length;
  const errorPosts = monthPosts.filter((post) => post.state === 'ERROR').length;
  const savedDrafts = drafts.filter(
    (post) => post.approvalStatus !== 'PENDING'
  );
  const waiting = drafts.filter((post) => post.approvalStatus === 'PENDING');

  const publishedByChannel = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const post of published) {
      const id = post.integration?.id;
      if (id) {
        counts[id] = (counts[id] || 0) + 1;
      }
    }
    return counts;
  }, [published]);

  const healthById = useMemo(() => {
    const map: Record<string, AnalyticsMetric[] | null> = {};
    for (const row of healthQuery.data || []) {
      map[row.id] = row.metrics;
    }
    return map;
  }, [healthQuery.data]);

  const loading =
    integrationsQuery.isLoading ||
    publishedQuery.isLoading ||
    scheduledQuery.isLoading ||
    draftQuery.isLoading ||
    todayQuery.isLoading ||
    monthQuery.isLoading;

  const countValue = (
    query: { isLoading: boolean; error?: unknown; data?: unknown },
    value: number
  ) => {
    if (query.isLoading) {
      return '…';
    }
    if (query.error || query.data === undefined) {
      return '—';
    }
    return value;
  };

  const greeting = useMemo(() => {
    const hour = newDayjs().hour();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const flags = user as {
    complimentary?: boolean;
    tier?: { current?: string };
    name?: string;
    orgName?: string;
  } | null;
  const displayName = flags?.name || flags?.orgName || '';
  const planKey = flags?.tier?.current || 'FREE';
  const planLabel = flags?.complimentary
    ? 'Complimentary'
    : PLAN_LABELS[planKey] || planKey;
  const showUpgrade = !!flags?.complimentary || planKey === 'FREE';

  return (
    <div className="flex flex-col gap-[16px] p-[24px] mobile:p-[14px] flex-1">
      <div className="flex flex-wrap items-center gap-[12px] justify-between">
        <div>
          <h2 className="text-[28px] mobile:text-[22px] font-[700] tracking-[-0.03em]">
            {greeting}
            {displayName ? `, ${displayName}` : ''}
          </h2>
          <p className="text-[14px] text-textItemBlur mt-[4px]">
            Here is what is happening in this workspace today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[8px]">
          <div className="h-[44px] px-[14px] rounded-[12px] border border-newBorder bg-newBgColorInner flex items-center text-[14px] font-[600]">
            {planLabel}
          </div>
          <Link
            href="/billing"
            className="h-[44px] px-[14px] rounded-[12px] bg-btnPrimary text-white flex items-center text-[14px] font-[600]"
          >
            {showUpgrade ? 'Upgrade' : 'Billing'}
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
          ['Published today', countValue(todayQuery, publishedToday)],
          ['Queued today', countValue(todayQuery, queuedToday)],
          ['Saved drafts', countValue(draftQuery, savedDrafts.length)],
          ['Error posts', countValue(monthQuery, errorPosts)],
        ].map(([label, value]) => (
          <div key={String(label)} className="ms-card p-[16px]">
            <div className="text-[13px] text-textItemBlur">{label}</div>
            <div className="text-[28px] font-[700] mt-[6px]">{value}</div>
          </div>
        ))}
      </div>

      <section className="ms-card p-[18px] overflow-x-auto">
        <div className="flex items-center justify-between gap-[12px] mb-[12px]">
          <div className="text-[18px] font-[700]">Channels health</div>
          <Link
            href="/analytics"
            className="text-[14px] font-[600] text-textItemFocused"
          >
            View analytics
          </Link>
        </div>
        {integrations.length === 0 ? (
          <div className="flex flex-col items-start gap-[10px]">
            <EmptyArt />
            <p className="text-[14px] text-textItemBlur">
              No channels yet. Connect your first channel to start scheduling.
            </p>
            <button
              type="button"
              onClick={() => addChannel()}
              className="h-[44px] px-[14px] rounded-[12px] bg-btnPrimary text-white text-[14px] font-[600]"
            >
              Connect your first channel
            </button>
          </div>
        ) : (
          <>
            <table className="w-full text-[14px] mobile:hidden">
              <thead>
                <tr className="text-left text-textItemBlur">
                  <th className="py-[8px] font-[600]">Channel</th>
                  <th className="py-[8px] font-[600]">Followers</th>
                  <th className="py-[8px] font-[600]">New followers</th>
                  <th className="py-[8px] font-[600]">Published posts</th>
                  <th className="py-[8px] font-[600]">Reach</th>
                  <th className="py-[8px] font-[600]">Engagements</th>
                </tr>
              </thead>
              <tbody>
                {integrations.map((channel) => {
                  const health = healthMetrics(healthById[channel.id]);
                  const healthLoading =
                    !!channel.analyticsDays?.length && healthQuery.isLoading;
                  return (
                    <tr key={channel.id} className="border-t border-newBorder">
                      <td className="py-[10px]">
                        <div className="font-[600]">{channel.name}</div>
                        <div className="text-[12px] text-textItemBlur">
                          {channel.identifier}
                          {channel.disabled
                            ? ' · Disabled'
                            : channel.refreshNeeded
                            ? ' · Needs reconnect'
                            : ''}
                        </div>
                      </td>
                      <td className="py-[10px]">
                        {showMetric(health.followers, healthLoading, true)}
                      </td>
                      <td className="py-[10px]">
                        {showMetric(health.newFollowers, healthLoading)}
                      </td>
                      <td className="py-[10px]">
                        {countValue(
                          publishedQuery,
                          publishedByChannel[channel.id] || 0
                        )}
                      </td>
                      <td className="py-[10px]">
                        {showMetric(health.reach, healthLoading)}
                      </td>
                      <td className="py-[10px]">
                        {showMetric(health.engagements, healthLoading)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="hidden mobile:flex flex-col gap-[8px]">
              {integrations.map((channel) => {
                const health = healthMetrics(healthById[channel.id]);
                const healthLoading =
                  !!channel.analyticsDays?.length && healthQuery.isLoading;
                return (
                  <div
                    key={channel.id}
                    className="rounded-[12px] border border-newBorder px-[12px] py-[10px]"
                  >
                    <div className="font-[600]">{channel.name}</div>
                    <div className="text-[13px] text-textItemBlur mb-[8px]">
                      {channel.identifier}
                    </div>
                    <div className="grid grid-cols-2 gap-[8px] text-[13px]">
                      <div>
                        Followers{' '}
                        {showMetric(health.followers, healthLoading, true)}
                      </div>
                      <div>
                        New {showMetric(health.newFollowers, healthLoading)}
                      </div>
                      <div>
                        Published{' '}
                        {countValue(
                          publishedQuery,
                          publishedByChannel[channel.id] || 0
                        )}
                      </div>
                      <div>Reach {showMetric(health.reach, healthLoading)}</div>
                      <div>
                        Engagements{' '}
                        {showMetric(health.engagements, healthLoading)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[13px] text-textItemBlur mt-[10px]">
              A dash means that channel has not returned that number. Published
              posts are counted from this workspace.
            </p>
          </>
        )}
      </section>

      <div className="grid grid-cols-3 gap-[12px] mobile:grid-cols-1">
        <PostColumn
          title="Recent posts"
          empty="No published posts yet."
          loading={publishedQuery.isLoading}
          failed={!!publishedQuery.error}
          posts={published.slice(0, 5)}
        />
        <PostColumn
          title="Scheduled posts"
          empty="Nothing is scheduled."
          loading={scheduledQuery.isLoading}
          failed={!!scheduledQuery.error}
          posts={scheduled.slice(0, 5)}
        />
        <PostColumn
          title="Waiting for approval"
          empty="No posts are waiting for approval."
          loading={draftQuery.isLoading}
          failed={!!draftQuery.error}
          posts={waiting.slice(0, 5)}
        />
      </div>
    </div>
  );
};

function PostColumn({
  title,
  empty,
  loading,
  failed,
  posts,
}: {
  title: string;
  empty: string;
  loading?: boolean;
  failed?: boolean;
  posts: PostRow[];
}) {
  return (
    <section className="ms-card p-[18px] flex flex-col gap-[10px] min-h-[180px]">
      <div className="flex items-center justify-between gap-[8px]">
        <div className="text-[16px] font-[700]">{title}</div>
        <Link
          href="/launches"
          className="text-[13px] font-[600] text-textItemFocused"
        >
          View all
        </Link>
      </div>
      {loading ? (
        <p className="text-[14px] text-textItemBlur py-[8px]">Loading…</p>
      ) : failed ? (
        <p className="text-[14px] text-textItemBlur py-[8px]">
          Could not load these posts.
        </p>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-start gap-[8px] py-[8px]">
          <EmptyArt />
          <p className="text-[14px] text-textItemBlur">{empty}</p>
        </div>
      ) : (
        posts.map((post) => (
          <div
            key={post.id}
            className="rounded-[12px] border border-newBorder px-[12px] py-[10px]"
          >
            <div className="text-[13px] text-textItemBlur">
              {post.integration?.name || 'Channel'}
              {post.publishDate
                ? ` · ${fromUtc(post.publishDate).format('MMM D, HH:mm')}`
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
