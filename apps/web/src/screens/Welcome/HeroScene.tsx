import { memo, useId, type CSSProperties, type ReactNode } from 'react';
import css from './HeroScene.module.css';

/*
 * The landing's painted glade (D-098): day and night in the same picture. Painted art: palette tokens are written as
 * SVG attributes; motion and the day/night switch live in HeroScene.module.css.
 *
 * Structure (R2 perf): a `frame` box sized like `preserveAspectRatio="xMidYMax slice"` on a 1600 × 900 picture
 * (aspect-ratio with min-width/min-height 100 %), holding stacked HTML planes. Static paint sits in plain <svg>s;
 * everything that moves is an HTML box (<div> positioned in % of the frame, its own small <svg> inside) animated with
 * transform/opacity only, so every loop runs on the compositor and nothing re-rasters the big picture. The scroll and
 * pointer parallax (motion.ts) writes `translate`/`scale` on the `data-m` planes in % of the frame. Repeated art is
 * drawn once in <defs> and placed with <use>. Night-only planes live under `.night` (display: none by day, so their
 * loops do not run), day-only ones under `.day`. Decorative only. Gradients give volume (light from the top-right sun).
 */
const v = (n: string) => `var(${n})`;
const px = (o: Record<string, string | number>) => o as CSSProperties;
const W = 1600;
const H = 900;
const pc = (n: number, of: number) => `${+((n / of) * 100).toFixed(3)}%`;
const r2 = (n: number) => +n.toFixed(2);

/** Deterministic pseudo-random numbers, so the stars and flowers never jump between renders (and the pre-render). */
function rng(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const r = rng(7);
const STARS = Array.from({ length: 46 }, () => ({ x: r() * 1600, y: r() * 430, s: 0.8 + r() * 2, d: r() * 4 }));
const FIREFLIES = Array.from({ length: 14 }, () => ({ x: 120 + r() * 1360, y: 560 + r() * 250, d: r() * 6 }));
// (flowers keep clear of the signpost at the path's bend)
const FLOWERS = Array.from({ length: 16 }, (_, i) => ({ x: 40 + i * 98 + r() * 50, y: 760 + r() * 110, s: 0.7 + r() * 0.5, c: i % 4, d: r() * 3 }))
  .map((f) => (f.x > 560 && f.x < 710 ? { ...f, x: f.x + 130 } : f));
/**
 * The flowers sway in three rows by depth, each row one layer leaning from its foot (R3 perf: sixteen swaying layers
 * made every frame's layerize dearer). A row is a third of the flowers' depth, so a stem's foot slides by at most a
 * hair as its row leans.
 */
const FLOWER_ROWS = [0, 1, 2].map((k) => ({ foot: 760 + ((k + 1) * 110) / 3, flowers: FLOWERS.filter((f) => Math.min(2, Math.floor(((f.y - 760) * 3) / 110)) === k) }));
/**
 * Where the friends stand when the hero is one column (phones and tablets: the middle of the picture, 700–960). A flower
 * there would be drawn behind them, its head under a paw and its stem hanging below their shadows, which reads as a
 * layering slip: those flowers stay on wide screens only (R4 art).
 */
const underCast = (x: number) => x > 700 && x < 960;
/** The stork's place on the far hill and its size. */
const STORK = { x: 1456, y: 530, s: 1.15 };
const FLOWER_COLOURS = ['--dir-left', '--sun-400', '--white', '--violet-300'];

/** One path of circles (many dots, one element). */
const dots = (list: ReadonlyArray<readonly [number, number, number]>) =>
  list.map(([x, y, s]) => `M${r2(x - s)} ${r2(y)}a${r2(s)} ${r2(s)} 0 1 0 ${r2(2 * s)} 0a${r2(s)} ${r2(s)} 0 1 0 ${r2(-2 * s)} 0`).join('');

/** `n` petals (ellipses rx × ry, centred `dist` from the middle, turned evenly) as one path. */
export function petals(n: number, dist: number, rx: number, ry: number) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n;
    const t = (a * Math.PI) / 180;
    const rot = (x: number, y: number) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)] as const;
    const [tx, ty] = rot(0, -dist - ry);
    const [bx, by] = rot(0, -dist + ry);
    d += `M${r2(tx)} ${r2(ty)}A${rx} ${ry} ${a} 1 0 ${r2(bx)} ${r2(by)}A${rx} ${ry} ${a} 1 0 ${r2(tx)} ${r2(ty)}Z`;
  }
  return d;
}

/** The twelve sun rays, one path. */
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const t = (i * 30 * Math.PI) / 180;
  const p = ([x, y]: readonly [number, number]) => { const dx = x - 1240, dy = y - 250; return `${r2(1240 + dx * Math.cos(t) - dy * Math.sin(t))} ${r2(250 + dx * Math.sin(t) + dy * Math.cos(t))}`; };
  return `M1240 250L${p([1226, -260])}L${p([1254, -260])}Z`;
}).join('');

/** The foreground fringe of grass: 70 blades dealt into three strips that sway out of step. */
const BLADES = [0, 1, 2].map((k) => Array.from({ length: 70 }, (_, i) => i).filter((i) => i % 3 === k).map((i) => {
  const x = i * 23 + ((i * 17) % 11), h = 26 + ((i * 41) % 30), lean = ((i * 13) % 9) - 4;
  return `M${x - 3} 900Q${x + lean} ${r2(900 - h * 0.6)} ${x + lean * 2} ${900 - h}Q${x + 1} ${900 - h * 0.5} ${x + 3} 900Z`;
}).join(''));

/* The far hills dip low on the left, under the headline's side of the sky: the copy, centred in its column (product
   owner), keeps its lead on the sky there, not on the pale hills (there is no shade behind the words). */
const FAR = 'M-240 600 C -120 590 -60 585 0 580 C 180 548 380 552 560 552 C 760 552 900 470 1100 480 C 1300 490 1450 540 1600 520 C 1700 508 1780 512 1840 520';
const MID = 'M-240 650 C -140 640 -60 650 0 640 C 220 580 420 600 640 620 C 880 642 1040 570 1260 585 C 1420 596 1520 620 1600 610 C 1700 602 1780 606 1840 612';
const NEAR = 'M-240 726 C -140 724 -60 722 0 720 C 260 690 520 700 760 705 C 980 710 1080 646 1300 636 C 1460 630 1540 652 1600 662 C 1700 668 1780 670 1840 672';
const CLOSE = ' V1020 H-240 Z';

/** A full-frame <svg> in the picture's coordinates. */
function Art({ className, children }: { className?: string; children: ReactNode }) {
  return <svg className={className ? `${css.art} ${className}` : css.art} viewBox="0 0 1600 900" preserveAspectRatio="none" overflow="visible" focusable="false">{children}</svg>;
}

/** An HTML box over the picture's rectangle x, y, w × h (frame units); its <svg> draws in `vb` (default: the same rectangle). */
function Box({ x, y, w, h, vb, className, style, children }: { x: number; y: number; w: number; h: number; vb?: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div className={className ? `${css.box} ${className}` : css.box} style={{ left: pc(x, W), top: pc(y, H), width: pc(w, W), height: pc(h, H), ...style }}>
      <svg viewBox={vb ?? `${x} ${y} ${w} ${h}`} preserveAspectRatio="none" overflow="visible" focusable="false">{children}</svg>
    </div>
  );
}

/**
 * A plane that the scroll and the pointer move (Hero.module.css, motion.ts): shift --_s / --_sx, zoom --_z, pointer
 * depth --_d. The scroll owns `translate`/`scale` of this element and the pointer its `transform`, so the arrival
 * (`enter`, a `transform` animation) runs on an inner plane and never fights them.
 */
function Layer({ className, enter, style, children }: { className?: string; enter?: string; style: Record<string, string | number>; children: ReactNode }) {
  return (
    <div data-m="layer" className={`${css.plane} ${css.layer}${className ? ` ${className}` : ''}`} style={px(style)}>
      {enter ? <div className={`${css.plane} ${enter}`}>{children}</div> : children}
    </div>
  );
}

function Cloud({ x, y, s, k, from, delay, cls, p }: { x: number; y: number; s: number; k: number; from: string; delay?: string; cls?: string; p: string }) {
  return (
    <div className={`${css.plane} ${css.inSide}`} style={px({ '--_from': from, ...(delay ? { '--_delay': delay } : {}) })}>
      <Layer style={{ '--_s': 90, '--_sx': x > 1200 ? 150 : -120, '--_d': 0.14 + k * 0.4 }}>
        <Box x={x - 125 * s} y={y - 52 * s} w={260 * s} h={132 * s} vb="-125 -52 260 132" className={cls ? `${css.drift} ${cls}` : css.drift}><use href={`#${p}cloud`} /></Box>
      </Layer>
    </div>
  );
}

/**
 * A butterfly in the meadow (R3 art): a forewing and a hindwing on each side, patterned, on a body with a head and curled
 * antennae, held at a slant. Each side is an HTML box that beats at the body (a composited scale that never closes
 * edge-on, so the butterfly never reads as a stray stroke); the whole insect follows a figure of eight.
 */
function Butterfly({ x, y, c, d }: { x: number; y: number; c: string; d: number }) {
  const delay = px({ animationDelay: `${-d}s` });
  const wing = (k: 1 | -1) => (
    <g transform={`scale(${k} 1)`}>
      <path d="M-1 -2 C -6 -16 -18 -19 -21 -12 C -24 -5 -16 1 -1 1 Z" fill={v(c)} />
      <path d="M-1 1 C -12 2 -18 8 -15 13 C -12 17 -4 12 -1 4 Z" fill={v(c)} opacity="0.88" />
      <path d="M-4 -3 C -9 -12 -16 -15 -19 -11" stroke={v('--ink-900')} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.35" />
      <circle cx="-15" cy="-10" r="2.6" fill={v('--white')} opacity="0.9" /><circle cx="-9" cy="8" r="1.8" fill={v('--white')} opacity="0.8" />
    </g>
  );
  return (
    <div className={`${css.box} ${css.flutter}`} style={{ left: pc(x - 24, W), top: pc(y - 24, H), width: pc(48, W), height: pc(44, H), ...delay }}>
      <div className={css.tilt}>
        <span className={`${css.wing} ${css.wingL}`} style={delay}>
          <svg viewBox="-24 -22 24 44" preserveAspectRatio="none" focusable="false">{wing(1)}</svg>
        </span>
        <span className={`${css.wing} ${css.wingR}`} style={delay}>
          <svg viewBox="0 -22 24 44" preserveAspectRatio="none" focusable="false">{wing(-1)}</svg>
        </span>
        <svg viewBox="-24 -22 48 44" preserveAspectRatio="none" focusable="false">
          <path d="M-1 -12 C -4 -17 -6 -19 -8 -18 M1 -12 C 4 -17 6 -19 8 -18" stroke={v('--ink-900')} strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <ellipse cy="1" rx="1.9" ry="10" fill={v('--ink-900')} /><circle cy="-10.5" r="2.4" fill={v('--ink-900')} />
        </svg>
      </div>
    </div>
  );
}

/** The art drawn once and placed with <use> (trees, bushes, mushrooms, clouds, flowers, the signpost's plank). */
function Defs({ p }: { p: string }) {
  const soft = (b: number) => ({ filter: `blur(${b}px)` });
  return (
    <defs>
      <linearGradient id={`${p}day`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={v('--violet-700')} /><stop offset="0.4" stopColor={v('--violet-500')} />
        <stop offset="0.66" stopColor={v('--water-600')} /><stop offset="0.84" stopColor={v('--sky-200')} /><stop offset="1" stopColor={v('--sun-100')} />
      </linearGradient>
      <linearGradient id={`${p}night`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={v('--night-900')} /><stop offset="0.5" stopColor={v('--night-700')} />
        <stop offset="0.8" stopColor={v('--violet-700')} /><stop offset="1" stopColor={v('--night-500')} />
      </linearGradient>
      <radialGradient id={`${p}sunglow`}><stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.95" /><stop offset="0.35" stopColor={v('--sun-400')} stopOpacity="0.45" /><stop offset="1" stopColor={v('--sun-400')} stopOpacity="0" /></radialGradient>
      <radialGradient id={`${p}sun`} cx="0.4" cy="0.35"><stop offset="0" stopColor={v('--white')} /><stop offset="0.45" stopColor={v('--sun-100')} /><stop offset="1" stopColor={v('--sun-400')} /></radialGradient>
      <radialGradient id={`${p}moonglow`}><stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.5" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0" /></radialGradient>
      <linearGradient id={`${p}cloudfill`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" stopColor={v('--white')} /><stop offset="1" stopColor={v('--violet-100')} /></linearGradient>
      <linearGradient id={`${p}far`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--violet-300')} /><stop offset="1" stopColor={v('--grass-300')} /></linearGradient>
      <linearGradient id={`${p}mid`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="1" stopColor={v('--grass-500')} /></linearGradient>
      <linearGradient id={`${p}near`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--grass-400')} /><stop offset="0.5" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--leaf-500')} /></linearGradient>
      <linearGradient id={`${p}bush`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--grass-700')} /></linearGradient>
      <radialGradient id={`${p}leaf`} cx="0.62" cy="0.3"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="0.55" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--grass-700')} /></radialGradient>
      <linearGradient id={`${p}tint`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--night-900')} stopOpacity="0" /><stop offset="0.3" stopColor={v('--night-900')} stopOpacity="0.45" /><stop offset="1" stopColor={v('--night-900')} stopOpacity="0.62" /></linearGradient>
      <radialGradient id={`${p}scrim`} cx="0.5" cy="0.5"><stop offset="0" stopColor={v('--violet-700')} stopOpacity="0.65" /><stop offset="1" stopColor={v('--violet-700')} stopOpacity="0" /></radialGradient>
      <radialGradient id={`${p}scrimMid`} cx="0.5" cy="0.5"><stop offset="0" stopColor={v('--violet-700')} stopOpacity="0.85" /><stop offset="0.6" stopColor={v('--violet-700')} stopOpacity="0.6" /><stop offset="1" stopColor={v('--violet-700')} stopOpacity="0" /></radialGradient>
      <linearGradient id={`${p}side`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="0">
        <stop offset="0" stopColor={v('--ink-900')} stopOpacity="0.22" /><stop offset="0.5" stopColor={v('--ink-900')} stopOpacity="0" />
        <stop offset="0.8" stopColor={v('--sun-100')} stopOpacity="0" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0.28" />
      </linearGradient>
      <radialGradient id={`${p}wash`} cx="0.78" cy="0.28" r="0.75"><stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.32" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0" /></radialGradient>
      <radialGradient id={`${p}vignette`} cx="0.55" cy="0.45" r="0.85"><stop offset="0.6" stopColor={v('--ink-900')} stopOpacity="0" /><stop offset="1" stopColor={v('--ink-900')} stopOpacity="0.35" /></radialGradient>
      <linearGradient id={`${p}dusk`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.2" stopColor={v('--carrot-500')} stopOpacity="0" /><stop offset="0.62" stopColor={v('--carrot-500')} stopOpacity="0.55" />
        <stop offset="0.8" stopColor={v('--apple-500')} stopOpacity="0.4" />
      </linearGradient>
      <linearGradient id={`${p}dim`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--violet-700')} stopOpacity="0" /><stop offset="1" stopColor={v('--violet-700')} stopOpacity="0.35" /></linearGradient>

      <g id={`${p}cloud`}>
        <ellipse cx="10" cy="62" rx="120" ry="14" fill={v('--violet-700')} opacity="0.12" />
        <path fill={`url(#${p}cloudfill)`} d={`${dots([[-48, 18, 34], [0, 0, 48], [52, 14, 38], [92, 30, 26]])}M-63 18A19 19 0 0 0 -63 56H99A19 19 0 0 0 99 18Z`} />
        <ellipse cx="-6" cy="-14" rx="26" ry="14" fill={v('--white')} opacity="0.7" />
      </g>
      <g id={`${p}tree`}>
        <ellipse cx="-50" cy="4" rx="78" ry="11" fill={v('--ink-900')} opacity="0.22" style={soft(5)} />
        <ellipse cx="0" cy="3" rx="22" ry="5" fill={v('--ink-900')} opacity="0.35" style={soft(1.5)} />
        <rect x="-6" y="-40" width="12" height="44" rx="5" fill={v('--wood-600')} />
        <circle cx="-22" cy="-56" r="28" fill={`url(#${p}leaf)`} /><circle cx="22" cy="-58" r="30" fill={`url(#${p}leaf)`} /><circle cx="0" cy="-84" r="34" fill={`url(#${p}leaf)`} />
        <ellipse cx="12" cy="-98" rx="14" ry="9" fill={v('--grass-300')} opacity="0.7" />
      </g>
      <g id={`${p}mushroom`}>
        <ellipse cx="-18" cy="2" rx="26" ry="5" fill={v('--ink-900')} opacity="0.22" style={soft(5)} />
        <path d="M-6 0 Q-7 -16 -4 -20 H4 Q7 -16 6 0 Z" fill={v('--fur-100')} />
        <path d="M-20 -18 Q-18 -40 0 -42 Q18 -40 20 -18 Q0 -12 -20 -18 Z" fill={v('--apple-500')} />
        <path d="M-14 -30 Q-8 -38 2 -38" stroke={v('--white')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5" />
        <path d={dots([[-9, -26, 3.5], [5, -32, 3], [11, -22, 2.5], [-2, -20, 2]])} fill={v('--white')} />
      </g>
      <g id={`${p}berries`}>
        <ellipse cx="-40" cy="4" rx="84" ry="12" fill={v('--ink-900')} opacity="0.22" style={soft(5)} />
        <ellipse cx="0" cy="3" rx="46" ry="7" fill={v('--ink-900')} opacity="0.3" style={soft(1.5)} />
        <circle cx="-26" cy="-18" r="26" fill={`url(#${p}leaf)`} /><circle cx="22" cy="-20" r="28" fill={`url(#${p}leaf)`} /><circle cx="-2" cy="-36" r="30" fill={`url(#${p}leaf)`} />
        <path fill={v('--apple-700')} d={dots([[-30, -22, 5], [-16, -40, 5], [8, -30, 5], [28, -14, 5], [18, -44, 5], [-6, -14, 5]])} />
        <path fill={v('--white')} opacity="0.8" d={dots([[-31.5, -23.5, 1.6], [-17.5, -41.5, 1.6], [6.5, -31.5, 1.6], [26.5, -15.5, 1.6], [16.5, -45.5, 1.6], [-7.5, -15.5, 1.6]])} />
      </g>
      {FLOWER_COLOURS.map((c, i) => (
        <g key={c} id={`${p}flower${i}`}>
          <path d="M0 0 C -2 -14 2 -26 0 -38" stroke={v('--grass-700')} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M0 -14 C 8 -20 14 -18 16 -12 C 10 -10 4 -10 0 -14" fill={v('--grass-500')} />
          <path d={petals(5, 8, 5.5, 8.5)} transform="translate(0 -42)" fill={v(c)} />
          <circle cy="-42" r="5.5" fill={v('--sun-600')} /><circle cx="-1.5" cy="-43.5" r="2" fill={v('--sun-100')} />
        </g>
      ))}
      {/* the signpost's plank: an arrow-ended board, coloured by the <use> */}
      <path id={`${p}plank`} d="M0 -11 H54 L68 0 L54 11 H0 Q-3 0 0 -11 Z" />
    </defs>
  );
}

/** A wooden signpost at the bend of the path: three planks in the game tiles' colours point down towards the games. */
function Signpost({ p }: { p: string }) {
  // [tile face, its darker edge, turn (deg), height on the post]
  const planks = [['--grass-400', '--grass-700', 12, -116], ['--sky-200', '--water-600', 24, -88], ['--ear-pink', '--dir-left', 36, -60]] as const;
  return (
    <g transform="translate(606 800) scale(0.95)">
      <ellipse cx="-22" cy="2" rx="40" ry="6" fill={v('--ink-900')} opacity="0.22" style={{ filter: 'blur(4px)' }} />
      <path d="M-6 2 V-126 L0 -134 L6 -126 V2 Z" fill={v('--wood-600')} />
      <path d="M-6 2 V-126 L-2 -130 V2 Z" fill={v('--wood-800')} opacity="0.6" />
      {planks.map(([face, edge, turn, y], i) => (
        <g key={face} transform={`translate(2 ${y}) rotate(${turn})`}>
          <use href={`#${p}plank`} fill={v(edge)} transform="translate(0 3)" />
          <use href={`#${p}plank`} fill={v(face)} />
          {i === 0 && <path d="M14 0 H42 M34 -7 L43 0 L34 7" stroke={v('--ink-700')} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          {i === 1 && <path d="M28 -6 L28 4 M24 6 H32 M14 -5 H42 M14 -5 L11 2 H17 Z M42 -5 L39 2 H45 Z" stroke={v('--ink-700')} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          {i === 2 && <><circle cx="28" cy="0" r="7.5" fill={v('--white')} /><path d="M28 -4.5 L29.4 -1.4 L32.8 -1.2 L30.2 1 L31 4.3 L28 2.5 L25 4.3 L25.8 1 L23.2 -1.2 L26.6 -1.4 Z" fill={v('--sun-600')} /></>}
        </g>
      ))}
      <path d={dots([[2, -116, 1.8], [2, -88, 1.8], [2, -60, 1.8]])} fill={v('--wood-800')} />
    </g>
  );
}

/** A stork on its nest atop a pole on the far right hill (a Romanian village's own landmark); its head bobs now and then. */
function Stork() {
  return (
    <g transform={`translate(${STORK.x} ${STORK.y}) scale(${STORK.s})`}>
      <rect x="-3" y="-96" width="6" height="98" rx="2" fill={v('--wood-800')} />
      <path d="M-14 -104 L-6 -92 M-4 -105 L-12 -90 M2 -106 L10 -91 M12 -104 L4 -90 M18 -102 L22 -92" stroke={v('--wood-600')} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M-11 -106 L-8 -116 M-3 -106 L-4 -117" stroke={v('--carrot-500')} strokeWidth="2" strokeLinecap="round" />
      <path d="M-2 -114 C -20 -116 -24 -106 -12 -104 H14 C 22 -104 26 -110 18 -116 Z" fill={v('--white')} />
      <path d="M2 -118 C 14 -120 22 -114 28 -106 C 18 -108 8 -108 -2 -110 Z" fill={v('--ink-900')} />
      <path d="M-24 -100 C -20 -92 22 -92 26 -100 L28 -96 C 20 -86 -20 -86 -26 -96 Z" fill={v('--wood-400')} />
    </g>
  );
}

/** The mouth of Țup's burrow beside Martinel: a mound, the dark hollow and two carrots by the door (the den waits below). */
function Burrow() {
  return (
    <g transform="translate(1398 716)">
      <ellipse cx="-14" cy="3" rx="70" ry="9" fill={v('--ink-900')} opacity="0.2" style={{ filter: 'blur(4px)' }} />
      <path d="M-62 2 C -56 -36 54 -40 62 2 Z" fill={v('--earth-300')} />
      <path d="M-62 2 C -58 -22 -40 -32 -20 -34 C -38 -22 -42 -8 -40 2 Z" fill={v('--earth-500')} opacity="0.45" />
      <path d="M-26 2 C -26 -22 26 -22 26 2 Z" fill={v('--night-900')} />
      <path d="M-26 2 C -26 -22 26 -22 26 2" fill="none" stroke={v('--earth-500')} strokeWidth="3" opacity="0.7" />
      <path d={dots([[-44, -6, 2.5], [38, -10, 2], [46, -2, 2.6], [-34, -18, 1.8]])} fill={v('--earth-500')} />
      <path d="M-10 -32 C -12 -44 -16 -48 -22 -52 C -14 -46 -8 -42 -6 -32 Z M-2 -33 C -2 -46 2 -52 6 -56 C 4 -48 4 -40 2 -33 Z M6 -32 C 10 -40 16 -44 24 -46 C 16 -40 12 -36 10 -31 Z" fill={v('--grass-500')} />
      <path d="M30 2 L44 -30 L50 -27 Z M40 2 L60 -24 L64 -19 Z" fill={v('--carrot-500')} />
      <path d="M44 -30 L42 -40 M47 -29 L50 -40 M60 -24 L62 -34 M63 -22 L70 -30" stroke={v('--grass-500')} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** `fit`: keep the ground in view (the hero) or the middle band of sky and hills (a wide, short banner). */
export const HeroScene = memo(function HeroScene({ className, fit = 'bottom', clouds = true }: { className?: string; fit?: 'bottom' | 'middle'; clouds?: boolean } = {}) {
  const p = `hs${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div className={className ? `${css.scene} ${className}` : css.scene} aria-hidden="true">
      <div className={css.frame} data-fit={fit}>
        {/* sky; the defs serve every plane below (same document) */}
        <Art>
          <Defs p={p} />
          <rect className={css.day} width="1600" height="900" fill={`url(#${p}day)`} />
          <rect className={css.night} width="1600" height="900" fill={`url(#${p}night)`} />
          {/* a soft scrim keeps the headline's side of the sky dark enough for white text; where the copy is centred
              (tablets, phones) the sky deepens in the middle instead, and the sun's warm wash (below), whose sun is at
              the crop's edge or beyond it there, is left out (HeroScene.module.css): there are no shades behind the
              words (product owner), so the sky itself keeps them readable */}
          <ellipse className={css.day} cx="400" cy="390" rx="680" ry="400" fill={`url(#${p}scrim)`} />
          <ellipse className={`${css.day} ${css.scrimMid}`} cx="800" cy="330" rx="620" ry="330" fill={`url(#${p}scrimMid)`} />
        </Art>

        {/* night: stars in three groups that twinkle in turn, and the crescent moon */}
        <div className={`${css.plane} ${css.night}`}>
          {[0, 1, 2].map((k) => (
            <Box key={k} x={0} y={0} w={1600} h={440} className={css.stars} style={px({ animationDelay: `${-k * 1.2}s` })}>
              <path d={dots(STARS.filter((_, i) => i % 3 === k).map((s) => [s.x, s.y, s.s] as const))} fill={v('--sun-100')} />
            </Box>
          ))}
          <Layer className={css.light} enter={css.inSun} style={{ '--_s': 300, '--_d': 0.08 }}>
            <Box x={1040} y={10} w={380} h={380} className={css.moon}>
              <circle cx="1230" cy="200" r="190" fill={`url(#${p}moonglow)`} />
              <path d="M1222.25 128.42 A72 72 0 1 0 1296.55 227.48 A62 62 0 0 1 1222.25 128.42 Z" fill={v('--sun-100')} />
            </Box>
          </Layer>
        </div>

        {/* sun with turning rays (day) */}
        <Layer className={`${css.day} ${css.light}`} enter={css.inSun} style={{ '--_s': 300, '--_d': 0.08 }}>
          <Box x={860} y={-130} w={760} h={760} className={css.pulse}><circle cx="1240" cy="250" r="380" fill={`url(#${p}sunglow)`} /></Box>
          <Box x={725} y={-265} w={1030} h={1030} className={css.rays}><path d={RAYS} fill={v('--white')} opacity="0.07" /></Box>
          <Box x={1144} y={154} w={192} h={192}><circle cx="1240" cy="250" r="96" fill={`url(#${p}sun)`} /></Box>
        </Layer>

        {/* dusk: as the page scrolls, the sun sinks and the sky warms towards the horizon */}
        <div data-m="dusk" className={`${css.plane} ${css.day} ${css.fade}`}><Art><rect width="1600" height="900" fill={`url(#${p}dusk)`} /></Art></div>

        {/* birds gliding across the right-hand sky, away from the headline (day, wide screens) */}
        <div className={`${css.plane} ${css.day} ${css.birds}`}>
          {([[0, 120], [9, 168], [17, 96]] as const).map(([d, y]) => (
            <div key={d} className={css.track} style={{ top: pc(y, H), height: pc(16, H), animationDelay: `${-d}s` }}>
              <span className={css.bird} style={{ width: pc(28, W) }}>
                <svg viewBox="-15 -9 30 18" preserveAspectRatio="none" focusable="false"><path d="M-14 0 Q-7 -8 0 0 Q7 -8 14 0" stroke={v('--night-700')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" /></svg>
              </span>
            </div>
          ))}
        </div>

        {/* clouds, three depths */}
        {clouds && (<>
          <Cloud x={900} y={92} s={0.62} k={0.32} from="-360px" cls={css.slower} p={p} />
          <Cloud x={1420} y={300} s={0.95} k={0.22} from="420px" p={p} />
          <Cloud x={1010} y={420} s={0.5} k={0.26} from="300px" delay="150ms" cls={`${css.slow} ${css.wide}`} p={p} />
        </>)}

        {/* far hills (atmospheric violet) with the stork's pole on the right */}
        <Layer enter={css.inUp} style={{ '--_s': 140, '--_d': 0.3, '--_from': '150px', '--_delay': '120ms' }}>
          <Art>
            <path d={FAR + CLOSE} fill={`url(#${p}far)`} opacity="0.92" />
            <path d={FAR + CLOSE} fill={`url(#${p}side)`} />
            <path d={FAR} fill="none" stroke={v('--sun-100')} strokeWidth="3" opacity="0.45" />
            <Stork />
          </Art>
          <Box x={STORK.x - 36 * STORK.s} y={STORK.y - 148 * STORK.s} w={34 * STORK.s} h={38 * STORK.s} vb="-36 -148 34 38" className={css.stork}>
            <path d="M-12 -110 C -12 -124 -14 -132 -14 -138" stroke={v('--white')} strokeWidth="6" fill="none" strokeLinecap="round" />
            <circle cx="-14" cy="-138" r="6" fill={v('--white')} />
            <path d="M-19 -140 L-36 -133 L-19 -135 Z" fill={v('--carrot-500')} />
            <circle cx="-15" cy="-139.5" r="1.4" fill={v('--ink-900')} />
          </Box>
        </Layer>

        {/* mid hills with trees: they cast a soft shadow on the far ones, then catch the sun on their right */}
        <Layer enter={css.inUp} style={{ '--_s': 55, '--_z': 0.035, '--_d': 0.55, '--_from': '230px', '--_delay': '220ms' }}>
          <Art>
            <path className={css.occlude} d={MID + CLOSE} transform="translate(-18 -14)" fill={v('--ink-900')} opacity="0.16" />
            <path d={MID + CLOSE} fill={`url(#${p}mid)`} />
            <path d={MID + CLOSE} fill={`url(#${p}side)`} />
            <path d={MID} fill="none" stroke={v('--sun-100')} strokeWidth="3" opacity="0.4" />
            {([[1530, 616, 0.85], [1596, 620, 0.7]] as const).map(([x, y, s]) => (
              <use key={x} href={`#${p}tree`} transform={`translate(${x} ${y}) scale(${s})`} />
            ))}
            {/* (in the one-column layout this one stands behind the button on a phone and behind Martinel on a tablet: wide screens only) */}
            <use className={css.wideOnly} href={`#${p}tree`} transform="translate(940 618) scale(0.6)" />
            {/* (they stand behind the button and the feature strip on wide screens, and a phone on its side runs the lead
                across them: they show only where the copy is centred above the friends, on tablets) */}
            <g className={css.copySide}>
              <use href={`#${p}tree`} transform="translate(150 628) scale(0.8)" /><use href={`#${p}tree`} transform="translate(235 622) scale(1)" />
            </g>
          </Art>
        </Layer>

        {/* the near meadow: the path up to the friends, the signpost at its bend, Țup's burrow, flowers */}
        <Layer enter={css.inUp} style={{ '--_s': -75, '--_z': 0.12, '--_d': 0.85, '--_from': '320px', '--_delay': '320ms' }}>
          <Art>
            <path className={css.occlude} d={NEAR + CLOSE} transform="translate(-20 -16)" fill={v('--ink-900')} opacity="0.18" />
            <path d={NEAR + CLOSE} fill={`url(#${p}near)`} />
            <path d={NEAR + CLOSE} fill={`url(#${p}side)`} />
            <path d={NEAR} fill="none" stroke={v('--grass-300')} strokeWidth="5" opacity="0.9" />
            <path d="M240 900 C 360 840 520 820 700 800 C 880 780 980 760 1140 735 C 1210 724 1260 716 1300 712 L1330 722 C 1200 744 1040 780 880 808 C 700 840 540 868 470 900 Z" fill={v('--earth-300')} opacity="0.9" />
            <path d="M300 900 C 420 852 560 836 720 816 C 900 794 1020 772 1180 742" stroke={v('--earth-500')} strokeWidth="3" fill="none" opacity="0.35" strokeDasharray="2 14" strokeLinecap="round" />
            <Burrow />
            <use href={`#${p}berries`} transform="translate(90 760) scale(0.9)" /><use href={`#${p}berries`} transform="translate(1530 735) scale(0.75)" />
            <use href={`#${p}mushroom`} transform="translate(420 800) scale(0.9)" /><use href={`#${p}mushroom`} transform="translate(455 810) scale(0.6)" />
            <use href={`#${p}mushroom`} transform="translate(1466 792) scale(0.7)" />
            <Signpost p={p} />
          </Art>
          {FLOWER_ROWS.map((row, k) => (
            <Box key={k} x={0} y={row.foot - 80} w={1600} h={80} className={css.sway} style={px({ animationDelay: `${-k * 1.1}s` })}>
              {row.flowers.map((f, i) => <use key={i} className={underCast(f.x) ? css.underCast : undefined} href={`#${p}flower${f.c}`} transform={`translate(${r2(f.x)} ${r2(f.y)}) scale(${r2(f.s)})`} />)}
            </Box>
          ))}
          {/* (in the free meadow between the copy and the friends; phones have none to spare) */}
          <div className={`${css.day} ${css.butterflies}`}><Butterfly x={720} y={752} c="--dir-left" d={0} /><Butterfly x={1518} y={690} c="--sun-400" d={4.2} /></div>
        </Layer>

        {/* foreground bushes frame the picture */}
        <Layer enter={css.inUp} style={{ '--_s': -120, '--_z': 0.16, '--_d': 1, '--_from': '420px', '--_delay': '380ms' }}>
          <Art><g fill={`url(#${p}bush)`}><circle cx="-20" cy="900" r="150" /><circle cx="110" cy="960" r="130" /><circle cx="1620" cy="890" r="160" /><circle cx="1500" cy="960" r="120" /></g></Art>
        </Layer>

        {/* the foreground fringe of grass: three strips sway out of step */}
        {BLADES.map((d, k) => (
          <Box key={k} x={-20} y={838} w={1640} h={62} className={css.grass} style={px({ animationDelay: `${-k * 1.1}s`, animationDuration: `${2.8 + k * 0.5}s` })}>
            <path d={d} fill={v('--grass-700')} />
          </Box>
        ))}

        <div data-m="dim" className={`${css.plane} ${css.day} ${css.fade}`}><Art><rect y="400" width="1600" height="500" fill={`url(#${p}dim)`} /></Art></div>

        {/* light: a warm wash from the sun over everything, and darker corners for depth; at night everything below the sky dims */}
        <Art>
          <rect className={`${css.day} ${css.wash}`} width="1600" height="900" fill={`url(#${p}wash)`} />
          <rect width="1600" height="900" fill={`url(#${p}vignette)`} />
          <rect className={css.night} y="300" width="1600" height="600" fill={`url(#${p}tint)`} />
        </Art>

        {/* fireflies drift (night) */}
        <div className={`${css.plane} ${css.night}`} style={px({ '--_core': v('--sun-100'), '--_halo': v('--sun-400') })}>
          {FIREFLIES.map((f, i) => <span key={i} className={css.firefly} style={{ left: pc(f.x, W), top: pc(f.y, H), animationDelay: `${-f.d}s` }} />)}
        </div>
      </div>
    </div>
  );
});
