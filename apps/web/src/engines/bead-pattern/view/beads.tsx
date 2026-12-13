import { useId } from 'react';
import { parseToken, type Color, type Shape } from '../logic/tokens';
import { Picture } from './pictures';
import css from './Scene.module.css';

/*
 * The beads (games plan §2.C), soft-3D like the mascots (D-098): a flat body in the colour's base, its surface mark,
 * a light from the upper left and a shade towards the lower right, a gloss and a rim. Colour is never the only cue:
 * every shape differs, and each colour has a surface mark of its own (red and white plain, yellow dots, blue stripes,
 * green rings, violet a zigzag). The contrast theme drops light, shade and gloss and draws an ink outline (CSS).
 */
const v = (n: string) => `var(${n})`;
const PAINT: Record<Color, { base: string; rim: string; mark: string | null }> = {
  red: { base: '--apple-500', rim: '--apple-700', mark: null },
  white: { base: '--white', rim: '--stone-500', mark: null },
  yellow: { base: '--sun-400', rim: '--sun-600', mark: '--wood-600' },
  blue: { base: '--dir-up', rim: '--dir-up-edge', mark: '--info-200' },
  green: { base: '--success-500', rim: '--success-ink', mark: '--grass-300' },
  violet: { base: '--violet-500', rim: '--violet-700', mark: '--violet-300' },
};

const star = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 20 : 43;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)} ${(54 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
})();
/** Shape outlines in a 0…100 box; the star and the triangle get round corners from a stroke in the same colour. */
export const SHAPE_PATH: Record<Shape, string> = {
  circle: 'M10 50a40 40 0 1 0 80 0a40 40 0 1 0 -80 0Z',
  square: 'M28 12H72A16 16 0 0 1 88 28V72A16 16 0 0 1 72 88H28A16 16 0 0 1 12 72V28A16 16 0 0 1 28 12Z',
  triangle: 'M50 12L88 82H12Z',
  star,
  heart: 'M50 88C20 67 9 50 12 33C15 17 37 12 50 29C63 12 85 17 88 33C91 50 80 67 50 88Z',
  drop: 'M50 8C62 28 82 45 82 63C82 81 68 92 50 92C32 92 18 81 18 63C18 45 38 28 50 8Z',
};
const ROUNDED: ReadonlySet<Shape> = new Set(['triangle', 'star']);

function Mark({ color }: { color: Color }) {
  const m = PAINT[color].mark;
  if (!m) return null;
  const c = v(m);
  if (color === 'yellow') {
    const dots: string[] = [];
    for (let y = 18; y < 96; y += 17) for (let x = (y / 17) % 2 ? 14 : 22.5; x < 96; x += 17) dots.push(`M${x - 4.6} ${y}a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0Z`);
    return <path d={dots.join('')} fill={c} opacity="0.85" />;
  }
  if (color === 'blue') {
    return <path d="M-10 40L40 -10M-10 70L70 -10M-10 100L100 -10M20 110L110 20M50 110L110 50M80 110L110 80" stroke={c} strokeWidth="7" opacity="0.9" />;
  }
  if (color === 'green') {
    return <path d="M38 54a12 12 0 1 0 24 0a12 12 0 1 0 -24 0ZM23 54a27 27 0 1 0 54 0a27 27 0 1 0 -54 0Z" fill="none" stroke={c} strokeWidth="6" opacity="0.95" />;
  }
  return <path d="M0 40L12 28L24 40L36 28L48 40L60 28L72 40L84 28L96 40L108 28M0 68L12 56L24 68L36 56L48 68L60 56L72 68L84 56L96 68L108 56"
    fill="none" stroke={c} strokeWidth="6" strokeLinejoin="round" opacity="0.95" />;
}

/** One bead in a 0…100 view box, drawn to fill its box. */
export function BeadArt({ shape, color }: { shape: Shape; color: Color }) {
  const id = `b${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = PAINT[color];
  const d = SHAPE_PATH[shape];
  const round = ROUNDED.has(shape) ? { stroke: v(p.base), strokeWidth: 10, strokeLinejoin: 'round' as const } : {};
  return (
    <svg className={css.beadSvg} viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" focusable="false" data-shape={shape} data-color={color}>
      <defs>
        <clipPath id={`${id}c`}><path d={d} {...(ROUNDED.has(shape) ? { stroke: '#000', strokeWidth: 10, strokeLinejoin: 'round' } : {})} /></clipPath>
        <radialGradient id={`${id}l`} cx="0.34" cy="0.28" r="0.8">
          <stop offset="0" stopColor={v('--white')} stopOpacity="0.75" />
          <stop offset="0.32" stopColor={v('--white')} stopOpacity="0" />
          <stop offset="0.62" stopColor={v('--ink-900')} stopOpacity="0" />
          <stop offset="1" stopColor={v('--ink-900')} stopOpacity="0.42" />
        </radialGradient>
      </defs>
      <ellipse className={css.beadShadow} data-fx="" cx="52" cy="95" rx="30" ry="4" />
      <path className={css.beadRim} d={d} fill={v(p.rim)} stroke={v(p.rim)} strokeWidth={ROUNDED.has(shape) ? 14 : 5} strokeLinejoin="round" />
      <path className={css.beadBody} d={d} fill={v(p.base)} {...round} />
      <g clipPath={`url(#${id}c)`}>
        <Mark color={color} />
        <rect data-fx="" x="0" y="0" width="100" height="100" fill={`url(#${id}l)`} />
      </g>
      <ellipse data-fx="" cx="35" cy="30" rx="10" ry="6" transform="rotate(-28 35 30)" fill={v('--white')} opacity="0.75" />
    </svg>
  );
}

/** A rhythm bead: a round sun bead with clapping hands, or a square sky bead with a footprint. */
export function ActArt({ act }: { act: 'clap' | 'stomp' }) {
  const id = `a${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const clap = act === 'clap';
  const d = clap ? SHAPE_PATH.circle : SHAPE_PATH.square;
  return (
    <svg className={css.beadSvg} viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" focusable="false" data-act={act}>
      <defs>
        <radialGradient id={`${id}l`} cx="0.34" cy="0.28" r="0.8">
          <stop offset="0" stopColor={v('--white')} stopOpacity="0.7" />
          <stop offset="0.35" stopColor={v('--white')} stopOpacity="0" />
          <stop offset="0.65" stopColor={v('--ink-900')} stopOpacity="0" />
          <stop offset="1" stopColor={v('--ink-900')} stopOpacity="0.35" />
        </radialGradient>
      </defs>
      <ellipse className={css.beadShadow} data-fx="" cx="52" cy="95" rx="30" ry="4" />
      <path className={css.beadRim} d={d} fill={v(clap ? '--sun-600' : '--water-600')} stroke={v(clap ? '--sun-600' : '--water-600')} strokeWidth="5" />
      <path className={css.beadBody} d={d} fill={v(clap ? '--sun-400' : '--water-400')} />
      <path data-fx="" d={d} fill={`url(#${id}l)`} />
      {clap ? (
        <g fill={v('--cream-50')} stroke={v('--ink-900')} strokeWidth="3" strokeLinejoin="round">
          <path d="M47 70C40 70 33 64 32 55L30 36C30 32 35 31 36 35L38 46L38 30C38 26 44 26 44 30L45 44L46 28C46 24 52 24 52 28L51 62C51 67 50 70 47 70Z" transform="rotate(-14 44 50)" />
          <path d="M53 70C60 70 67 64 68 55L70 36C70 32 65 31 64 35L62 46L62 30C62 26 56 26 56 30L55 44L54 28C54 24 48 24 48 28L49 62C49 67 50 70 53 70Z" transform="rotate(14 56 50)" />
          <path d="M24 24L30 30M50 14V22M76 24L70 30" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g fill={v('--ink-900')}>
          <path d="M50 38C62 38 66 50 64 62C62 74 58 84 49 84C40 84 36 76 37 66C38 56 38 38 50 38Z" />
          <path d="M33 33a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM43 25a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0ZM55 26a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM64 33a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z" />
        </g>
      )}
      <ellipse data-fx="" cx="33" cy="26" rx="9" ry="5" transform="rotate(-28 33 26)" fill={v('--white')} opacity="0.6" />
    </svg>
  );
}

/** Any token: a bead, a rhythm bead or a story picture card. */
export function TokenArt({ token }: { token: string }) {
  const k = parseToken(token);
  if (k.kind === 'pic') return <Picture name={k.name} />;
  if (k.kind === 'act') return <ActArt act={k.act} />;
  return <BeadArt shape={k.shape} color={k.color} />;
}
