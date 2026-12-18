import type { CSSProperties, ReactNode } from 'react';
import { MartinelArt, MARTINEL_BOX } from '@/engine-kit/characters/Martinel';
import { TupArt, TUP_BOX } from '@/engine-kit/characters/Tup';
import { StickerFace } from '@/ui/stickers/Face';
import css from './scenes.module.css';

/*
 * Building blocks of the landing dioramas. A scene is a 500 × 500 unit square: one static SVG for everything that
 * never moves, and a few `Sprite`s for the pieces that do. A sprite is an HTML box of 100 × 100 units whose centre is
 * the piece's pivot, so in the CSS `translate: 37% -12%` means 37 units right and 12 up, and scale and rotate turn
 * around the pivot. Each sprite is its own compositor layer: the loops animate transform and opacity only and never
 * repaint the SVG.
 */
export const v = (n: string) => `var(${n})`;
export const SHADOW = 'rgba(36, 31, 71, 0.16)';

type Box = readonly [x: number, y: number, w: number, h: number];

/**
 * A moving piece. `at` is the pivot in scene units; `box` is the area its art covers, also in scene units (the art is
 * drawn in scene coordinates, so a piece is drawn where it stands in the solved picture). `inner` adds a second
 * box with its own class, for a second motion around the same pivot (a hop inside a walk, a tap inside a move).
 */
export function Sprite({ at, box, className, inner, children, under, after, rel, loop, innerLoop, hidden }: {
  at: readonly [number, number]; box: Box; className?: string; inner?: string; children: ReactNode;
  /** The newer scenes name their loops here instead of a class each (`.loop` reads `--_k`; one rule for every sprite). */
  loop?: string;
  /** The same for the `inner` box. */
  innerLoop?: string;
  /** Hidden in the solved picture (the loop shows it). */
  hidden?: boolean;
  /** Art that stays in the outer box while `inner` moves (a contact shadow under a pressing hand). */
  under?: ReactNode;
  /** Nested sprites, drawn above the art and moving with it. */
  after?: ReactNode;
  /** For a nested sprite: the pivot of the sprite it sits in. */
  rel?: readonly [number, number];
}) {
  const [px, py] = at;
  const [x, y, w, h] = box;
  const svg = (content: ReactNode) => (
    <svg viewBox={`${x} ${y} ${w} ${h}`} className={css.spriteArt} focusable="false"
      style={{ left: `${x - px + 50}%`, top: `${y - py + 50}%`, width: `${w}%`, height: `${h}%` }}>
      {content}
    </svg>
  );
  const pos: CSSProperties = rel ? { left: `${px - rel[0]}%`, top: `${py - rel[1]}%`, width: '100%', height: '100%' } : { left: `${(px - 50) / 5}%`, top: `${(py - 50) / 5}%` };
  if (loop) Object.assign(pos, { '--_k': `lm-sc-${loop}` }, hidden ? { opacity: 0 } : {});
  const cls = [css.sprite, className, loop && css.loop].filter(Boolean).join(' ');
  const innerCls = innerLoop ? `${css.spriteInner} ${css.loop}` : inner && `${css.spriteInner} ${inner}`;
  return (
    <div className={cls} style={pos}>
      {under && svg(under)}
      {innerCls
        ? <div className={innerCls} style={innerLoop ? ({ '--_k': `lm-sc-${innerLoop}` } as CSSProperties) : undefined}>{svg(children)}{after}</div>
        : <>{svg(children)}{after}</>}
    </div>
  );
}

/** The static layer of a scene (z below the sprites), or with `front` a static layer above them. */
export function Backdrop({ children, front }: { children: ReactNode; front?: boolean }) {
  return <svg viewBox="0 0 500 500" className={front ? `${css.art} ${css.front}` : css.art} focusable="false">{children}</svg>;
}

/** A four-point sparkle centred on (x, y); `r` is its half-size. */
export function Sparkle({ x, y, r = 9, fill = v('--sun-400') }: { x: number; y: number; r?: number; fill?: string }) {
  const k = r / 9;
  return <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4 Z" fill={fill} />;
}

/** Țup or Martinel, standing with the feet's centre at (x, y) and `h` units tall (the art of the stage, without its rig). */
export function Mascot({ who, x, y, h, mouth = 'smile' }: { who: 'tup' | 'martinel'; x: number; y: number; h: number; mouth?: 'smile' | 'open' }) {
  const box = who === 'tup' ? TUP_BOX : MARTINEL_BOX;
  const w = (h * box.width) / box.height;
  return (
    <svg x={x - w / 2} y={y - h} width={w} height={h} viewBox={`0 0 ${box.width} ${box.height}`} overflow="visible" className={css.mascot}>
      {who === 'tup' ? <TupArt mouth={mouth} /> : <MartinelArt mouth={mouth} />}
    </svg>
  );
}

/**
 * The same art as `Mascot`, as a stand-alone SVG for HTML layouts (the den, the burrow): it fills its box, which keeps
 * the art's aspect ratio. No rig and no loops: anything that moves is the HTML box around it.
 */
export function MascotSvg({ who, mouth = 'smile', className }: { who: 'tup' | 'martinel'; mouth?: 'smile' | 'open'; className?: string }) {
  const box = who === 'tup' ? TUP_BOX : MARTINEL_BOX;
  return (
    <svg viewBox={`0 0 ${box.width} ${box.height}`} className={className ? `${css.mascot} ${className}` : css.mascot} focusable="false" aria-hidden="true">
      {who === 'tup' ? <TupArt mouth={mouth} /> : <MartinelArt mouth={mouth} />}
    </svg>
  );
}

/** A paw print (toes towards +x before `rotate`), about 12 units long, centred on (x, y). */
export function Paw({ x, y, rotate = 0, fill = v('--earth-500') }: { x: number; y: number; rotate?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`} fill={fill}>
      <ellipse cx="-1.5" cy="0" rx="3.6" ry="4.4" />
      <circle cx="3.6" cy="-3.8" r="1.7" /><circle cx="4.8" cy="0" r="1.8" /><circle cx="3.6" cy="3.8" r="1.7" />
    </g>
  );
}

/** A soft contact shadow, drawn as a shape (never a filter). */
export function Shadow({ x, y, rx, ry = rx / 4.5, o = 1 }: { x: number; y: number; rx: number; ry?: number; o?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={SHADOW} opacity={o} />;
}

/** A command key of Drumul lui Țup (CommandBlock): the face in the direction colour, a white arrow. Top-left at (x, y). */
const ROT = { right: 0, down: 90, left: 180, up: 270 } as const;
export type Dir = keyof typeof ROT;
export function ArrowGlyph({ dir, cx, cy, s }: { dir: Dir; cx: number; cy: number; s: number }) {
  const k = s / 128;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${k}) rotate(${ROT[dir]}) translate(-64 -64)`}>
      <path d="M32 64h44" stroke={v('--white')} strokeWidth="20" strokeLinecap="round" />
      <path d="M70 36l28 28-28 28z" fill={v('--white')} stroke={v('--white')} strokeWidth="10" strokeLinejoin="round" />
    </g>
  );
}
export function KeyFace({ dir, x, y, s, edge = 0 }: { dir: Dir; x: number; y: number; s: number; edge?: number }) {
  return (
    <g>
      {edge > 0 && <rect x={x} y={y + edge} width={s} height={s} rx={s * 0.23} fill={v(`--dir-${dir}-edge`)} />}
      <rect x={x} y={y} width={s} height={s} rx={s * 0.23} fill={v(`--dir-${dir}`)} />
      <rect x={x + 3} y={y + 2.5} width={s - 6} height={s * 0.36} rx={s * 0.17} fill={v('--white')} opacity="0.2" />
      <ArrowGlyph dir={dir} cx={x + s / 2} cy={y + s / 2} s={s} />
    </g>
  );
}

/** A number block of Balanța lui Martinel (BlockArt): sun when free, violet with a band when locked. Top-left at (x, y). */
export function NumberBlock({ n, x, y, w = 44, h = 48, locked = false }: { n: number; x: number; y: number; w?: number; h?: number; locked?: boolean }) {
  const face = locked ? v('--violet-500') : v('--sun-400');
  const edge = locked ? v('--violet-600') : v('--sun-600');
  const fs = Math.round(Math.min(27, w * 0.64));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="9" fill={edge} />
      <rect x={x} y={y} width={w} height={h - 5} rx="9" fill={face} />
      <rect x={x + 6} y={y + 3} width={w - 12} height="3" rx="1.5" fill={v('--white')} opacity="0.35" />
      {locked && <rect x={x} y={y + h - 10} width={w} height={Math.min(5, h / 9)} fill={v('--violet-700')} />}
      <text x={x + w / 2} y={y + (h - 5) / 2 + fs * 0.35} textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize={fs}
        fill={locked ? v('--white') : v('--ink-900')}>{n}</text>
    </g>
  );
}

/** A round album sticker (ui/Sticker, in SVG): the same drawing (ui/stickers/Face.tsx), centred at (cx, cy). */
export function StickerDisc({ id, cx, cy, r }: { id: string; cx: number; cy: number; r: number }) {
  const [motif = '', bg = ''] = id.split('/');
  return (
    <svg x={cx - r} y={cy - r} width={r * 2} height={r * 2} viewBox="0 0 100 100" overflow="visible"><StickerFace motif={motif} bg={bg} /></svg>
  );
}
