/**
 * A child's hand with the index finger raised, as it taps in the landing's pictures (D-101): chubby, with a thumb,
 * folded fingers and a sleeve cuff, instead of a cursor. Drawn for embedding inside an <svg>: the fingertip — the
 * point that touches — is at (0, 0) and the hand hangs below it (about 30 × 46 units). Place it with a transform and
 * animate a wrapper (transform/opacity only). `sleeve` takes a palette variable name, e.g. '--violet-500'.
 */
const v = (n: string) => `var(${n})`;

export function ChildHand({ sleeve = '--violet-500' }: { sleeve?: string }) {
  // A warm tan, distinct from the cream panels the hand taps on (and a child of another skin tone).
  const skin = v('--earth-300');
  const line = v('--earth-500');
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* thumb, tucked beside the palm */}
      <path d="M-5.5 21 C -11 18.5, -13 24, -9.5 27.5 L -5 31" fill={skin} stroke={line} strokeWidth="1.4" />
      {/* palm with the three folded fingers as knuckle bumps */}
      <path d="M-5 13 C -7 22, -7 30, -3 34 L 13 34 C 17 30, 18 24, 16.5 19 C 18 15.5, 15.5 12.5, 12.5 14 C 12.5 10.5, 8.8 9.6, 7.4 12.4 C 6.6 9.8, 4 9.8, 4.4 12 Z"
        fill={skin} stroke={line} strokeWidth="1.4" />
      <path d="M7.4 12.6 C 7.6 15, 7.6 16.5, 7.2 18 M12.5 14 C 12.8 16, 12.6 17.6, 12.1 19" fill="none" stroke={line} strokeWidth="1.1" />
      <circle cx="9.6" cy="20.5" r="2.2" fill={v('--blush')} opacity="0.35" />
      {/* the raised index finger, with its nail */}
      <path d="M-4.6 16 L -4.6 3.6 C -4.6 -1.2, 4.6 -1.2, 4.6 3.6 L 4.6 11.5" fill={skin} stroke={line} strokeWidth="1.4" />
      <path d="M-2.2 4.2 C -2.2 1.6, 2.2 1.6, 2.2 4.2 C 2.2 5.8, -2.2 5.8, -2.2 4.2 Z" fill={v('--cream-100')} opacity="0.9" />
      <path d="M-4 11 C -1.6 12, 1.6 12, 4 11" fill="none" stroke={line} strokeWidth="0.9" opacity="0.7" />
      {/* sleeve cuff */}
      <rect x="-7.5" y="32" width="24" height="12" rx="4.5" fill={v(sleeve)} />
      <path d="M-3.5 33.6 H 12.5" stroke={v('--violet-700')} strokeWidth="1.6" opacity="0.55" />
    </g>
  );
}
