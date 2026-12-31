/* eslint-disable @typescript-eslint/no-explicit-any -- survey rows are dynamic: which columns exist depends on the program and tab */
'use client';

import { useMemo, useState } from 'react';
import { scoreColor, type ThemeTokens } from '../../lib/dashboard/theme';
import { scaleLabel, type CategoryView, type PillarStat } from '../../lib/dashboard/pillars';

// The "Pillar metrics" section, split into category tabs so each team can go
// straight to the part they own (Support, Skills, Communication …).
// Questions nobody answered in the chosen period say "No responses" — they are
// never drawn as a score of 0.
export default function PillarExplorer({
  categories, t, title = 'Pillar metrics', note = 'average score out of 5',
}: { categories: CategoryView[]; t: ThemeTokens; title?: string; note?: string }) {
  const single = categories.length === 1;
  const [active, setActive] = useState<string>(single ? categories[0].id : 'overview');
  const [lowFirst, setLowFirst] = useState(false);
  const current = categories.find(c => c.id === active);

  const hasAnyData = categories.some(c => c.answered > 0);

  return (
    <section className="rounded-3xl border overflow-hidden" style={{ backgroundColor: t.card, borderColor: t.border, boxShadow: t.shadow }}>
      <div className="px-6 sm:px-8 pt-7 pb-0">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h3 className="text-xl font-bold tracking-tight" style={{ color: t.text }}>{title}</h3>
            <p className="text-xs mt-1" style={{ color: t.muted }}>{note}</p>
          </div>
          {current && current.answered > 0 && (
            <button
              onClick={() => setLowFirst(v => !v)}
              className="fx-pill text-xs font-semibold px-3 py-1.5 rounded-full border"
              style={{ borderColor: t.border, color: lowFirst ? t.accentText : t.text, backgroundColor: lowFirst ? t.accent : 'transparent' }}
              aria-pressed={lowFirst}
            >
              Lowest scores first
            </button>
          )}
        </div>

        {/* Category tabs (hidden when there is only one category) */}
        {!single && <div role="tablist" aria-label="Pillar categories" className="flex gap-1 overflow-x-auto -mx-2 px-2 pb-0">
          {[{ id: 'overview', label: 'Overview', avg: null as number | null, answered: 1 }, ...categories].map(c => {
            const isActive = active === c.id;
            const noData = c.id !== 'overview' && c.answered === 0;
            return (
              <button
                key={c.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActive(c.id)}
                className="fx-pill relative whitespace-nowrap px-4 py-3 text-sm font-semibold flex items-center gap-2 rounded-t-xl"
                style={{
                  color: isActive ? t.text : t.muted,
                  opacity: noData ? 0.55 : 1,
                  backgroundColor: isActive ? t.soft : 'transparent',
                }}
              >
                {c.label}
                {c.id !== 'overview' && (
                  <span
                    className="text-[11px] font-bold px-1.5 py-0.5 rounded-md"
                    style={{ backgroundColor: t.soft, color: c.avg != null ? scoreColor(c.avg, t.isDark).text : t.muted }}
                  >
                    {c.avg != null ? c.avg.toFixed(1) : '—'}
                  </span>
                )}
                <span
                  className="absolute left-3 right-3 bottom-0 h-[3px] rounded-full transition-all duration-300"
                  style={{ backgroundColor: t.accent, opacity: isActive ? 1 : 0, transform: `scaleX(${isActive ? 1 : 0.3})` }}
                />
              </button>
            );
          })}
        </div>}
      </div>
      <div className="h-px" style={{ backgroundColor: t.border }} />

      <div className="px-6 sm:px-8 py-8" key={active}>
        {!hasAnyData ? (
          <EmptyState t={t} text="No survey responses in this period yet, so there are no scores to show." />
        ) : active === 'overview' ? (
          <Overview categories={categories} t={t} onOpen={setActive} />
        ) : current ? (
          <Detail cat={current} t={t} lowFirst={lowFirst} />
        ) : null}
      </div>
    </section>
  );
}

function EmptyState({ t, text }: { t: ThemeTokens; text: string }) {
  return (
    <div className="fx-fade-in text-center py-10 text-sm" style={{ color: t.muted }}>{text}</div>
  );
}

function Overview({ categories, t, onOpen }: { categories: CategoryView[]; t: ThemeTokens; onOpen: (id: string) => void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {categories.map((c, i) => {
        const answered = c.stats.filter(s => s.avg != null);
        const weakest = answered.length > 1 ? [...answered].sort((a, b) => (a.avg as number) - (b.avg as number))[0] : null;
        const col = scoreColor(c.avg, t.isDark);
        return (
          <button
            key={c.id}
            onClick={() => onOpen(c.id)}
            className="fx-lift fx-fade-up text-left rounded-2xl border p-5 flex flex-col gap-3"
            style={{ ['--d' as any]: `${i * 60}ms`, backgroundColor: t.soft, borderColor: t.border, opacity: c.avg == null ? 0.7 : 1 }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold" style={{ color: t.text }}>{c.label}</p>
                <p className="text-xs mt-1 leading-snug" style={{ color: t.muted }}>{c.blurb}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-2xl font-extrabold leading-none" style={{ color: c.avg != null ? col.text : t.muted }}>
                  {c.avg != null ? c.avg.toFixed(1) : '—'}
                </p>
                <p className="text-[10px] mt-1" style={{ color: t.muted }}>{c.avg != null ? 'out of 5' : 'No data'}</p>
              </div>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: t.track }}>
              {c.avg != null && (
                <div className="fx-bar h-full rounded-full" style={{ ['--w' as any]: `${(c.avg / 5) * 100}%`, ['--d' as any]: `${200 + i * 60}ms`, backgroundColor: col.bar }} />
              )}
            </div>
            <p className="text-[11px]" style={{ color: t.muted }}>
              {c.answered} of {c.total} questions answered
              {weakest && <> · lowest: <strong style={{ color: t.text }}>{weakest.label}</strong> ({(weakest.avg as number).toFixed(1)})</>}
            </p>
          </button>
        );
      })}
    </div>
  );
}

function Detail({ cat, t, lowFirst }: { cat: CategoryView; t: ThemeTokens; lowFirst: boolean }) {
  const answered = useMemo(() => {
    const list = cat.stats.filter(s => s.avg != null);
    return lowFirst ? [...list].sort((a, b) => (a.avg as number) - (b.avg as number)) : list;
  }, [cat, lowFirst]);
  const missing = cat.stats.filter(s => s.avg == null);

  return (
    <div>
      <p className="fx-fade-in text-sm mb-6" style={{ color: t.muted }}>{cat.blurb}</p>
      {answered.length === 0 ? (
        <EmptyState t={t} text="Nobody answered the questions in this category in the selected period." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-5">
          {answered.map((s, i) => <PillarRow key={s.col} s={s} t={t} index={i} />)}
        </div>
      )}

      {missing.length > 0 && answered.length > 0 && (
        <div className="mt-8 pt-6 border-t" style={{ borderColor: t.border }}>
          <p className="text-xs font-semibold mb-3" style={{ color: t.muted }}>
            No responses in this period ({missing.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {missing.map(s => (
              <span key={s.col} className="text-[11px] px-3 py-1.5 rounded-full border" style={{ borderColor: t.border, color: t.muted, backgroundColor: t.soft }}>
                {s.label}
              </span>
            ))}
          </div>
          <p className="text-[11px] mt-3" style={{ color: t.muted }}>
            These questions were not asked of this group, or nobody has answered them yet — so no score is shown instead of a misleading 0.
          </p>
        </div>
      )}
    </div>
  );
}

function PillarRow({ s, t, index }: { s: PillarStat; t: ThemeTokens; index: number }) {
  const avg = s.avg as number;
  const col = scoreColor(avg, t.isDark);
  return (
    <div className="fx-fade-up" style={{ ['--d' as any]: `${Math.min(index, 10) * 50}ms` }}>
      <div className="flex items-end justify-between gap-3 mb-2">
        <span className="text-sm font-semibold leading-tight" style={{ color: t.text }}>{s.label}</span>
        <span className="flex items-baseline gap-2 shrink-0">
          <span className="text-[11px] font-semibold" style={{ color: col.text }}>{scaleLabel(avg, s.type)}</span>
          <span className="text-base font-extrabold" style={{ color: t.text }}>{avg.toFixed(1)}<span className="text-xs font-semibold" style={{ color: t.muted }}> / 5</span></span>
        </span>
      </div>
      <div className="h-3 rounded-full overflow-hidden" style={{ backgroundColor: t.track }}>
        <div className="fx-bar h-full rounded-full" style={{ ['--w' as any]: `${(avg / 5) * 100}%`, ['--d' as any]: `${120 + Math.min(index, 10) * 50}ms`, backgroundColor: col.bar }} />
      </div>
      <p className="text-[11px] mt-1.5" style={{ color: t.muted }}>
        {s.topBox}% rated 4–5 · {s.n} {s.n === 1 ? 'response' : 'responses'}{s.n < 10 ? ' · small sample' : ''}
      </p>
    </div>
  );
}
