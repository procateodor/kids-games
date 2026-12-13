import { useId } from 'react';
import css from './Ilinca.module.css';

/** Ilinca, the caterpillar (games plan §2.B): box 200 × 160, feet at the bottom centre, facing right.
 *  Soft-3D like Țup and Martinel (D-098): grass-green segments lit from the top left, sun-yellow cheeks and spots,
 *  glossy eyes, two antennae with sun-yellow tips and a small pink flower. Parts: body (segment-0…segment-3, tail to
 *  front, each with its feet foot-N), head-group, antenna-left/right,
 *  eye-left/right, brow-left/right (a frown), mouth (smile · oh · open). Her pose rules are in Ilinca.module.css,
 *  which loads with this drawing. */
export type IlincaMouth = 'smile' | 'oh' | 'open';
const v = (n: string) => `var(${n})`;
const SEGMENTS = [[30, 128, 19], [61, 124, 23], [96, 119, 26], [130, 113, 27]] as const;

export function IlincaArt({ mouth = 'smile' }: { mouth?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = (n: string) => `url(#${n}${u})`;
  return (
    <g className={css.ilinca}>
      <defs>
        <radialGradient id={`b${u}`} cx="0.36" cy="0.28" r="0.82">
          <stop offset="0" stopColor={v('--grass-300')} /><stop offset="0.5" stopColor={v('--grass-400')} /><stop offset="1" stopColor={v('--grass-500')} />
        </radialGradient>
        <radialGradient id={`h${u}`} cx="0.38" cy="0.3" r="0.8">
          <stop offset="0" stopColor={v('--sun-100')} /><stop offset="0.3" stopColor={v('--grass-300')} /><stop offset="0.75" stopColor={v('--grass-400')} /><stop offset="1" stopColor={v('--grass-500')} />
        </radialGradient>
        <linearGradient id={`e${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={v('--ink-900')} /><stop offset="0.65" stopColor={v('--night-700')} /><stop offset="1" stopColor={v('--grass-700')} />
        </linearGradient>
        <radialGradient id={`c${u}`}><stop offset="0" stopColor={v('--sun-400')} stopOpacity="0.95" /><stop offset="1" stopColor={v('--sun-400')} stopOpacity="0" /></radialGradient>
        <radialGradient id={`o${u}`}><stop offset="0" stopColor={v('--grass-700')} stopOpacity="0.45" /><stop offset="1" stopColor={v('--grass-700')} stopOpacity="0" /></radialGradient>
      </defs>

      <g data-part="body">
        {SEGMENTS.map(([cx, cy, r], i) => (
          <g key={i} data-part={`segment-${i}`}>
            <g data-part={`foot-${i}`} fill={v('--grass-700')}>
              <ellipse cx={cx - r * 0.42} cy={cy + r - 1} rx={r * 0.26} ry={r * 0.22} />
              <ellipse cx={cx + r * 0.42} cy={cy + r - 1} rx={r * 0.26} ry={r * 0.22} />
            </g>
            <circle cx={cx} cy={cy} r={r} fill={g('b')} />
            <path d={`M${cx - r * 0.8} ${cy + r * 0.35}Q${cx} ${cy + r * 1.05} ${cx + r * 0.8} ${cy + r * 0.35}`} fill="none" stroke={v('--grass-300')} strokeWidth={r * 0.16} strokeLinecap="round" opacity="0.7" />
            <circle cx={cx - r * 0.18} cy={cy - r * 0.55} r={r * 0.15} fill={v('--sun-400')} />
            <circle cx={cx + r * 0.3} cy={cy - r * 0.36} r={r * 0.1} fill={v('--sun-400')} />
            <ellipse cx={cx - r * 0.38} cy={cy - r * 0.42} rx={r * 0.3} ry={r * 0.16} fill={v('--white')} opacity="0.55" transform={`rotate(-28 ${cx - r * 0.38} ${cy - r * 0.42})`} />
          </g>
        ))}
      </g>

      <g data-part="head-group" style={{ transformOrigin: '146px 106px' }}>
        <ellipse cx="146" cy="112" rx="28" ry="9" fill={g('o')} />
        <g data-part="antenna-left" style={{ transformBox: 'view-box', transformOrigin: '150px 52px' }}>
          <path d="M150 52C146 38 140 28 133 22" fill="none" stroke={v('--grass-700')} strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="132" cy="20" r="6.5" fill={v('--sun-400')} /><circle cx="130" cy="18" r="2.2" fill={v('--white')} opacity="0.8" />
        </g>
        <g data-part="antenna-right" style={{ transformBox: 'view-box', transformOrigin: '170px 50px' }}>
          <path d="M170 50C172 36 176 26 182 19" fill="none" stroke={v('--grass-700')} strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="183" cy="17" r="6.5" fill={v('--sun-400')} /><circle cx="181" cy="15" r="2.2" fill={v('--white')} opacity="0.8" />
        </g>
        <circle data-part="head" cx="160" cy="80" r="35" fill={g('h')} />
        <path d="M128 92C134 110 150 118 166 117C180 116 190 108 194 96C188 110 176 114 162 114C146 114 134 106 128 92Z" fill={v('--grass-500')} opacity="0.45" />
        <ellipse cx="147" cy="60" rx="13" ry="7" fill={v('--white')} opacity="0.6" transform="rotate(-24 147 60)" />
        <g transform="translate(140 50)">
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-5.5" rx="3.6" ry="5.4" fill={v('--ear-pink')} transform={`rotate(${a})`} />)}
          <circle r="3.2" fill={v('--sun-400')} />
        </g>
        <ellipse data-part="cheek-left" cx="139" cy="95" rx="9" ry="6" fill={g('c')} />
        <ellipse data-part="cheek-right" cx="185" cy="95" rx="8" ry="6" fill={g('c')} />
        <g data-part="eye-left">
          <ellipse cx="151" cy="79" rx="7.5" ry="9.5" fill={g('e')} />
          <circle cx="148.5" cy="75" r="3" fill={v('--white')} /><circle cx="153.5" cy="83.5" r="1.3" fill={v('--white')} opacity="0.85" />
        </g>
        <g data-part="eye-right">
          <ellipse cx="174" cy="79" rx="7.5" ry="9.5" fill={g('e')} />
          <circle cx="171.5" cy="75" r="3" fill={v('--white')} /><circle cx="176.5" cy="83.5" r="1.3" fill={v('--white')} opacity="0.85" />
        </g>
        <g stroke={v('--grass-700')} strokeWidth="3" strokeLinecap="round">
          <path data-part="brow-left" d="M143 64L157 68" opacity="0" />
          <path data-part="brow-right" d="M182 64L168 68" opacity="0" />
        </g>
        <g data-part="mouth" data-mouth={mouth} fill="none" stroke={v('--ink-900')} strokeWidth="2.8" strokeLinecap="round">
          <path data-shape="smile" d="M155 97Q162.5 104 170 97" />
          <ellipse data-shape="oh" cx="162.5" cy="100" rx="3.6" ry="4.6" fill={v('--ink-900')} />
          <g data-shape="open"><path d="M154 96Q162.5 110 171 96Z" fill={v('--ink-900')} /><ellipse cx="162.5" cy="102" rx="3.6" ry="2" fill={v('--blush')} stroke="none" /></g>
        </g>
      </g>
    </g>
  );
}
