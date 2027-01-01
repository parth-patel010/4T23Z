'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/** Search and categories. On a phone it stays under the header while the list scrolls. `on` is the chosen category. */
export function FilterBar({ on, children }: { on: string; children: ReactNode }) {
  const top = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), last = useRef(on);
  useEffect(() => {
    // Bring the chosen button into view in its row
    for (const row of bar.current!.querySelectorAll<HTMLElement>('.chips')) {
      const a = row.querySelector<HTMLElement>('[aria-current],[aria-pressed=true]');
      if (a) row.scrollTo({ left: a.offsetLeft - row.offsetLeft - (row.clientWidth - a.offsetWidth) / 2, behavior: last.current === on ? 'instant' : 'smooth' });
    }
    if (last.current === on) return;
    last.current = on;
    // Chosen from far down the list: show the new one from its beginning
    const t = top.current!;
    if (t.getBoundingClientRect().top < parseFloat(getComputedStyle(t).scrollMarginTop)) t.scrollIntoView({ behavior: 'instant' });
  }, [on]);
  return <><div className="bar-at" ref={top} /><div className="bar" ref={bar}>{children}</div></>;
}
