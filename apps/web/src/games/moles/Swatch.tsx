import type { LookId } from './looks';

/** A look's small picture on its key in the start panel: a mole's head and what it wears. */
export function Swatch({ id }: { id: LookId }) {
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      <ellipse cx="18" cy="31.6" rx="16" ry="5.4" fill="#9C8468" />
      <ellipse cx="18" cy="30.6" rx="16" ry="5.2" fill="#D9C2A8" />
      <path d="M7 31.5 V20 a11 11 0 0 1 22 0 V31.5 a11 2.6 0 0 1 -22 0Z" fill="#7C4A1C" />
      <ellipse cx="10.4" cy="23.6" rx="1.9" ry="1.3" fill="#FF6FB5" opacity="0.5" />
      <ellipse cx="25.6" cy="23.6" rx="1.9" ry="1.3" fill="#FF6FB5" opacity="0.5" />
      <ellipse cx="9" cy="31.3" rx="2.8" ry="1.9" fill="#FFA0D0" />
      <ellipse cx="27" cy="31.3" rx="2.8" ry="1.9" fill="#FFA0D0" />
      {id === 'plain' && <path d="M17 9.8c-.4-1.6-1.1-2.3-2-2.6M18 9.6V6.4M19 9.8c.4-1.6 1.1-2.3 2-2.6" fill="none" stroke="#5A3412" strokeWidth="1.2" strokeLinecap="round" />}
      <ellipse cx="18" cy="25" rx="5.6" ry="4" fill="#D2B193" />
      <rect x="15.8" y="25" width="4.4" height="3.8" rx="0.8" fill="#FFFFFF" />
      <ellipse cx="18" cy="23.4" rx="2.6" ry="1.9" fill="#FF6FB5" />
      {id === 'shades' ? (
        <path d="M9.5 16.5 h7.4 v4 h-7.4Z M19.1 16.5 h7.4 v4 h-7.4Z M16 17.4 h4 v1.2 h-4Z" fill="#131F24" />
      ) : (
        <><circle cx="13.4" cy="19" r="1.5" fill="#1D1A22" /><circle cx="22.6" cy="19" r="1.5" fill="#1D1A22" /></>
      )}
      {id === 'hat' && (
        <>
          <ellipse cx="18" cy="11.6" rx="13" ry="3" fill="#CDA020" />
          <path d="M11.5 11 V7.5 a3.5 3.5 0 0 1 3.5 -3.5 h6 a3.5 3.5 0 0 1 3.5 3.5 V11Z" fill="#FFD84D" />
          <ellipse cx="18" cy="10.8" rx="13" ry="3" fill="#FFD84D" />
          <rect x="11.5" y="8.4" width="13" height="2" fill="#FF4B4B" />
        </>
      )}
      {id === 'crown' && [[8.5, 13.5, '#FF6FB5'], [13, 10.6, '#FFFFFF'], [18, 9.6, '#CE82FF'], [23, 10.6, '#FFC800'], [27.5, 13.5, '#8ED8FB']].map(([x, y, c]) => (
        <g key={x}><circle cx={x} cy={y} r="2.7" fill={c as string} /><circle cx={x} cy={y} r="1" fill={c === '#FFC800' ? '#FF6FB5' : '#FFC800'} /></g>
      ))}
    </svg>
  );
}
