import { useId, type CSSProperties, type ReactNode } from 'react';
import { ChildHand } from '@/ui/scenery/ChildHand';
import { Backdrop, Mascot, Shadow, Sparkle, Sprite, v } from './sceneParts';
import css from './scenes.module.css';

/*
 * The dioramas of the three newer games (R5): Pietrele lui Țup, Mărgelele lui Martinel and Cuvintele Ilincăi, each a
 * short, honest loop of the real game, drawn the way scenes.tsx draws the first two (a 500 × 500 unit square, one still
 * SVG, a few composited sprites, transform and opacity only, everything that moves above y 268 so the frosted plate
 * only frosts still art, the child's hand doing what a child does). The shapes are copied from each engine's own art,
 * because screens never import engine art. Each scene names its loops inline (Sprite `loop`, keyframes `lm-sc-*` in
 * keyframes.scenes.css) and shares one period (--_p); the base styles are the solved picture, which is what reduced
 * motion shows. They come in a lazily loaded chunk (dioramas.tsx), with the first two.
 */

const TEXT = { fontFamily: 'var(--font-display)', fontWeight: 800 } as const;
const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '');
const period = (s: number) => ({ '--_p': `${s}s` }) as CSSProperties;

/** The child's hand with its fingertip at (x, y), a contact shadow under the wrist, and a grip loop of its own. */
function Hand({ x, y, loop, grip }: { x: number; y: number; loop: string; grip: string }) {
  return (
    <Sprite at={[x, y]} box={[x - 22, y - 6, 58, 76]} loop={loop} innerLoop={grip} hidden under={<Shadow x={x + 6} y={y + 62} rx={18} o={1.1} />}>
      <g transform={`translate(${x} ${y}) scale(1.3)`}><ChildHand sleeve="--violet-500" /></g>
    </Sprite>
  );
}

/** A green action button of the games (StageButton `success`): a face over its edge, with a white icon. */
function GoButton({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={h * 0.3} fill={v('--success-500')} />
      <rect x={x + 6} y={y + 3} width={w - 12} height={h * 0.3} rx={h * 0.15} fill={v('--white')} opacity="0.2" />
      {children}
    </g>
  );
}

/* ============================== Pietrele lui Țup: fill the gap, then hop across ============================== */
/* The real brook (number-path): a row of stepping stones 3, 4, ?, 6 between Țup's bank and the carrot's; the dry tiles
   wait on the far bank (the game keeps them on the near one: here the plate covers it) with the green „Sari!” button.
   The hand puts 5 into the gap and presses „Sari!”; Țup hops stone by stone, each stone ringing as he lands, to the
   carrot. Period 7.6 s. */
const ST = { y: 126, w: 58, xs: [142, 214, 286, 358] as const, values: [3, 4, null, 6] as const };
const ST_K = ST.w / 120;
const TRAY_ST = [[84, 2], [152, 5], [220, 7]] as const;
const TRAY_Y = 14;
const STONE_BODY = 'M6 64 C 4 38, 30 20, 60 20 C 90 20, 116 38, 114 64 C 113 86, 92 98, 60 98 C 28 98, 7 88, 6 64 Z';
const STONE_FACE = 'M14 54 C 18 36, 38 27, 60 27 C 82 27, 102 36, 106 52 C 86 44, 34 44, 14 54 Z';

/** A stepping stone (the engine's StoneArt): grey and mossy in the brook, earthy when it is a tile; its number on top. */
function Stone({ cx, y, n, tile, light }: { cx: number; y: number; n: number | null; tile?: boolean; light: string }) {
  return (
    <g transform={`translate(${cx - ST.w / 2} ${y}) scale(${ST_K})`}>
      {!tile && <ellipse cx="60" cy="94" rx="60" ry="15" fill={v('--sky-100')} opacity="0.45" />}
      {tile && <ellipse cx="60" cy="106" rx="50" ry="8" fill={v('--ink-900')} opacity="0.18" />}
      <path d={STONE_BODY} transform="translate(0 7)" fill={v(tile ? '--earth-500' : '--stone-700')} />
      <path d={STONE_BODY} fill={v(tile ? '--earth-300' : '--stone-500')} />
      <path d={STONE_FACE} fill={v('--stone-300')} opacity="0.8" />
      {!tile && <path d="M18 46 C 22 34, 36 27, 50 27 C 46 32, 40 31, 34 36 C 30 34, 24 40, 18 46 Z" fill={v('--grass-400')} />}
      <path d={STONE_BODY} fill={`url(#${light})`} />
      {n !== null && <text x="60" y="82" textAnchor="middle" {...TEXT} fontSize="54" fill={v('--ink-900')}>{n}</text>}
    </g>
  );
}

function StoneLight({ id }: { id: string }) {
  return (
    <radialGradient id={id} cx="0.32" cy="0.22" r="0.95">
      <stop offset="0" stopColor={v('--white')} stopOpacity="0.55" /><stop offset="0.32" stopColor={v('--white')} stopOpacity="0" />
      <stop offset="0.6" stopColor={v('--ink-900')} stopOpacity="0" /><stop offset="1" stopColor={v('--ink-900')} stopOpacity="0.32" />
    </radialGradient>
  );
}

function BrookCarrot({ cx, cy, h }: { cx: number; cy: number; h: number }) {
  const k = h / 170;
  return (
    <g transform={`translate(${cx - 60 * k} ${cy - 85 * k}) scale(${k})`}>
      <ellipse cx="60" cy="160" rx="44" ry="9" fill={v('--ink-900')} opacity="0.16" />
      <g transform="rotate(10 60 100)">
        <path d="M54 64 C 44 44, 30 30, 30 12 C 46 16, 56 34, 60 58 Z" fill={v('--leaf-500')} />
        <path d="M66 60 C 76 40, 92 28, 106 32 C 102 48, 86 58, 68 64 Z" fill={v('--leaf-500')} />
        <path d="M58 60 C 52 40, 56 20, 66 6 C 76 22, 72 42, 64 62 Z" fill={v('--grass-500')} />
        <path d="M32 70 C 32 52, 88 52, 88 70 C 88 96, 72 134, 64 156 C 62 162, 58 162, 56 156 C 48 134, 32 96, 32 70 Z" fill={v('--carrot-500')} />
        <path d="M40 74 q8 3 14 0 M62 88 q8 3 14 -1 M46 106 q6 2 11 0" stroke={v('--carrot-700')} strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.6" />
        <path d="M40 66 C 40 84, 46 104, 52 122" stroke={v('--white')} strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.45" />
      </g>
    </g>
  );
}

const TUP_END = [432, 160] as const;

export function StonesScene() {
  const u = useUid();
  const light = `sl${u}`; const water = `sw${u}`;
  const gap = ST.xs[2];
  return (
    <div className={css.scene} style={period(7.6)}>
      <Backdrop>
        <defs>
          <StoneLight id={light} />
          <linearGradient id={water} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={v('--water-400')} /><stop offset="1" stopColor={v('--water-600')} /></linearGradient>
        </defs>
        {/* the far bank, with the dry tiles and „Sari!” */}
        <path d="M0 8 C 90 -4 200 2 300 -2 S 440 -6 500 0 V 112 H 0 Z" fill={v('--grass-400')} />
        <path d="M0 90 C 120 82 260 96 380 86 S 470 84 500 88 V 112 H 0 Z" fill={v('--grass-500')} />
        <path d="M300 100 q -4 -34 2 -54 M310 100 q 6 -28 16 -42 M480 98 q -2 -10 2 -18" stroke={v('--grass-700')} strokeWidth="4" strokeLinecap="round" fill="none" />
        <rect x="296" y="40" width="9" height="20" rx="4.5" fill={v('--wood-600')} />
        {TRAY_ST.map(([x, n]) => n !== 5 && <Stone key={n} cx={x} y={TRAY_Y} n={n} tile light={light} />)}
        <rect x="380" y="22" width="84" height="48" rx="15" fill={v('--success-ink')} />
        {/* the brook */}
        <path d="M0 104 C 120 94 260 112 380 100 S 470 98 500 102 V 220 H 0 Z" fill={`url(#${water})`} />
        <path d="M0 106 C 120 96 260 114 380 102 S 470 100 500 104" stroke={v('--white')} strokeWidth="3" fill="none" opacity="0.6" />
        <g fill={v('--sky-100')} opacity="0.5"><ellipse cx="110" cy="196" rx="44" ry="3.5" /><ellipse cx="330" cy="200" rx="60" ry="4" /><ellipse cx="250" cy="120" rx="36" ry="3" /></g>
        {/* Țup's bank and the carrot's bank */}
        {[['M0 118 C 40 114 84 124 96 150 C 104 170 90 192 60 204 L 0 212 Z', 0], ['M500 116 C 460 112 418 124 406 150 C 398 170 412 192 442 204 L 500 212 Z', 1]].map(([d, i]) => (
          <g key={i}><path d={d as string} fill={v('--earth-500')} transform="translate(0 7)" /><path d={d as string} fill={v('--grass-400')} /></g>
        ))}
        {ST.xs.map((x, i) => ST.values[i] !== null && <Stone key={x} cx={x} y={ST.y} n={ST.values[i] ?? null} light={light} />)}
        {/* the near shore, under the plate */}
        <path d="M0 212 C 120 204 260 220 400 208 S 470 206 500 210 V 500 H 0 Z" fill={v('--earth-500')} />
        <path d="M0 222 C 120 214 260 230 400 218 S 470 216 500 220 V 500 H 0 Z" fill={v('--grass-400')} />
        <g fill={v('--stone-300')}><ellipse cx="60" cy="238" rx="14" ry="6" /><ellipse cx="420" cy="242" rx="12" ry="5" /><ellipse cx="240" cy="250" rx="9" ry="4" /></g>
      </Backdrop>

      {/* the gap: rings on the water and a dashed „?” until the tile lands; a splash when it does */}
      <Sprite at={[gap, 150]} box={[gap - 32, 120, 64, 60]} loop="sEmpty" hidden>
        <ellipse cx={gap} cy={168} rx={28} ry={8} fill={v('--sky-100')} opacity="0.4" />
        <ellipse cx={gap} cy={150} rx={25} ry={17} fill="none" stroke={v('--white')} strokeWidth="3" strokeDasharray="7 5" />
        <text x={gap} y={160} textAnchor="middle" {...TEXT} fontSize="26" fill={v('--white')} opacity="0.9">?</text>
      </Sprite>
      <Sprite at={[gap, 168]} box={[gap - 34, 156, 68, 24]} loop="sSplash" hidden>
        <ellipse cx={gap} cy={168} rx={32} ry={9} fill="none" stroke={v('--white')} strokeWidth="3" />
      </Sprite>
      {/* each stone rings as Țup lands on it: counting, stone by stone */}
      {ST.xs.map((x, i) => (
        <Sprite key={x} at={[x, 168]} box={[x - 34, 156, 68, 24]} loop={`sRing${i}`} hidden>
          <ellipse cx={x} cy={168} rx={32} ry={9} fill="none" stroke={v('--sun-100')} strokeWidth="4" />
        </Sprite>
      ))}
      <Sprite at={[gap, 150]} box={[gap - 32, ST.y - 4, 64, 70]} loop="sTile">
        <Stone cx={gap} y={ST.y} n={5} tile light={light} />
      </Sprite>

      <Sprite at={[470, 148]} box={[448, 120, 46, 54]} loop="sCarrot"><BrookCarrot cx={470} cy={148} h={50} /></Sprite>
      <Sprite at={TUP_END} box={[TUP_END[0] - 30, 96, 60, 68]} loop="sTup" innerLoop="sHop">
        <Shadow x={TUP_END[0]} y={TUP_END[1] - 2} rx={20} />
        <Mascot who="tup" x={TUP_END[0]} y={TUP_END[1]} h={60} />
      </Sprite>
      <Sprite at={[440, 84]} box={[404, 62, 76, 44]} loop="sJoy">
        <path d="M440 100 C 426 90 424 80 431 75 C 435 72 439 75 440 78 C 441 75 445 72 449 75 C 456 80 454 90 440 100 Z" fill={v('--dir-left')} />
        <Sparkle x={412} y={84} r={7} /><Sparkle x={468} y={70} r={8} fill={v('--white')} />
      </Sprite>

      {/* „Sari!”: the face goes down while Țup runs */}
      <Sprite at={[422, 42]} box={[380, 18, 84, 48]} loop="sRun">
        <GoButton x={380} y={18} w={84} h={48}>
          <path d="M414 31 L431 42 L414 53 Z" fill={v('--white')} stroke={v('--white')} strokeWidth="4" strokeLinejoin="round" />
        </GoButton>
      </Sprite>
      <Hand x={152} y={38} loop="sHand" grip="sGrip" />
    </div>
  );
}

/* ============================== Mărgelele lui Martinel: what comes next on the cord? ============================== */
/* The real stall (bead-pattern): the red-and-white mărțișor cord between two blossoming branches, a red circle, a white
   heart and so on, the last place empty; Martinel's stall below with the felt mat of beads. The hand takes the white
   heart (not the star, not the square) and threads it on; the beads bob along the cord, one after another, and
   Martinel cheers. Period 7.2 s. Colour is never the only cue: every bead differs in shape too. */
const CORD = { x0: 18, x1: 482, y: 70, sag: 22 } as const;
const cordY = (x: number) => { const t = (x - 250) / ((CORD.x1 - CORD.x0) / 2); return CORD.y + CORD.sag * (1 - t * t); };
const BEAD = 50;
const BEADS = [75, 145, 215, 285, 355, 425].map((x, i) => ({ x, y: cordY(x), shape: i % 2 ? 'heart' : 'circle', color: i % 2 ? 'white' : 'red' }));
const MAT_BEADS = [[180, 'heart', 'white'], [250, 'star', 'yellow'], [320, 'square', 'blue']] as const;
const MAT_Y = 199;
const MAT_SIZE = 40;

const PAINT = { red: ['--apple-500', '--apple-700'], white: ['--white', '--stone-500'], yellow: ['--sun-400', '--sun-600'], blue: ['--dir-up', '--dir-up-edge'] } as const;
const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 20 : 43;
  return `${(50 + r * Math.cos(a)).toFixed(1)} ${(54 + r * Math.sin(a)).toFixed(1)}`;
}).join('L');
const SHAPES = {
  circle: 'M10 50a40 40 0 1 0 80 0a40 40 0 1 0 -80 0Z',
  heart: 'M50 88C20 67 9 50 12 33C15 17 37 12 50 29C63 12 85 17 88 33C91 50 80 67 50 88Z',
  star: `M${STAR}Z`,
  square: 'M28 12H72A16 16 0 0 1 88 28V72A16 16 0 0 1 72 88H28A16 16 0 0 1 12 72V28A16 16 0 0 1 28 12Z',
} as const;
type BeadShape = keyof typeof SHAPES;
type BeadColor = keyof typeof PAINT;

/** A bead (the engine's BeadArt, without its surface marks): a rim, the body, light and shade, a gloss. Centred at (cx, cy). */
function Bead({ cx, cy, size, shape, color, light }: { cx: number; cy: number; size: number; shape: BeadShape; color: BeadColor; light: string }) {
  const [base, rim] = PAINT[color];
  const round = shape === 'star' ? { stroke: v(base), strokeWidth: 10, strokeLinejoin: 'round' as const } : {};
  return (
    <svg x={cx - size / 2} y={cy - size / 2} width={size} height={size} viewBox="0 0 100 100" overflow="visible">
      <path d={SHAPES[shape]} fill={v(rim)} stroke={v(rim)} strokeWidth={shape === 'star' ? 14 : 5} strokeLinejoin="round" />
      <path d={SHAPES[shape]} fill={v(base)} {...round} />
      {color === 'yellow' && <path d="M38 40a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M54 52a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M42 64a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" fill={v('--wood-600')} opacity="0.7" />}
      {color === 'blue' && <path d="M22 50L50 22M22 78L78 22M50 78L78 50" stroke={v('--info-200')} strokeWidth="7" opacity="0.9" />}
      <path d={SHAPES[shape]} fill={`url(#${light})`} />
      <ellipse cx="35" cy="30" rx="10" ry="6" transform="rotate(-28 35 30)" fill={v('--white')} opacity="0.75" />
    </svg>
  );
}

function Blossom({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -9C4 -9 5 -4 3 -2C7 -4 10 0 7 3C10 6 5 10 2 7C2 11 -4 11 -3 7C-6 10 -10 6 -7 3C-10 0 -6 -4 -3 -2C-5 -4 -4 -9 0 -9Z" fill={v('--white')} stroke={v('--ear-pink')} strokeWidth="1.2" />
      <circle r="2.6" fill={v('--sun-400')} />
    </g>
  );
}

function Branch({ flip }: { flip?: boolean }) {
  return (
    <g transform={flip ? 'translate(500 0) scale(-1 1)' : undefined}>
      <path d="M-20 8 C 20 10 50 28 52 56 C 54 70 40 78 26 74 C 36 68 40 60 38 52 C 34 32 14 22 -20 22 Z" fill={v('--bear-700')} />
      <path d="M30 30 C 44 22 62 20 76 24 L 74 30 C 62 28 48 30 36 36 Z" fill={v('--bear-700')} />
      <path d="M76 24C82 18 90 22 88 28C84 30 78 30 76 24ZM40 46C46 42 52 46 50 52C46 54 42 52 40 46Z" fill={v('--leaf-500')} />
      {[[70, 18, 1.2], [56, 30, 1], [84, 30, 0.9], [8, 14, 1.1], [30, 20, 1], [46, 60, 1.1], [22, 72, 0.9]].map(([x, y, s]) => <Blossom key={`${x}${y}`} x={x!} y={y!} s={s!} />)}
    </g>
  );
}

function Tassel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} ${CORD.y})`}>
      <path d="M-3 0C-5 14 -6 26 -7 36M0 0V38M3 0C5 14 6 26 7 36" stroke={v('--apple-500')} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M-1.5 0C-2.5 14 -3 26 -3.5 37M1.5 0C2.5 14 3 26 3.5 37" stroke={v('--white')} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <circle cy="2" r="5" fill={v('--apple-500')} stroke={v('--apple-700')} strokeWidth="1.2" />
    </g>
  );
}

export function BeadsScene() {
  const light = `bl${useUid()}`;
  const cord = `M${CORD.x0} ${CORD.y} Q250 ${CORD.y + 2 * CORD.sag} ${CORD.x1} ${CORD.y}`;
  const last = BEADS[5]!;
  return (
    <div className={css.scene} style={period(7.2)}>
      <Backdrop>
        <defs>
          <radialGradient id={light} cx="0.34" cy="0.28" r="0.8">
            <stop offset="0" stopColor={v('--white')} stopOpacity="0.7" /><stop offset="0.32" stopColor={v('--white')} stopOpacity="0" />
            <stop offset="0.62" stopColor={v('--ink-900')} stopOpacity="0" /><stop offset="1" stopColor={v('--ink-900')} stopOpacity="0.4" />
          </radialGradient>
        </defs>
        <Branch /><Branch flip />
        {/* the twisted red-and-white cord and its tassels */}
        <path d={cord} fill="none" stroke={v('--apple-700')} strokeWidth="6" strokeLinecap="round" opacity="0.5" transform="translate(0 2.5)" />
        <path d={cord} fill="none" stroke={v('--white')} strokeWidth="5" strokeLinecap="round" />
        <path d={cord} fill="none" stroke={v('--apple-500')} strokeWidth="5" strokeDasharray="5 5" />
        <Tassel x={CORD.x0 + 2} /><Tassel x={CORD.x1 - 2} />
        {/* Martinel's stall: the counter, the felt mat with its stitches, a pot of snowdrops */}
        <path d="M112 170 H 500 V 268 H 104 Z" fill={v('--wood-400')} />
        <path d="M130 238 H 500 M122 256 H 500" stroke={v('--wood-600')} strokeWidth="2.5" opacity="0.5" />
        <rect x="134" y="176" width="236" height="46" rx="14" fill={v('--violet-100')} />
        <rect x="140" y="182" width="224" height="34" rx="10" fill="none" stroke={v('--violet-300')} strokeWidth="2" strokeDasharray="7 5" />
        <g transform="translate(398 150)">
          <path d="M10 22C6 10 12 -4 14 -10M22 22C22 8 24 -2 28 -8M32 22C34 12 38 4 42 2" stroke={v('--grass-700')} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M14 -10C18 -8 17 -2 13 0C9 -2 9 -8 14 -10ZM28 -8C32 -6 31 0 27 2C23 0 23 -6 28 -8ZM42 2C46 4 45 10 41 12C37 10 37 4 42 2Z" fill={v('--white')} stroke={v('--stone-500')} strokeWidth="1.4" />
          <path d="M4 22H50L46 58H8Z" fill={v('--carrot-500')} stroke={v('--carrot-700')} strokeWidth="2" strokeLinejoin="round" />
          <rect x="1" y="19" width="52" height="8" rx="3" fill={v('--carrot-700')} />
        </g>
        {MAT_BEADS.slice(1).map(([x, shape, color]) => <Bead key={x} cx={x} cy={MAT_Y} size={MAT_SIZE} shape={shape} color={color} light={light} />)}
      </Backdrop>

      <Sprite at={[58, 262]} box={[4, 148, 108, 118]} loop="mBear"><Mascot who="martinel" x={58} y={262} h={112} /></Sprite>
      <Sprite at={[90, 132]} box={[66, 108, 50, 50]} loop="mJoy" hidden>
        <path d="M90 148 C 74 136 72 124 80 119 C 85 116 89 119 90 123 C 91 119 95 116 100 119 C 108 124 106 136 90 148 Z" fill={v('--dir-left')} />
        <Sparkle x={109} y={114} r={7} /><Sparkle x={71} y={128} r={5} fill={v('--white')} />
      </Sprite>

      {/* the empty place on the cord, until the heart is threaded */}
      <Sprite at={[last.x, last.y]} box={[last.x - 28, last.y - 28, 56, 56]} loop="mSlot" hidden>
        <circle cx={last.x} cy={last.y} r={BEAD / 2 - 2} fill={v('--white')} opacity="0.35" stroke={v('--violet-600')} strokeWidth="2.5" strokeDasharray="6 5" />
      </Sprite>
      {BEADS.slice(0, 5).map((b, i) => (
        <Sprite key={b.x} at={[b.x, b.y]} box={[b.x - 28, b.y - 28, 56, 56]} loop={`mB${i}`}>
          <Bead cx={b.x} cy={b.y} size={BEAD} shape={b.shape as BeadShape} color={b.color as BeadColor} light={light} />
        </Sprite>
      ))}
      <Sprite at={[last.x, last.y]} box={[last.x - 50, last.y - 50, 100, 100]} loop="mBurst" hidden>
        {[0, 72, 144, 216, 288].map((a, i) => {
          const r = ((a - 90) * Math.PI) / 180;
          return <Sparkle key={a} x={last.x + 40 * Math.cos(r)} y={last.y + 40 * Math.sin(r)} r={i % 2 ? 5 : 7} fill={v(i % 2 ? '--white' : '--sun-400')} />;
        })}
      </Sprite>
      <Sprite at={[last.x, last.y]} box={[last.x - 28, last.y - 28, 56, 56]} loop="mNew">
        <Bead cx={last.x} cy={last.y} size={BEAD} shape="heart" color="white" light={light} />
      </Sprite>
      <Hand x={MAT_BEADS[0][0]} y={MAT_Y} loop="mHand" grip="mGrip" />
    </div>
  );
}

/* ============================== Cuvintele Ilincăi: the syllables make the word ============================== */
/* The real garden (syllable-words, „build”): Ilinca lies on her big leaf beside the picture of the word (apples, MERE),
   each of her segments holding a dashed place for a syllable leaf; the leaves wait in the garden bed with „Citește!”.
   The hand puts ME on the first segment, RE on the second (PE stays: it is not in the word), presses „Citește!”; the
   segments light up one syllable at a time, and Ilinca cheers. Period 8 s. */
const SEG_Y = 124;
const SEGS = [118, 182] as const;
const LEAF_W = 58;
const LEAF_K = LEAF_W / 150;
const BED_Y = 205;
const WORD_TRAY = [[96, 'RE'], [196, 'PE'], [296, 'ME']] as const;
const LEAF = 'M18 118C6 70 36 16 140 14C144 78 104 126 30 124Z';
const HEAD = [252, 104] as const;

/** A syllable leaf (the engine's Leaf), centred at (cx, cy). */
function SyllableLeaf({ cx, cy, text, grad }: { cx: number; cy: number; text: string; grad: string }) {
  return (
    <g transform={`translate(${cx - 75 * LEAF_K} ${cy - 65 * LEAF_K}) scale(${LEAF_K})`}>
      <path d={LEAF} transform="translate(0 6)" fill={v('--ink-900')} opacity="0.16" />
      <path d={LEAF} fill={`url(#${grad})`} stroke={v('--grass-700')} strokeWidth="4" />
      <path d="M46 42C62 32 88 28 116 28" stroke={v('--white')} strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55" />
      <text x="78" y="70" fontSize="58" textAnchor="middle" dominantBaseline="central" {...TEXT} fill={v('--ink-900')} stroke={v('--cream-50')} strokeWidth="6" paintOrder="stroke">{text}</text>
    </g>
  );
}

/** One of Ilinca's segments (the engine's Segment): a soft green ball with sun-yellow spots and two feet. */
function Segment({ cx, cy, r, grad }: { cx: number; cy: number; r: number; grad: string }) {
  return (
    <g>
      <g fill={v('--grass-700')}><ellipse cx={cx - r * 0.42} cy={cy + r - 1} rx={r * 0.27} ry={r * 0.2} /><ellipse cx={cx + r * 0.42} cy={cy + r - 1} rx={r * 0.27} ry={r * 0.2} /></g>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${grad})`} />
      <path d={`M${cx - r * 0.8} ${cy + r * 0.35}Q${cx} ${cy + r * 1.05} ${cx + r * 0.8} ${cy + r * 0.35}`} fill="none" stroke={v('--grass-300')} strokeWidth={r * 0.14} strokeLinecap="round" opacity="0.7" />
      <circle cx={cx - r * 0.45} cy={cy - r * 0.55} r={r * 0.12} fill={v('--sun-400')} /><circle cx={cx + r * 0.5} cy={cy - r * 0.45} r={r * 0.09} fill={v('--sun-400')} />
    </g>
  );
}

/** Ilinca's head (her drawing's head group, at 0.9): the flower, the antennae, glossy eyes, cheeks and a smile. */
function IlincaHead({ grad, eye, mouth }: { grad: string; eye: string; mouth: 'smile' | 'open' }) {
  const k = 0.9;
  return (
    <g transform={`translate(${HEAD[0] - 160 * k} ${HEAD[1] - 80 * k}) scale(${k})`}>
      <path d="M150 52C146 38 140 28 133 22" fill="none" stroke={v('--grass-700')} strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="132" cy="20" r="6.5" fill={v('--sun-400')} />
      <path d="M170 50C172 36 176 26 182 19" fill="none" stroke={v('--grass-700')} strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="183" cy="17" r="6.5" fill={v('--sun-400')} />
      <circle cx="160" cy="80" r="35" fill={`url(#${grad})`} />
      <path d="M128 92C134 110 150 118 166 117C180 116 190 108 194 96C188 110 176 114 162 114C146 114 134 106 128 92Z" fill={v('--grass-500')} opacity="0.45" />
      <ellipse cx="147" cy="60" rx="13" ry="7" fill={v('--white')} opacity="0.6" transform="rotate(-24 147 60)" />
      <g transform="translate(140 50)">
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-5.5" rx="3.6" ry="5.4" fill={v('--ear-pink')} transform={`rotate(${a})`} />)}
        <circle r="3.2" fill={v('--sun-400')} />
      </g>
      <ellipse cx="139" cy="95" rx="8" ry="5.5" fill={v('--sun-400')} opacity="0.5" /><ellipse cx="185" cy="95" rx="7" ry="5.5" fill={v('--sun-400')} opacity="0.5" />
      {[151, 174].map((x) => (
        <g key={x}><ellipse cx={x} cy="79" rx="7.5" ry="9.5" fill={`url(#${eye})`} /><circle cx={x - 2.5} cy="75" r="3" fill={v('--white')} /></g>
      ))}
      {mouth === 'smile'
        ? <path d="M155 97Q162.5 104 170 97" fill="none" stroke={v('--ink-900')} strokeWidth="2.8" strokeLinecap="round" />
        : <g><path d="M154 96Q162.5 110 171 96Z" fill={v('--ink-900')} stroke={v('--ink-900')} strokeWidth="2.8" strokeLinejoin="round" /><ellipse cx="162.5" cy="102" rx="3.6" ry="2" fill={v('--blush')} /></g>}
    </g>
  );
}

function Apple({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -14C-8 -22 -26 -20 -26 0C-26 18 -12 28 0 24C12 28 26 18 26 0C26 -20 8 -22 0 -14Z" fill={v('--apple-500')} />
      <path d="M0 -14C0 -20 2 -24 5 -27" stroke={v('--wood-800')} strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M4 -22C10 -30 20 -28 22 -24C16 -18 8 -18 4 -22Z" fill={v('--leaf-500')} />
      <ellipse cx="-13" cy="-6" rx="5" ry="3" fill={v('--white')} opacity="0.6" transform="rotate(-30 -13 -6)" />
    </g>
  );
}

export function WordsScene() {
  const u = useUid();
  const seg = `ws${u}`; const head = `wh${u}`; const eye = `we${u}`; const leaf = `wl${u}`;
  const place = (x: number) => (
    <g transform={`translate(${x - 75 * LEAF_K} ${SEG_Y - 8 - 65 * LEAF_K}) scale(${LEAF_K})`}>
      <path d={LEAF} fill="rgba(255, 255, 255, 0.35)" stroke={v('--white')} strokeWidth="6" strokeDasharray="16 11" strokeLinecap="round" />
    </g>
  );
  return (
    <div className={css.scene} style={period(8)}>
      <Backdrop>
        <defs>
          <radialGradient id={seg} cx="0.36" cy="0.28" r="0.82"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="0.5" stopColor={v('--grass-400')} /><stop offset="1" stopColor={v('--grass-500')} /></radialGradient>
          <linearGradient id={leaf} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={v('--sun-100')} /><stop offset="0.55" stopColor={v('--grass-300')} /><stop offset="1" stopColor={v('--grass-400')} /></linearGradient>
        </defs>
        {/* the picket fence and hollyhocks behind */}
        <path d="M0 60H500V68H0ZM0 92H500V99H0Z" fill={v('--wood-400')} />
        {Array.from({ length: 12 }, (_, i) => -12 + i * 44).map((x) => (
          <path key={x} d={`M${x} 64V40L${x + 11} 28L${x + 22} 40V126H${x}Z`} fill={v('--cream-100')} stroke={v('--wood-400')} strokeWidth="2" strokeLinejoin="round" />
        ))}
        {[[28, 60, '--ear-pink'], [470, 52, '--white'], [440, 74, '--sun-100']].map(([x, y, c]) => (
          <g key={x as number} transform={`translate(${x} ${y})`}>
            <path d="M0 0V60" stroke={v('--grass-700')} strokeWidth="2.5" />
            <path d="M0 -10C4 -10 4 -3 2 -2C5 -5 10 -2 5 2C8 5 3 8 1 3C0 8 -5 8 -3 3C-7 7 -10 2 -5 0C-10 -3 -5 -8 -2 -2C-3 -7 -3 -10 0 -10Z" fill={v(c as string)} />
            <circle r="3" fill={v('--sun-400')} />
          </g>
        ))}
        {/* the big leaf Ilinca lies on */}
        <path d="M20 156C70 136 190 138 300 142C330 144 350 150 356 158C320 176 220 180 140 178C80 176 40 170 20 156Z" fill={v('--grass-500')} />
        <path d="M34 158C120 152 240 154 346 158" stroke={v('--grass-300')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
        {/* the word's picture by her mouth: apples (MERE) */}
        <rect x="316" y="44" width="104" height="96" rx="18" fill={v('--wood-400')} />
        <rect x="316" y="40" width="104" height="96" rx="18" fill={v('--cream-50')} />
        <Apple x={350} y={92} s={0.95} /><Apple x={386} y={90} s={1} />
        {/* Ilinca's tail (her two segments, one per syllable, are sprites: they light up as they are read) */}
        <Segment cx={70} cy={SEG_Y + 8} r={22} grad={seg} />
        {/* the garden bed of syllable leaves, and „Citește!” */}
        <rect x="22" y={BED_Y - 26} width="370" height="58" rx="22" fill={v('--earth-700')} />
        <rect x="22" y={BED_Y - 26} width="370" height="58" rx="22" fill="none" stroke={v('--grass-500')} strokeWidth="5" />
        <SyllableLeaf cx={WORD_TRAY[1][0]} cy={BED_Y} text={WORD_TRAY[1][1]} grad={leaf} />
        <rect x="404" y="182" width="82" height="48" rx="15" fill={v('--success-ink')} />
        {/* the near garden, under the plate */}
        <path d="M0 252 C 140 240 300 258 500 246 V 500 H 0 Z" fill={v('--grass-400')} />
      </Backdrop>

      {SEGS.map((x, i) => <Sprite key={x} at={[x, SEG_Y + 30]} box={[x - 34, SEG_Y - 34, 68, 72]} loop={`wSeg${i}`}><Segment cx={x} cy={SEG_Y} r={31} grad={seg} /></Sprite>)}
      {SEGS.map((x, i) => <Sprite key={x} at={[x, SEG_Y - 8]} box={[x - 30, SEG_Y - 34, 60, 52]} loop={`wPlace${i}`} hidden>{place(x)}</Sprite>)}
      <Sprite at={[HEAD[0], HEAD[1] + 30]} box={[HEAD[0] - 42, HEAD[1] - 62, 84, 96]} loop="wHead">
        <defs>
          <radialGradient id={head} cx="0.38" cy="0.3" r="0.8"><stop offset="0" stopColor={v('--sun-100')} /><stop offset="0.3" stopColor={v('--grass-300')} /><stop offset="0.75" stopColor={v('--grass-400')} /><stop offset="1" stopColor={v('--grass-500')} /></radialGradient>
          <linearGradient id={eye} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--ink-900')} /><stop offset="0.65" stopColor={v('--night-700')} /><stop offset="1" stopColor={v('--grass-700')} /></linearGradient>
        </defs>
        <IlincaHead grad={head} eye={eye} mouth="smile" />
      </Sprite>
      <Sprite at={[HEAD[0], HEAD[1] + 30]} box={[HEAD[0] - 42, HEAD[1] - 62, 84, 96]} loop="wCheer" hidden>
        <IlincaHead grad={head} eye={eye} mouth="open" />
      </Sprite>
      <Sprite at={[HEAD[0] + 2, 46]} box={[HEAD[0] - 26, 22, 56, 48]} loop="wJoy" hidden>
        <path d={`M${HEAD[0] + 2} 62 C ${HEAD[0] - 14} 50 ${HEAD[0] - 16} 38 ${HEAD[0] - 8} 33 C ${HEAD[0] - 3} 30 ${HEAD[0] + 1} 33 ${HEAD[0] + 2} 37 C ${HEAD[0] + 3} 33 ${HEAD[0] + 7} 30 ${HEAD[0] + 12} 33 C ${HEAD[0] + 20} 38 ${HEAD[0] + 18} 50 ${HEAD[0] + 2} 62 Z`} fill={v('--dir-left')} />
        <Sparkle x={HEAD[0] + 22} y={30} r={7} />
      </Sprite>
      {/* each syllable lights up as it is read */}
      {SEGS.map((x, i) => (
        <Sprite key={x} at={[x, SEG_Y - 46]} box={[x - 12, SEG_Y - 58, 24, 24]} loop={`wSpark${i}`} hidden><Sparkle x={x} y={SEG_Y - 46} r={10} /></Sprite>
      ))}
      {([[0, 'ME'], [1, 'RE']] as const).map(([i, text]) => (
        <Sprite key={text} at={[SEGS[i], SEG_Y - 8]} box={[SEGS[i] - 32, SEG_Y - 36, 64, 58]} loop={`wLeaf${i}`}>
          <SyllableLeaf cx={SEGS[i]} cy={SEG_Y - 8} text={text} grad={leaf} />
        </Sprite>
      ))}
      <Sprite at={[445, 202]} box={[404, 178, 82, 48]} loop="wRead">
        <GoButton x={404} y={178} w={82} h={48}>
          <path d="M445 192 C 438 188 430 188 424 190 V 214 C 430 212 438 212 445 216 C 452 212 460 212 466 214 V 190 C 460 188 452 188 445 192 Z M445 192 V 216"
            fill="none" stroke={v('--white')} strokeWidth="3.4" strokeLinejoin="round" />
        </GoButton>
      </Sprite>
      <Hand x={WORD_TRAY[2][0]} y={BED_Y} loop="wHand" grip="wGrip" />
    </div>
  );
}
