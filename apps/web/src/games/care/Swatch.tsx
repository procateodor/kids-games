import type { ReactNode } from 'react';
import type { LookId } from './looks';

/** A wash place's small picture on its key in the start panel: its wall, its floor and its tub. */
const SWATCH: Record<LookId, { wall: string; floor: string; tub: string; rim: string; extra: ReactNode }> = {
  wood: { wall: '#FFE9C7', floor: '#D9A066', tub: '#B9722D', rim: '#8A4F17', extra: <path d="M13 19v8M18 19v8M23 19v8" stroke="#8A4F17" strokeWidth="1.2" /> },
  tiles: { wall: '#D6F1FF', floor: '#8ED8FB', tub: '#FFFFFF', rim: '#1CB0F6', extra: <path d="M3 9h30M3 15h30M12 3v14M24 3v14" stroke="#8ED8FB" strokeWidth="1" /> },
  pond: { wall: '#C9F2C7', floor: '#58CC02', tub: '#6FD3F7', rim: '#1CB0F6', extra: <><circle cx="12" cy="23" r="2.6" fill="#58CC02" /><circle cx="24" cy="24.5" r="2" fill="#FF86D0" /></> },
  gold: { wall: '#2B2D6E', floor: '#4B4FA8', tub: '#FFC800', rim: '#CD7900', extra: <><circle cx="9" cy="8" r="1.2" fill="#FFE98A" /><circle cx="27" cy="6" r="1.5" fill="#FFE98A" /><circle cx="19" cy="11" r="1" fill="#FFE98A" /></> },
};
export function Swatch({ id }: { id: LookId }) {
  const c = SWATCH[id];
  return (
    <svg viewBox="0 0 36 36" aria-hidden>
      <clipPath id={`baia-${id}`}><rect x="3" y="3" width="30" height="30" rx="8" /></clipPath>
      <g clipPath={`url(#baia-${id})`}>
        <rect x="3" y="3" width="30" height="30" fill={c.wall} />
        <rect x="3" y="26" width="30" height="7" fill={c.floor} />
        {id === 'pond'
          ? <ellipse cx="18" cy="24" rx="12" ry="6" fill={c.tub} stroke={c.rim} strokeWidth="1.6" />
          : <><path d="M8 18h20l-2 11H10z" fill={c.tub} stroke={c.rim} strokeWidth="1.6" strokeLinejoin="round" /><rect x="6.5" y="16.5" width="23" height="3.4" rx="1.7" fill={c.rim} /></>}
        {c.extra}
      </g>
    </svg>
  );
}
