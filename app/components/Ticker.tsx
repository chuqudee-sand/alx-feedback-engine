import type { Headlines } from '../../lib/dashboard/data';
import { palette } from '../../lib/dashboard/theme';

// "Learner voices" news ticker. It lives in the hero banner on every page.
// Pure server component: the scrolling is CSS, and clicking the strip opens the full list
// (native <details>), so there is no client JavaScript to load. Hover pauses it.

const READ_CHARS_PER_SECOND = 11; // slow enough to read comfortably

function weekLabel(iso: string | null) {
  if (!iso) return '';
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export default function Ticker({ data }: { data: Headlines }) {
  const has = data.items.length > 0;
  const totalChars = data.items.reduce((a, i) => a + i.headline.length + i.program.length + 6, 0);
  const duration = Math.max(45, Math.round(totalChars / READ_CHARS_PER_SECOND));

  const strip = (dup: boolean) => (
    <ul className={`flex items-center shrink-0 ${dup ? 'fx-ticker-dup' : ''}`} aria-hidden={dup || undefined}>
      {data.items.map((h, i) => (
        <li key={`${dup ? 'd' : 'a'}${i}`} className="flex items-center gap-3 pr-10 text-[13px] sm:text-sm whitespace-nowrap">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(195,233,121,0.18)', color: palette.lime }}>{h.program}</span>
          <span style={{ color: palette.white }}>{h.headline}</span>
          <span aria-hidden style={{ color: palette.yellow }}>◆</span>
        </li>
      ))}
    </ul>
  );

  return (
    <details className="fx-ticker group relative" style={{ borderTop: '1px solid rgba(255,255,255,0.14)', backgroundColor: 'rgba(3,19,79,0.55)' }}>
      <summary className="flex items-stretch cursor-pointer select-none" aria-label="Learner feedback headlines. Press to see all headlines.">
        <span className="flex items-center gap-2 px-4 sm:px-6 py-3 text-[11px] font-extrabold tracking-[0.16em] uppercase shrink-0" style={{ backgroundColor: palette.lime, color: palette.navy }}>
          <span className="fx-dot inline-block h-2 w-2 rounded-full" style={{ backgroundColor: palette.navy }} aria-hidden />
          Learner voices
        </span>
        <span className="fx-ticker-fade flex-1 min-w-0 overflow-hidden flex items-center py-3 pl-4">
          {has ? (
            <span className="fx-ticker-track" style={{ ['--dur' as string]: `${duration}s` } as React.CSSProperties}>
              {strip(false)}
              {strip(true)}
            </span>
          ) : (
            <span className="text-[13px] sm:text-sm" style={{ color: 'rgba(197,229,255,0.8)' }}>
              This week&apos;s learner headlines appear here once the weekly summary has run.
            </span>
          )}
        </span>
        <span className="flex items-center px-4 text-[11px] font-semibold shrink-0 transition-transform group-open:rotate-180" style={{ color: palette.sky }} aria-hidden>▼</span>
      </summary>

      <div className="px-4 sm:px-6 py-5 border-t" style={{ borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(3,19,79,0.7)' }}>
        {has ? (
          <>
            <ul className="grid gap-3 md:grid-cols-2">
              {data.items.map((h, i) => (
                <li key={i} className="text-sm leading-snug" style={{ color: palette.white }}>
                  <span className="block text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: palette.lime }}>{h.program}</span>
                  {h.headline}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[11px]" style={{ color: 'rgba(197,229,255,0.75)' }}>
              Written by AI from a small random sample of {data.answersRead} recent written answers across {data.programs} {data.programs === 1 ? 'program' : 'programs'}
              {data.weekStart ? ` · week of ${weekLabel(data.weekStart)}` : ''}. A quick pulse, not a full analysis. Use “Summarize feedback” on each page for the detail.
            </p>
          </>
        ) : (
          <p className="text-sm" style={{ color: 'rgba(197,229,255,0.85)' }}>
            Nothing to show yet. Each week the AI reads a few recent written answers from every program and writes two short headlines that scroll here. The first set appears after the first weekly run.
          </p>
        )}
      </div>
    </details>
  );
}
