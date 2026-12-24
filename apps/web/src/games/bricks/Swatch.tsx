import type { LookId } from './looks';

/** A paddle's small picture on its key in the start panel. */
const SWATCH: Record<LookId, readonly string[]> = {
  plank: ['#E08A1E'],
  leaf: ['#58CC02'],
  cloud: ['#8ED8FB'],
  rainbow: ['#FF4B4B', '#FF9600', '#FFC800', '#58CC02', '#1CB0F6', '#CE82FF'],
};
export function Swatch({ id }: { id: LookId }) {
  const colors = SWATCH[id];
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      <circle cx="23" cy="9.5" r="5.2" fill="#3C3C46" />
      <circle cx="23" cy="9.5" r="4.2" fill="#FFFFFF" />
      <path d="M20.4 6.2a4.2 4.2 0 0 1 5.2 0L23 9.5zM20.4 12.8a4.2 4.2 0 0 0 5.2 0L23 9.5z" fill="#FF4B4B" />
      <clipPath id={`zid-${id}`}><rect x="2" y="18" width="32" height="12" rx="6" /></clipPath>
      <g clipPath={`url(#zid-${id})`}>
        {colors.map((c, i) => <rect key={c} x={2 + (32 / colors.length) * i} y="18" width={32 / colors.length + 0.5} height="12" fill={c} />)}
        <path d="M2 23.5a6 6 0 0 0 6 4h20a6 6 0 0 0 6-4V31H2z" fill="#000000" opacity="0.2" />
      </g>
      {id === 'plank' && <><path d="M9 20.6h10" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" /><circle cx="8" cy="24" r="1.3" fill="#7A4B12" /><circle cx="28" cy="24" r="1.3" fill="#7A4B12" /></>}
      {id === 'leaf' && <path d="M6 23.3h24M13 19.8l-2 3.5 2 3.2M20 19.8l-2 3.5 2 3.2M27 19.8l-2 3.5 2 3.2" fill="none" stroke="#C6F59A" strokeWidth="1.4" strokeLinecap="round" />}
      {id === 'cloud' && <path d="M7 24a3.2 3.2 0 0 1 4-3.6 4.6 4.6 0 0 1 8-.6 4 4 0 0 1 6.6.6A3 3 0 0 1 29 24z" fill="#FFFFFF" />}
    </svg>
  );
}
