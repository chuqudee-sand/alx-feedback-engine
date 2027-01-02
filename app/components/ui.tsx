/* eslint-disable @typescript-eslint/no-explicit-any -- survey rows are dynamic: which columns exist depends on the program and tab */
// Presentational building blocks used by the dashboard page.
// None of these hold state, so they render on the server; the only client pieces
// are the small <CountUp> numbers inside them.
import Link from 'next/link';
import CountUp from './CountUp';
import { chartSeries, palette, pctColor, scoreColor, type ThemeTokens } from '../../lib/dashboard/theme';
import { SPRINTS, YEARS, href, type NavState, type Period } from '../../lib/dashboard/periods';

// ── Hero banner ──────────────────────────────────────────────────────────────
export function Hero({
  eyebrow, title, subtitle, t, right, children,
}: { eyebrow: string; title: React.ReactNode; subtitle?: string; t: ThemeTokens; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header
      className="fx-fade-in relative overflow-hidden rounded-3xl mb-6"
      style={{ background: `linear-gradient(120deg, ${t.heroFrom} 0%, ${t.heroTo} 100%)`, boxShadow: t.shadow, color: palette.white }}
    >
      {/* soft moving highlights */}
      <div className="fx-drift absolute -top-24 -right-16 h-72 w-72 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(195,233,121,0.28), transparent 65%)' }} />
      <div className="fx-drift absolute -bottom-32 left-1/3 h-80 w-80 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(197,229,255,0.22), transparent 65%)', animationDelay: '-9s' }} />
      <div className="relative px-6 sm:px-10 pt-8 pb-7 flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.18em] uppercase mb-3" style={{ color: palette.lime }}>{eyebrow}</p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">{title}</h2>
          {subtitle && <p className="mt-3 text-sm sm:text-base max-w-2xl" style={{ color: 'rgba(255,255,255,0.78)' }}>{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </header>
  );
}

export function ThemeToggle({ isDark, hrefTo }: { isDark: boolean; hrefTo: string }) {
  return (
    <Link
      href={hrefTo}
      className="fx-pill text-xs font-semibold px-4 py-2 rounded-full border backdrop-blur-sm flex items-center gap-2"
      style={{ borderColor: 'rgba(255,255,255,0.35)', backgroundColor: 'rgba(255,255,255,0.12)', color: palette.white }}
    >
      <span aria-hidden>{isDark ? '☀' : '☾'}</span> {isDark ? 'Light mode' : 'Dark mode'}
    </Link>
  );
}

// ── Filters: Year → Sprint → Month ───────────────────────────────────────────
export function FilterBar({ state, period, t }: { state: NavState; period: Period; t: ThemeTokens }) {
  const pill = (active: boolean): React.CSSProperties => ({
    backgroundColor: active ? t.accent : 'transparent',
    color: active ? t.accentText : t.text,
    borderColor: active ? t.accent : t.border,
  });
  const isFullYear = period.sprint === 'FY' && period.month === 'All';
  const sprintName = period.sprint === 'FY' ? null : SPRINTS.find(s => s.id === period.sprint)!.label;

  return (
    <section className="fx-fade-up rounded-2xl border p-5 sm:p-6 mb-6" style={{ backgroundColor: t.card, borderColor: t.border, boxShadow: t.shadow, ['--d' as any]: '80ms' }}>
      <div className="grid gap-5 md:grid-cols-[auto_auto_1fr] md:gap-8">
        <Group label="1 · Year" t={t}>
          {YEARS.map(y => (
            <Link key={y} href={href(state, { year: y, month: 'All', event: undefined })} className="fx-pill px-4 py-2 rounded-xl border text-sm font-semibold" style={pill(period.year === y)}>{y}</Link>
          ))}
        </Group>

        <Group label="2 · Sprint" t={t}>
          <Link href={href(state, { sprint: 'FY', month: 'All', event: undefined })} className="fx-pill px-4 py-2 rounded-xl border text-sm font-semibold" style={pill(period.sprint === 'FY')}>
            Full year
          </Link>
          {SPRINTS.map(s => (
            <Link key={s.id} href={href(state, { sprint: s.id, month: 'All', event: undefined })} className="fx-pill px-4 py-2 rounded-xl border text-sm font-semibold leading-tight" style={pill(period.sprint === s.id)}>
              {s.label}
              <span className="block text-[10px] font-medium opacity-70">{s.range}</span>
            </Link>
          ))}
        </Group>

        <Group label="3 · Month" t={t}>
          <Link href={href(state, { month: 'All', event: undefined })} className="fx-pill px-3.5 py-2 rounded-xl border text-sm font-semibold" style={pill(period.month === 'All')}>
            All months
          </Link>
          {period.months.map(m => (
            <Link key={m.val} href={href(state, { month: m.val, event: undefined })} className="fx-pill px-3.5 py-2 rounded-xl border text-sm font-semibold" style={pill(period.month === m.val)}>
              {m.name}
            </Link>
          ))}
        </Group>
      </div>

      <div className="mt-5 pt-4 border-t flex flex-wrap items-center gap-x-4 gap-y-3" style={{ borderColor: t.border }}>
        <p className="text-sm" style={{ color: t.muted }}>
          Viewing: <strong style={{ color: t.text }}>{period.label}</strong>
        </p>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {!isFullYear && (
            <Link href={href(state, { sprint: 'FY', month: 'All', event: undefined })} className="fx-pill text-xs font-semibold px-3.5 py-2 rounded-full border" style={{ borderColor: t.accent, color: t.isDark ? t.accent : t.accent }}>
              View overall analysis for {period.year} →
            </Link>
          )}
          {period.month !== 'All' && sprintName && (
            <Link href={href(state, { month: 'All', event: undefined })} className="fx-pill text-xs font-semibold px-3.5 py-2 rounded-full border" style={{ borderColor: t.accent, color: t.accent }}>
              View overall analysis for {period.year} · {sprintName} →
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function Group({ label, t, children }: { label: string; t: ThemeTokens; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] mb-2.5" style={{ color: t.muted }}>{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

// ── Page tabs (Onboarding / Community events / …) ────────────────────────────
// A tab can point at another program/tab (used to move between Cross-program and 'Other community events').
export function TabNav({ tabs, activeId, state, t }: { tabs: { id: string; label: string; program?: string; tab?: string }[]; activeId: string; state: NavState; t: ThemeTokens }) {
  return (
    <nav className="flex gap-2 mb-6 overflow-x-auto pb-1" aria-label="Survey type">
      {tabs.map(tab => {
        const active = tab.id === activeId;
        return (
          <Link
            key={tab.id}
            href={href(state, { tab: tab.tab ?? tab.id, program: tab.program ?? state.program, event: undefined, cohort: undefined })}
            className="fx-pill whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-semibold border"
            style={{ backgroundColor: active ? t.text : 'transparent', color: active ? (t.isDark ? palette.navy : palette.white) : t.text, borderColor: active ? t.text : t.border }}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

// ── Cards ────────────────────────────────────────────────────────────────────
export function StatCard({
  label, value, suffix = '', decimals = 0, accent, t, hint, index = 0,
}: { label: string; value: number | string | null; suffix?: string; decimals?: number; accent: string; t: ThemeTokens; hint?: string; index?: number }) {
  const numeric = typeof value === 'number';
  return (
    <div className="fx-lift fx-fade-up relative rounded-2xl border p-6 overflow-hidden" style={{ backgroundColor: t.card, borderColor: t.border, boxShadow: t.shadow, ['--d' as any]: `${index * 70}ms` }}>
      <span className="absolute left-0 top-0 h-full w-1.5" style={{ backgroundColor: accent }} />
      <p className="text-xs font-semibold mb-3" style={{ color: t.muted }}>{label}</p>
      <p className="text-4xl sm:text-5xl font-extrabold tracking-tight" style={{ color: t.text }}>
        {value == null ? '—' : numeric ? <CountUp value={value as number} decimals={decimals} suffix={suffix} /> : value}
      </p>
      {hint && <p className="text-[11px] mt-2" style={{ color: t.muted }}>{hint}</p>}
    </div>
  );
}

export function SectionCard({
  title, note, children, t, accent,
}: { title: string; note?: string; children: React.ReactNode; t: ThemeTokens; accent?: string }) {
  return (
    <section className="rounded-3xl border p-6 sm:p-8 mb-6" style={{ backgroundColor: t.card, borderColor: t.border, boxShadow: t.shadow, borderTop: accent ? `4px solid ${accent}` : undefined }}>
      <div className="mb-6">
        <h3 className="text-xl font-bold tracking-tight" style={{ color: t.text }}>{title}</h3>
        {note && <p className="text-xs mt-1" style={{ color: t.muted }}>{note}</p>}
      </div>
      {children}
    </section>
  );
}

// A circular "NN% of respondents …" insight
export function InsightRow({ pct, text, t }: { pct: number; text: string; t: ThemeTokens }) {
  const c = pctColor(pct, t.isDark);
  const r = 26; const circ = 2 * Math.PI * r;
  return (
    <div className="fx-lift flex items-center gap-4 p-4 rounded-2xl border" style={{ backgroundColor: t.soft, borderColor: t.border }}>
      <div className="relative shrink-0 h-16 w-16">
        <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden>
          <circle cx="32" cy="32" r={r} fill="none" stroke={t.track} strokeWidth="6" />
          <circle cx="32" cy="32" r={r} fill="none" stroke={c.bar} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(pct / 100) * circ} ${circ}`} />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold" style={{ color: c.text }}>{pct}%</span>
      </div>
      <p className="text-sm leading-snug" style={{ color: t.muted }}>
        <strong style={{ color: t.text }}>{pct}% of respondents</strong> {text}
      </p>
    </div>
  );
}

export function BarRow({
  label, display, pct, color, t, index = 0,
}: { label: string; display: string; pct: number; color: string; t: ThemeTokens; index?: number }) {
  return (
    <div className="flex items-center gap-4 py-1.5">
      <span className="text-sm font-medium w-44 shrink-0 truncate" style={{ color: t.muted }} title={label}>{label}</span>
      <div className="flex-1 h-4 rounded-full overflow-hidden" style={{ backgroundColor: t.track }}>
        <div className="fx-bar h-full rounded-full" style={{ ['--w' as any]: `${Math.max(2, Math.min(100, pct))}%`, ['--d' as any]: `${index * 60}ms`, backgroundColor: color }} />
      </div>
      <span className="text-sm font-extrabold w-14 text-right" style={{ color: t.text }}>{display}</span>
    </div>
  );
}

export function DemographicChart({ data, column, title, t }: { data: any[] | null; column: string; title: string; t: ThemeTokens }) {
  if (!data?.length) return null;
  const counts: Record<string, number> = {};
  data.forEach(d => { const v = d[column] || 'Unknown / other'; counts[v] = (counts[v] || 0) + 1; });
  const total = data.length;
  const segments = Object.entries(counts)
    .map(([label, count]) => ({ label, pct: Math.round((count / total) * 100) }))
    .sort((a, b) => b.pct - a.pct).slice(0, 4);
  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold" style={{ color: t.text }}>{title}</h4>
      <div className="flex h-5 rounded-full overflow-hidden gap-0.5" style={{ backgroundColor: t.track }}>
        {segments.map((seg, i) => (
          <div key={seg.label} className="fx-bar h-full" style={{ ['--w' as any]: `${seg.pct}%`, ['--d' as any]: `${i * 90}ms`, backgroundColor: chartSeries[i % chartSeries.length] }} title={`${seg.label}: ${seg.pct}%`} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {segments.map((seg, i) => (
          <div key={seg.label} className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: chartSeries[i % chartSeries.length] }} />
            <span className="text-xs truncate" style={{ color: t.text }} title={seg.label}>{seg.label} <span style={{ color: t.muted }}>({seg.pct}%)</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}

// A ranked list of answers to one question: label on top, bar underneath, share on the right.
export function RankedList({
  title, rows, answered, t, note,
}: { title: string; rows: { label: string; count: number; pct: number }[]; answered: number; t: ThemeTokens; note?: string }) {
  return (
    <div>
      <h4 className="text-sm font-semibold leading-snug" style={{ color: t.text }}>{title}</h4>
      <p className="text-[11px] mt-0.5 mb-3" style={{ color: t.muted }}>{note ?? `${answered} ${answered === 1 ? 'person' : 'people'} answered`}</p>
      {rows.length === 0 ? (
        <p className="text-xs" style={{ color: t.muted }}>No answers in this period.</p>
      ) : (
        <div className="space-y-2.5">
          {rows.map((r, i) => (
            <div key={r.label}>
              <div className="flex items-baseline justify-between gap-3 mb-1">
                <span className="text-xs font-medium" style={{ color: t.text }}>{r.label}</span>
                <span className="text-xs font-bold tabular-nums shrink-0" style={{ color: t.text }}>{r.pct < 1 ? '<1' : r.pct}% <span className="font-medium" style={{ color: t.muted }}>({r.count})</span></span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: t.track }}>
                <div className="fx-bar h-full rounded-full" style={{ ['--w' as any]: `${Math.max(2, r.pct)}%`, ['--d' as any]: `${i * 60}ms`, backgroundColor: r.label === 'Other answers' ? t.muted : (t.isDark && i % chartSeries.length === 5 ? palette.white : chartSeries[i % chartSeries.length]) }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Cohort filter chips (rendered only when cohort values exist)
export function CohortChips({ cohorts, active, hrefFor, t }: { cohorts: string[]; active: string | null; hrefFor: (c: string | null) => string; t: ThemeTokens }) {
  if (!cohorts.length) return null;
  const chip = (on: boolean) => ({ backgroundColor: on ? t.accent : t.card, color: on ? t.accentText : t.text, borderColor: on ? t.accent : t.border });
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold mr-1" style={{ color: t.muted }}>Cohort</span>
      <a href={hrefFor(null)} className="fx-pill text-xs font-semibold px-3.5 py-2 rounded-full border" style={chip(!active)}>All cohorts</a>
      {cohorts.map(c => (
        <a key={c} href={hrefFor(c)} className="fx-pill text-xs font-semibold px-3.5 py-2 rounded-full border" style={chip(active === c)}>{c}</a>
      ))}
    </div>
  );
}

// NPS split bar (promoters / passives / detractors)
export function NpsCard({ nps, t, index = 0 }: { nps: { p: number; ps: number; d: number; n: number }; t: ThemeTokens; index?: number }) {
  return (
    <div className="fx-lift fx-fade-up relative rounded-2xl border p-6 overflow-hidden" style={{ backgroundColor: t.card, borderColor: t.border, boxShadow: t.shadow, ['--d' as any]: `${index * 70}ms` }}>
      <span className="absolute left-0 top-0 h-full w-1.5" style={{ backgroundColor: palette.sky }} />
      <p className="text-xs font-semibold mb-3" style={{ color: t.muted }}>Promoters, passives, detractors</p>
      {nps.n === 0 ? (
        <p className="text-sm" style={{ color: t.muted }}>No NPS answers in this period.</p>
      ) : (
        <>
          <div className="flex flex-col gap-1 text-xs font-semibold mb-4">
            <span style={{ color: palette.green }}>Promoters (9–10): {nps.p}%</span>
            <span style={{ color: t.muted }}>Passives (7–8): {nps.ps}%</span>
            <span style={{ color: scoreColor(1, t.isDark).text }}>Detractors (0–6): {nps.d}%</span>
          </div>
          <div className="flex h-4 rounded-full overflow-hidden gap-0.5" style={{ backgroundColor: t.track }}>
            <div className="fx-bar h-full" style={{ ['--w' as any]: `${nps.p}%`, backgroundColor: palette.green }} />
            <div className="fx-bar h-full" style={{ ['--w' as any]: `${nps.ps}%`, ['--d' as any]: '120ms', backgroundColor: palette.sky }} />
            <div className="fx-bar h-full" style={{ ['--w' as any]: `${nps.d}%`, ['--d' as any]: '240ms', backgroundColor: palette.alert }} />
          </div>
        </>
      )}
    </div>
  );
}

// ── Monthly trend line chart (cross-program) ─────────────────────────────────
export interface TrendPoint { label: string; csat: number | null; nps?: number | null }

export function TrendChart({ points, showNps, t }: { points: TrendPoint[]; showNps: boolean; t: ThemeTokens }) {
  const n = points.length;
  if (n < 2) return null;
  const w = 900, h = 320, pad = { t: 28, r: 36, b: 60, l: 56 };
  const inset = 28; // keeps the first and last points off the axis
  const cw = w - pad.l - pad.r, ch = h - pad.t - pad.b;
  const nps = points.map(p => p.nps).filter((v): v is number => typeof v === 'number');
  const npsMin = showNps ? Math.min(-20, ...nps) : 0;
  const npsMax = showNps ? Math.max(100, ...nps) : 100;
  const x = (i: number) => pad.l + inset + (i / (n - 1)) * (cw - inset * 2);
  const yC = (v: number) => pad.t + ch - (v / 100) * ch;
  const yN = (v: number) => pad.t + ch - ((v - npsMin) / (npsMax - npsMin)) * ch;
  const line = (f: (p: TrendPoint) => number | null | undefined, y: (v: number) => number) =>
    points.map((p, i) => { const v = f(p); return typeof v === 'number' ? `${x(i)},${y(v)}` : null; }).filter(Boolean).join(' ');
  // When both lines have a point at the same month, the lower one gets its label
  // underneath and the higher one gets its label on top, so the numbers never overlap.
  const below = (p: TrendPoint, which: 'csat' | 'nps') => {
    if (typeof p.csat !== 'number' || typeof p.nps !== 'number' || !showNps) return false;
    const yc = yC(p.csat), yn = yN(p.nps);
    return which === 'csat' ? yc > yn : yn > yc; // larger y = lower on screen
  };
  const csatColor = palette.green;
  const npsColor = t.isDark ? palette.sky : palette.blue;
  const grid = t.isDark ? 'rgba(255,255,255,0.10)' : 'rgba(3,19,79,0.08)';
  const txt = t.muted;

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', minWidth: 600 }} role="img" aria-label="Monthly trend chart">
        {[0, 25, 50, 75, 100].map(g => (
          <g key={g}>
            <line x1={pad.l} y1={yC(g)} x2={w - pad.r} y2={yC(g)} stroke={grid} />
            <text x={pad.l - 8} y={yC(g) + 4} textAnchor="end" fontSize="10" fill={txt}>{g}%</text>
          </g>
        ))}
        <polyline points={line(p => p.csat, yC)} fill="none" stroke={csatColor} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {showNps && <polyline points={line(p => p.nps, yN)} fill="none" stroke={npsColor} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="7 4" />}
        {points.map((p, i) => typeof p.csat === 'number' && (
          <g key={`c${i}`}>
            <circle cx={x(i)} cy={yC(p.csat)} r="4.5" fill={csatColor} stroke={t.isDark ? palette.navy : palette.white} strokeWidth="2" />
            <text x={x(i)} y={yC(p.csat) + (below(p, 'csat') ? 20 : -10)} textAnchor="middle" fontSize="10" fontWeight="700" fill={csatColor}>{p.csat}%</text>
          </g>
        ))}
        {showNps && points.map((p, i) => typeof p.nps === 'number' && (
          <g key={`n${i}`}>
            <circle cx={x(i)} cy={yN(p.nps)} r="4.5" fill={npsColor} stroke={t.isDark ? palette.navy : palette.white} strokeWidth="2" />
            <text x={x(i)} y={yN(p.nps) + (below(p, 'nps') ? 20 : -10)} textAnchor="middle" fontSize="10" fontWeight="700" fill={npsColor}>{p.nps > 0 ? '+' : ''}{p.nps}</text>
          </g>
        ))}
        {points.map((p, i) => (
          <text key={`l${i}`} x={x(i)} y={h - pad.b + 22} textAnchor="middle" fontSize="10" fill={txt}>{p.label}</text>
        ))}
        <rect x={pad.l} y={h - 16} width="14" height="4" rx="2" fill={csatColor} />
        <text x={pad.l + 20} y={h - 11} fontSize="11" fill={txt}>CSAT %</text>
        {showNps && (
          <>
            <line x1={pad.l + 90} y1={h - 14} x2={pad.l + 106} y2={h - 14} stroke={npsColor} strokeWidth="3" strokeDasharray="5 3" />
            <text x={pad.l + 112} y={h - 11} fontSize="11" fill={txt}>NPS</text>
          </>
        )}
      </svg>
    </div>
  );
}
