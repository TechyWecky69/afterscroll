import { metrics, startOfYear, type Metric, type Recap, type YearStats } from './model';

export const recapStorageKey = 'afterscroll:recap';
const maxLength = 500_000;
const metricKeys = Object.keys(metrics) as Metric[];
const yearKeys = ['totals', 'activityDays', 'activityHours', 'activityMonths', 'commentDays'];

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000;
}

function counts(value: unknown, length: number): value is number[] {
  return Array.isArray(value) && value.length === length && value.every(count);
}

function withinYear(value: unknown, first: number, next: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= first && value < next;
}

function readYear(value: unknown, year: number): YearStats | undefined {
  if (!record(value) || Object.keys(value).some((key) => !yearKeys.includes(key))) return;
  const { totals, activityDays, activityHours, activityMonths, commentDays } = value;
  if (!record(totals) || !counts(activityDays, 366) || !counts(activityHours, 24)
    || !counts(activityMonths, 12) || !counts(commentDays, 366)) return;

  const validTotals: YearStats['totals'] = {};
  const first = startOfYear(year);
  const next = startOfYear(year + 1);
  for (const [key, total] of Object.entries(totals)) {
    if (!Object.hasOwn(metrics, key) || !record(total) || !count(total.count)
      || !withinYear(total.first, first, next) || !withinYear(total.last, first, next)
      || total.first > total.last) return;
    validTotals[key as Metric] = { count: total.count, first: total.first, last: total.last };
  }
  return { totals: validTotals, activityDays, activityHours, activityMonths, commentDays, topAccounts: [] };
}

export function decodeSavedRecap(raw: string | null): Recap | undefined {
  if (!raw || raw.length > maxLength) return;
  try {
    const saved: unknown = JSON.parse(raw);
    if (!record(saved) || saved.version !== 1 || !record(saved.years) || !record(saved.sources)) return;
    const entries = Object.entries(saved.years);
    if (!entries.length || entries.length > 128) return;
    const recap: Recap = { years: {}, sources: {} };
    for (const [key, value] of entries) {
      if (!/^\d{4}$/.test(key) || Number(key) < 2010) return;
      const year = readYear(value, Number(key));
      if (!year) return;
      recap.years[Number(key)] = year;
    }
    for (const key of metricKeys) {
      const value = saved.sources[key];
      if (value === 'read' || value === 'partial' || value === 'unreadable') recap.sources[key] = value;
    }
    return recap;
  } catch {
    return undefined;
  }
}

export function readSavedRecap() {
  try {
    return decodeSavedRecap(localStorage.getItem(recapStorageKey));
  } catch {
    return undefined;
  }
}

export function saveRecap(recap: Recap) {
  const years = Object.fromEntries(Object.entries(recap.years).map(([year, stats]) => [
    year,
    {
      totals: stats.totals,
      activityDays: stats.activityDays,
      activityHours: stats.activityHours,
      activityMonths: stats.activityMonths,
      commentDays: stats.commentDays,
    },
  ]));
  const raw = JSON.stringify({ version: 1, years, sources: recap.sources });
  const saved = decodeSavedRecap(raw);
  if (!saved) return;
  try {
    localStorage.setItem(recapStorageKey, raw);
    return saved;
  } catch {
    return undefined;
  }
}

export function removeSavedRecap() {
  try {
    localStorage.removeItem(recapStorageKey);
    return true;
  } catch {
    return false;
  }
}
