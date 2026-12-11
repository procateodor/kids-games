/** Țup, the bunny (doc 03 §7.3): box 140 × 180, feet at the bottom centre, facing right.
 *  Layers for animation (doc 08 §4): shadow (sibling, does not squash) · flip · rig · head-group, ears, eyes, mouth. */
export type TupMouth = 'smile' | 'oh' | 'flat' | 'open';
const SHADOW = 'rgba(36,31,71,0.18)';

export function TupArt({ mouth = 'smile' }: { mouth?: TupMouth }) {
  return (
    <>
      <ellipse data-part="tail" cx="108" cy="140" rx="12" ry="12" fill="var(--white)" />
      <g data-part="body">
        <ellipse cx="72" cy="131" rx="40" ry="42" fill="var(--fur-300)" />
        <ellipse cx="68" cy="126" rx="38" ry="40" fill="var(--fur-100)" />
        <ellipse data-part="belly" cx="70" cy="136" rx="24" ry="26" fill="var(--white)" />
      </g>
      <g data-part="foot-left"><ellipse cx="49" cy="167" rx="18" ry="10" fill="var(--fur-300)" /><ellipse cx="47" cy="165" rx="17" ry="9" fill="var(--fur-100)" /></g>
      <g data-part="foot-right"><ellipse cx="93" cy="167" rx="18" ry="10" fill="var(--fur-300)" /><ellipse cx="91" cy="165" rx="17" ry="9" fill="var(--fur-100)" /></g>
      <g data-part="head-group" style={{ transformOrigin: '70px 108px' }}>
        <g data-part="ear-left" style={{ transformOrigin: '50px 40px' }} transform="rotate(-10 50 40)">
          <rect x="39" y="-24" width="22" height="64" rx="11" fill="var(--fur-100)" />
          <rect x="45" y="-14" width="10" height="44" rx="5" fill="var(--ear-pink)" />
        </g>
        <g data-part="ear-right" style={{ transformOrigin: '90px 40px' }} transform="rotate(12 90 40)">
          <rect x="79" y="-24" width="22" height="64" rx="11" fill="var(--fur-100)" />
          <rect x="85" y="-14" width="10" height="44" rx="5" fill="var(--ear-pink)" />
        </g>
        <ellipse cx="73" cy="75" rx="46" ry="40" fill="var(--fur-300)" />
        <ellipse data-part="head" cx="69" cy="71" rx="44" ry="38" fill="var(--fur-100)" />
        <g data-part="eye-left" style={{ transformOrigin: '54px 70px' }}>
          <ellipse cx="54" cy="70" rx="7" ry="9" fill="var(--ink-900)" /><circle cx="51.5" cy="66.5" r="2.5" fill="var(--white)" />
        </g>
        <g data-part="eye-right" style={{ transformOrigin: '86px 70px' }}>
          <ellipse cx="86" cy="70" rx="7" ry="9" fill="var(--ink-900)" /><circle cx="83.5" cy="66.5" r="2.5" fill="var(--white)" />
        </g>
        <path data-part="nose" d="M65 82 h10 l-5 7 z" fill="var(--ear-pink)" stroke="var(--ear-pink)" strokeWidth="3" strokeLinejoin="round" />
        <g data-part="mouth" fill="none" stroke="var(--ink-900)" strokeWidth="3" strokeLinecap="round" data-mouth={mouth}>
          <path data-shape="smile" d="M64 92 q3 4 6 0 q3 4 6 0" />
          <ellipse data-shape="oh" cx="70" cy="95" rx="4" ry="5" fill="var(--ink-900)" />
          <path data-shape="flat" d="M65 94 h10" />
          <ellipse data-shape="open" cx="70" cy="95" rx="6" ry="6" fill="var(--ink-900)" />
        </g>
        <text data-part="question" x="112" y="22" textAnchor="middle" fill="var(--retry-ink)" style={{ font: '800 44px/1 var(--font-display)' }}>?</text>
        <ellipse data-part="cheek-left" cx="40" cy="88" rx="8" ry="5" fill="var(--blush)" opacity="0.6" />
        <ellipse data-part="cheek-right" cx="100" cy="88" rx="8" ry="5" fill="var(--blush)" opacity="0.6" />
      </g>
    </>
  );
}

export const TUP_BOX = { width: 140, height: 180 } as const;
export const TUP_SHADOW = { cx: 70, cy: 172, rx: 44, ry: 8, fill: SHADOW } as const;
