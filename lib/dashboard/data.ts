/* eslint-disable @typescript-eslint/no-explicit-any -- survey rows are dynamic: which columns exist depends on the program and tab */
import { createClient } from '@supabase/supabase-js';

// Server-only database client (service role). Only ever imported by server code.
export const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export const PROGRAMS = [
  'AiCE', 'Virtual Assistant', 'Professional Foundations', 'Data Analytics', 'Content Creation',
  'Graphic Design', 'Freelancer Academy', 'Founder Academy', 'Data Science', 'Data Engineering',
  'Cyber Security', 'Software Engineering',
] as const;

// Events and webinars that belong to no single program (Communities-team office hours, Founders
// Lounge, general ceremonies, unknown hosts). Shown under Cross-program; event data only.
export const OTHER_EVENTS = 'Other Community Events';

// The database returns at most 1,000 rows per request however high a limit is
// asked for. We read the first page together with the total row count, then fetch
// the remaining pages in parallel — the Full Year view can span 10+ pages.
export async function fetchAllRows(
  table: string,
  columns: string,
  opts: { program?: string; gte?: string; lte?: string; eq?: Record<string, string> } = {},
): Promise<any[]> {
  const pageSize = 1000;
  const page = (from: number, withCount: boolean) => {
    let q = db.from(table)
      .select(columns, withCount ? { count: 'exact' } : undefined)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true }) // stable order so pages never overlap
      .range(from, from + pageSize - 1);
    if (opts.program) q = q.eq('program', opts.program);
    if (opts.gte) q = q.gte('created_at', opts.gte);
    if (opts.lte) q = q.lte('created_at', opts.lte);
    for (const [k, v] of Object.entries(opts.eq || {})) q = q.eq(k, v);
    return q;
  };

  const first = await page(0, true);
  if (first.error) { console.error(`fetchAllRows(${table})`, first.error.message); return []; }
  const rows: any[] = first.data ?? [];
  const total = first.count ?? rows.length;
  if (rows.length < pageSize || total <= pageSize) return rows;

  const starts: number[] = [];
  for (let from = pageSize; from < total; from += pageSize) starts.push(from);
  const rest = await Promise.all(starts.map(from => page(from, false)));
  for (const r of rest) {
    if (r.error) { console.error(`fetchAllRows(${table})`, r.error.message); continue; }
    rows.push(...(r.data ?? []));
  }
  return rows;
}

// Date of the most recent onboarding/EOP response — used to pick the default period.
export async function latestResponseDate(): Promise<string | null> {
  const [a, b] = await Promise.all([
    db.from('survey_onboarding').select('created_at').order('created_at', { ascending: false }).limit(1),
    db.from('survey_eop').select('created_at').order('created_at', { ascending: false }).limit(1),
  ]);
  const dates = [a.data?.[0]?.created_at, b.data?.[0]?.created_at].filter(Boolean) as string[];
  return dates.sort().pop() ?? null;
}

// ── Scoring helpers ──────────────────────────────────────────────────────────
export function csatStats(rows: any[], col: string): { pct: number | null; n: number } {
  const valid = rows.filter(r => typeof r[col] === 'number');
  if (!valid.length) return { pct: null, n: 0 };
  return { pct: +(valid.filter(r => r[col] >= 4).length / valid.length * 100).toFixed(1), n: valid.length };
}

// Only people who actually answered the NPS question are counted.
export function npsStats(rows: any[]): { score: number | null; p: number; ps: number; d: number; n: number } {
  const valid = rows.filter(r => typeof r.nps_score === 'number');
  const n = valid.length;
  if (!n) return { score: null, p: 0, ps: 0, d: 0, n: 0 };
  const p = valid.filter(r => r.nps_score >= 9).length;
  const d = valid.filter(r => r.nps_score <= 6).length;
  const ps = n - p - d;
  const pct = (x: number) => Math.round((x / n) * 100);
  return { score: Math.round(((p - d) / n) * 100), p: pct(p), ps: pct(ps), d: pct(d), n };
}

export function averageOf(rows: any[], col: string): number | null {
  const valid = rows.filter(r => typeof r[col] === 'number');
  return valid.length ? valid.reduce((a, r) => a + r[col], 0) / valid.length : null;
}

// Seconds between an ISO timestamp and now (kept out of the page component so the
// render stays pure).
export function secondsSince(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = Date.now() - new Date(iso).getTime();
  return Number.isFinite(ms) ? Math.max(0, ms / 1000) : 0;
}

// ── Weekly "Learner Feedback headlines" (the ticker) ─────────────────────────
export interface HeadlineItem { program: string; headline: string }
export interface Headlines { items: HeadlineItem[]; weekStart: string | null; programs: number; answersRead: number }

// Newest headlines of each program (from the last 5 weeks), interleaved so the ticker
// moves across programs instead of dumping one program's lines together.
// Never throws: if the table isn't there yet the ticker just shows its placeholder.
export async function getHeadlines(): Promise<Headlines> {
  const empty: Headlines = { items: [], weekStart: null, programs: 0, answersRead: 0 };
  try {
    const since = new Date(Date.now() - 35 * 86400_000).toISOString().slice(0, 10);
    const { data, error } = await db
      .from('weekly_headlines')
      .select('program, headline, week_start, sample_size, created_at')
      .gte('week_start', since)
      .order('week_start', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(200);
    if (error || !data?.length) return empty;

    const latestWeek = new Map<string, string>();
    for (const r of data) if (!latestWeek.has(r.program)) latestWeek.set(r.program, r.week_start);
    const byProgram = new Map<string, any[]>();
    for (const r of data) {
      if (r.week_start !== latestWeek.get(r.program)) continue;
      byProgram.set(r.program, [...(byProgram.get(r.program) ?? []), r]);
    }
    const lists = [...byProgram.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, rows]) => rows);
    const items: HeadlineItem[] = [];
    for (let i = 0; lists.some(l => i < l.length); i++) {
      for (const l of lists) if (l[i]) items.push({ program: l[i].program, headline: l[i].headline });
    }
    const answersRead = lists.reduce((a, l) => a + (l[0]?.sample_size ?? 0), 0);
    const weekStart = [...latestWeek.values()].sort().pop() ?? null;
    return { items, weekStart, programs: lists.length, answersRead };
  } catch (e) {
    console.error('getHeadlines', e);
    return empty;
  }
}
