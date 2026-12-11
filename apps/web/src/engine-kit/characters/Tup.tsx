import { useId } from 'react';

/** Țup, the bunny (doc 03 §7.3): box 140 × 180, feet at the bottom centre, facing right.
 *  Layers for animation (doc 08 §4): shadow (sibling, does not squash) · flip · rig · head-group, ears, eyes, mouth.
 *  Soft-3D shading (D-098): gradients lit from the top left, an ambient shadow under the head, glossy eyes.
 *  Every data-part keeps its name, pivot and position, so the poses and engine animations are unchanged. */
export type TupMouth = 'smile' | 'oh' | 'flat' | 'open';
const SHADOW = 'rgba(36,31,71,0.18)';
const v = (n: string) => `var(${n})`;

export function TupArt({ mouth = 'smile' }: { mouth?: TupMouth }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = (n: string) => `url(#${n}${u})`;
  return (
    <>
      <defs>
        <radialGradient id={`fur${u}`} cx="0.38" cy="0.3" r="0.75">
          <stop offset="0" stopColor={v('--white')} /><stop offset="0.55" stopColor={v('--fur-100')} /><stop offset="1" stopColor={v('--fur-300')} />
        </radialGradient>
        <radialGradient id={`belly${u}`} cx="0.45" cy="0.35" r="0.7">
          <stop offset="0" stopColor={v('--white')} /><stop offset="1" stopColor={v('--fur-100')} />
        </radialGradient>
        <linearGradient id={`ear${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={v('--white')} /><stop offset="1" stopColor={v('--fur-300')} />
        </linearGradient>
        <linearGradient id={`inner${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={v('--ear-pink')} /><stop offset="1" stopColor={v('--blush')} />
        </linearGradient>
        <linearGradient id={`eye${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={v('--ink-900')} /><stop offset="0.65" stopColor={v('--night-700')} /><stop offset="1" stopColor={v('--violet-700')} />
        </linearGradient>
        <radialGradient id={`cheek${u}`}><stop offset="0" stopColor={v('--blush')} stopOpacity="0.85" /><stop offset="1" stopColor={v('--blush')} stopOpacity="0" /></radialGradient>
        <radialGradient id={`ao${u}`}><stop offset="0" stopColor={v('--fur-300')} stopOpacity="0.9" /><stop offset="1" stopColor={v('--fur-300')} stopOpacity="0" /></radialGradient>
      </defs>

      <g data-part="tail">
        <circle cx="108" cy="140" r="13" fill={g('fur')} />
        <circle cx="116" cy="132" r="7" fill={g('fur')} /><circle cx="114" cy="146" r="6" fill={g('fur')} />
        <circle cx="104" cy="135" r="6" fill={v('--white')} opacity="0.8" />
      </g>
      <g data-part="body">
        <ellipse cx="70" cy="129" rx="40" ry="42" fill={g('fur')} />
        <path d="M34 140 Q70 182 106 140 Q100 168 70 171 Q40 168 34 140 Z" fill={v('--fur-300')} opacity="0.45" />
        <ellipse data-part="belly" cx="70" cy="137" rx="25" ry="27" fill={g('belly')} />
        <path d="M54 114 l4 6 l4 -5 l4 6 l4 -6 l4 6 l4 -5 l4 6 l4 -6 q-16 -8 -32 -2 z" fill={v('--white')} />
        {/* front paws resting on the belly */}
        {/* haunches: the folded hind legs of a sitting rabbit */}
        <ellipse cx="40" cy="150" rx="19" ry="21" fill={g('fur')} />
        <ellipse cx="100" cy="150" rx="19" ry="21" fill={g('fur')} />
        <path d="M30 136 q-6 12 0 26 M110 136 q6 12 0 26" stroke={v('--fur-300')} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6" />
        {/* front legs: short forearms folded against the chest, paws together */}
        <path d="M48 108 C 40 116 40 128 47 136 C 52 141 60 141 62 136 C 64 131 60 126 58 120 C 56 113 54 107 48 108 Z" fill={g('fur')} />
        <path d="M 92 108 C 100 116 100 128 93 136 C 88 141 80 141 78 136 C 76 131 80 126 82 120 C 84 113 86 107 92 108 Z" fill={g('fur')} />
        <path d="M44 116 q-2 9 3 17 M96 116 q2 9 -3 17" stroke={v('--white')} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.8" />
        <path d="M53 138 v-3 M57 138.5 v-3 M87 138 v-3 M83 138.5 v-3" stroke={v('--fur-300')} strokeWidth="1.3" strokeLinecap="round" />
      </g>
      <g data-part="foot-left">
        <path d="M62 160 C 58 154 40 152 28 158 C 20 162 20 172 30 173 C 42 174 58 172 63 168 C 66 165 65 162 62 160 Z" fill={g('fur')} />
        <ellipse cx="32" cy="166" rx="6" ry="4.5" fill={v('--ear-pink')} opacity="0.75" />
        <path d="M23 164 q1 4 4 6 M28 160 q0 5 3 8" stroke={v('--fur-300')} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </g>
      <g data-part="foot-right">
        <path d="M78 160 C 82 154 100 152 112 158 C 120 162 120 172 110 173 C 98 174 82 172 77 168 C 74 165 75 162 78 160 Z" fill={g('fur')} />
        <ellipse cx="108" cy="166" rx="6" ry="4.5" fill={v('--ear-pink')} opacity="0.75" />
        <path d="M117 164 q-1 4 -4 6 M112 160 q0 5 -3 8" stroke={v('--fur-300')} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </g>
      <g data-part="head-group" style={{ transformOrigin: '70px 108px' }}>
        {/* the head's soft shadow on the body */}
        <ellipse cx="70" cy="108" rx="38" ry="11" fill={g('ao')} />
        <g data-part="ear-left" style={{ transformOrigin: '50px 40px' }} transform="rotate(-10 50 40)">
          <path d="M50 -28 C 34 -26 33 12 39 52 L61 52 C 67 12 66 -26 50 -28 Z" fill={g('ear')} />
          <path d="M50 -17 C 42 -15 41 10 45 34 L55 34 C 59 10 58 -15 50 -17 Z" fill={g('inner')} />
          <path d="M50 -6 V28" stroke={v('--blush')} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          <path d="M44 -14 C 41 -4 41 8 43 18" stroke={v('--white')} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
        </g>
        <g data-part="ear-right" style={{ transformOrigin: '90px 40px' }} transform="rotate(12 90 40)">
          <path d="M90 -28 C 74 -26 73 12 79 52 L101 52 C 107 12 106 -26 90 -28 Z" fill={g('ear')} />
          <path d="M90 -17 C 82 -15 81 10 85 34 L95 34 C 99 10 98 -15 90 -17 Z" fill={g('inner')} />
          <path d="M84 -14 C 81 -4 81 8 83 18" stroke={v('--white')} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55" />
        </g>
        <path d="M23 78 l-6 -2 l5 -4 l-6 -5 l7 -2 l-3 -6 l8 2" fill={g('fur')} />
        <path d="M117 78 l6 -2 l-5 -4 l6 -5 l-7 -2 l3 -6 l-8 2" fill={g('fur')} />
        <ellipse data-part="head" cx="70" cy="72" rx="47" ry="40" fill={g('fur')} />
        <path d="M60 36 q3 -11 9 -3 q4 -10 9 0 q4 -7 7 3 z" fill={v('--white')} />
        <g stroke={v('--fur-300')} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.65">
          <path d="M34 62 q3 -5 8 -7" /><path d="M100 54 q5 2 8 7" /><path d="M42 98 q4 4 9 5" />
        </g>
        <ellipse cx="54" cy="46" rx="20" ry="9" fill={v('--white')} opacity="0.75" transform="rotate(-18 54 46)" />
        {/* muzzle and whiskers */}
        <ellipse cx="70" cy="90" rx="19" ry="13" fill={v('--white')} opacity="0.95" />
        <g fill={v('--ink-400')} opacity="0.45">
          <circle cx="58" cy="88" r="1.3" /><circle cx="55" cy="92" r="1.3" /><circle cx="59" cy="94" r="1.3" />
          <circle cx="82" cy="88" r="1.3" /><circle cx="85" cy="92" r="1.3" /><circle cx="81" cy="94" r="1.3" />
        </g>
        <path d="M112 58 Q118 72 113 90" stroke={v('--white')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
        <g stroke={v('--ink-400')} strokeWidth="1.4" strokeLinecap="round" opacity="0.55">
          <path d="M52 88 L34 84" /><path d="M52 92 L33 93" /><path d="M88 88 L106 84" /><path d="M88 92 L107 93" />
        </g>
        <g data-part="eye-left">
          <ellipse cx="54" cy="70" rx="8.5" ry="11" fill={g('eye')} />
          <circle cx="51" cy="65.5" r="3.4" fill={v('--white')} /><circle cx="57" cy="75" r="1.5" fill={v('--white')} opacity="0.85" />
        </g>
        <g data-part="eye-right">
          <ellipse cx="86" cy="70" rx="8.5" ry="11" fill={g('eye')} />
          <circle cx="83" cy="65.5" r="3.4" fill={v('--white')} /><circle cx="89" cy="75" r="1.5" fill={v('--white')} opacity="0.85" />
        </g>
        <path data-part="nose" d="M64 81.5 Q70 78.5 76 81.5 Q74 87 70 88.5 Q66 87 64 81.5 Z" fill={g('inner')} stroke={v('--blush')} strokeWidth="1.2" strokeLinejoin="round" />
        <ellipse cx="68" cy="82.6" rx="2.6" ry="1.4" fill={v('--white')} opacity="0.75" />
        <g data-part="mouth" fill="none" stroke={v('--ink-900')} strokeWidth="2.8" strokeLinecap="round" data-mouth={mouth}>
          <path data-shape="smile" d="M64 92 q3 4 6 0 q3 4 6 0" />
          <ellipse data-shape="oh" cx="70" cy="95" rx="4" ry="5" fill={v('--ink-900')} />
          <path data-shape="flat" d="M65 94 h10" />
          <g data-shape="open"><ellipse cx="70" cy="95" rx="6.5" ry="6.5" fill={v('--ink-900')} /><ellipse cx="70" cy="98.5" rx="3.8" ry="2.4" fill={v('--blush')} stroke="none" /></g>
        </g>
        <text data-part="question" x="112" y="22" textAnchor="middle" fill={v('--retry-ink')} style={{ font: '800 44px/1 var(--font-display)' }}>?</text>
        <ellipse data-part="cheek-left" cx="39" cy="86" rx="11" ry="7" fill={g('cheek')} />
        <ellipse data-part="cheek-right" cx="101" cy="86" rx="11" ry="7" fill={g('cheek')} />
      </g>
    </>
  );
}

export const TUP_BOX = { width: 140, height: 180 } as const;
export const TUP_SHADOW = { cx: 70, cy: 172, rx: 44, ry: 8, fill: SHADOW } as const;
