import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@poiana/ui';
import type { Place } from '../../kit/place';

/**
 * The backs of the cards: one for each chapter, and the same on every card of a board, so a back never tells what is
 * under it. A flower for the friends, a butterfly for the big meadow, a moon for the evening. Each has its own colour
 * as well as its own drawing; none is gold or blue, the colours of the frames that lie round a card.
 */
const FACE: Readonly<Record<Place, string>> = {
  1: 'bg-brand-500 shadow-[0_5px_0_var(--color-brand-700)]',
  2: 'bg-pink-500 shadow-[0_5px_0_var(--color-pink-600)]',
  3: 'bg-purple-500 shadow-[0_5px_0_var(--color-purple-600)]',
};
/** The party table's back (D-254): a colour and a drawing of its own. */
const PARTY_FACE = 'bg-orange-500 shadow-[0_5px_0_var(--color-orange-700)]';
export const backOf = (place: Place, party = false): string => (party ? PARTY_FACE : FACE[place]);

/** Small leaves in the four corners, inside the card's inner line. */
const CORNERS = [0, 90, 180, 270] as const;

const DRAWING: Readonly<Record<Place, ReactNode>> = {
  1: (
    <>
      <path d="M50 56C50 70 47 78 41 84M50 68c7-1 12 2 14 8-8 2-13-1-14-8Z" fill="var(--color-brand-700)" stroke="var(--color-brand-700)" strokeWidth="3" strokeLinecap="round" fillOpacity="1" />
      <g fill="#fff">
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="50" cy="31" rx="9.500" ry="12" transform={`rotate(${a} 50 45)`} />)}
      </g>
      <circle cx="50" cy="45" r="8.500" fill="var(--color-gold-500)" />
    </>
  ),
  2: (
    <>
      <path d="M48 47C42 24 18 20 18 38c0 13 14 18 30 13ZM52 47c6-23 30-27 30-9 0 13-14 18-30 13Z" fill="#fff" />
      <path d="M48 53C33 50 24 59 29 70c5 10 17 5 19-12ZM52 53c15-3 24 6 19 17-5 10-17 5-19-12Z" fill="var(--color-gold-500)" />
      <circle cx="30" cy="37" r="5" fill="var(--color-pink-500)" /><circle cx="70" cy="37" r="5" fill="var(--color-pink-500)" />
      <path d="M50 42v30" stroke="#5b3a63" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M50 42c-1-8-5-12-10-13M50 42c1-8 5-12 10-13" stroke="#5b3a63" strokeWidth="2.500" strokeLinecap="round" fill="none" />
    </>
  ),
  3: (
    <>
      <path d="M58 24a27 27 0 1 0 19 39A23 23 0 0 1 58 24Z" fill="#fff" />
      <path d="M69 26c1.300 6 3.300 8 9 9.300-5.700 1.300-7.700 3.300-9 9.300-1.300-6-3.300-8-9-9.300 5.700-1.300 7.700-3.300 9-9.300Z" fill="var(--color-gold-500)" />
      <path d="M38 52q4 4 8 0M52 58q4 4 8 0" stroke="var(--color-purple-600)" strokeWidth="3" strokeLinecap="round" fill="none" />
    </>
  ),
};

/** Two balloons and a star between them. */
const PARTY_DRAWING = (
  <>
    <path d="M35 57c2 10 8 14 14 26M66 51c-2 12-10 18-16 32" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" fill="none" />
    <ellipse cx="34" cy="39" rx="15" ry="18" fill="#fff" /><path d="M34 56l-4 5h8Z" fill="#fff" />
    <ellipse cx="66" cy="33" rx="15" ry="18" fill="var(--color-pink-500)" /><path d="M66 50l-4 5h8Z" fill="var(--color-pink-500)" />
    <path d="M28 30q3-6 8-6M60 24q3-6 8-6" stroke="var(--color-orange-500)" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.5" />
    <path d="M50 58l3 6.500 7 .8-5.200 4.700 1.500 7-6.300-3.600-6.300 3.600 1.500-7-5.200-4.700 7-.8Z" fill="var(--color-gold-500)" />
  </>
);

/** The lantern on a pair's cards: a small light with a handle. */
export function Lantern({ size, lively }: { size: number; lively: boolean }) {
  return (
    <svg viewBox="0 0 40 46" width={size} height={size * 1.15} aria-hidden focusable="false" data-lantern className={lively ? 'motion-safe:animate-pulse' : undefined}>
      <path d="M12 12a8 8 0 0 1 16 0" stroke="var(--color-orange-700)" strokeWidth="3" fill="none" />
      <rect x="9" y="11" width="22" height="6" rx="3" fill="var(--color-orange-700)" />
      <rect x="7" y="16" width="26" height="22" rx="7" fill="var(--color-gold-500)" stroke="var(--color-orange-700)" strokeWidth="3" />
      <path d="M20 21c4 5 5 7 5 9.500a5 5 0 0 1-10 0C15 28 16 26 20 21Z" fill="#fff" />
      <rect x="10" y="37" width="20" height="6" rx="3" fill="var(--color-orange-700)" />
    </svg>
  );
}

export function Back({ place, party = false }: { place: Place; party?: boolean }) {
  return (
    <>
      <span aria-hidden className="absolute inset-[7%] rounded-[14%] border-2 border-white/45" />
      <svg viewBox="0 0 100 100" aria-hidden focusable="false" data-back={party ? 'party' : place} className="relative w-[84%]">{party ? PARTY_DRAWING : DRAWING[place]}</svg>
      <svg viewBox="0 0 100 100" aria-hidden focusable="false" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <g fill="#fff" fillOpacity="0.45">
          {CORNERS.map((a) => <circle key={a} cx="17" cy="15" r="3" transform={`rotate(${a} 50 50)`} />)}
        </g>
      </svg>
    </>
  );
}

/** Sparks that fly out from under a card whose pair is found, once: they never lie over a picture, and are gone in half a second. */
export function Sparks({ fire, still, size }: { fire: number; still: boolean; size: number }) {
  const root = useRef<HTMLSpanElement>(null);
  const seen = useRef(fire);
  useEffect(() => {
    if (fire === seen.current) return;
    seen.current = fire;
    if (still || !root.current) return;
    [...root.current.children].forEach((el, i) => {
      if (typeof el.animate !== 'function') return;
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const at = (k: number, scale: number) => `translate(calc(-50% + ${Math.round(Math.cos(a) * size * k)}px), calc(-50% + ${Math.round(Math.sin(a) * size * k)}px)) scale(${scale})`;
      el.animate([{ transform: at(0.3, 0.4), opacity: 1 }, { transform: at(0.72, 1), opacity: 1, offset: 0.6 }, { transform: at(0.84, 0.2), opacity: 0 }],
        { duration: 640, delay: 260, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
    });
  }, [fire, still, size]);
  return (
    <span ref={root} aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 8 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={cn('absolute top-1/2 left-1/2 opacity-0', i % 2 ? 'size-3 text-pink-500' : 'size-4 text-gold-500')}>
          <path d="M12 1.5c1.6 6.6 3.9 8.9 10.5 10.5-6.6 1.6-8.9 3.9-10.5 10.5C10.4 15.9 8.1 13.6 1.5 12 8.1 10.4 10.4 8.1 12 1.500Z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}
