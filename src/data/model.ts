export const metrics = {
  videos: 'Video views',
  postViews: 'Post views',
  storyViews: 'Story views',
  adViews: 'Ad views',
  postLikes: 'Post likes',
  commentLikes: 'Comment likes',
  storyLikes: 'Story likes',
  postComments: 'Post comments',
  reelComments: 'Reels comments',
  reposts: 'Reposts',
  saves: 'Saved posts',
  posts: 'Posts published',
  reels: 'Reels published',
  stories: 'Stories published',
  follows: 'Accounts followed',
} as const;

export type Metric = keyof typeof metrics;
export type SourceState = 'read' | 'partial' | 'unreadable';

export interface MetricStats {
  count: number;
  first: number;
  last: number;
}

export interface YearStats {
  totals: Partial<Record<Metric, MetricStats>>;
  activityDays: number[];
  activityHours: number[];
  activityMonths: number[];
  commentDays: number[];
  topAccounts: { name: string; count: number }[];
}

export interface Recap {
  years: Record<number, YearStats>;
  sources: Partial<Record<Metric, SourceState>>;
}

export const dayMs = 86_400_000;
export const activityMetrics: Metric[] = [
  'postLikes', 'commentLikes', 'storyLikes', 'postComments', 'reelComments', 'reposts',
];
export const commentMetrics: Metric[] = ['postComments', 'reelComments'];

export function startOfYear(year: number) {
  return Date.UTC(year, 0, 1);
}

function emptyYear(): YearStats {
  return {
    totals: {},
    activityDays: Array(366).fill(0),
    activityHours: Array(24).fill(0),
    activityMonths: Array(12).fill(0),
    commentDays: Array(366).fill(0),
    topAccounts: [],
  };
}

export class RecapBuilder {
  readonly recap: Recap = { years: {}, sources: {} };
  private readonly accounts = new Map<number, Map<string, number>>();

  add(metric: Metric, timestamp: number, account?: string) {
    const date = new Date(timestamp);
    const year = date.getUTCFullYear();
    const stats = this.recap.years[year] ??= emptyYear();
    const total = stats.totals[metric] ??= { count: 0, first: timestamp, last: timestamp };
    total.count++;
    total.first = Math.min(total.first, timestamp);
    total.last = Math.max(total.last, timestamp);

    const day = Math.floor((timestamp - startOfYear(year)) / dayMs);
    if (activityMetrics.includes(metric)) {
      stats.activityDays[day]++;
      stats.activityHours[date.getUTCHours()]++;
      stats.activityMonths[date.getUTCMonth()]++;
    }
    if (commentMetrics.includes(metric)) stats.commentDays[day]++;

    if (metric === 'postLikes' && account) {
      const counts = this.accounts.get(year) ?? new Map<string, number>();
      this.accounts.set(year, counts);
      counts.set(account, (counts.get(account) ?? 0) + 1);
    }
  }

  finish() {
    for (const [year, counts] of this.accounts) {
      this.recap.years[year].topAccounts = [...counts]
        .sort(([nameA, countA], [nameB, countB]) => countB - countA || nameA.localeCompare(nameB))
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));
    }
    return this.recap;
  }
}
