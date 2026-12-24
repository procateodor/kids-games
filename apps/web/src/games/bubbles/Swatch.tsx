import type { LookId } from './looks';

/** What Oac sits on, as a small picture on its key in the start panel. */
const SWATCH: Record<LookId, { face: string; edge: string }> = {
  pad: { face: '#388A36', edge: '#276226' },
  flower: { face: '#3FBF6E', edge: '#2B8A4C' },
  shell: { face: '#FFA8D0', edge: '#D9689F' },
  gold: { face: '#FFC800', edge: '#CD7900' },
};
export function Swatch({ id }: { id: LookId }) {
  const c = SWATCH[id];
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      {id === 'shell' ? (
        <>
          <path d="M3 32a15 10 0 0 1 30 0l-10 3.4h-10z" fill={c.edge} />
          <path d="M3 30a15 10 0 0 1 30 0l-10 3.4h-10z" fill={c.face} />
          <path d="M18 33V21M14.6 33 9.4 22.6M21.4 33l5.2-10.4M12.6 32.6 5 27M23.4 32.6 31 27" fill="none" stroke="#FFD3E8" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="18" cy="32" rx="16" ry="5.6" fill={c.edge} />
          <path d="M18 30 30.5 26.5A16 5.6 0 1 1 25 25z" fill={c.face} />
        </>
      )}
      {/* Oac on it, as he sits in the pond */}
      <ellipse cx="13.2" cy="30.2" rx="3.2" ry="1.4" fill="#58A700" />
      <ellipse cx="22.8" cy="30.2" rx="3.2" ry="1.4" fill="#58A700" />
      <rect x="10" y="16.8" width="16" height="13.6" rx="6.4" fill="#79D634" />
      <ellipse cx="18" cy="26.6" rx="4.6" ry="2.9" fill="#D7F5B4" />
      <circle cx="14.2" cy="16.2" r="3.3" fill="#79D634" />
      <circle cx="21.8" cy="16.2" r="3.3" fill="#79D634" />
      <circle cx="14.2" cy="16" r="2.3" fill="#FFFFFF" />
      <circle cx="21.8" cy="16" r="2.3" fill="#FFFFFF" />
      <circle cx="14.4" cy="15.7" r="1.2" fill="#1D1A22" />
      <circle cx="21.6" cy="15.7" r="1.2" fill="#1D1A22" />
      <path d="M15.2 21.4q2.8 2 5.6 0" fill="none" stroke="#1D1A22" strokeWidth="1" strokeLinecap="round" />
      {id === 'flower' && (
        <>
          {[-50, -25, 0, 25, 50].map((a) => <ellipse key={a} cx="6.6" cy="27.2" rx="1.7" ry="3.6" fill="#FF86D0" transform={`rotate(${a} 6.6 31)`} />)}
          <circle cx="6.6" cy="29.6" r="1.5" fill="#FFC800" />
        </>
      )}
      {id === 'gold' && <path d="M6.5 23.4l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1zM30 27l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z" fill="#FFFFFF" />}
    </svg>
  );
}
