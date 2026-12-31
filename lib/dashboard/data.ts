/* eslint-disable @typescript-eslint/no-explicit-any -- survey rows are dynamic: which columns exist depends on the program and tab */
import { createClient } from '@supabase/supabase-js';

// Server-only database client (service role). Only ever imported by server code.
export const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export const PROGRAMS = [
  'AiCE', 'Virtual Assistant', 'Professional Foundations', 'Data Analytics', 'Content Creation',
  'Graphic Design', 'Freelancer Academy', 'Founder Academy', 'Data Science', 'Data Engineering',
  'Cyber Security', 'Software Engineering',
] as const;

// The database returns at most 1,000 rows per request however high a limit is
// asked for, so we page through until every matching row has been read.
export async function fetchAllRows(
  table: string,
  columns: string,
  opts: { program?: string; gte?: string; lte?: string; eq?: Record<string, string> } = {},
): Promise<any[]> {
  const pageSize = 1000;
  let from = 0;
  const all: any[] = [];
  while (true) {
    let q = db.from(table).select(columns).order('created_at', { ascending: true }).range(from, from + pageSize - 1);
    if (opts.program) q = q.eq('program', opts.program);
    if (opts.gte) q = q.gte('created_at', opts.gte);
    if (opts.lte) q = q.lte('created_at', opts.lte);
    for (const [k, v] of Object.entries(opts.eq || {})) q = q.eq(k, v);
    const { data, error } = await q;
    if (error) { console.error(`fetchAllRows(${table})`, error.message); break; }
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }
  return all;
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
