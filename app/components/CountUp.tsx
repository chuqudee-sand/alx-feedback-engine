'use client';

import { useEffect, useState } from 'react';

// A number that counts up from zero when it first appears.
// People who prefer reduced motion (and the server render) just see the final value.
export default function CountUp({
  value, decimals = 0, suffix = '', prefix = '', duration = 900,
}: { value: number; decimals?: number; suffix?: string; prefix?: string; duration?: number }) {
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setShown(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{prefix}{(shown ?? value).toFixed(decimals)}{suffix}</>;
}
