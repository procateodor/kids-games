import type { LookId } from './looks';

/** A crate's small picture on its key in the start panel: its frame and four wells. */
const SWATCH: Record<LookId, readonly [frame: string, well: string, alt: string, lip: string]> = {
  crate: ['#E08A1E', '#FBE7C8', '#FBE7C8', '#A86210'],
  cloth: ['#FF5A5A', '#FFD6D6', '#FFFFFF', '#C93434'],
  tray: ['#1CB0F6', '#D3EEFD', '#D3EEFD', '#1482B8'],
  gold: ['#FFC800', '#FFF0B8', '#FFF0B8', '#CD7900'],
};
export function Swatch({ id }: { id: LookId }) {
  const [frame, well, alt, lip] = SWATCH[id];
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      <rect x="3" y="8" width="30" height="28" rx="6.5" fill={lip} />
      <rect x="3" y="6" width="30" height="28" rx="6.5" fill={frame} />
      <rect x="6" y="9" width="11.5" height="10.5" rx="2.6" fill={well} />
      <rect x="18.5" y="9" width="11.5" height="10.5" rx="2.6" fill={alt} />
      <rect x="6" y="20.5" width="11.5" height="10.5" rx="2.6" fill={alt} />
      <rect x="18.5" y="20.5" width="11.5" height="10.5" rx="2.6" fill={well} />
      {/* a fruit of the harvest in each: an apple, a drop of dew, a gem and a berry */}
      <path d="M11.7 12.4q.2-1.7 1.7-2" fill="none" stroke="#7C4A1C" strokeWidth="1" strokeLinecap="round" />
      <path d="M11.7 12.7c4-2 5 5.3.9 5.9-.6.1-1.2.1-1.8 0-4.1-.6-3.1-7.9.9-5.9z" fill="#7BC600" />
      <path d="M24.2 10.2c1.6 2.5 3.2 3.8 3.2 5.5a3.2 3.2 0 0 1-6.4 0c0-1.7 1.6-3 3.2-5.5z" fill="#1CB0F6" />
      <path d="M9 22.8h5.4l2 2.5-4.7 4.7L7 25.3z" fill="#CE82FF" />
      <path d="M9 22.8h5.4l-2.7 7.2z" fill="#B45EF0" opacity="0.5" />
      <path d="M24.2 30c-3-1.8-4.2-4.2-3.6-5.9.8-1.8 2.5-1.5 3.6-.9 1.1-.6 2.8-.9 3.6.9.6 1.7-.6 4.1-3.6 5.9z" fill="#FF4B4B" />
      <path d="M21.8 23.2l1.5-.5.9-1.1.9 1.1 1.5.5-2.4 1.1z" fill="#58A700" />
    </svg>
  );
}
