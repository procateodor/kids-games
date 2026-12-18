import { useId, type CSSProperties } from 'react';
import { Backdrop, Shadow, Sparkle, Sprite, v } from './sceneParts';
import css from './scenes.module.css';

/*
 * The diorama of „Grădina Ilincăi” (D-115), drawn like the others (scenes2.tsx): a 500 × 500 unit square, one still SVG
 * and a few sprites, transform and opacity only, every moving piece above y 268. Ilinca crawls across the garden grid
 * and eats the numbered leaves in order, 1, 2, 3, turning where the arrow keys on the right are pressed; she cheers,
 * fades, and starts again. The keyframes (lm-sc-g*, keyframes.scenes.css) are generated from her path, so every segment
 * follows the head cell by cell. The solved picture (reduced motion) is her at the end of the row, the leaves eaten.
 */
const C = 56;
const X0 = 20;
const Y0 = 60;
const COLS = 6;
const ROWS = 3;
const cx = (col: number) => X0 + C * col + C / 2;
const cy = (row: number) => Y0 + C * row + C / 2;
const TEXT = { fontFamily: 'var(--font-display)', fontWeight: 800 } as const;
/** Ilinca's head and two segments at the end of the row (the solved picture), head first. */
const BODY = [[5, 0], [4, 0], [3, 0]] as const;
const LEAVES = [[3, 2, 1], [3, 0, 2], [5, 0, 3]] as const;
/** The arrow keys, clear of the tile's „Details” pill in the top-right corner. */
const KEYS = { up: [430, 128], left: [386, 172], right: [474, 172], down: [430, 216] } as const;
const ARROW: Record<keyof typeof KEYS, string> = { right: 'M-8 0 H8 M2 -7 L9 0 L2 7', left: 'M8 0 H-8 M-2 -7 L-9 0 L-2 7', up: 'M0 8 V-8 M-7 -2 L0 -9 L7 -2', down: 'M0 -8 V8 M-7 2 L0 9 L7 2' };

function Leaf({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <path d={`M${x} ${y - 22} C ${x + 18} ${y - 14} ${x + 20} ${y + 8} ${x} ${y + 22} C ${x - 20} ${y + 8} ${x - 18} ${y - 14} ${x} ${y - 22} Z`} fill={v('--leaf-500')} />
      <circle cx={x} cy={y - 2} r={11} fill={v('--white')} />
      <text x={x} y={y + 4} textAnchor="middle" {...TEXT} fontSize="16" fill={v('--ink-900')}>{n}</text>
    </g>
  );
}

function Key({ dir, pressed }: { dir: keyof typeof KEYS; pressed?: boolean }) {
  const [x, y] = KEYS[dir];
  return (
    <g>
      <rect x={x - 20} y={y - 17} width={40} height={40} rx={11} fill={v(`--dir-${dir}-edge`)} />
      <rect x={x - 20} y={y - 20} width={40} height={38} rx={11} fill={v(`--dir-${dir}`)} />
      <path d={ARROW[dir]} transform={`translate(${x} ${y - 1})`} stroke={v('--white')} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {pressed && <rect x={x - 22} y={y - 22} width={44} height={42} rx={13} fill="none" stroke={v('--sun-400')} strokeWidth="4" />}
    </g>
  );
}

function Segment({ x, y, head, fill }: { x: number; y: number; head?: boolean; fill: string }) {
  return head ? (
    <g>
      <path d={`M${x - 8} ${y - 18} C ${x - 12} ${y - 28} ${x - 16} ${y - 30} ${x - 20} ${y - 29} M${x + 8} ${y - 18} C ${x + 12} ${y - 28} ${x + 16} ${y - 30} ${x + 20} ${y - 29}`} stroke={v('--grass-700')} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx={x - 20} cy={y - 29} r={3.5} fill={v('--apple-500')} /><circle cx={x + 20} cy={y - 29} r={3.5} fill={v('--apple-500')} />
      <circle cx={x} cy={y} r={24} fill={fill} />
      <circle cx={x - 2} cy={y - 4} r={7} fill={v('--white')} /><circle cx={x + 12} cy={y - 4} r={7} fill={v('--white')} />
      <circle cx={x + 1} cy={y - 4} r={3.6} fill={v('--ink-900')} /><circle cx={x + 15} cy={y - 4} r={3.6} fill={v('--ink-900')} />
      <path d={`M${x} ${y + 8} Q ${x + 7} ${y + 14} ${x + 14} ${y + 8}`} stroke={v('--ink-900')} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx={x - 10} cy={y + 8} r={4} fill={v('--blush')} opacity="0.7" />
    </g>
  ) : (
    <g>
      <circle cx={x} cy={y} r={20} fill={fill} />
      <circle cx={x - 6} cy={y - 7} r={6} fill={v('--white')} opacity="0.35" />
    </g>
  );
}

export function GardenScene() {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const board = `gb${u}`;
  return (
    <div className={css.scene} style={{ '--_p': '8s' } as CSSProperties}>
      <Backdrop>
        <defs><filter id={board} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter></defs>
        {/* the meadow, the board's soft shadow and its checkered grass */}
        <rect x="0" y="0" width="500" height="500" fill={v('--grass-400')} />
        <path d="M0 0 H500 V40 C 400 52 300 30 200 44 S 60 50 0 40 Z" fill={v('--grass-300')} />
        <rect x={X0 - 10} y={Y0 - 4} width={COLS * C + 20} height={ROWS * C + 20} rx="22" fill="rgba(36, 31, 71, 0.18)" filter={`url(#${board})`} />
        {Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => (
          <rect key={`${c}${r}`} x={X0 + c * C + 2} y={Y0 + r * C + 2} width={C - 4} height={C - 4} rx="10" fill={v((c + r) % 2 ? '--grass-300' : '--grass-500')} />
        )))}
        {/* a rock and the decoy leaf with another number */}
        <path d={`M${cx(1) - 20} ${cy(0) + 14} C ${cx(1) - 24} ${cy(0) - 6} ${cx(1) - 8} ${cy(0) - 20} ${cx(1) + 4} ${cy(0) - 20} C ${cx(1) + 20} ${cy(0) - 20} ${cx(1) + 26} ${cy(0)} ${cx(1) + 20} ${cy(0) + 14} Z`} fill={v('--stone-500')} />
        <g opacity="0.55"><Leaf x={cx(5)} y={cy(2)} n={7} /></g>
        {(Object.keys(KEYS) as Array<keyof typeof KEYS>).map((d) => <Key key={d} dir={d} />)}
        {/* the near meadow, under the frosted plate: still flowers */}
        <path d="M0 262 C 120 252 260 270 400 258 S 470 256 500 260 V 500 H 0 Z" fill={v('--grass-500')} />
        {[[60, 300], [180, 318], [320, 296], [440, 312]].map(([x, y]) => (
          <g key={x}><circle cx={x} cy={y} r="7" fill={v('--sun-400')} /><circle cx={x} cy={y} r="3" fill={v('--earth-500')} /></g>
        ))}
      </Backdrop>

      {/* the gift bobs where it waits */}
      <Sprite at={[cx(0), cy(0)]} box={[cx(0) - 22, cy(0) - 24, 44, 46]} loop="gGift">
        <rect x={cx(0) - 18} y={cy(0) - 6} width="36" height="26" rx="5" fill={v('--violet-500')} />
        <rect x={cx(0) - 21} y={cy(0) - 14} width="42" height="10" rx="4" fill={v('--violet-600')} />
        <rect x={cx(0) - 4} y={cy(0) - 14} width="8" height="34" fill={v('--sun-400')} />
        <path d={`M${cx(0)} ${cy(0) - 14} C ${cx(0) - 8} ${cy(0) - 26} ${cx(0) - 18} ${cy(0) - 20} ${cx(0) - 10} ${cy(0) - 14} M${cx(0)} ${cy(0) - 14} C ${cx(0) + 8} ${cy(0) - 26} ${cx(0) + 18} ${cy(0) - 20} ${cx(0) + 10} ${cy(0) - 14}`} stroke={v('--sun-400')} strokeWidth="4" fill="none" strokeLinecap="round" />
      </Sprite>
      {/* the leaves 1, 2, 3, each munched with a burst as she reaches it */}
      {LEAVES.map(([c, r, n]) => (
        <Sprite key={n} at={[cx(c), cy(r)]} box={[cx(c) - 24, cy(r) - 24, 48, 48]} loop={`gLeaf${n}`} hidden><Leaf x={cx(c)} y={cy(r)} n={n} /></Sprite>
      ))}
      {LEAVES.map(([c, r, n]) => (
        <Sprite key={`m${n}`} at={[cx(c), cy(r)]} box={[cx(c) - 26, cy(r) - 26, 52, 52]} loop={`gMunch${n}`} hidden>
          <Sparkle x={cx(c) - 14} y={cy(r) - 12} r={7} /><Sparkle x={cx(c) + 14} y={cy(r) - 6} r={6} fill={v('--white')} /><Sparkle x={cx(c)} y={cy(r) + 14} r={6} fill={v('--leaf-500')} />
        </Sprite>
      ))}
      {/* Ilinca, tail first so her head is on top */}
      {[...BODY].reverse().map(([c, r], k) => {
        const i = BODY.length - 1 - k;
        return (
          <Sprite key={i} at={[cx(c), cy(r)]} box={[cx(c) - 30, cy(r) - 34, 60, 64]} loop={`gSeg${i}`} innerLoop={i === 0 ? 'gCheer' : undefined}>
            {i === 0 && <Shadow x={cx(c)} y={cy(r) + 24} rx={18} />}
            <Segment x={cx(c)} y={cy(r)} head={i === 0} fill={v(i === 1 ? '--grass-500' : '--leaf-500')} />
          </Sprite>
        );
      })}
      {/* the arrows a child presses: → to start her, ↑ at the corner, → for the top row */}
      <Sprite at={KEYS.right} box={[KEYS.right[0] - 24, KEYS.right[1] - 24, 48, 48]} loop="gKeyR" hidden><Key dir="right" pressed /></Sprite>
      <Sprite at={KEYS.up} box={[KEYS.up[0] - 24, KEYS.up[1] - 24, 48, 48]} loop="gKeyU" hidden><Key dir="up" pressed /></Sprite>
      <Sprite at={[cx(5), Y0 - 22]} box={[cx(5) - 40, Y0 - 44, 80, 40]} loop="gJoy" hidden>
        <Sparkle x={cx(5) - 26} y={Y0 - 24} r={8} /><Sparkle x={cx(5)} y={Y0 - 32} r={9} fill={v('--white')} /><Sparkle x={cx(5) + 26} y={Y0 - 22} r={7} />
      </Sprite>
    </div>
  );
}
