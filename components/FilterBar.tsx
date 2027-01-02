'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/** Search and categories. On a phone it stays under the header while the list scrolls: scrolling down
 *  tucks the categories away, scrolling up brings them back. `on` is the chosen category. */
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
    bar.current!.classList.remove('tuck');
    // Chosen from far down the list: show the new one from its beginning
    const t = top.current!;
    if (t.getBoundingClientRect().top < parseFloat(getComputedStyle(t).scrollMarginTop)) t.scrollIntoView({ behavior: 'instant' });
  }, [on]);
  useEffect(() => {
    const el = bar.current!;
    let from = window.scrollY;
    const move = () => {
      // Kept inside the page, so the bounce at either end does not count as a change of direction
      const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
      const css = getComputedStyle(el), search = el.firstElementChild as HTMLElement;
      const rows = el.offsetHeight - search.offsetTop - search.offsetHeight - parseFloat(css.paddingBottom);
      const past = parseFloat(css.top) - top.current!.getBoundingClientRect().top;
      // Only once the products have moved up behind the rows, so that no empty gap is left
      if (css.position !== 'sticky' || past <= rows) { el.classList.remove('tuck'); from = y; return; }
      const tucked = el.classList.contains('tuck');
      if (tucked ? y > from : y < from) from = y;
      else if (Math.abs(y - from) > 8) { el.style.setProperty('--rows', `${rows}px`); el.classList.toggle('tuck', !tucked); from = y; }
    };
    window.addEventListener('scroll', move, { passive: true });
    return () => window.removeEventListener('scroll', move);
  }, []);
  return <><div className="bar-at" ref={top} /><div className="bar" ref={bar}>{children}</div></>;
}
