// Period logic for the dashboard: Year -> Sprint -> Month, plus "Full Year".
//
//   Sprint 1 = Jan–Apr, Sprint 2 = May–Aug, Sprint 3 = Sep–Dec
//
// The URL carries `year`, `sprint` (S1 | S2 | S3 | FY) and `month` (All | 01..12).
// Old links that use `quarter=S1` keep working.

export const YEARS = ['2025', '2026', '2027'] as const;

export type SprintId = 'FY' | 'S1' | 'S2' | 'S3';

export const SPRINTS: { id: Exclude<SprintId, 'FY'>; label: string; range: string; months: string[] }[] = [
  { id: 'S1', label: 'Sprint 1', range: 'Jan–Apr', months: ['01', '02', '03', '04'] },
  { id: 'S2', label: 'Sprint 2', range: 'May–Aug', months: ['05', '06', '07', '08'] },
  { id: 'S3', label: 'Sprint 3', range: 'Sep–Dec', months: ['09', '10', '11', '12'] },
];

export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const monthName = (mm: string) => MONTH_NAMES[Number(mm) - 1] ?? mm;

export function sprintOfMonth(mm: string): Exclude<SprintId, 'FY'> {
  const m = Number(mm);
  return m <= 4 ? 'S1' : m <= 8 ? 'S2' : 'S3';
}

// Days in a month, leap years included (the old table had February fixed at 28).
function daysIn(year: string, mm: string): number {
  return new Date(Date.UTC(Number(year), Number(mm), 0)).getUTCDate();
}

export interface Period {
  year: string;
  sprint: SprintId;
  month: string; // 'All' or '01'..'12'
  startDate: string;
  endDate: string;
  reportPeriod: string; // key used by the AI summaries, e.g. 2026-S3, 2026-09, 2026-FY
  label: string;        // "2026 · Sprint 3 · All months"
  scopeName: string;    // "September 2026", "Sprint 3 2026", "Full year 2026"
  months: { name: string; val: string }[]; // the month buttons to show
}

type Raw = { year?: string; sprint?: string; quarter?: string; month?: string };

// `latestIso` is the date of the most recent response. When the URL says nothing
// about the period, we open on the FULL YEAR of that response's year — so on
// 1 January the dashboard doesn't greet people with an empty new year.
export function resolvePeriod(raw: Raw, latestIso?: string | null): Period {
  const hasAny = !!(raw.year || raw.sprint || raw.quarter || raw.month);
  const ref = latestIso ? new Date(latestIso) : new Date();

  const year = raw.year && /^\d{4}$/.test(raw.year) ? raw.year : String(ref.getUTCFullYear());
  let sprint = (raw.sprint || raw.quarter || '').toUpperCase() as SprintId;
  let month = raw.month && /^(0[1-9]|1[0-2])$/.test(raw.month) ? raw.month : 'All';

  if (!hasAny) {
    sprint = 'FY';
  } else if (!['FY', 'S1', 'S2', 'S3'].includes(sprint)) {
    sprint = month !== 'All' ? sprintOfMonth(month) : 'S1';
  }
  // A month that doesn't belong to the chosen sprint falls back to the whole sprint.
  if (month !== 'All' && sprint !== 'FY' && sprintOfMonth(month) !== sprint) month = 'All';

  let startMonth: string; let endMonth: string; let scopeName: string;
  if (month !== 'All') {
    startMonth = endMonth = month;
    scopeName = `${FULL_MONTH_NAMES[Number(month) - 1]} ${year}`;
  } else if (sprint === 'FY') {
    startMonth = '01'; endMonth = '12';
    scopeName = `Full year ${year}`;
  } else {
    const s = SPRINTS.find(x => x.id === sprint)!;
    startMonth = s.months[0]; endMonth = s.months[3];
    scopeName = `${s.label} ${year}`;
  }

  const startDate = `${year}-${startMonth}-01T00:00:00.000Z`;
  const endDate = `${year}-${endMonth}-${String(daysIn(year, endMonth)).padStart(2, '0')}T23:59:59.999Z`;
  const reportPeriod = month !== 'All' ? `${year}-${month}` : `${year}-${sprint}`;

  const sprintLabel = sprint === 'FY' ? 'Full year' : SPRINTS.find(x => x.id === sprint)!.label;
  const monthLabel = month === 'All' ? (sprint === 'FY' ? 'All months' : 'All months') : FULL_MONTH_NAMES[Number(month) - 1];
  const label = `${year} · ${sprintLabel} · ${monthLabel}`;

  const months = (sprint === 'FY'
    ? SPRINTS.flatMap(s => s.months)
    : SPRINTS.find(x => x.id === sprint)!.months
  ).map(val => ({ name: monthName(val), val }));

  return { year, sprint, month, startDate, endDate, reportPeriod, label, scopeName, months };
}

// ── Links ────────────────────────────────────────────────────────────────────
export interface NavState {
  program: string;
  tab: string;
  year: string;
  sprint: SprintId;
  month: string;
  theme: string;
  event?: string;
  cohort?: string;
}

export function href(state: NavState, over: Partial<NavState> = {}): string {
  const s = { ...state, ...over };
  const q = new URLSearchParams({
    program: s.program, tab: s.tab, year: s.year, sprint: s.sprint, month: s.month, theme: s.theme,
  });
  if (s.event && s.event !== 'All') q.set('event', s.event);
  if (s.cohort) q.set('cohort', s.cohort);
  return `/?${q.toString()}`;
}
