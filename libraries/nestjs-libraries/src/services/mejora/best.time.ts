const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export interface TimingPost {
  at: string | Date;
  engagement?: number | null;
}

export interface TimingSlot {
  day: string;
  dayIndex: number;
  hour: number;
  posts: number;
  score: number;
}

export function suggestBestTimes(input: {
  posts: TimingPost[];
  timezoneOffsetHours?: number;
}) {
  const offset = input.timezoneOffsetHours || 0;
  const buckets = new Map<
    string,
    {
      day: number;
      hour: number;
      posts: number;
      engagement: number;
      engagedPosts: number;
    }
  >();

  for (const post of input.posts) {
    const date = new Date(post.at);
    if (Number.isNaN(date.getTime())) {
      continue;
    }
    const shifted = new Date(date.getTime() + offset * 3600_000);
    const day = shifted.getUTCDay();
    const hour = shifted.getUTCHours();
    const key = `${day}-${hour}`;
    const row = buckets.get(key) || {
      day,
      hour,
      posts: 0,
      engagement: 0,
      engagedPosts: 0,
    };
    row.posts += 1;
    if (typeof post.engagement === 'number' && post.engagement > 0) {
      row.engagement += post.engagement;
      row.engagedPosts += 1;
    }
    buckets.set(key, row);
  }

  const sampleSize = [...buckets.values()].reduce(
    (sum, row) => sum + row.posts,
    0
  );
  const hasEngagement = [...buckets.values()].some(
    (row) => row.engagedPosts > 0
  );
  const slots: TimingSlot[] = [...buckets.values()]
    .map((row) => ({
      day: DAYS[row.day],
      dayIndex: row.day,
      hour: row.hour,
      posts: row.posts,
      score: hasEngagement ? row.engagement : row.posts,
    }))
    .sort((a, b) => b.score - a.score || b.posts - a.posts)
    .slice(0, 5);

  const source =
    sampleSize < 3
      ? 'insufficient'
      : hasEngagement
      ? 'engagement'
      : 'publish_history';

  const note =
    source === 'insufficient'
      ? 'Not enough published posts yet to suggest a time.'
      : source === 'engagement'
      ? 'Ranked from cached post analytics already stored for this organization.'
      : 'Channel analytics are not stored as a time series. These hours are when this organization has published, not a measured engagement peak.';

  return { source, sampleSize, slots, note };
}

export function engagementFromAnalytics(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }
  let total = 0;
  let found = false;
  for (const row of value) {
    const raw = (row as { total?: string })?.total;
    const parsed = Number(String(raw ?? '').replace(/,/g, ''));
    if (Number.isFinite(parsed)) {
      total += parsed;
      found = true;
    }
  }
  return found ? total : null;
}
