/* eslint-disable @typescript-eslint/no-explicit-any -- survey rows are dynamic: which columns exist depends on the program and tab */
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient as createAuthClient } from '../lib/supabase/server';
import { isAllowedStaff } from '../lib/auth';
import { db, OTHER_EVENTS, PROGRAMS, fetchAllRows, latestResponseDate, csatStats, npsStats, averageOf, secondsSince, getHeadlines, type Headlines } from '../lib/dashboard/data';
import { getTheme, palette, pctColor, scoreColor } from '../lib/dashboard/theme';
import { href, resolvePeriod, type NavState, type SprintId } from '../lib/dashboard/periods';
import {
  buildCategoryViews, categoryColumns, columnsFor, makeCategoryView, statFromValues,
  type CategoryView,
} from '../lib/dashboard/pillars';
import { cohortValues, rankAnswers, summariseExtras, type ExtraQuestion } from '../lib/dashboard/extras';
import PillarExplorer from './components/PillarExplorer';
import { BusyPanel, SummarizeButton } from './components/SummaryControls';
import Ticker from './components/Ticker';
import Reveal from './components/Reveal';
import {
  BarRow, CohortChips, DemographicChart, FilterBar, Hero, InsightRow, NpsCard, RankedList, SectionCard, StatCard, TabNav,
  ThemeToggle, TrendChart, type TrendPoint,
} from './components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false } };

const TAB_LABELS: Record<string, string> = {
  onboarding: 'Onboarding', community: 'Community events', support: 'Learner support webinars', eop: 'End of program',
};
const ALL_TABS = ['onboarding', 'community', 'support', 'eop'].map(id => ({ id, label: TAB_LABELS[id] }));
const EVENT_TABS = ['community', 'support'].map(id => ({ id, label: TAB_LABELS[id] }));
// Top tabs of the Cross-program area. The third one opens the events that belong to no single program.
const CROSS_TABS = [
  { id: 'onboarding', label: TAB_LABELS.onboarding, program: 'CROSS-PROGRAM' },
  { id: 'eop', label: TAB_LABELS.eop, program: 'CROSS-PROGRAM' },
  { id: 'other', label: 'Other community events & support webinars', program: OTHER_EVENTS, tab: 'community' },
];
const EVENT_TYPE: Record<string, string> = { community: 'Community Event', support: 'Program Team' };

type Params = {
  program?: string; tab?: string; year?: string; sprint?: string; quarter?: string;
  month?: string; theme?: string; event?: string; cohort?: string;
};

export default async function Dashboard(props: { searchParams: Promise<Params> }) {
  const params = await props.searchParams;

  // ── Staff-only gate ─────────────────────────────────────────────────────────
  // proxy.ts already turns anonymous visitors away. This is the second lock: no
  // database query below can run unless the caller is signed-in ALX staff.
  const authClient = await createAuthClient();
  const { data: claimsData } = await authClient.auth.getClaims();
  const staff = claimsData?.claims;
  if (!isAllowedStaff(staff)) redirect('/login');
  const staffEmail = (staff?.email as string | undefined) ?? '';

  const isCross = params.program === 'CROSS-PROGRAM';
  const program = params.program && (isCross || params.program === OTHER_EVENTS || (PROGRAMS as readonly string[]).includes(params.program)) ? params.program : 'AiCE';
  const isOther = program === OTHER_EVENTS;
  const rawTab = params.tab && TAB_LABELS[params.tab] && !(isOther && !['community', 'support'].includes(params.tab)) ? params.tab : (isOther ? 'community' : 'onboarding');
  const activeTab = isCross && !['onboarding', 'eop'].includes(rawTab) ? 'onboarding' : rawTab;
  const theme = params.theme === 'dark' ? 'dark' : 'light';
  const t = getTheme(theme === 'dark');

  const hasPeriodInUrl = !!(params.year || params.sprint || params.quarter || params.month);
  const period = resolvePeriod(params, hasPeriodInUrl ? null : await latestResponseDate());
  const { startDate, endDate, reportPeriod } = period;

  // ── Event list (community / support tabs) ───────────────────────────────────
  const isEventTab = activeTab === 'community' || activeTab === 'support';
  const uniqueEvents: string[] = [];
  if (!isCross && isEventTab) {
    const rows = await fetchAllRows('survey_events', 'event_name_date, created_at', {
      program, gte: startDate, lte: endDate, eq: { event_type: EVENT_TYPE[activeTab] },
    });
    const seen = new Set<string>();
    for (const r of rows.reverse()) { // newest first
      if (r.event_name_date && !seen.has(r.event_name_date)) { seen.add(r.event_name_date); uniqueEvents.push(r.event_name_date); }
    }
  }
  const selectedEvent = params.event || 'All';
  const activeEvent = selectedEvent === 'All' && uniqueEvents[0] ? uniqueEvents[0] : selectedEvent;

  const headlines = await getHeadlines();

  const nav: NavState = {
    program, tab: activeTab, year: period.year, sprint: period.sprint as SprintId, month: period.month,
    theme, event: isEventTab ? activeEvent : undefined,
    cohort: !isCross && params.cohort && params.cohort.length <= 60 ? params.cohort : undefined,
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row" style={{ backgroundColor: t.bg, color: t.text }}>
      <Sidebar nav={nav} staffEmail={staffEmail} />
      <main className="flex-1 min-w-0 p-4 sm:p-8 lg:p-10">
        {isCross
          ? <CrossProgramView headlines={headlines} nav={nav} period={period} tab={activeTab as 'onboarding' | 'eop'} t={t} startDate={startDate} endDate={endDate} />
          : <ProgramView headlines={headlines} nav={nav} period={period} t={t} program={program} tab={activeTab} activeEvent={activeEvent} uniqueEvents={uniqueEvents} startDate={startDate} endDate={endDate} reportPeriod={reportPeriod} />}
      </main>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// Sidebar
// ════════════════════════════════════════════════════════════════════════════
function Sidebar({ nav, staffEmail }: { nav: NavState; staffEmail: string }) {
  const isCross = nav.program === 'CROSS-PROGRAM' || nav.program === OTHER_EVENTS;
  const crossTab = nav.tab === 'eop' ? 'eop' : 'onboarding';
  return (
    <aside
      className="lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto p-6 flex flex-col gap-7 text-white"
      style={{ backgroundColor: getTheme(nav.theme === 'dark').sidebar }}
    >
      <div>
        <p className="text-[10px] font-semibold tracking-[0.2em] uppercase mb-2" style={{ color: palette.lime }}>ALX Africa</p>
        <h1 className="text-xl font-extrabold tracking-tight leading-tight">Feedback Analysis</h1>
        <div className="h-1 w-12 mt-3 rounded-full" style={{ backgroundColor: palette.lime }} />
      </div>

      <nav className="flex flex-col gap-1">
        <Link
          href={href(nav, { program: 'CROSS-PROGRAM', tab: crossTab, event: undefined, cohort: undefined })}
          className="fx-pill px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-2 mb-2"
          style={{
            backgroundColor: isCross ? palette.lime : 'rgba(195,233,121,0.12)',
            color: isCross ? palette.navy : palette.lime,
            border: `1px solid ${isCross ? palette.lime : 'rgba(195,233,121,0.35)'}`,
          }}
        >
          <span aria-hidden>▦</span> Cross-program
        </Link>
        <p className="text-[10px] font-semibold tracking-[0.16em] uppercase px-4 mt-2 mb-1" style={{ color: 'rgba(197,229,255,0.6)' }}>Programs</p>
        {PROGRAMS.map(p => {
          const active = nav.program === p;
          return (
            <Link
              key={p}
              href={href(nav, { program: p, event: undefined, cohort: undefined })}
              className="fx-pill px-4 py-2.5 rounded-xl text-sm font-medium border-l-4"
              style={{
                backgroundColor: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                color: active ? palette.white : 'rgba(197,229,255,0.78)',
                borderColor: active ? palette.lime : 'transparent',
              }}
            >
              {p}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto pt-5 border-t border-white/10">
        <p className="text-[10px] font-semibold tracking-[0.16em] uppercase mb-1" style={{ color: 'rgba(197,229,255,0.6)' }}>Signed in as</p>
        <p className="text-xs font-semibold truncate mb-3" title={staffEmail}>{staffEmail}</p>
        <form action="/auth/signout" method="POST">
          <button type="submit" className="fx-pill w-full px-4 py-2 rounded-lg text-xs font-semibold border border-white/25 text-white hover:bg-white/10">Sign out</button>
        </form>
      </div>
    </aside>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// Single-program view
// ════════════════════════════════════════════════════════════════════════════
async function ProgramView({
  headlines, nav, period, t, program, tab, activeEvent, uniqueEvents, startDate, endDate, reportPeriod,
}: {
  headlines: Headlines; nav: NavState; period: ReturnType<typeof resolvePeriod>; t: ReturnType<typeof getTheme>;
  program: string; tab: string; activeEvent: string; uniqueEvents: string[];
  startDate: string; endDate: string; reportPeriod: string;
}) {
  const isEventTab = tab === 'community' || tab === 'support';
  const isSurveyTab = tab === 'onboarding' || tab === 'eop';

  // ── Responses for this program + period ─────────────────────────────────────
  let entries: any[] = [];
  let cohorts: string[] = [];
  const activeCohort = nav.cohort ?? null;
  if (isSurveyTab) {
    const extra = tab === 'eop'
      ? ['nps_score', 'employment_status', 'city_residence', 'legacy_top_part']
      : ['primary_goal', 'pref_update_channel', 'pref_checkin_frequency'];
    const cols = [...columnsFor(tab as 'onboarding' | 'eop'), 'program', 'created_at', 'skill_scores', 'cohort', 'extras', ...extra].join(', ');
    const all = await fetchAllRows(tab === 'eop' ? 'survey_eop' : 'survey_onboarding', cols, { program, gte: startDate, lte: endDate });
    cohorts = cohortValues(all);
    entries = activeCohort ? all.filter(r => (r.cohort ?? '').toString().trim() === activeCohort) : all;
  } else {
    const eq: Record<string, string> = { event_type: EVENT_TYPE[tab] };
    if (activeEvent && activeEvent !== 'All') eq.event_name_date = activeEvent;
    entries = await fetchAllRows('survey_events', '*', { program, gte: startDate, lte: endDate, eq });
  }
  const total = entries.length;

  // ── AI summaries + job state for exactly this view ──────────────────────────
  let summaryQuery = db.from('ai_thematic_summaries').select('*').eq('program', program).eq('tab_name', tab);
  summaryQuery = isSurveyTab ? summaryQuery.eq('report_period', reportPeriod) : summaryQuery.eq('event_name_date', activeEvent);
  const { data: aiSummaries } = await summaryQuery.order('created_at', { ascending: false }).limit(6);

  const jobKey = isEventTab ? `${program}|${tab}|${activeEvent}` : `${program}|${tab}|${reportPeriod}`;
  const { data: jobRow } = await db.from('ai_summary_jobs').select('status, error_message, updated_at, created_at').eq('job_key', jobKey).maybeSingle();
  const jobStatus = (jobRow?.status ?? null) as 'busy' | 'done' | 'failed' | null;
  const jobError = (jobRow?.error_message ?? null) as string | null;
  // A job that has said "busy" for more than 6 minutes is stuck (server restarted, etc.):
  // treat it as stale so the person can simply start it again.
  const jobAgeSec = jobRow ? secondsSince((jobRow as any).updated_at ?? (jobRow as any).created_at) : 0;
  const jobStale = jobStatus === 'busy' && jobAgeSec > 6 * 60;
  const notEnoughData = jobStatus === 'failed' && !!jobError && /^not enough/i.test(jobError);
  const summaryPayload = { program, activeTab: tab, startDate, endDate, activeEvent, reportPeriod };

  // ── Numbers ────────────────────────────────────────────────────────────────
  const csatCol = { onboarding: 'sat_next_steps', community: 'session_quality_csat', support: 'session_quality_csat', eop: 'overall_sat' }[tab]!;
  const csat = csatStats(entries, csatCol);
  const nps = tab === 'eop' ? npsStats(entries) : null;
  const avgAttendance = isEventTab ? averageOf(entries, 'attendance_duration_mins') : null;
  const outcome = tab === 'support'
    ? (() => {
        const v = entries.filter(e => typeof e.understood_outcomes === 'boolean');
        return v.length ? Math.round((v.filter(e => e.understood_outcomes).length / v.length) * 100) : null;
      })()
    : null;

  // ── Pillars, grouped into categories ────────────────────────────────────────
  const categories: CategoryView[] = isSurveyTab
    ? buildCategoryViews(entries, tab as 'onboarding' | 'eop', program)
    : [makeCategoryView(
        { id: 'quality', label: 'Session quality', blurb: 'How attendees rated the session.' },
        [statFromValues({ col: 'session_quality_csat', label: 'Session quality rating', type: 'quality', statement: 'rated the session 4 or 5.' }, entries.map(e => e.session_quality_csat))],
      )];

  const preferenceCards: { title: string; rows: { label: string; count: number; pct: number }[]; answered: number }[] = [];
  let extraQuestions: ExtraQuestion[] = [];
  if (isSurveyTab) {
    const defs = tab === 'eop'
      ? [{ col: 'legacy_top_part', title: 'Which part of Legacy rewards mattered most?', topN: 7 }]
      : [
          { col: 'pref_update_channel', title: 'How do learners prefer to receive program updates?', topN: 5 },
          { col: 'pref_checkin_frequency', title: 'How often would learners like check-ins?', topN: 6 },
        ];
    for (const d of defs) {
      const r = rankAnswers(entries.map(e => e[d.col]), d.topN);
      if (r.answered > 0) preferenceCards.push({ title: d.title, rows: r.rows, answered: r.answered });
    }
    extraQuestions = summariseExtras(entries);
  }

  const attendeeLabel = isEventTab ? 'Total attendees' : 'Total respondents';
  const scopeForButton = isEventTab ? activeEvent : period.scopeName;
  const ctl = { accent: t.accent, accentText: t.accentText, text: t.text, muted: t.muted, border: t.border, card: t.cardSolid, track: t.track };

  return (
    <>
      <Hero
        eyebrow={program === OTHER_EVENTS ? 'Portfolio view' : `${TAB_LABELS[tab]}`}
        title={program === OTHER_EVENTS ? 'Other community events & support webinars' : program}
        subtitle={program === OTHER_EVENTS ? 'Events that belong to no single program: office hours, Founders Lounge, general ceremonies and webinars' : 'Program feedback automation & analysis'}
        t={t}
        right={<ThemeToggle isDark={t.isDark} hrefTo={href(nav, { theme: t.isDark ? 'light' : 'dark' })} />}
      >
        <Ticker data={headlines} />
      </Hero>

      <FilterBar state={nav} period={period} t={t} />
      {program === OTHER_EVENTS ? (
        <>
          <TabNav tabs={CROSS_TABS} activeId="other" state={nav} t={t} />
          <TabNav tabs={EVENT_TABS} activeId={tab} state={nav} t={t} />
        </>
      ) : (
        <TabNav tabs={ALL_TABS} activeId={tab} state={nav} t={t} />
      )}
      {isSurveyTab && (
        <CohortChips cohorts={cohorts} active={activeCohort} hrefFor={c => href(nav, { cohort: c ?? undefined })} t={t} />
      )}

      {isEventTab && uniqueEvents.length > 0 && (
        <div className="mb-6 relative z-40 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold" style={{ color: t.muted }}>Event</span>
          <div className="relative inline-block">
            <input type="checkbox" id="event-dropdown" className="peer hidden" />
            <label htmlFor="event-dropdown" className="fx-pill text-sm font-semibold px-4 py-2.5 rounded-xl border cursor-pointer flex items-center gap-3" style={{ backgroundColor: t.card, color: t.text, borderColor: t.border }}>
              {activeEvent.length > 48 ? activeEvent.substring(0, 48) + '…' : activeEvent}
              <span className="text-[9px] opacity-60">▼</span>
            </label>
            <label htmlFor="event-dropdown" className="fixed inset-0 z-40 hidden peer-checked:block cursor-default" />
            <div className="absolute top-full left-0 mt-2 hidden peer-checked:flex flex-col border rounded-xl max-h-72 overflow-y-auto min-w-[320px] z-50" style={{ backgroundColor: t.cardSolid, borderColor: t.border, boxShadow: t.shadow }}>
              {uniqueEvents.map(ev => (
                <Link key={ev} href={href(nav, { event: ev })} className="px-4 py-3 text-sm border-b last:border-0 hover:opacity-80" style={{ color: activeEvent === ev ? t.accent : t.text, borderColor: t.border, fontWeight: activeEvent === ev ? 700 : 500 }}>{ev}</Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Headline numbers */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${tab === 'eop' ? 'xl:grid-cols-4' : isEventTab ? 'xl:grid-cols-4' : 'xl:grid-cols-2'} gap-5 mb-6`}>
        <StatCard label={attendeeLabel} value={total} accent={palette.blue} t={t} index={0} />
        {isEventTab && <StatCard label="Average attendance (minutes)" value={avgAttendance} decimals={1} accent={palette.lime} t={t} index={1} />}
        <StatCard label="CSAT — rated 4 or 5" value={csat.pct} suffix="%" decimals={1} accent={palette.green} t={t} index={2}
          hint={csat.n ? `${csat.n} ${csat.n === 1 ? 'person' : 'people'} answered` : 'No answers in this period'} />
        {tab === 'support' && <StatCard label="Understood the outcomes" value={outcome} suffix="%" accent={palette.sky} t={t} index={3} />}
        {tab === 'eop' && nps && (
          <>
            <StatCard label="Net Promoter Score" value={nps.score} accent={palette.sky} t={t} index={3}
              hint={nps.n ? `${nps.n} answered` : 'No NPS answers in this period'} />
            <NpsCard nps={nps} t={t} index={4} />
          </>
        )}
      </div>

      <Reveal>
        <div className="mb-6">
          <PillarExplorer categories={categories} t={t} title={isSurveyTab ? 'Pillar metrics' : 'Session metrics'} note={`Average score out of 5 · ${period.scopeName}${isEventTab ? ` · ${activeEvent}` : ''}`} />
        </div>
      </Reveal>

      {/* Demographics */}
      {isSurveyTab && total > 0 && (
        <Reveal>
          <SectionCard title={tab === 'onboarding' ? 'Cohort demographics' : 'Learner profile'} t={t}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {tab === 'onboarding' && <DemographicChart data={entries} column="primary_goal" title="Primary learning goal" t={t} />}
              {tab === 'eop' && (
                <>
                  <DemographicChart data={entries} column="employment_status" title="Employment status" t={t} />
                  <DemographicChart data={entries} column="city_residence" title="City of residence" t={t} />
                </>
              )}
            </div>
          </SectionCard>
        </Reveal>
      )}

      {/* ── New survey questions ─────────────────────────────────────────── */}
      {isSurveyTab && total > 0 && (preferenceCards.length > 0 || extraQuestions.length > 0) && (
        <Reveal>
          <SectionCard title={tab === 'onboarding' ? 'What learners told us they prefer' : 'More from the end-of-program survey'} note="Answer-by-answer breakdown of questions that are not scored out of 5" t={t} accent={palette.lime}>
            {preferenceCards.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                {preferenceCards.map(c => (
                  <RankedList key={c.title} title={c.title} rows={c.rows} answered={c.answered} t={t} />
                ))}
              </div>
            )}
            {extraQuestions.length > 0 && (
              <details className={`group ${preferenceCards.length > 0 ? 'mt-8 pt-6 border-t' : ''}`} style={{ borderColor: t.border }}>
                <summary className="cursor-pointer select-none text-sm font-semibold inline-flex items-center gap-2" style={{ color: t.accent }}>
                  <span className="inline-block transition-transform group-open:rotate-90" aria-hidden>▶</span>
                  Program-specific questions ({extraQuestions.length})
                </summary>
                <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-10">
                  {extraQuestions.filter(q => q.kind === 'choices').map(q => (
                    <RankedList key={q.key} title={q.title} rows={q.rows ?? []} answered={q.answered} t={t} />
                  ))}
                </div>
                {extraQuestions.some(q => q.kind === 'text') && (
                  <div className="mt-8">
                    <h4 className="text-sm font-semibold mb-2" style={{ color: t.text }}>Written answers</h4>
                    <ul className="space-y-1.5">
                      {extraQuestions.filter(q => q.kind === 'text').map(q => (
                        <li key={q.key} className="text-xs flex justify-between gap-4" style={{ color: t.muted }}>
                          <span>{q.title}</span>
                          <span className="font-semibold shrink-0" style={{ color: t.text }}>{q.answered} written</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] mt-3" style={{ color: t.muted }}>Written answers are read by the AI summary below, not listed here.</p>
                  </div>
                )}
              </details>
            )}
          </SectionCard>
        </Reveal>
      )}

      {/* ── AI summary ───────────────────────────────────────────────────── */}
      <Reveal>
        <SectionCard title="Learner feedback summary" note="Written by AI from the open-text answers" t={t} accent={palette.blue}>
          {aiSummaries && aiSummaries.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {aiSummaries.map((s: any, i: number) => (
                <div key={s.id} className="fx-fade-up rounded-2xl border p-5" style={{ ['--d' as any]: `${i * 70}ms`, backgroundColor: t.soft, borderColor: t.border, borderLeft: `4px solid ${palette.blue}` }}>
                  <div className="flex justify-between items-start mb-3 gap-3">
                    <h4 className="text-base font-bold leading-tight" style={{ color: t.text }}>{s.theme_title}</h4>
                    <span className="text-[11px] font-semibold px-3 py-1 rounded-full whitespace-nowrap" style={{ backgroundColor: t.track, color: t.text }}>{s.response_count} mentions</span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: t.muted }}>“{s.summary_text}”</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center p-8 rounded-2xl border flex flex-col items-center justify-center gap-5" style={{ backgroundColor: t.soft, borderColor: t.border }}>
              {jobStatus === 'busy' && !jobStale && (
                <BusyPanel elapsedSeconds={jobAgeSec} c={ctl} />
              )}
              {jobStale && (
                <>
                  <div>
                    <p className="text-sm font-bold mb-1" style={{ color: t.text }}>This summary seems to have stalled</p>
                    <p className="text-xs max-w-sm" style={{ color: t.muted }}>It has been running for several minutes without finishing. You can safely start it again.</p>
                  </div>
                  <TriggerSummaryButton payload={summaryPayload} label="Try again" ctl={ctl} />
                </>
              )}
              {jobStatus === 'failed' && notEnoughData && (
                <div>
                  <p className="text-sm font-bold mb-1" style={{ color: t.text }}>Not enough written feedback yet</p>
                  <p className="text-xs max-w-sm" style={{ color: t.muted }}>
                    {jobError} Try a wider period, such as the whole sprint or the full year, or check back once more learners have responded.
                  </p>
                </div>
              )}
              {jobStatus === 'failed' && !notEnoughData && (
                <>
                  <div>
                    <p className="text-sm font-bold mb-1" style={{ color: scoreColor(1, t.isDark).text }}>Summary generation failed</p>
                    <p className="text-xs max-w-sm" style={{ color: t.muted }}>
                      {jobError || 'An unknown error occurred. This is usually caused by too little feedback data for the selected period.'}
                    </p>
                  </div>
                  <TriggerSummaryButton payload={summaryPayload} label="Retry summary" ctl={ctl} />
                </>
              )}
              {!jobStatus && (
                <>
                  <p className="text-sm" style={{ color: t.muted }}>No AI summary has been generated for this view yet.</p>
                  <TriggerSummaryButton payload={summaryPayload} label={`✨ Summarize feedback for ${scopeForButton}`} ctl={ctl} />
                </>
              )}
            </div>
          )}
        </SectionCard>
      </Reveal>

      {/* ── Key sentiment insights (built from the same question list) ────── */}
      {isSurveyTab && total > 0 && (
        <Reveal>
          <SectionCard title="Key sentiment insights" note="Share of respondents who scored 4 or 5 (top-box), question by question" t={t} accent={palette.green}>
            <div className="space-y-8">
              {categories.map(cat => {
                const rows = cat.stats.filter(s => s.topBox != null);
                if (!rows.length) return null;
                return (
                  <div key={cat.id}>
                    <h4 className="text-xs font-semibold uppercase tracking-[0.14em] mb-3" style={{ color: t.muted }}>{cat.label}</h4>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {rows.map(s => <InsightRow key={s.col} pct={s.topBox as number} text={s.statement} t={t} />)}
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </Reveal>
      )}
    </>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// Cross-program view
// ════════════════════════════════════════════════════════════════════════════
async function CrossProgramView({
  headlines, nav, period, tab, t, startDate, endDate,
}: {
  headlines: Headlines; nav: NavState; period: ReturnType<typeof resolvePeriod>; tab: 'onboarding' | 'eop';
  t: ReturnType<typeof getTheme>; startDate: string; endDate: string;
}) {
  const table = tab === 'eop' ? 'survey_eop' : 'survey_onboarding';
  const csatCol = tab === 'eop' ? 'overall_sat' : 'sat_next_steps';
  const cols = [...categoryColumns(tab), 'program', ...(tab === 'eop' ? ['nps_score'] : [])].join(', ');

  const [rows, trendRaw] = await Promise.all([
    fetchAllRows(table, cols, { gte: startDate, lte: endDate }),
    // The trend ignores the period filter on purpose: it is always the full history.
    fetchAllRows(table, tab === 'eop' ? 'created_at, overall_sat, nps_score' : 'created_at, sat_next_steps'),
  ]);

  const pooledCsat = csatStats(rows, csatCol);
  const pooledNps = tab === 'eop' ? npsStats(rows) : null;

  const perProgram = PROGRAMS.map(p => {
    const r = rows.filter(x => x.program === p);
    return { program: p, csat: csatStats(r, csatCol), nps: tab === 'eop' ? npsStats(r) : null };
  });
  const csatBars = perProgram.filter(x => x.csat.pct != null).sort((a, b) => (b.csat.pct as number) - (a.csat.pct as number));
  const npsBars = perProgram.filter(x => x.nps && x.nps.score != null).sort((a, b) => (b.nps!.score as number) - (a.nps!.score as number));

  // Monthly trend (pooled per month)
  const months: Record<string, { hi: number; tot: number; p: number; d: number; ntot: number }> = {};
  for (const r of trendRaw) {
    const k = String(r.created_at).substring(0, 7);
    const m = (months[k] ||= { hi: 0, tot: 0, p: 0, d: 0, ntot: 0 });
    const v = r[csatCol];
    if (typeof v === 'number') { m.tot++; if (v >= 4) m.hi++; }
    if (tab === 'eop' && typeof r.nps_score === 'number') { m.ntot++; if (r.nps_score >= 9) m.p++; if (r.nps_score <= 6) m.d++; }
  }
  const trend: TrendPoint[] = Object.entries(months).sort(([a], [b]) => a.localeCompare(b)).map(([k, m]) => ({
    label: new Date(k + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
    csat: m.tot ? Math.round((m.hi / m.tot) * 100) : null,
    nps: m.ntot ? Math.round(((m.p - m.d) / m.ntot) * 100) : null,
  })).filter(p => p.csat !== null || p.nps !== null);

  const categories = buildCategoryViews(rows, tab, null);
  const barColor = (pct: number) => pctColor(pct, t.isDark).bar;
  const npsColor = (v: number) => (v >= 80 ? palette.green : v >= 70 ? palette.blue : v >= 50 ? palette.amber : palette.alert);

  return (
    <>
      <Hero
        eyebrow="Portfolio view"
        title="Cross-program"
        subtitle={`${tab === 'onboarding' ? 'Onboarding' : 'End-of-program'} results pooled across every program · ${period.scopeName}`}
        t={t}
        right={<ThemeToggle isDark={t.isDark} hrefTo={href(nav, { theme: t.isDark ? 'light' : 'dark' })} />}
      >
        <Ticker data={headlines} />
      </Hero>
      <FilterBar state={nav} period={period} t={t} />
      <TabNav tabs={CROSS_TABS} activeId={tab} state={nav} t={t} />

      <div className={`grid grid-cols-1 sm:grid-cols-2 ${tab === 'eop' ? 'xl:grid-cols-3' : 'xl:grid-cols-2'} gap-5 mb-3`}>
        <StatCard label={`${tab === 'eop' ? 'End-of-program' : 'Onboarding'} CSAT (pooled)`} value={pooledCsat.pct} suffix="%" decimals={1} accent={palette.green} t={t} index={0} hint={`${pooledCsat.n} answers`} />
        {pooledNps && <StatCard label="Net Promoter Score (pooled)" value={pooledNps.score} accent={palette.sky} t={t} index={1} hint={`${pooledNps.n} answers`} />}
        <StatCard label={tab === 'eop' ? 'Total EOP responses' : 'Total onboarding responses'} value={rows.length} accent={palette.blue} t={t} index={2} />
      </div>
      <p className="text-xs mb-6" style={{ color: t.muted }}>
        Pooled = every response from every program counted together, so bigger programs carry more weight — it is not an average of each program’s own score.
      </p>

      <Reveal>
        <SectionCard title={tab === 'onboarding' ? 'Onboarding CSAT by program' : 'End-of-program CSAT and NPS by program'} note="Each program’s own score. Programs with no data in this period are left out." t={t}>
          {csatBars.length === 0 ? (
            <p className="text-sm" style={{ color: t.muted }}>No responses in this period.</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-14 gap-y-1">
              <p className="lg:col-span-2 text-xs font-semibold mb-1" style={{ color: t.muted }}>CSAT — rated 4 or 5</p>
              {csatBars.map((x, i) => (
                <BarRow key={x.program} label={x.program} display={`${x.csat.pct}%`} pct={x.csat.pct as number} color={barColor(x.csat.pct as number)} t={t} index={i} />
              ))}
              {tab === 'eop' && npsBars.length > 0 && (
                <>
                  <p className="lg:col-span-2 text-xs font-semibold mt-6 mb-1" style={{ color: t.muted }}>NPS (−100 to +100)</p>
                  {npsBars.map((x, i) => {
                    const s = x.nps!.score as number;
                    return <BarRow key={x.program} label={x.program} display={`${s > 0 ? '+' : ''}${s}`} pct={(s + 100) / 2} color={npsColor(s)} t={t} index={i} />;
                  })}
                </>
              )}
            </div>
          )}
        </SectionCard>
      </Reveal>

      <Reveal>
        <div className="mb-6">
          <PillarExplorer categories={categories} t={t} title={tab === 'onboarding' ? 'Onboarding pillars (pooled)' : 'End-of-program pillars (pooled)'} note={`Average score out of 5, all programs pooled · ${period.scopeName}`} />
        </div>
      </Reveal>

      {rows.length > 0 && (
        <Reveal>
          <SectionCard title="Key sentiment insights" note="Share of respondents who scored 4 or 5, pooled across all programs" t={t} accent={palette.green}>
            <div className="space-y-8">
              {categories.map(cat => {
                const list = cat.stats.filter(s => s.topBox != null);
                if (!list.length) return null;
                return (
                  <div key={cat.id}>
                    <h4 className="text-xs font-semibold uppercase tracking-[0.14em] mb-3" style={{ color: t.muted }}>{cat.label}</h4>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {list.map(s => <InsightRow key={s.col} pct={s.topBox as number} text={s.statement} t={t} />)}
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </Reveal>
      )}

      {trend.length >= 2 && (
        <Reveal>
          <SectionCard
            title={tab === 'onboarding' ? 'Monthly onboarding CSAT trend' : 'Monthly CSAT and NPS trend'}
            note="Pooled across all programs · full history, not affected by the filters above"
            t={t}
          >
            <TrendChart points={trend} showNps={tab === 'eop'} t={t} />
          </SectionCard>
        </Reveal>
      )}
    </>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// Summarizer button (client component: disables itself, "please wait...", spinner)
// ════════════════════════════════════════════════════════════════════════════
function TriggerSummaryButton({ payload, label, ctl }: {
  payload: { program: string; activeTab: string; startDate: string; endDate: string; activeEvent: string; reportPeriod: string };
  label: string; ctl: { accent: string; accentText: string; text: string; muted: string; border: string; card: string; track: string };
}) {
  return <SummarizeButton payload={payload} label={label} c={ctl} />;
}
