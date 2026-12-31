/* eslint-disable @typescript-eslint/no-explicit-any -- survey rows are dynamic: which columns exist depends on the program and tab */
'use client';

import { useEffect, useRef } from 'react';

// Fades a block in as it scrolls into view. If the block is already on screen
// (or JavaScript is off) it is simply shown — nothing is ever hidden for good.
export default function Reveal({
  children, delay = 0, className = '',
}: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9) return; // already visible
    el.classList.add('reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { el.classList.add('is-visible'); io.disconnect(); }
      });
    }, { threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return <div ref={ref} className={className} style={{ ['--d' as any]: `${delay}ms` }}>{children}</div>;
}
