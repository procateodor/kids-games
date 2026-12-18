import { useId } from 'react';
import { BED } from './layout';
import css from './Scene.module.css';
import { st } from './styles';

/*
 * The painted garden of „Cuvintele Ilincăi” (games plan §2.B, D-102): a picket fence with hollyhocks and daisies
 * behind, a big cabbage-green leaf Ilinca lies on, and a garden bed for the syllable leaves. At night (dark theme) a
 * veil dims the garden, stars and a moon come out and fireflies glow. Decorative only: no pointer events, hidden from
 * assistive technology. Ilinca's segments, the leaves and the caterpillars to choose are drawn here too.
 */
const v = (n: string) => `var(${n})`;
const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '');

const DAISY = 'M0 -12C4 -12 4 -4 2 -2C6 -6 12 -2 6 2C10 6 4 10 1 4C0 10 -6 10 -4 4C-8 8 -12 2 -6 0C-12 -4 -6 -10 -2 -3C-4 -8 -4 -12 0 -12Z';
function Flowers({ at }: { at: Array<[number, number, number, string]> }) {
  return (
    <g className={css.deco}>
      {at.map(([x, y, s, c], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 0V40" stroke={v('--grass-700')} strokeWidth="3" />
          <path d="M0 26C-10 18 -16 22 -16 26C-10 30 -4 30 0 26Z" fill={v('--grass-500')} />
          <path d={DAISY} fill={v(c)} /><circle r="4" fill={v('--sun-400')} />
        </g>
      ))}
    </g>
  );
}

/** The fence, flowers and (at night) the sky's stars and moon, behind everything. */
export function Garden() {
  const pickets = Array.from({ length: 28 }, (_, i) => -40 + i * 62);
  return (
    <svg style={st.layer} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">
      <g className={css.night}>
        {[[160, 110], [400, 60], [700, 120], [960, 70], [1180, 120], [1440, 70], [560, 214], [1080, 220]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 3 : 5} fill={v('--sun-100')} />
        ))}
        {/* the moon, in the free sky below the instruction banner (its bottom at stage y 184; the crescent starts at 214),
            right of the clap button and left of the clap row, in a soft glow that fades out (no flat disc) */}
        <defs>
          <radialGradient id="silMoonGlow">
            <stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.32" />
            <stop offset="0.55" stopColor={v('--sun-100')} stopOpacity="0.1" />
            <stop offset="1" stopColor={v('--sun-100')} stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform="translate(0 18)">
          <circle cx="314" cy="226" r="66" fill="url(#silMoonGlow)" />
          <path d="M296 196a36 36 0 1 0 44 52a30 30 0 1 1 -44 -52Z" fill={v('--sun-100')} />
        </g>
      </g>
      <g className={css.dim}>
        <path d="M-40 540H1640V556H-40ZM-40 586H1640V600H-40Z" fill={v('--wood-400')} />
        {pickets.map((x) => <path key={x} d={`M${x} 548V488L${x + 16} 470L${x + 32} 488V610H${x}Z`} fill={v('--cream-100')} stroke={v('--wood-400')} strokeWidth="3" strokeLinejoin="round" />)}
        <Flowers at={[[60, 470, 2.2, '--ear-pink'], [130, 500, 1.8, '--white'], [1500, 480, 2.1, '--white'], [1560, 506, 1.7, '--ear-pink'], [250, 520, 1.5, '--sun-100']]} />
        {/* a snail on the fence post, a friend from the stickers */}
        <g transform="translate(206 584)">
          <path d="M-28 6C-22 -6 -6 -2 0 4L18 4C22 4 24 0 26 -6M22 -4L28 -14M18 -2L22 -14" stroke={v('--earth-700')} strokeWidth="3" fill={v('--earth-300')} strokeLinecap="round" />
          <circle cx="-10" cy="-10" r="16" fill={v('--carrot-500')} stroke={v('--carrot-700')} strokeWidth="3" />
          <path d="M-10 -10m-8 0a8 8 0 1 0 8 -8" fill="none" stroke={v('--sun-400')} strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

/** The big leaf Ilinca lies on, from `x0` to `x1`. */
export function Platform({ x0, x1 }: { x0: number; x1: number }) {
  const w = x1 - x0;
  const u = useUid();
  return (
    <svg style={st.layer} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`p${u}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--grass-700')} /></linearGradient>
      </defs>
      <g className={css.dim} transform={`translate(${x0} 548) scale(${w / 1000} 1)`}>
        <ellipse cx="500" cy="96" rx="520" ry="22" fill={v('--ink-900')} opacity="0.12" />
        <path d="M0 40C120 -10 380 -4 560 4C760 12 920 20 1000 46C920 92 700 104 480 102C260 100 90 86 0 40Z" fill={`url(#p${u})`} />
        <path d="M30 42C300 36 700 40 980 46" stroke={v('--grass-300')} strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.7" />
        <path d="M200 40L150 12M380 40L330 8M560 42L520 10M740 44L700 16M300 42L250 80M500 42L450 90M700 44L660 88" stroke={v('--grass-300')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.45" />
        <path d="M1000 46C1030 60 1040 80 1030 100" stroke={v('--grass-700')} strokeWidth="10" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** The garden bed, a raised planter in the slab look (D-120): dark soil on a face lit from the top left, its grass rim
 *  standing on a darker green edge, a soft shadow on the ground; the leaves, the caterpillars or the pictures wait on it. */
export function Bed() {
  const u = useUid();
  return (
    <svg style={st.layer} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`b${u}`} cx="0.22" cy="0" r="1.1" fx="0.22" fy="0">
          <stop offset="0" stopColor={v('--white')} stopOpacity="0.22" /><stop offset="0.55" stopColor={v('--white')} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className={css.dim}>
        <rect className={css.deco} x={BED.x + 12} y={BED.y + 20} width={BED.w - 24} height={BED.h} rx="46" fill={v('--ink-900')} opacity="0.16" />
        <rect x={BED.x - 6} y={BED.y + 2} width={BED.w + 12} height={BED.h + 6} rx="50" fill={v('--grass-700')} />
        <rect fill={v('--earth-700')} x={BED.x} y={BED.y} width={BED.w} height={BED.h} rx="46" />
        <rect className={css.deco} x={BED.x} y={BED.y} width={BED.w} height={BED.h} rx="46" fill={`url(#b${u})`} />
        <path d={`M${BED.x + 30} ${BED.y + 40}h${BED.w - 60}M${BED.x + 30} ${BED.y + BED.h - 40}h${BED.w - 60}`} stroke={v('--earth-700')} strokeWidth="4" strokeDasharray="2 22" strokeLinecap="round" opacity="0.6" />
        <rect x={BED.x} y={BED.y} width={BED.w} height={BED.h} rx="46" fill="none" stroke={v('--grass-500')} strokeWidth="12" />
      </g>
    </svg>
  );
}

const LEAF = 'M18 118C6 70 36 16 140 14C144 78 104 126 30 124Z';
/** Outlines that turn to ink in the contrast theme (Scene.module.css sets --_line). */
const LINE = 'var(--_line, var(--grass-700))';
const BALL = 'var(--_line, none)';

/** A syllable leaf (150 × 130 art) in the slab look (D-120): a light-green face lit from the top left on a darker green
 *  edge, a soft shadow under it, the syllable in large display capitals. On Ilinca (`sunk`) it sits down onto its edge. */
export function Leaf({ text, sunk = false }: { text: string; sunk?: boolean }) {
  const u = useUid();
  const size = [...text].length > 3 ? 44 : 56;
  const d = sunk ? 2 : 7;
  return (
    <svg style={st.svg} viewBox="0 0 150 130" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`l${u}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={v('--sun-100')} /><stop offset="0.55" stopColor={v('--grass-300')} /><stop offset="1" stopColor={v('--grass-400')} /></linearGradient>
      </defs>
      <path className={css.deco} d={LEAF} transform={`translate(3 ${d + 5})`} fill={v('--ink-900')} opacity="0.16" />
      <path d={LEAF} transform={`translate(0 ${d})`} fill={v('--grass-500')} stroke={LINE} strokeWidth="4" />
      <path d={LEAF} fill={`url(#l${u})`} stroke={LINE} strokeWidth="4" />
      <path d="M22 116L36 100M120 28L134 18" stroke={v('--grass-700')} strokeWidth="4" strokeLinecap="round" opacity="0.55" />
      <path className={css.deco} d="M46 42C62 32 88 28 116 28" stroke={v('--white')} strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55" />
      <text style={st.syl} x="78" y="70" fontSize={size} textAnchor="middle" dominantBaseline="central" fill={v('--ink-900')} stroke={v('--cream-50')}
        strokeWidth="6" paintOrder="stroke">{text}</text>
    </svg>
  );
}

/** The dashed place of a leaf on an empty segment. */
export function LeafPlace() {
  return (
    <svg style={st.svg} viewBox="0 0 150 130" aria-hidden="true" focusable="false">
      {/* white by day; at night (--_place) a dark night line, ≥ 3:1 on Ilinca's light-green segment */}
      <path d={LEAF} fill="rgba(255, 255, 255, 0.3)" stroke="var(--_line, var(--_place, var(--white)))" strokeWidth="5" strokeDasharray="14 10" strokeLinecap="round" />
    </svg>
  );
}

/** One of Ilinca's segments (150 × 150 art): a soft green ball with sun-yellow spots and two little feet. */
export function Segment() {
  const u = useUid();
  return (
    <svg style={st.svg} viewBox="0 0 150 170" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`s${u}`} cx="0.36" cy="0.28" r="0.82"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="0.5" stopColor={v('--grass-400')} /><stop offset="1" stopColor={v('--grass-500')} /></radialGradient>
      </defs>
      <g data-foot="" fill={v('--grass-700')}><ellipse cx="44" cy="148" rx="20" ry="15" /><ellipse cx="106" cy="148" rx="20" ry="15" /></g>
      <circle stroke={BALL} strokeWidth="4" cx="75" cy="75" r="74" fill={`url(#s${u})`} />
      <path d="M18 100Q75 168 132 100" stroke={v('--grass-300')} strokeWidth="10" fill="none" strokeLinecap="round" opacity="0.7" />
      <circle className={css.deco} cx="40" cy="34" r="9" fill={v('--sun-400')} /><circle className={css.deco} cx="112" cy="42" r="7" fill={v('--sun-400')} />
    </svg>
  );
}

/** The tail: a smaller segment with feet. */
export function Tail() {
  const u = useUid();
  return (
    <svg style={st.svg} viewBox="0 0 120 130" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`t${u}`} cx="0.36" cy="0.28" r="0.82"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="0.5" stopColor={v('--grass-400')} /><stop offset="1" stopColor={v('--grass-500')} /></radialGradient>
      </defs>
      <g fill={v('--grass-700')}><ellipse cx="40" cy="116" rx="15" ry="11" /><ellipse cx="82" cy="116" rx="15" ry="11" /></g>
      <circle stroke={BALL} strokeWidth="4" cx="62" cy="64" r="54" fill={`url(#t${u})`} />
      <circle className={css.deco} cx="48" cy="36" r="7" fill={v('--sun-400')} />
    </svg>
  );
}

/** The bonus levels' garden party (D-120): three little butterflies over the fence. Decorative only. */
export function Flutters() {
  const at: Array<[number, number, number, string]> = [[250, 470, 1, '--violet-300'], [1170, 236, 0.85, '--sun-400'], [1565, 300, 1, '--ear-pink']];
  return (
    <svg style={st.layer} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">
      <g className={`${css.dim} ${css.deco}`}>
        {at.map(([x, y, k, c], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${k}) rotate(${i % 2 ? 12 : -10})`}>
            <path d="M0 0C-10 -26 -38 -30 -36 -10C-34 4 -14 6 0 2ZM0 0C10 -26 38 -30 36 -10C34 4 14 6 0 2Z" fill={v(c)} />
            <path d="M0 2C-10 6 -24 16 -18 26C-10 32 -4 18 0 6ZM0 2C10 6 24 16 18 26C10 32 4 18 0 6Z" fill={v(c)} opacity="0.8" />
            <ellipse cx="0" cy="6" rx="3.4" ry="14" fill={v('--night-700')} />
            <path d="M-1 -6C-4 -14 -8 -18 -11 -19M1 -6C4 -14 8 -18 11 -19" stroke={v('--night-700')} strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Butterfly wings behind Ilinca on the last level (sil-15), unfolded by the director. */
export function Wings() {
  return (
    <svg viewBox="0 0 400 300" width="100%" height="100%" aria-hidden="true" focusable="false">
      <path d="M200 200C150 60 30 0 20 90C14 150 100 190 200 206Z" fill={v('--violet-300')} stroke={v('--violet-600')} strokeWidth="6" />
      <path d="M200 200C250 60 370 0 380 90C386 150 300 190 200 206Z" fill={v('--violet-300')} stroke={v('--violet-600')} strokeWidth="6" />
      <path d="M200 206C150 210 90 250 120 286C150 300 190 250 200 210ZM200 206C250 210 310 250 280 286C250 300 210 250 200 210Z" fill={v('--sun-400')} stroke={v('--sun-600')} strokeWidth="6" />
      <circle cx="80" cy="90" r="22" fill={v('--sun-400')} /><circle cx="320" cy="90" r="22" fill={v('--sun-400')} />
      <circle cx="140" cy="140" r="12" fill={v('--white')} opacity="0.8" /><circle cx="260" cy="140" r="12" fill={v('--white')} opacity="0.8" />
    </svg>
  );
}

/** A small caterpillar to choose (count): `k` segments and a head, facing right. */
export function Mini({ k, w, h }: { k: number; w: number; h: number }) {
  const u = useUid();
  const cy = h - 56;
  const xs = Array.from({ length: k }, (_, i) => 50 + i * 58);
  const hx = xs[k - 1]! + 58;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`m${u}`} cx="0.36" cy="0.28" r="0.82"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="0.5" stopColor={v('--grass-400')} /><stop offset="1" stopColor={v('--grass-500')} /></radialGradient>
      </defs>
      {xs.map((x) => (
        <g key={x}>
          <ellipse cx={x - 14} cy={cy + 34} rx="10" ry="8" fill={v('--grass-700')} /><ellipse cx={x + 14} cy={cy + 34} rx="10" ry="8" fill={v('--grass-700')} />
          <circle stroke={BALL} strokeWidth="4" cx={x} cy={cy} r="35" fill={`url(#m${u})`} />
          <circle className={css.deco} cx={x - 8} cy={cy - 16} r="5" fill={v('--sun-400')} />
        </g>
      ))}
      <path d={`M${hx - 8} ${cy - 46}C${hx - 14} ${cy - 66} ${hx - 22} ${cy - 74} ${hx - 28} ${cy - 78}M${hx + 10} ${cy - 46}C${hx + 14} ${cy - 66} ${hx + 20} ${cy - 74} ${hx + 26} ${cy - 78}`} stroke={v('--grass-700')} strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx={hx - 28} cy={cy - 80} r="7" fill={v('--sun-400')} /><circle cx={hx + 26} cy={cy - 80} r="7" fill={v('--sun-400')} />
      <circle stroke={BALL} strokeWidth="4" cx={hx} cy={cy - 18} r="44" fill={`url(#m${u})`} />
      <circle cx={hx - 12} cy={cy - 24} r="6" fill={v('--ink-900')} /><circle cx={hx + 12} cy={cy - 24} r="6" fill={v('--ink-900')} />
      <circle cx={hx - 14} cy={cy - 26} r="2" fill={v('--white')} /><circle cx={hx + 10} cy={cy - 26} r="2" fill={v('--white')} />
      <ellipse cx={hx - 24} cy={cy - 8} rx="7" ry="5" fill={v('--sun-400')} opacity="0.8" /><ellipse cx={hx + 24} cy={cy - 8} rx="7" ry="5" fill={v('--sun-400')} opacity="0.8" />
      <path d={`M${hx - 8} ${cy - 6}Q${hx} ${cy + 2} ${hx + 8} ${cy - 6}`} stroke={v('--ink-900')} strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Two clapping hands (a child's, tan) with motion marks: the clap button. */
export function ClapIcon() {
  return (
    <svg viewBox="0 0 80 72" width="112" height="100" aria-hidden="true" focusable="false">
      <path d="M30 66C18 60 12 46 16 32L22 12C24 6 30 8 30 14L28 30L36 10C38 4 45 6 44 12L38 32" fill={v('--earth-300')} stroke={v('--earth-700')} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M50 66C62 60 68 46 64 32L58 12C56 6 50 8 50 14L52 30L44 10C42 4 35 6 36 12L42 32C40 44 42 58 50 66Z" fill={v('--muzzle-200')} stroke={v('--earth-700')} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M6 20L12 24M4 36H11M74 20L68 24M76 36H69" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** An open book: the „Citește!” button. */
export function BookIcon() {
  return (
    <svg viewBox="0 0 60 48" width="52" height="42" aria-hidden="true" focusable="false">
      <path d="M30 10C22 4 10 4 4 8V42C10 38 22 38 30 44C38 38 50 38 56 42V8C50 4 38 4 30 10Z" fill={v('--white')} stroke={v('--white')} strokeWidth="3" strokeLinejoin="round" />
      <path d="M30 10V44M10 16C16 14 22 14 26 17M10 24C16 22 22 22 26 25M34 17C38 14 44 14 50 16M34 25C38 22 44 22 50 24" stroke={v('--success-500')} strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}
