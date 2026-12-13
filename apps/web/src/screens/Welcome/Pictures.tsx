import { createContext, useContext, useId, type CSSProperties, type ReactNode } from 'react';
import { Apple } from '@/ui/stickers/Apple';
import { ChildHand } from '@/ui/scenery/ChildHand';
import css from './Illustrations.module.css';

/*
 * The landing's explanatory pictures (D-098): one small looping story per card, each saying its card's sentence. They
 * sit far below the fold, so they arrive in their own chunk (Welcome.tsx loads this module lazily, D-101, round 3).
 * Palette colours are SVG attributes. A picture is a stage with the art's own aspect ratio: one still SVG, and over it
 * a few sprites, the pieces that move. A sprite is an HTML box of 100 × 100 art units centred on its pivot, holding a
 * small SVG of its piece, so `translate: 37% -12%` moves it 37 units right and 12 up and every loop is a transform or
 * opacity loop on an HTML element, which the compositor runs without the main thread (D-101, round 3). Pieces that
 * move together share a sprite. The loops (keyframes.illustrations.css, lm-il-*) share their picture's period and
 * start together; they run only while their own picture is on screen (data-live on the pane). The resting styles are
 * the finished picture (the poster), which is what reduced motion shows.
 */
const v = (n: string) => `var(${n})`;
const st = (o: Record<string, string | number | undefined>) => o as CSSProperties;
const STAR = 'M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z';
const DISPLAY = { fontFamily: 'var(--font-display)', fontWeight: 800 } as const;
const DASH = { fill: 'none', stroke: v('--ink-300'), strokeWidth: 2, strokeDasharray: '4 3', strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

type Pt = readonly [number, number];
type Box = readonly [number, number, number, number];

/** What a sprite is placed in: the stage's viewBox, or (nested) the pivot of the sprite it sits in. */
const Frame = createContext<{ box: Box; at?: Pt }>({ box: [0, 0, 100, 100] });

/** The picture: its still art, then its sprites, in a box with the art's aspect ratio; `t` is the loops' period. */
function Stage({ box, t, still, children }: { box: Box; t: string; still: ReactNode; children?: ReactNode }) {
  return (
    <span className={css.stage} style={st({ aspectRatio: `${box[2]} / ${box[3]}`, '--_t': t })} aria-hidden="true">
      <svg viewBox={box.join(' ')} focusable="false">{still}</svg>
      <Frame.Provider value={{ box }}>{children}</Frame.Provider>
    </span>
  );
}

/**
 * A moving piece: `children` drawn in the picture's own coordinates inside `box`, pivoting about `at` (the transform
 * origin). `anim` names its loop (lm-il-<anim>); `rest` is its resting transform/opacity; `nested` sprites move with it.
 */
function Sprite({ at, box, anim, rest, nested, children }:
  { at: Pt; box: Box; anim?: string; rest?: CSSProperties; nested?: ReactNode; children?: ReactNode }) {
  const f = useContext(Frame);
  const [px, py] = at;
  const [x, y, w, h] = box;
  const [fx, fy, fw, fh] = f.box;
  const pos = f.at
    ? { left: `${px - f.at[0]}%`, top: `${py - f.at[1]}%`, width: '100%', height: '100%' }
    : { left: `${((px - 50 - fx) / fw) * 100}%`, top: `${((py - 50 - fy) / fh) * 100}%`, width: `${10000 / fw}%`, height: `${10000 / fh}%` };
  return (
    <span style={{ ...pos, ...rest, animationName: anim && `lm-il-${anim}` }}>
      <svg viewBox={box.join(' ')} focusable="false" style={{ left: `${x - px + 50}%`, top: `${y - py + 50}%`, width: `${w}%`, height: `${h}%` }}>{children}</svg>
      {nested && <Frame.Provider value={{ box: f.box, at }}>{nested}</Frame.Provider>}
    </span>
  );
}

/** Two dots as one path (eyes, cheeks): centres ±dx from 0 at height y, radius r. */
const pair = (dx: number, y: number, r: number) =>
  [-dx, dx].map((x) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`).join(' ');

/**
 * Țup in miniature, feet at 0,0, about 23 units tall at size 1, drawn like the big mascot at badge size: soft fur
 * shading (a radial gradient from white to --fur-300, the light from the upper left) instead of an ink outline, ears
 * lit from above with pink insides, big glossy eyes, a pink nose, a small smile and soft cheeks. Its gradients are its
 * own (useId), so every copy on the page keeps unique ids.
 */
function MiniTup({ size = 1 }: { size?: number }) {
  const u = useId().replace(/[^\w-]/g, '');
  const fur = `url(#mtf${u})`;
  const rim = { stroke: v('--fur-300'), strokeWidth: 0.7, strokeLinejoin: 'round' } as const;
  const ear = 'M-4.8 -13.4 C -6.8 -18.6 -6 -23 -3.6 -23 C -1.4 -23 -0.8 -18.6 -1.6 -14 Z';
  const inner = 'M-3.9 -14.6 C -4.9 -17.8 -4.6 -21 -3.5 -21 C -2.6 -21 -2.3 -18 -2.6 -15 Z';
  return (
    <g transform={`scale(${size})`}>
      <defs>
        <radialGradient id={`mtf${u}`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor={v('--white')} /><stop offset="0.55" stopColor={v('--fur-100')} /><stop offset="1" stopColor={v('--fur-300')} />
        </radialGradient>
        <linearGradient id={`mte${u}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--white')} /><stop offset="1" stopColor={v('--fur-300')} /></linearGradient>
        <radialGradient id={`mtc${u}`}><stop offset="0" stopColor={v('--blush')} stopOpacity="0.9" /><stop offset="1" stopColor={v('--blush')} stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse rx="6.6" ry="1.5" fill={v('--ink-900')} opacity="0.18" />
      {[1, -1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}><path d={ear} fill={`url(#mte${u})`} {...rim} /><path d={inner} fill={v('--ear-pink')} /></g>
      ))}
      <path d="M-5.4 -0.4 C -6.2 -5 -3.8 -7.4 0 -7.4 C 3.8 -7.4 6.2 -5 5.4 -0.4 Z" fill={fur} {...rim} />
      <ellipse cy="-10.8" rx="7.2" ry="5.7" fill={fur} {...rim} />
      <path d={pair(2.6, -11.2, 1.5)} fill={v('--ink-900')} />
      <path d={pair(2.15, -11.85, 0.55)} fill={v('--white')} />
      <path d="M-0.9 -9.2 Q 0 -9.7 0.9 -9.2 Q 0.6 -8.4 0 -8.3 Q -0.6 -8.4 -0.9 -9.2 Z" fill={v('--ear-pink')} />
      <path d="M-1.2 -7.6 Q -0.6 -7 0 -7.6 Q 0.6 -7 1.2 -7.6" fill="none" stroke={v('--ink-900')} strokeWidth="0.45" strokeLinecap="round" strokeLinejoin="round" />
      {[-4.5, 4.5].map((x) => <circle key={x} cx={x} cy="-8.8" r="1.7" fill={`url(#mtc${u})`} />)}
    </g>
  );
}

function MiniCarrot({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M0 -9 C 3.6 -9 5.4 -6 4.2 -2.4 L0.6 7.8 C 0 9.3 -1.2 9.3 -1.5 7.8 L-4.2 -2.4 C -5.4 -6 -3.6 -9 0 -9 Z" fill={v('--carrot-500')} />
      <path d="M0 -8.7 C -1.8 -12 -4.2 -13.2 -6 -12.6 C -3.6 -11.4 -1.8 -10.2 -0.6 -8.4 Z M0 -8.7 C 0.6 -12.6 2.4 -14.4 4.2 -14.4 C 3 -12 1.8 -10.2 0.6 -8.4 Z" fill={v('--leaf-500')} />
    </g>
  );
}

function Check({ x, y, r }: { x: number; y: number; r: number }) {
  const k = r / 10;
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={v('--success-500')} stroke={v('--white')} strokeWidth={1.6 * k} />
      <path d={`M${x - 4.4 * k} ${y + 0.2 * k} L${x - 1.2 * k} ${y + 3.4 * k} L${x + 4.6 * k} ${y - 3 * k}`} stroke={v('--white')} strokeWidth={2.6 * k} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** A small grass board: cols × rows tiles with a darker edge, the game the devices open. */
function Board({ x, y, cols, rows, w, h, gap }: { x: number; y: number; cols: number; rows: number; w: number; h: number; gap: number }) {
  const cells: ReactNode[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const cx = x + c * (w + gap), cy = y + r * (h + gap);
    cells.push(<rect key={`e${r}${c}`} x={cx} y={cy + 1.6} width={w} height={h} rx={w * 0.2} fill={v('--grass-700')} />,
      <rect key={`f${r}${c}`} x={cx} y={cy} width={w} height={h} rx={w * 0.2} fill={v((r + c) % 2 ? '--grass-300' : '--grass-400')} />);
  }
  return <>{cells}</>;
}

/** A child's hand tapping with its fingertip at 0,0 (ChildHand, scaled to these pictures). */
const Hand = ({ sleeve }: { sleeve: string }) => <g transform="scale(0.6)"><ChildHand sleeve={sleeve} /></g>;
const HAND_BOX: Box = [-9, -2, 20, 30];

/* ---------------- „Pornește dintr-o atingere”: one tap on the class board (then on a tablet) opens the game ---------------- */

/**
 * The pupils, shaded like the mascots (a soft light from the upper left and a darker rim, two shared gradients laid
 * over the flat colours). One seen from behind (shirt, neck, ears, hair), shoulders' base at 0,12; one looking back
 * over the shoulder with a smile. Colours from --_shirt/--_skin/--_hair.
 */
const SHIRT = 'M-9.4 14 C -9.4 5.4 -6.2 1.6 0 1.6 C 6.2 1.6 9.4 5.4 9.4 14 Z';
const LIT = (d: string) => <><path d={d} fill="url(#tap-rim)" /><path d={d} fill="url(#tap-lit)" /></>;
const HEAD = 'M0 -11.7 a5.3 5.3 0 1 0 0.01 0 Z';
const PUPILS = (
  <>
    <radialGradient id="tap-lit" cx="0.32" cy="0.22" r="0.62">
      <stop offset="0" stopColor={v('--white')} stopOpacity="0.55" /><stop offset="1" stopColor={v('--white')} stopOpacity="0" />
    </radialGradient>
    <radialGradient id="tap-rim" cx="0.42" cy="0.32" r="0.8">
      <stop offset="0.55" stopColor={v('--ink-900')} stopOpacity="0" /><stop offset="1" stopColor={v('--ink-900')} stopOpacity="0.22" />
    </radialGradient>
    <g id="tap-pupil">
      <path d={SHIRT} fill="var(--_shirt)" />{LIT(SHIRT)}
      <rect x="-1.9" y="-1.4" width="3.8" height="3.8" rx="1.2" fill="var(--_skin)" />
      <path d={pair(5.15, -5.6, 1.35)} fill="var(--_skin)" />
      <path d={HEAD} fill="var(--_hair)" />{LIT(HEAD)}
    </g>
    <g id="tap-pupil-face">
      <path d={SHIRT} fill="var(--_shirt)" />{LIT(SHIRT)}
      <rect x="-1.9" y="-1.4" width="3.8" height="3.8" rx="1.2" fill="var(--_skin)" />
      <path d={pair(5.15, -5.6, 1.35)} fill="var(--_skin)" />
      <path d={HEAD} fill="var(--_skin)" /><path d={HEAD} fill="url(#tap-rim)" />
      {/* the hair: a cap with a fringe */}
      <path d="M-5.6 -5.2 C -6.3 -10.4 -3.3 -12.3 0 -12.3 C 3.3 -12.3 6.3 -10.4 5.6 -5.2 C 4.9 -7.4 3.4 -8.5 1.6 -8.3 C 0.4 -9.3 -2.4 -9.5 -3.9 -8 C -4.8 -7.2 -5.3 -6.3 -5.6 -5.2 Z" fill="var(--_hair)" />
      <path d="M-3.4 -10.6 C -2 -11.6 0.6 -11.8 2.2 -11" stroke={v('--white')} strokeOpacity="0.35" strokeWidth="0.9" strokeLinecap="round" fill="none" />
      {/* the face: glossy eyes, pink cheeks, a smile */}
      <path d={pair(1.9, -5.9, 0.85)} fill={v('--ink-900')} />
      <path d={pair(1.65, -6.25, 0.3)} fill={v('--white')} />
      <path d={pair(3.2, -4.4, 1)} fill={v('--blush')} opacity="0.6" />
      <path d="M-1.15 -3.9 Q 0 -2.8 1.15 -3.9" stroke={v('--ink-900')} strokeWidth="0.55" strokeLinecap="round" fill="none" />
    </g>
  </>
);
const pupil = (shirt: string, skin: string, hair: string) => st({ '--_shirt': v(shirt), '--_skin': v(skin), '--_hair': v(hair) });

/**
 * The interactive board shows the library; a child's finger taps the green tile and the game grows out of it to fill
 * the board while a stopwatch moves only a quarter turn; a pupil in the class below puts a hand up (with a pencil).
 * Then the same tap on the tablet on the teacher's desk. Poster: both games open, the stopwatch at a quarter turn with
 * a check, the hand up. The class is seen from behind, two rows of desks, and two pupils look back at us with a smile;
 * the frame ends under the front pupils' shoulders, so nobody is cut off.
 */
export function Tap() {
  const still = (
    <>
      <defs>{PUPILS}</defs>
      <g className={css.deco}>
        <path d="M30 112 h50 v8 h-50 Z M92 112 h48 v8 h-48 Z" fill={v('--wood-800')} />
        <path d="M30 112 h50 v5 h-50 Z M92 112 h48 v5 h-48 Z" fill={v('--wood-600')} />
        <use href="#tap-pupil" transform="translate(54 125) scale(0.9)" style={pupil('--sky-400', '--dusk-200', '--wood-800')} />
        <g transform="translate(120 125) scale(0.9)">
          <use href="#tap-pupil-face" style={pupil('--grass-500', '--bear-500', '--ink-900')} />
          <path d="M-0.6 -11.8 L-5 -14.6 L-4.6 -9.4 Z M0.6 -11.8 L5 -14.6 L4.6 -9.4 Z" fill={v('--apple-500')} />
        </g>
        <path d="M4 133 h64 v8 h-64 Z M76 133 h62 v8 h-62 Z" fill={v('--wood-800')} />
        <path d="M4 133 h64 v5 h-64 Z M76 133 h62 v5 h-62 Z" fill={v('--wood-600')} />
        <g transform="translate(34 150) scale(1.15)">
          <use href="#tap-pupil-face" style={pupil('--sun-400', '--muzzle-200', '--carrot-700')} />
          <path d="M-4.8 -3.6 C -6.4 0 -6.2 3.4 -5 6.6 M4.8 -3.6 C 6.4 0 6.2 3.4 5 6.6" stroke={v('--carrot-700')} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d={pair(5.05, 7.4, 1.3)} fill={v('--dir-up')} />
        </g>
        <use href="#tap-pupil" transform="translate(94 150) scale(1.15)" style={pupil('--violet-500', '--wood-400', '--ink-700')} />
        <path d="M148 106 h3.4 v36 h-3.4 Z M192 106 h3.4 v36 h-3.4 Z" fill={v('--wood-800')} />
        <rect x="143" y="101.5" width="57" height="5" rx="2" fill={v('--wood-600')} />
      </g>
      {/* the board on the wall, its pen tray, the library on screen */}
      <rect x="10" y="8" width="134" height="84" rx="7" fill={v('--night-700')} />
      <rect x="16" y="14" width="122" height="72" rx="3" fill={v('--sky-100')} />
      <rect x="22" y="94" width="110" height="5" rx="2.5" fill={v('--wood-600')} />
      <rect x="34" y="91" width="14" height="3" rx="1.5" fill={v('--apple-500')} /><rect x="52" y="91" width="14" height="3" rx="1.5" fill={v('--dir-up')} />
      <rect x="24" y="20" width="30" height="5" rx="2.5" fill={v('--violet-300')} />
      {([['--grass-400', 24], ['--sky-400', 62], ['--ear-pink', 100]] as const).map(([c, x]) => (
        <g key={x}>
          <rect x={x} y="34" width="30" height="30" rx="6" fill={v(c)} />
          <path d={`M${x + 12} 43 L${x + 20} 49 L${x + 12} 55 Z`} fill={v('--white')} stroke={v('--white')} strokeWidth="2" strokeLinejoin="round" />
          <rect x={x + 5} y="69" width="20" height="4" rx="2" fill={v('--ink-300')} />
        </g>
      ))}
      {/* the stopwatch's case and face (the needle, the elapsed quarter and the check move) */}
      <rect x="169" y="12" width="6" height="6" rx="1.5" fill={v('--ink-700')} />
      <circle cx="172" cy="32" r="14" fill={v('--sun-400')} />
      <circle cx="172" cy="32" r="10.5" fill={v('--white')} />
      <path d="M172 23 v2 M181 32 h-2 M172 41 v-2 M163 32 h2" stroke={v('--ink-300')} strokeWidth="1.4" strokeLinecap="round" />
      {/* the tablet on the desk: the same library */}
      <rect x="150" y="68" width="46" height="34" rx="5" fill={v('--night-700')} />
      <rect x="154" y="72" width="38" height="26" rx="2" fill={v('--sky-100')} />
      <rect x="158" y="77" width="12" height="12" rx="3" fill={v('--grass-400')} /><rect x="176" y="77" width="12" height="12" rx="3" fill={v('--ear-pink')} />
      <rect x="159" y="92" width="10" height="2.5" rx="1.25" fill={v('--ink-300')} /><rect x="177" y="92" width="10" height="2.5" rx="1.25" fill={v('--ink-300')} />
    </>
  );
  return (
    <Stage box={[0, 0, 200, 170]} t="6.4s" still={still}>
      {/* the pupil's arm (behind the shirt, which has its colour), holding a pencil */}
      <Sprite at={[100.9, 153.45]} box={[92, 126, 18, 30]} anim="tapArm" rest={{ rotate: '14deg' }}>
        <g className={css.deco} transform="translate(100.9 153.45) scale(1.15)">
          <path d="M-2.2 0.6 L-1.6 -17.4 Q 0 -19.2 1.6 -17.4 L 2.4 0.6 Z" fill={v('--violet-500')} />
          <g transform="translate(0 -19.6) rotate(24)">
            <rect x="-1.1" y="-9" width="2.2" height="8" fill={v('--sun-400')} />
            <path d="M-1.1 -9 L0 -11.4 L1.1 -9 Z" fill={v('--wood-400')} />
          </g>
          <circle cy="-19.8" r="2.6" fill={v('--wood-400')} />
        </g>
      </Sprite>
      {/* the tap's ring: first on the board's green tile, then (smaller) on the tablet's */}
      <Sprite at={[39, 49]} box={[30, 40, 18, 18]} anim="tapRipple" rest={{ opacity: 0 }}>
        <circle cx="39" cy="49" r="6" fill="none" stroke={v('--white')} strokeWidth="2.5" />
      </Sprite>
      {/* the game, grown out of the green tile; Țup hops onto the next tile */}
      <Sprite at={[26.6, 48.7]} box={[16, 14, 122, 72]} anim="tapGameA" nested={
        <Sprite at={[76, 73]} box={[66, 48, 20, 27]} anim="tapTup"><g transform="translate(76 73)"><MiniTup size={1.15} /></g></Sprite>
      }>
        <rect x="16" y="14" width="122" height="72" rx="3" fill={v('--grass-500')} />
        <Board x={21} y={19} cols={3} rows={2} w={34} h={28} gap={4} />
        <g transform="translate(38 37)"><ellipse cy="5" rx="9" ry="2" fill={v('--ink-900')} opacity="0.15" /><path d="M-9 4 C -10 -4 -4 -8 1 -7 C 7 -6 10 -1 9 4 Z" fill={v('--stone-500')} /><path d="M-6 -1 C -4 -5 0 -6 3 -5" stroke={v('--stone-300')} strokeWidth="2" fill="none" strokeLinecap="round" /></g>
        <MiniCarrot x={114} y={65} size={1.2} />
      </Sprite>
      {/* the stopwatch: only a quarter turn, then a check */}
      <Sprite at={[175, 29]} box={[172, 25.5, 6.5, 6.5]} anim="tapWedge">
        <path d="M172 32 V25.5 A6.5 6.5 0 0 1 178.5 32 Z" fill={v('--sun-100')} />
      </Sprite>
      <Sprite at={[172, 32]} box={[169, 22, 6, 13]} anim="tapNeedle" rest={{ rotate: '90deg' }}>
        <path d="M172 32 V23.5" stroke={v('--ink-900')} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="172" cy="32" r="1.8" fill={v('--ink-900')} />
      </Sprite>
      <Sprite at={[184, 44]} box={[176, 36, 16, 16]} anim="tapCheck"><Check x={184} y={44} r={7} /></Sprite>
      <Sprite at={[159.8, 82.1]} box={[154, 72, 38, 26]} anim="tapGameB">
        <rect x="154" y="72" width="38" height="26" rx="2" fill={v('--grass-500')} />
        <Board x={157} y={74.5} cols={3} rows={2} w={10} h={9} gap={2.5} />
        <g transform="translate(174 96)"><MiniTup size={0.78} /></g>
      </Sprite>
      <Sprite at={[0, 0]} box={HAND_BOX} anim="tapHand" rest={{ opacity: 0 }}><Hand sleeve="--violet-500" /></Sprite>
    </Stage>
  );
}

/* ---------------- „Doar jocul pe ecran”: no ads; the progress stays on this device ---------------- */

/**
 * At the kitchen table: a child (seen over the shoulder) plays on a tablet propped up beside a grown-up's steaming
 * mug. The screen shows only the game, a path of levels. An advert that tries to pop up over the screen is crossed out
 * and drifts away; a sticker lands on the next level and a house-with-a-lock badge says the progress stays on this
 * tablet. Poster: the crossed-out advert drifting off at the edge, the sticker on the path, the badge on. A window, a
 * lamp and the wall above go on upwards, so a tall pane is still a kitchen.
 */
export function Calm() {
  const nodes = [[80, 77], [101, 67], [80, 57], [101, 47]] as const;
  const still = (
    <>
      <g className={css.deco}>
        {/* the window, its curtain and a pot of basil on the sill; the lamp over the table */}
        <rect x="10" y="-60" width="44" height="90" rx="3" fill={v('--white')} />
        <rect x="14" y="-56" width="36" height="82" rx="1.5" fill={v('--sky-100')} />
        <path d="M32 -56 V26 M14 -12 H50" stroke={v('--white')} strokeWidth="2.4" />
        <path d="M6 -64 C 16 -40 20 -6 13 32 L4 32 Z" fill={v('--violet-300')} />
        <rect x="6" y="29" width="52" height="4" rx="2" fill={v('--white')} />
        <path d="M38 29 l1.4 -7 h7.2 l1.4 7 Z" fill={v('--carrot-700')} />
        <path d="M43 22 C 39 18 39 14 42 12 C 44 15 44 18 43 22 Z M43 22 C 47 18 48 15 46 13 C 43 15 43 18 43 22 Z" fill={v('--leaf-500')} />
        <path d="M92 -200 V2" stroke={v('--ink-500')} strokeWidth="1.2" />
        <path d="M84 2 h16 l5 9 h-26 Z" fill={v('--sun-400')} strokeLinejoin="round" />
        <path d="M88 11 a4 3 0 0 0 8 0" fill={v('--sun-100')} />
        <rect x="118" y="-72" width="34" height="3" rx="1.5" fill={v('--wood-600')} />
        <rect x="124" y="-84" width="9" height="12" rx="2.5" fill={v('--cream-100')} stroke={v('--wood-600')} strokeWidth="1" />
        <rect x="137" y="-81" width="8" height="9" rx="2" fill={v('--apple-500')} />
      </g>
      {/* the table */}
      <rect x="-60" y="94" width="280" height="6" fill={v('--wood-400')} />
      <rect x="-60" y="100" width="280" height="60" fill={v('--wood-600')} />
      {/* the tablet on its stand, the game on screen: a path of levels, two done, the third next */}
      <path d="M96 92 L106 92 L100 70 Z" fill={v('--night-500')} />
      <rect x="68" y="27" width="46" height="66" rx="6" fill={v('--night-700')} />
      <rect x="72" y="32" width="38" height="56" rx="3" fill={v('--sky-100')} />
      <rect x="76" y="36" width="14" height="3.4" rx="1.7" fill={v('--violet-300')} />
      <path d={`M${nodes.map(([x, y]) => `${x} ${y}`).join(' L')}`} fill="none" stroke={v('--ink-300')} strokeWidth="1.8" strokeDasharray="2.6 2.6" />
      {nodes.map(([x, y], i) => (i < 2
        ? <g key={i}><circle cx={x} cy={y} r="5" fill={v('--sun-400')} /><path d={`M${x - 2.2} ${y} l1.6 1.6 l2.9 -3`} stroke={v('--white')} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
        : <circle key={i} cx={x} cy={y} r="5" fill={v('--white')} stroke={v('--ink-300')} strokeWidth="1.4" />))}
      {/* the grown-up's mug */}
      <ellipse cx="134" cy="95" rx="12" ry="2" fill={v('--ink-900')} opacity="0.14" />
      <path d="M143 80 c 7 0 7 10 0 10" fill="none" stroke={v('--violet-600')} strokeWidth="3" />
      <path d="M124 76 h20 v14 a5 5 0 0 1 -5 5 h-10 a5 5 0 0 1 -5 -5 Z" fill={v('--violet-600')} />
      <ellipse cx="134" cy="76" rx="10" ry="2.4" fill={v('--violet-300')} />
      <ellipse cx="134" cy="76.4" rx="8" ry="1.6" fill={v('--wood-800')} />
      <path d="M134 89 c -3 -2.4 -4 -4.6 -2 -5.6 c 1 -0.4 1.8 0.2 2 0.8 c 0.2 -0.6 1 -1.2 2 -0.8 c 2 1 1 3.2 -2 5.6 Z" fill={v('--cream-100')} />
      {/* the child, seen over the shoulder: a yellow jumper, a bun with a red bow */}
      <path d="M12 126 C 12 106 22 99 38 99 C 54 99 64 106 64 126 Z" fill={v('--sun-400')} />
      <path d="M26 104 C 32 108 44 108 50 104" stroke={v('--sun-600')} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <rect x="34" y="92" width="8" height="9" rx="3" fill={v('--muzzle-200')} />
      <path d={pair(12.4, 87, 3)} transform="translate(38 0)" fill={v('--muzzle-200')} />
      <circle cx="38" cy="84" r="12.4" fill={v('--wood-800')} />
      <circle cx="38" cy="70.5" r="5.4" fill={v('--wood-800')} />
      <path d="M38 75 l-6 -3.4 v6.8 Z M38 75 l6 -3.4 v6.8 Z" fill={v('--apple-500')} />
    </>
  );
  return (
    <Stage box={[0, 0, 160, 120]} t="6s" still={still}>
      <Sprite at={[134, 64]} box={[126, 52, 16, 22]} anim="calmSteam" rest={{ opacity: 0.75 }}>
        <path d="M130 72 c -3 -4 3 -6 0 -10 c -2 -3 1 -5 1 -7 M138 72 c -3 -4 3 -6 0 -10 c -2 -3 1 -5 1 -7" stroke={v('--white')} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </Sprite>
      {/* the sticker that lands on level 3 */}
      <Sprite at={[80, 57]} box={[73, 50, 14, 14]} anim="calmSticker">
        <circle cx="80" cy="57" r="6.6" fill={v('--white')} stroke={v('--sun-600')} strokeWidth="0.8" />
        <circle cx="80" cy="57" r="5" fill={v('--violet-100')} />
        <path d={STAR} transform="translate(80 57) scale(0.62)" fill={v('--sun-400')} />
      </Sprite>
      {/* „stays on this device”: a house with a lock on the tablet's corner */}
      <Sprite at={[113, 30]} box={[103, 20, 20, 20]} anim="calmHome">
        <circle cx="113" cy="30" r="9" fill={v('--violet-600')} stroke={v('--white')} strokeWidth="1.8" />
        <path d="M107.6 30.6 L113 25.6 L118.4 30.6 V35.4 H107.6 Z" fill={v('--white')} strokeLinejoin="round" />
        <rect x="111" y="31" width="4" height="3.3" rx="0.8" fill={v('--violet-600')} />
        <path d="M111.9 31 V30 a1.1 1.1 0 0 1 2.2 0 V31" stroke={v('--violet-600')} strokeWidth="1" fill="none" />
      </Sprite>
      {/* the advert that tried to pop up: crossed out, it drifts away */}
      <Sprite at={[0, 0]} box={[-17, -13, 34, 26]} anim="calmAd" rest={{ translate: '142% 16%', rotate: '12deg' }}>
        <rect x="-14" y="-10" width="28" height="20" rx="4" fill={v('--white')} stroke={v('--ink-300')} strokeWidth="1.4" />
        <path d="M-9.5 -2.6 h3.2 l5.4 -4 v11.6 l-5.4 -4 h-3.2 Z" fill={v('--carrot-500')} strokeLinejoin="round" />
        <rect x="3" y="-4.5" width="7" height="2.4" rx="1.2" fill={v('--ink-300')} /><rect x="3" y="0.5" width="5" height="2.4" rx="1.2" fill={v('--ink-300')} />
        <circle r="11.5" fill="none" stroke={v('--apple-500')} strokeWidth="2.6" />
        <path d="M-8 -8 L8 8" stroke={v('--apple-500')} strokeWidth="2.6" strokeLinecap="round" />
      </Sprite>
    </Stage>
  );
}

/* ---------------- „Merge și fără internet”: download once over Wi-Fi, then play without it ---------------- */

const wifiArc = (r: number) => `M${124 - r * 0.707} ${62 - r * 0.707} A${r} ${r} 0 0 1 ${124 + r * 0.707} ${62 - r * 0.707}`;
const Cloud = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M-14 4 C -18 4 -18 -3 -13 -3 C -13 -9 -4 -10 -2 -5 C 0 -11 10 -10 10 -3 C 16 -4 17 4 12 4 Z" fill={v('--white')} opacity="0.9" />
);

/**
 * At the grandparents' in the village (a house behind the tablet, a well with its sweep pole, „cumpănă”, a stork in
 * the sky): Wi-Fi lights up and the game streams into the tablet (a bar fills, the Poiana leaf pops); then the Wi-Fi is
 * crossed out and Țup keeps hopping on screen, with a check. Poster: Wi-Fi grey and crossed out, the game on, the check.
 */
export function Offline() {
  const still = (
    <>
      <g className={css.deco}>
        {/* the sky goes on upwards for tall panes: clouds and a stork flying home */}
        <Cloud x={132} y={10} s={0.8} /><Cloud x={24} y={-34} /><Cloud x={128} y={-78} s={1.2} />
        <g transform="translate(60 -24)">
          <path d="M-12 0 C -6 -2 4 -2 10 0 C 4 2 -6 2 -12 0 Z" fill={v('--white')} />
          <path d="M-4 -1 C -8 -8 -14 -10 -20 -9 C -14 -6 -9 -3 -4 0 Z M0 -1 C 2 -7 8 -11 14 -12 C 10 -7 5 -3 1 0 Z" fill={v('--white')} />
          <path d="M-20 -9 C -18 -9 -16 -8 -14.6 -7 L-17 -6 Z M14 -12 C 12 -10 11 -9 10 -7.6 L12.6 -8.4 Z" fill={v('--ink-900')} />
          <path d="M10 0 L17 -1.6 L10.6 1 Z M-12 0.4 L-19 3.6 M-12 0.8 L-18.6 4.8" stroke={v('--apple-500')} strokeWidth="1.1" fill={v('--apple-500')} strokeLinecap="round" />
        </g>
        <path className={css.ground} d="M-60 103 C 26 95 64 93 100 97 C 126 100 146 97 220 90 V 160 H -60 Z" fill={v('--grass-300')} />
        {/* the village house: white walls, a blue plinth, a tiled roof, a chimney, one window */}
        <rect x="5" y="76" width="4" height="9" fill={v('--earth-500')} />
        <path d="M-2 88 L16 73 L34 88 Z" fill={v('--apple-700')} strokeLinejoin="round" />
        <rect x="1" y="87" width="30" height="16" fill={v('--white')} />
        <rect x="1" y="99" width="30" height="4" fill={v('--sky-400')} />
        <rect x="6" y="90" width="9" height="7" rx="1" fill={v('--sky-200')} stroke={v('--wood-600')} strokeWidth="1.4" />
        {/* the well and its sweep pole: post, beam (rope end up), counterweight, rope and bucket */}
        <path d="M154 106 V78 M128 68 L161 81" stroke={v('--wood-800')} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        <path d="M128 68 V88" stroke={v('--ink-500')} strokeWidth="0.9" />
        <rect x="125.5" y="87" width="5" height="4.5" rx="1" fill={v('--stone-500')} />
        <rect x="157" y="79" width="5" height="6" rx="1" fill={v('--stone-700')} transform="rotate(22 159.5 82)" />
        <rect x="121" y="94" width="15" height="11" rx="1.5" fill={v('--wood-600')} />
        <path d="M121 98 h15 M121 101.5 h15" stroke={v('--wood-800')} strokeWidth="0.8" />
      </g>
      <rect x="22" y="16" width="66" height="90" rx="10" fill={v('--night-700')} />
      <rect x="28" y="24" width="54" height="72" rx="4" fill={v('--sky-100')} />
      <circle cx="55" cy="101" r="1.8" fill={v('--night-500')} />
      <rect x="36" y="70" width="38" height="7" rx="3.5" fill={v('--ink-100')} />
      {[10, 19, 28].map((r) => <path key={r} d={wifiArc(r)} stroke={v('--stone-300')} strokeWidth="5" fill="none" strokeLinecap="round" />)}
      <circle cx="124" cy="62" r="3.6" fill={v('--stone-300')} />
    </>
  );
  return (
    <Stage box={[0, 0, 160, 120]} t="6.4s" still={still}>
      {/* first time: downloading (the bar fills, the leaf pops) */}
      <Sprite at={[55, 46]} box={[44, 31, 22, 30]} anim="offLeaf">
        <path d="M55 32 C 68 36 70 52 57 60 C 44 56 42 40 55 32 Z" fill={v('--leaf-500')} />
        <path d="M55 36 C 56 44 57 50 57 58" stroke={v('--grass-300')} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </Sprite>
      <Sprite at={[36, 73.5]} box={[36, 70, 38, 7]} anim="offBar"><rect x="36" y="70" width="38" height="7" rx="3.5" fill={v('--success-500')} /></Sprite>
      {/* after that: the game, with no connection */}
      <Sprite at={[55, 60]} box={[28, 24, 54, 72]} anim="offGame" nested={
        <Sprite at={[55, 64]} box={[45, 39, 20, 27]} anim="offTup"><g transform="translate(55 64)"><MiniTup size={0.9} /></g></Sprite>
      }>
        <rect x="28" y="24" width="54" height="72" rx="4" fill={v('--grass-500')} />
        <Board x={31} y={36} cols={3} rows={3} w={14} h={14} gap={3} />
        <MiniCarrot x={72} y={42} size={0.9} />
      </Sprite>
      <Sprite at={[86, 20]} box={[76, 10, 20, 20]} anim="offCheck"><Check x={86} y={20} r={9} /></Sprite>
      {/* the data on its way in: three dots from the Wi-Fi to the screen */}
      <Sprite at={[112, 46]} box={[108, 38, 28, 12]} anim="offDots" rest={{ opacity: 0 }}>
        {[[112, 46], [122, 44.2], [132, 42.4]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" fill={v('--success-500')} />)}
      </Sprite>
      <Sprite at={[124, 48]} box={[100, 31, 48, 35]} anim="offWave" rest={{ opacity: 0 }}>
        {[10, 19, 28].map((r) => <path key={r} d={wifiArc(r)} stroke={v('--success-500')} strokeWidth="5" fill="none" strokeLinecap="round" />)}
        <circle cx="124" cy="62" r="3.6" fill={v('--success-500')} />
      </Sprite>
      <Sprite at={[102, 30]} box={[101, 26.6, 54, 6.8]} anim="offSlash" rest={{ rotate: '42deg' }}>
        <rect x="102" y="27.25" width="52" height="5.5" rx="2.75" fill={v('--apple-500')} stroke={v('--white')} strokeWidth="1.2" />
      </Sprite>
    </Stage>
  );
}

/* ---------------- „Ce urmează”: dashed outlines that colour in piece by piece, then a small rule plays ---------------- */

/** The three pictures share one frame, so the three panes are the same height. */
const COMING_BOX: Box = [4, 4, 232, 114];
const PENCIL_BOX: Box = [-4, -41, 37, 45];

/** The pencil that inks the dashed outlines (tip at 0,0, leaning right). */
function Pencil() {
  return (
    <g transform="rotate(-52)">
      <path d="M0 0 L9 -3.4 V3.4 Z" fill={v('--wood-400')} />
      <path d="M0 0 L3.4 -1.3 V1.3 Z" fill={v('--ink-900')} />
      <rect x="9" y="-3.4" width="30" height="6.8" fill={v('--sun-400')} />
      <rect x="9" y="0.8" width="30" height="2.6" fill={v('--sun-600')} />
      <rect x="39" y="-3.7" width="4.6" height="7.4" rx="0.8" fill={v('--stone-300')} />
      <rect x="43" y="-3.4" width="5.4" height="6.8" rx="2.4" fill={v('--ear-pink')} />
    </g>
  );
}

/** Șiruri numerice: Țup climbs the 1-2-3 steps; the „?” step rises as 4 and Țup lands on top. Poster: on block 4. */
export function Sequence() {
  const blocks = [0, 1, 2, 3].map((i) => ({ x: 52 + i * 44, h: 26 + i * 14 }));
  const block = (x: number, h: number, n: number) => (
    <>
      <rect x={x} y={104 - h} width="36" height={h} rx="6" fill={v('--sun-600')} />
      <rect x={x} y={104 - h} width="36" height={h - 4} rx="6" fill={v('--sun-400')} />
      <text x={x + 18} y={104 - h + 19} textAnchor="middle" fontSize="18" fill={v('--ink-900')} style={DISPLAY}>{n}</text>
    </>
  );
  return (
    <Stage box={COMING_BOX} t="7s" still={<rect x="14" y="103" width="212" height="3" rx="1.5" fill={v('--ink-900')} opacity="0.1" />}>
      <Sprite at={[136, 70]} box={[50, 34, 172, 72]} anim="seqOutline" rest={{ opacity: 0 }}>
        {blocks.map(({ x, h }, i) => <rect key={i} x={x} y={104 - h} width="36" height={h} rx="6" {...DASH} />)}
      </Sprite>
      <Sprite at={[202, 72]} box={[192, 56, 20, 24]} anim="seqAsk" rest={{ opacity: 0 }}>
        <text x="202" y="78" textAnchor="middle" fontSize="26" fill={v('--violet-500')} style={DISPLAY}>?</text>
      </Sprite>
      {blocks.slice(0, 3).map(({ x, h }, i) => (
        <Sprite key={i} at={[x + 18, 104 - h / 2]} box={[x, 104 - h, 36, h]} anim={`seqInk${i}`}>{block(x, h, i + 1)}</Sprite>
      ))}
      <Sprite at={[202, 104]} box={[184, 36, 36, 68]} anim="seqRise">{block(184, 68, 4)}</Sprite>
      <Sprite at={[202, 36]} box={[190, 0, 24, 38]} anim="seqTup"><g transform="translate(202 36)"><MiniTup size={1.45} /></g></Sprite>
      <Sprite at={[202, 17]} box={[174, 6, 56, 20]} anim="seqSpark">
        <path d={STAR} transform="translate(222 14) scale(0.9)" fill={v('--sun-400')} />
        <path d={STAR} transform="translate(182 20) scale(0.6)" fill={v('--dir-left')} />
      </Sprite>
      <Sprite at={[0, 0]} box={PENCIL_BOX} anim="seqPencil" rest={{ opacity: 0 }}><Pencil /></Sprite>
    </Stage>
  );
}

/** A page of the squared Romanian school notebook („caiet de matematică”): 6-unit squares, the red margin on the right, as in Romanian notebooks. */
const GRID = [
  ...Array.from({ length: 12 }, (_, i) => `M94 ${48 + i * 6} H226`),
  ...Array.from({ length: 22 }, (_, i) => `M${98 + i * 6} 44 V116`),
].join(' ');
const APPLE = 'M50 34 C 40 26, 20 28, 20 52 C 20 72, 34 86, 44 84 C 47 83, 53 83, 56 84 C 66 86, 80 72, 80 52 C 80 28, 60 26, 50 34 Z';
const SPEAKER = 'M114 19 h5 l7 -6 v22 l-7 -6 h-5 Z';
const APPLES = ['translate(-4 26) scale(0.74)', 'translate(30 34) scale(0.66)'] as const;

/** Limba română: the syllables ME and RE drop in with a sound each, then join into MERE under two apples. */
export function Syllables() {
  const tile = (s: string, x: number) => (
    <>
      <rect x={x} y="56" width="50" height="44" rx="9" fill={v('--violet-600')} />
      <rect x={x} y="56" width="50" height="40" rx="9" fill={v('--white')} />
      <text x={x + 25} y="85" textAnchor="middle" fontSize="24" fill={v('--violet-700')} style={DISPLAY}>{s}</text>
    </>
  );
  const still = (
    <g className={css.deco} transform="rotate(-2 160 80)">
      <rect x="93" y="44" width="134" height="74" rx="3" fill={v('--ink-900')} opacity="0.08" transform="translate(1.5 2.5)" />
      <rect x="93" y="44" width="134" height="74" rx="3" fill={v('--white')} />
      <path d={GRID} stroke={v('--sky-200')} strokeWidth="0.8" fill="none" />
      <path d="M213 44 V118" stroke={v('--apple-500')} strokeWidth="1.3" />
    </g>
  );
  return (
    <Stage box={COMING_BOX} t="7s" still={still}>
      <Sprite at={[110, 60]} box={[4, 8, 210, 100]} anim="sylOutline" rest={{ opacity: 0 }}>
        <g transform={APPLES[0]}><path d={APPLE} {...DASH} strokeWidth="2.7" strokeDasharray="5.4 4" /></g>
        <g transform={APPLES[1]}><path d={APPLE} {...DASH} strokeWidth="3" strokeDasharray="6 4.5" /></g>
        <path d={SPEAKER} {...DASH} />
        <rect x="100" y="52" width="110" height="52" rx="12" {...DASH} />
      </Sprite>
      {APPLES.map((tr, i) => (
        <Sprite key={i} at={[46.8, 90.8]} box={i ? [42, 40, 44, 54] : [8, 34, 54, 60]} anim={`sylApple${i}`}>
          <g transform={tr}><Apple /></g>
        </Sprite>
      ))}
      <Sprite at={[120, 24]} box={[110, 10, 18, 28]} anim="sylInk">
        <path d={SPEAKER} fill={v('--ink-900')} stroke={v('--white')} strokeWidth="1.5" strokeLinejoin="round" />
      </Sprite>
      <Sprite at={[132, 24]} box={[124, 8, 20, 32]} anim="sylWave">
        {[6, 11, 16].map((r) => (
          <path key={r} d={`M${125 + r * 0.64} ${24 - r * 0.77} A${r} ${r} 0 0 1 ${125 + r * 0.64} ${24 + r * 0.77}`}
            stroke={v('--dir-up')} strokeWidth="3" fill="none" strokeLinecap="round" />
        ))}
      </Sprite>
      <Sprite at={[129, 78]} box={[104, 56, 50, 44]} anim="sylMe">{tile('ME', 104)}</Sprite>
      <Sprite at={[181, 78]} box={[156, 56, 50, 44]} anim="sylRe">{tile('RE', 156)}</Sprite>
      <Sprite at={[104, 110.25]} box={[104, 108, 102, 4.5]} anim="sylLine">
        <rect x="104" y="108" width="102" height="4.5" rx="2.25" fill={v('--success-500')} />
      </Sprite>
      <Sprite at={[0, 0]} box={PENCIL_BOX} anim="sylPencil" rest={{ opacity: 0 }}><Pencil /></Sprite>
    </Stage>
  );
}

/**
 * Modele și secvențe: circle, triangle, circle… strung on a red-and-white mărțișor cord with tassels; a child's finger
 * lifts the missing triangle from the tray, it snaps into place and a wave runs along the string.
 */
export function Pattern() {
  const tri = 'M0 -12 L12.5 9.5 L-12.5 9.5 Z';
  const bead = (i: number) => (
    <g key={i} transform={`translate(${30 + i * 36} 44)`}>
      {i % 2
        ? <path d={tri} fill={v('--dir-up')} stroke={v('--dir-up')} strokeWidth="3" strokeLinejoin="round" />
        : <><circle r="12" fill={v('--apple-500')} /><ellipse cx="-4" cy="-4.5" rx="3.2" ry="2.2" fill={v('--white')} opacity="0.45" /></>}
    </g>
  );
  return (
    <Stage box={COMING_BOX} t="7s" still={null}>
      <Sprite at={[120, 70]} box={[10, 28, 220, 88]} anim="patOutline" rest={{ opacity: 0 }}>
        <path d="M14 44 H226" {...DASH} />
        {[0, 1, 2, 3, 4, 5].map((i) => (i % 2
          ? <path key={i} d={tri} transform={`translate(${30 + i * 36} 44)`} {...DASH} />
          : <circle key={i} cx={30 + i * 36} cy="44" r="12" {...DASH} />))}
        <rect x="66" y="78" width="108" height="34" rx="12" {...DASH} />
      </Sprite>
      <Sprite at={[120, 50]} box={[4, 40, 232, 20]} anim="patCord">
        <path d="M14 44 H226 M11 45 l-4 10 M13.5 46 l-1 10.5 M229 45 l4 10 M226.5 46 l1 10.5" stroke={v('--apple-700')} strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M14 44 H226 M11 45 l-4 10 M229 45 l4 10" stroke={v('--white')} strokeWidth="3.6" strokeLinecap="round" fill="none" />
        <path d="M14 44 H226" stroke={v('--apple-500')} strokeWidth="3.6" strokeDasharray="3.6 3.6" fill="none" />
      </Sprite>
      <Sprite at={[48, 44]} box={[16, 30, 64, 28]} anim="patBeadsA">{[0, 1].map(bead)}</Sprite>
      <Sprite at={[138, 44]} box={[88, 30, 100, 28]} anim="patBeadsB">{[2, 3, 4].map(bead)}</Sprite>
      <Sprite at={[120, 95]} box={[64, 76, 112, 38]} anim="patTray">
        <rect x="66" y="78" width="108" height="34" rx="12" fill={v('--cream-100')} stroke={v('--earth-300')} strokeWidth="2" />
        <rect x="77" y="84" width="22" height="22" rx="4" fill={v('--sun-400')} />
        <circle cx="152" cy="95" r="11" fill={v('--grass-500')} />
      </Sprite>
      <Sprite at={[210, 44]} box={[196, 30, 28, 26]} anim="patPick">
        <path d={tri} transform="translate(210 44)" fill={v('--dir-up')} stroke={v('--dir-up')} strokeWidth="3" strokeLinejoin="round" />
      </Sprite>
      <Sprite at={[210, 20]} box={[186, 10, 48, 20]} anim="patSpark">
        <path d={STAR} transform="translate(226 22) scale(0.8)" fill={v('--sun-400')} />
        <path d={STAR} transform="translate(194 18) scale(0.55)" fill={v('--dir-left')} />
      </Sprite>
      <Sprite at={[0, 0]} box={PENCIL_BOX} anim="patPencil" rest={{ opacity: 0 }}><Pencil /></Sprite>
      <Sprite at={[0, 0]} box={HAND_BOX} anim="patHand" rest={{ opacity: 0 }}><Hand sleeve="--water-400" /></Sprite>
    </Stage>
  );
}

const PICTURES = { tap: Tap, calm: Calm, offline: Offline, sequence: Sequence, syllables: Syllables, pattern: Pattern } as const;
export type PictureName = keyof typeof PICTURES;

/** One picture by name (the lazily loaded entry point). */
export default function Picture({ name }: { name: PictureName }) {
  const Art = PICTURES[name];
  return <Art />;
}
