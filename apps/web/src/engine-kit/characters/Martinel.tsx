import { useId } from 'react';

/** Martinel, the bear cub (doc 03 §7.3): box 220 × 260.
 *  Soft-3D shading (D-098): gradients lit from the top left, an ambient shadow under the head, glossy eyes and nose,
 *  paw pads. Every data-part keeps its name, pivot and position, so the poses and engine animations are unchanged. */
export type MartinelMouth = 'smile' | 'open' | 'oh';
const v = (n: string) => `var(${n})`;

export function MartinelArt({ mouth = 'smile' }: { mouth?: MartinelMouth }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = (n: string) => `url(#${n}${u})`;
  return (
    <>
      <defs>
        <radialGradient id={`fur${u}`} cx="0.36" cy="0.28" r="0.8">
          <stop offset="0" stopColor={v('--earth-300')} /><stop offset="0.45" stopColor={v('--bear-500')} /><stop offset="1" stopColor={v('--bear-700')} />
        </radialGradient>
        <radialGradient id={`light${u}`} cx="0.42" cy="0.3" r="0.75">
          <stop offset="0" stopColor={v('--fur-100')} /><stop offset="0.6" stopColor={v('--muzzle-200')} /><stop offset="1" stopColor={v('--earth-300')} />
        </radialGradient>
        <linearGradient id={`eye${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={v('--ink-900')} /><stop offset="0.7" stopColor={v('--night-700')} /><stop offset="1" stopColor={v('--earth-700')} />
        </linearGradient>
        <radialGradient id={`nose${u}`} cx="0.4" cy="0.3"><stop offset="0" stopColor={v('--night-500')} /><stop offset="1" stopColor={v('--ink-900')} /></radialGradient>
        <radialGradient id={`cheek${u}`}><stop offset="0" stopColor={v('--blush')} stopOpacity="0.7" /><stop offset="1" stopColor={v('--blush')} stopOpacity="0" /></radialGradient>
        <radialGradient id={`ao${u}`}><stop offset="0" stopColor={v('--earth-700')} stopOpacity="0.55" /><stop offset="1" stopColor={v('--earth-700')} stopOpacity="0" /></radialGradient>
      </defs>

      <g data-part="leg-left">
        <ellipse cx="66" cy="222" rx="36" ry="30" fill={g('fur')} />
        <g transform="rotate(-14 74 240)">
          <ellipse cx="74" cy="240" rx="24" ry="20" fill={g('fur')} />
          <ellipse cx="74" cy="245" rx="13" ry="10" fill={g('light')} />
          {[-11, 0, 11].map((d) => <ellipse key={d} cx={74 + d} cy={d ? 232 : 230} rx="4.4" ry="5" fill={g('light')} />)}
        </g>
      </g>
      <g data-part="leg-right">
        <ellipse cx="154" cy="222" rx="36" ry="30" fill={g('fur')} />
        <g transform="rotate(14 146 240)">
          <ellipse cx="146" cy="240" rx="24" ry="20" fill={g('fur')} />
          <ellipse cx="146" cy="245" rx="13" ry="10" fill={g('light')} />
          {[-11, 0, 11].map((d) => <ellipse key={d} cx={146 + d} cy={d ? 232 : 230} rx="4.4" ry="5" fill={g('light')} />)}
        </g>
      </g>
      <g data-part="body">
        <ellipse cx="110" cy="180" rx="70" ry="72" fill={g('fur')} />
        <ellipse data-part="belly" cx="110" cy="192" rx="43" ry="47" fill={g('light')} />
        <path d="M80 150 q6 10 12 1 q6 11 12 1 q6 11 12 1 q6 11 12 1 q5 9 10 0 q-28 -16 -58 -4 z" fill={g('fur')} />
        <ellipse cx="96" cy="170" rx="16" ry="9" fill={v('--white')} opacity="0.2" transform="rotate(-20 96 170)" />
        <g stroke={v('--earth-300')} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7">
          <path d="M96 196 q6 4 12 0" /><path d="M110 214 q6 4 12 0" /><path d="M92 222 q5 3 10 0" /><path d="M118 182 q5 3 10 0" />
        </g>
        <path d="M168 150 Q182 180 172 220" stroke={v('--earth-300')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.55" />
      </g>
      <g data-part="arm-left" style={{ transformOrigin: '52px 140px' }}>
        <path d="M42 142 C 32 160 34 186 46 204 C 54 216 72 216 76 204 C 79 194 70 182 66 166 C 63 152 60 138 52 134 C 47 132 44 137 42 142 Z" fill={g('fur')} />
        <path d="M44 150 C 38 166 40 184 48 198" stroke={v('--earth-300')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5" />
        <ellipse cx="62" cy="205" rx="10" ry="7" fill={g('light')} transform="rotate(-28 62 205)" />
        <g stroke={v('--earth-700')} strokeWidth="1.6" strokeLinecap="round" opacity="0.55"><path d="M60 213 l-1 3" /><path d="M66 211 l0 3" /><path d="M71 207 l1 3" /></g>
      </g>
      <g data-part="arm-right" style={{ transformOrigin: '168px 140px' }}>
        <path d="M 178 142 C 188 160 186 186 174 204 C 166 216 148 216 144 204 C 141 194 150 182 154 166 C 157 152 160 138 168 134 C 173 132 176 137 178 142 Z" fill={g('fur')} />
        <ellipse cx="158" cy="205" rx="10" ry="7" fill={g('light')} transform="rotate(28 158 205)" />
        <g stroke={v('--earth-700')} strokeWidth="1.6" strokeLinecap="round" opacity="0.55"><path d="M160 213 l1 3" /><path d="M154 211 l0 3" /><path d="M149 207 l-1 3" /></g>
      </g>
      <g data-part="head-group" style={{ transformOrigin: '110px 136px' }}>
        <ellipse cx="110" cy="136" rx="56" ry="14" fill={g('ao')} />
        <g data-part="ear-left" style={{ transformOrigin: '56px 36px' }}>
          <circle cx="56" cy="36" r="24" fill={g('fur')} /><circle cx="57" cy="38" r="13" fill={g('light')} /><circle cx="58" cy="40" r="7" fill={v('--earth-300')} opacity="0.7" /><path d="M50 30 l3 6 l2 -5 l3 6" stroke={v('--fur-100')} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.8" />
        </g>
        <g data-part="ear-right" style={{ transformOrigin: '164px 36px' }}>
          <circle cx="164" cy="36" r="24" fill={g('fur')} /><circle cx="163" cy="38" r="13" fill={g('light')} /><circle cx="162" cy="40" r="7" fill={v('--earth-300')} opacity="0.7" /><path d="M158 30 l3 6 l2 -5 l3 6" stroke={v('--fur-100')} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.8" />
        </g>
        <ellipse data-part="head" cx="110" cy="84" rx="67" ry="58" fill={g('fur')} />
        <path d="M98 30 q2 -12 10 -6 q3 -11 10 -2 q6 -7 9 4 q-14 -4 -29 4 z" fill={g('fur')} />
        <g stroke={v('--bear-700')} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.5">
          <path d="M60 70 q4 -6 10 -8" /><path d="M150 62 q6 3 9 9" /><path d="M66 112 q6 6 12 7" />
        </g>
        <ellipse cx="84" cy="50" rx="26" ry="12" fill={v('--white')} opacity="0.18" transform="rotate(-16 84 50)" />
        <ellipse data-part="muzzle" cx="110" cy="103" rx="32" ry="24" fill={g('light')} />
        <ellipse cx="110" cy="100" rx="17" ry="9" fill={v('--earth-300')} opacity="0.55" />
        <path d="M110 100 V108" stroke={v('--ink-900')} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M170 60 Q178 80 172 104" stroke={v('--fur-100')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.45" />
        <path data-part="nose" d="M97 89 Q110 83 123 89 Q120 99 110 102 Q100 99 97 89 Z" fill={g('nose')} />
        <ellipse cx="105" cy="89" rx="5" ry="2.6" fill={v('--white')} opacity="0.7" />
        <ellipse cx="74" cy="100" rx="14" ry="8" fill={g('cheek')} />
        <ellipse cx="146" cy="100" rx="14" ry="8" fill={g('cheek')} />
        <g data-part="eye-left">
          <ellipse cx="86" cy="75" rx="9" ry="11.5" fill={g('eye')} />
          <circle cx="83" cy="70" r="3.6" fill={v('--white')} /><circle cx="89" cy="80" r="1.6" fill={v('--white')} opacity="0.85" />
        </g>
        <g data-part="eye-right">
          <ellipse cx="134" cy="75" rx="9" ry="11.5" fill={g('eye')} />
          <circle cx="131" cy="70" r="3.6" fill={v('--white')} /><circle cx="137" cy="80" r="1.6" fill={v('--white')} opacity="0.85" />
        </g>
        <path data-part="brow-left" d="M77 57 q9 -6 18 0" fill="none" stroke={v('--bear-700')} strokeWidth="4" strokeLinecap="round" />
        <path data-part="brow-right" d="M125 57 q9 -6 18 0" fill="none" stroke={v('--bear-700')} strokeWidth="4" strokeLinecap="round" />
        <g data-part="mouth" data-mouth={mouth}>
          <path data-shape="smile" d="M98 110 q12 10 24 0" fill="none" stroke={v('--ink-900')} strokeWidth="3" strokeLinecap="round" />
          <g data-shape="open"><ellipse cx="110" cy="114" rx="11" ry="9" fill={v('--apple-700')} /><ellipse cx="110" cy="118" rx="6" ry="3.5" fill={v('--blush')} /></g>
          <circle data-shape="oh" cx="110" cy="115" r="7" fill={v('--ink-900')} />
        </g>
      </g>
    </>
  );
}
export const MARTINEL_BOX = { width: 220, height: 260 } as const;
