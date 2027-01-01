/* eslint-disable @typescript-eslint/no-explicit-any -- survey rows are dynamic */
// Helpers for the "new question" sections: ranked answer lists and the
// "More from the survey" explorer built from the `extras` JSON column.

const EMPTY = new Set(['', '-', '--', '.', '..', '...', 'n/a', 'na', 'none', 'null', 'nil', 'no response']);

function clean(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/\s+/g, ' ').trim();
  if (!s || EMPTY.has(s.toLowerCase())) return null;
  return s;
}

export interface Ranked { label: string; count: number; pct: number }
export interface RankedResult { rows: Ranked[]; answered: number }

// Counts answers (merging "Once a week" / "once a week " / "ONCE A WEEK"),
// keeps the top N and folds the rest into "Other".
export function rankAnswers(values: unknown[], topN = 6): RankedResult {
  const groups = new Map<string, { counts: Map<string, number>; total: number }>();
  let answered = 0;
  for (const raw of values) {
    const s = clean(raw);
    if (!s) continue;
    answered++;
    const key = s.toLowerCase().replace(/[.!]+$/, '');
    const g = groups.get(key) ?? { counts: new Map(), total: 0 };
    g.counts.set(s, (g.counts.get(s) ?? 0) + 1);
    g.total++;
    groups.set(key, g);
  }
  if (!answered) return { rows: [], answered: 0 };

  const merged = [...groups.values()].map(g => {
    const best = [...g.counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const label = best.charAt(0).toUpperCase() + best.slice(1);
    return { label: label.length > 80 ? label.slice(0, 77) + '…' : label, count: g.total };
  }).sort((a, b) => b.count - a.count);

  const top = merged.slice(0, topN);
  const restCount = merged.slice(topN).reduce((a, r) => a + r.count, 0);
  if (restCount > 0) top.push({ label: 'Other answers', count: restCount });
  return { rows: top.map(r => ({ ...r, pct: Math.round((r.count / answered) * 100) })), answered };
}

// ── "More from the survey" ───────────────────────────────────────────────────
// Keys that hold contact details or internal flags — never shown.
// Contact-style fields have short keys ("portfolio url"); long keys are real questions.
const CONTACT_KEY = /(whatsapp|telegram|phone|mobile|e-?mail|url|link|linkedin|portfolio|name)/i;
const isHidden = (k: string) => /_fixed$/.test(k) || (k.length <= 60 && CONTACT_KEY.test(k));

export interface ExtraQuestion {
  key: string;
  title: string;
  kind: 'choices' | 'text';
  answered: number;
  rows?: Ranked[];   // for choices
}

export function prettifyKey(k: string): string {
  const s = k.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const t = s.charAt(0).toUpperCase() + s.slice(1);
  return t.length > 150 ? t.slice(0, 147) + '…' : t;
}

// Looks at every question stored in `extras` across the rows and decides, per
// question, whether it is a short multiple-choice style answer (show a ranked list)
// or free text (just report how many people wrote something).
export function summariseExtras(rows: any[], minAnswers = 3): ExtraQuestion[] {
  const byKey = new Map<string, unknown[]>();
  for (const r of rows) {
    const ex = r.extras;
    if (!ex || typeof ex !== 'object') continue;
    for (const [k, v] of Object.entries(ex)) {
      if (isHidden(k)) continue;
      if (typeof v === 'object' && v !== null) continue;
      const arr = byKey.get(k) ?? [];
      arr.push(v);
      byKey.set(k, arr);
    }
  }
  const out: ExtraQuestion[] = [];
  for (const [key, vals] of byKey) {
    const cleaned = vals.map(clean).filter(Boolean) as string[];
    if (cleaned.length < minAnswers) continue;
    const distinct = new Set(cleaned.map(s => s.toLowerCase())).size;
    const avgLen = cleaned.reduce((a, s) => a + s.length, 0) / cleaned.length;
    const isChoice = avgLen <= 60 && (distinct <= 12 || distinct / cleaned.length <= 0.3);
    if (isChoice) {
      const { rows, answered } = rankAnswers(cleaned, 6);
      out.push({ key, title: prettifyKey(key), kind: 'choices', answered, rows });
    } else {
      out.push({ key, title: prettifyKey(key), kind: 'text', answered: cleaned.length });
    }
  }
  // choice questions first (they can be charted), biggest first
  return out.sort((a, b) => (a.kind === b.kind ? b.answered - a.answered : a.kind === 'choices' ? -1 : 1));
}

// Cohort chips: only values that really occur.
export function cohortValues(rows: any[]): string[] {
  const set = new Map<string, number>();
  for (const r of rows) {
    const c = clean(r.cohort);
    if (c) set.set(c, (set.get(c) ?? 0) + 1);
  }
  return [...set.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true })).map(([k]) => k);
}
