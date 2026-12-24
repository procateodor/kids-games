import type { LookId } from './looks';

/** A basket's small picture on its key in the start panel: its body, its rim and its mark. */
const SWATCH: Record<LookId, { body: string; rim: string; mark: string }> = {
  wicker: { body: '#D99A45', rim: '#EDBE7C', mark: '#A8691A' },
  bucket: { body: '#1CB0F6', rim: '#B8BEC4', mark: '#8ED8FB' },
  flowers: { body: '#FFEFB8', rim: '#FF6FB5', mark: '#FF6FB5' },
  gold: { body: '#FFB800', rim: '#FFE066', mark: '#FFFFFF' },
};
export function Swatch({ id }: { id: LookId }) {
  const c = SWATCH[id];
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      <circle cx="12.5" cy="11.5" r="4.6" fill="#FF4B4B" />
      <circle cx="23.5" cy="11.5" r="4.6" fill="#1CB0F6" />
      <circle cx="18" cy="9.6" r="4.8" fill="#FF9600" />
      <path d="M18 5.4c.4-1.9 1.9-2.6 3.6-2.5-.2 1.7-1.5 2.8-3.6 2.5z" fill="#58A700" />
      <path d="M4.5 15h27l-3.2 13.4a3.4 3.4 0 0 1-3.3 2.6H11a3.4 3.4 0 0 1-3.3-2.6z" fill={c.body} />
      <path d="M7.1 26l.6 2.4A3.4 3.4 0 0 0 11 31h14a3.4 3.4 0 0 0 3.3-2.6l.6-2.4a3.4 3.4 0 0 1-3.3 2.4H10.4a3.4 3.4 0 0 1-3.3-2.4z" fill="#000000" opacity="0.2" />
      {id === 'wicker' && <path d="M7 21h22M8 25.5h20M12 21l.6 4.5M18 21v4.5M24 21l-.6 4.5" fill="none" stroke={c.mark} strokeWidth="1.4" strokeLinecap="round" />}
      {id === 'bucket' && <path d="M6.4 20.5h23.2l-.9 3.6H7.3z" fill={c.mark} />}
      {id === 'flowers' && [11.5, 18, 24.5].map((x) => <g key={x} fill={c.mark}><circle cx={x} cy="20.9" r="1.5" /><circle cx={x - 1.5} cy="22.3" r="1.5" /><circle cx={x + 1.5} cy="22.3" r="1.5" /><circle cx={x - 0.9} cy="24" r="1.5" /><circle cx={x + 0.9} cy="24" r="1.5" /><circle cx={x} cy="22.6" r="1.1" fill="#FFC800" /></g>)}
      {id === 'gold' && <path d="M18 18.6l1.4 2.8 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z" fill={c.mark} />}
      <rect x="2.5" y="13" width="31" height="5" rx="2.5" fill={c.rim} />
      <path d="M7 14.6h10" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
