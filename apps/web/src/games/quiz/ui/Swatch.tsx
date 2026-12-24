import type { ReactNode } from 'react';
import type { LookId } from '../looks';

/** A small picture of each look for its key in the start panel and the card of the round that opened it: the card's ground, its edge and its ink. */
const SWATCH: Record<LookId, { ground: string; edge: string; ink: string; extra?: ReactNode }> = {
  paper: { ground: '#FFFFFF', edge: '#D7DBE0', ink: '#3C4A57' },
  chalk: { ground: '#24523B', edge: '#8A5A2B', ink: '#FFFFFF' },
  sky: { ground: '#DDF4FF', edge: '#84D8FF', ink: '#1482B8', extra: <path d="M8 13.5a2.5 2.5 0 0 1 .3-5 3.3 3.3 0 0 1 6.3-.6 2.9 2.9 0 0 1-.1 5.6Z" fill="#FFFFFF" /> },
  gold: { ground: '#FFFFFF', edge: '#FFC800', ink: '#CD7900', extra: <path d="M26 6.5c.5 2.2 1.3 3 3.5 3.5-2.2.5-3 1.3-3.5 3.5-.5-2.2-1.3-3-3.5-3.5 2.2-.5 3-1.3 3.5-3.5Z" fill="#FFC800" /> },
};
export function Swatch({ id }: { id: LookId }) {
  const c = SWATCH[id];
  return (
    <svg viewBox="0 0 36 36" aria-hidden>
      <rect x="4" y="7" width="28" height="24" rx="6" fill={c.edge} />
      <rect x="4" y="5" width="28" height="23" rx="6" fill={c.ground} stroke={c.edge} strokeWidth="1.6" />
      {c.extra}
      <path d="M9 19.5h18M9 24h11" stroke={c.ink} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
