'use client';

import { useEffect, useState } from 'react';

type Payload = { program: string; activeTab: string; startDate: string; endDate: string; activeEvent: string; reportPeriod: string };
type Colors = { accent: string; accentText: string; text: string; muted: string; border: string; card: string; track: string };

const REFRESH_AFTER_SECONDS = 90;

// The "Summarize" button. It disables itself the moment it is clicked (so nobody
// can start the same job twice), says "please wait…", then shows a spinner.
// The form POST redirects straight back to this page, which then shows the
// countdown panel. If the request is still pending after 90 seconds
// (a sleeping server can be slow to wake up) the page reloads itself.
export function SummarizeButton({ payload, label, c }: { payload: Payload; label: string; c: Colors }) {
  const [phase, setPhase] = useState<'idle' | 'wait' | 'spin'>('idle');

  useEffect(() => {
    if (phase === 'idle') return;
    const toSpinner = setTimeout(() => setPhase('spin'), 1200);
    const reload = setTimeout(() => window.location.reload(), REFRESH_AFTER_SECONDS * 1000);
    return () => { clearTimeout(toSpinner); clearTimeout(reload); };
  }, [phase]);

  return (
    <form
      action="/api/trigger-summary"
      method="POST"
      onSubmit={e => {
        if (phase !== 'idle') { e.preventDefault(); return; }
        setPhase('wait'); // state change only; the browser carries on with the normal form POST
      }}
    >
      <input type="hidden" name="program" value={payload.program} />
      <input type="hidden" name="activeTab" value={payload.activeTab} />
      <input type="hidden" name="startDate" value={payload.startDate} />
      <input type="hidden" name="endDate" value={payload.endDate} />
      <input type="hidden" name="activeEvent" value={payload.activeEvent} />
      <input type="hidden" name="reportPeriod" value={payload.reportPeriod} />
      <button
        type="submit"
        disabled={phase !== 'idle'}
        aria-busy={phase !== 'idle'}
        className="fx-pill px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-3 disabled:cursor-not-allowed disabled:opacity-90"
        style={{ backgroundColor: c.accent, color: c.accentText }}
      >
        {phase === 'idle' && label}
        {phase === 'wait' && 'please wait...'}
        {phase === 'spin' && (
          <>
            <span className="fx-spin inline-block h-4 w-4 rounded-full" style={{ border: `2px solid ${c.accentText}33`, borderTopColor: c.accentText }} />
            <span>Starting the AI…</span>
          </>
        )}
      </button>
    </form>
  );
}

// Shown while the AI is working. Counts down from 90 and then refreshes the page
// by itself. `elapsedSeconds` is how long the job has already been running
// (worked out on the server so a visitor's clock doesn't matter).
export function BusyPanel({ elapsedSeconds, c }: { elapsedSeconds: number; c: Colors }) {
  const start = Math.max(10, Math.min(REFRESH_AFTER_SECONDS, REFRESH_AFTER_SECONDS - Math.floor(elapsedSeconds)));
  const [left, setLeft] = useState(start);

  useEffect(() => {
    const id = setInterval(() => setLeft(s => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (left === 0) window.location.reload();
  }, [left]);

  return (
    <>
      <div className="fx-spin h-12 w-12 rounded-full" style={{ border: `4px solid ${c.track}`, borderTopColor: c.accent }} />
      <div role="status" aria-live="polite">
        <p className="text-sm font-bold mb-1" style={{ color: c.text }}>AI is reading learner responses…</p>
        <p className="text-xs" style={{ color: c.muted }}>This usually takes 30–60 seconds.</p>
        <p className="text-xs mt-2 font-semibold tabular-nums" style={{ color: c.text }}>
          Page will automatically refresh in {left} {left === 1 ? 'second' : 'seconds'}
        </p>
      </div>
      <a href="" onClick={e => { e.preventDefault(); window.location.reload(); }} className="fx-pill px-5 py-2.5 rounded-xl text-xs font-semibold border" style={{ color: c.text, borderColor: c.border, backgroundColor: c.card }}>
        Refresh now
      </a>
    </>
  );
}
