import { memo, useId, type CSSProperties, type ReactNode } from 'react';
import { crest, dots, petals, r2, rng } from './paths';
import css from './GladeScene.module.css';

/**
 * The painted glade behind a game's stage (D-102), in the landing's style (HeroScene, D-098): a gradient sky, three
 * hill depths with atmospheric colour and a light from the sun's side, trees, flowers and a grass fringe; the colour
 * theme picks day or night (stars, a crescent moon, fireflies, a cool tint), the contrast theme hides it (the host's
 * plain backdrop shows). Drawn in stage units (1600 × 900, horizon near y 560) inside the stage, with a bleed on every
 * side so a screen that is not 16:9 shows scenery, never bars; the stage's host clips it. Static paint is one <svg>;
 * what moves is a few HTML boxes animated with transform/opacity only (composited), paused with the ambient loops and
 * frozen under reduced motion. Decorative only.
 */
export type GladeTime = 'morning' | 'noon' | 'forest' | 'sunset' | 'orchard';

const v = (n: string) => `var(${n})`;
const px = (o: Record<string, string | number>) => o as CSSProperties;
/** Bleed around the stage, in stage units: covers 21:9 screens and portrait tablets. */
const BX = 1100;
const BY = 800;
const X0 = -BX;
const X1 = 1600 + BX;
const W = 1600 + 2 * BX;
const H = 900 + 2 * BY;
const BOTTOM = 900 + BY;

/** The day sky of each time, top to horizon. */
const SKY: Record<GladeTime, Array<[number, string]>> = {
  morning: [[0, '--sky-400'], [0.62, '--sky-200'], [1, '--sun-100']],
  noon: [[0, '--dir-up'], [0.35, '--sky-400'], [1, '--sky-100']],
  forest: [[0, '--sky-400'], [0.7, '--sky-200'], [1, '--grass-300']],
  sunset: [[0, '--violet-500'], [0.45, '--dusk-400'], [0.8, '--dusk-200'], [1, '--sun-100']],
  orchard: [[0, '--sky-400'], [0.6, '--sky-200'], [1, '--cream-100']],
};
/** Where the sun (by day) and the moon (at night) stand: right of the play area, below the in-game chrome's band. */
const SUN = { x: 1452, y: 318, r: 58 };
const SUNSET = { x: 1290, y: 520, r: 104 };

const R = rng(11);
const STARS_NEAR = Array.from({ length: 54 }, () => ({ x: -300 + R() * 2200, y: 20 + R() * 430, s: 1 + R() * 2.2 }));
const STARS_FAR = Array.from({ length: 70 }, () => ({ x: X0 + R() * W, y: -BY + R() * (BY + 440), s: 0.8 + R() * 2 }))
  .filter((s) => s.x < -300 || s.x > 1900 || s.y < 20);
const FIREFLIES = Array.from({ length: 7 }, (_, i) => ({ x: [40, 210, 1380, 1530, 980, 620, 1250][i]!, y: 600 + R() * 230, d: R() * 6 }));
/** Flower clumps at the stage's margins and in the bleed (never under the play area's middle). */
const FLOWERS = [
  ...Array.from({ length: 9 }, (_, i) => ({ x: -1040 + i * 118 + R() * 40, y: 760 + R() * 140 })),
  ...Array.from({ length: 9 }, (_, i) => ({ x: 1640 + i * 118 + R() * 40, y: 760 + R() * 140 })),
  { x: 22, y: 884 }, { x: 58, y: 896 }, { x: 1548, y: 888 }, { x: 1584, y: 878 },
].map((f, i) => ({ ...f, c: i % 4, s: 0.8 + R() * 0.5 }));
const FLOWER_COLOURS = ['--dir-left', '--sun-400', '--white', '--violet-300'];
/** The foreground fringe of grass: blades along the bottom edge of the bleed and of the stage. */
const BLADES = Array.from({ length: 140 }, (_, i) => {
  const x = X0 + i * 27 + ((i * 17) % 11);
  const h = 22 + ((i * 41) % 26);
  const lean = ((i * 13) % 9) - 4;
  return `M${x - 3} 905Q${x + lean} ${r2(905 - h * 0.6)} ${x + lean * 2} ${905 - h}Q${x + 1} ${905 - h * 0.5} ${x + 3} 905Z`;
}).join('');

/** Trees per time: [x, y (foot), scale, apples]. Kept to the sides of the play area and the bleed. */
function trees(time: GladeTime): Array<[number, number, number, boolean]> {
  const apples = time === 'orchard';
  const base: Array<[number, number, number, boolean]> = [
    [-900, 600, 1.1, apples], [-640, 590, 0.9, apples], [-380, 604, 1, apples], [-150, 586, 0.8, apples],
    [1710, 590, 0.9, apples], [1960, 604, 1.05, apples], [2230, 596, 0.95, apples], [2480, 600, 1.1, apples],
  ];
  if (time === 'morning' || time === 'noon') base.push([1560, 566, 0.75, false], [36, 574, 0.7, false]);
  if (time === 'forest') base.push([1500, 548, 0.7, false], [1580, 556, 0.85, false], [40, 552, 0.75, false], [-40, 560, 0.9, false], [300, 520, 0.5, false], [1230, 516, 0.55, false]);
  if (time === 'orchard') base.push([1520, 560, 0.75, true], [60, 556, 0.7, true]);
  return base;
}

function Box({ x, y, w, h, vb, className, style, children }: { x: number; y: number; w: number; h: number; vb?: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div className={className ? `${css.box} ${className}` : css.box} style={{ left: x + BX, top: y + BY, width: w, height: h, ...style }}>
      <svg viewBox={vb ?? `${x} ${y} ${w} ${h}`} preserveAspectRatio="none" overflow="visible" focusable="false">{children}</svg>
    </div>
  );
}

function Defs({ p, time }: { p: string; time: GladeTime }) {
  const soft = (b: number) => ({ filter: `blur(${b}px)` });
  return (
    <defs>
      <linearGradient id={`${p}day`} gradientUnits="userSpaceOnUse" x1="0" y1="-160" x2="0" y2="620">
        {SKY[time].map(([o, c]) => <stop key={o} offset={o} stopColor={v(c)} />)}
      </linearGradient>
      <linearGradient id={`${p}night`} gradientUnits="userSpaceOnUse" x1="0" y1="-160" x2="0" y2="620">
        <stop offset="0" stopColor={v('--night-900')} /><stop offset="0.5" stopColor={v('--night-700')} />
        <stop offset="0.82" stopColor={v('--violet-700')} /><stop offset="1" stopColor={v('--night-500')} />
      </linearGradient>
      <radialGradient id={`${p}glow`}><stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.95" /><stop offset="0.4" stopColor={v('--sun-400')} stopOpacity="0.4" /><stop offset="1" stopColor={v('--sun-400')} stopOpacity="0" /></radialGradient>
      <radialGradient id={`${p}sun`} cx="0.4" cy="0.35"><stop offset="0" stopColor={v('--white')} /><stop offset="0.45" stopColor={v('--sun-100')} /><stop offset="1" stopColor={v('--sun-400')} /></radialGradient>
      <radialGradient id={`${p}sunset`} cx="0.45" cy="0.4"><stop offset="0" stopColor={v('--sun-100')} /><stop offset="0.5" stopColor={v('--sun-400')} /><stop offset="1" stopColor={v('--carrot-500')} /></radialGradient>
      <radialGradient id={`${p}moonglow`}><stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.45" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0" /></radialGradient>
      <linearGradient id={`${p}cloud`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" stopColor={v('--white')} /><stop offset="1" stopColor={v('--violet-100')} /></linearGradient>
      <linearGradient id={`${p}far`} gradientUnits="userSpaceOnUse" x1="0" y1="440" x2="0" y2="620"><stop offset="0" stopColor={v(time === 'sunset' ? '--dusk-400' : '--violet-300')} /><stop offset="1" stopColor={v('--grass-300')} /></linearGradient>
      <linearGradient id={`${p}mid`} gradientUnits="userSpaceOnUse" x1="0" y1="520" x2="0" y2="680"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="1" stopColor={v('--grass-500')} /></linearGradient>
      <linearGradient id={`${p}near`} gradientUnits="userSpaceOnUse" x1="0" y1="590" x2="0" y2="1000"><stop offset="0" stopColor={v('--grass-400')} /><stop offset="0.55" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--leaf-500')} /></linearGradient>
      <linearGradient id={`${p}side`} gradientUnits="userSpaceOnUse" x1="-400" y1="0" x2="2000" y2="0">
        <stop offset="0" stopColor={v('--ink-900')} stopOpacity="0.18" /><stop offset="0.55" stopColor={v('--ink-900')} stopOpacity="0" />
        <stop offset="0.8" stopColor={v('--sun-100')} stopOpacity="0" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0.3" />
      </linearGradient>
      <radialGradient id={`${p}leaf`} cx="0.62" cy="0.3"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="0.55" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--grass-700')} /></radialGradient>
      <linearGradient id={`${p}bush`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--grass-700')} /></linearGradient>
      <radialGradient id={`${p}wash`} gradientUnits="userSpaceOnUse" cx={SUN.x} cy={SUN.y} r="1500"><stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.22" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0" /></radialGradient>
      <linearGradient id={`${p}tint`} gradientUnits="userSpaceOnUse" x1="0" y1="380" x2="0" y2="1100"><stop offset="0" stopColor={v('--night-900')} stopOpacity="0.15" /><stop offset="0.3" stopColor={v('--night-900')} stopOpacity="0.5" /><stop offset="1" stopColor={v('--night-900')} stopOpacity="0.66" /></linearGradient>
      <linearGradient id={`${p}dusk`} gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="900"><stop offset="0" stopColor={v('--carrot-500')} stopOpacity="0" /><stop offset="0.5" stopColor={v('--carrot-500')} stopOpacity="0.22" /><stop offset="1" stopColor={v('--apple-500')} stopOpacity="0.16" /></linearGradient>

      <g id={`${p}tree`}>
        <ellipse cx="-30" cy="4" rx="70" ry="10" fill={v('--ink-900')} opacity="0.2" style={soft(5)} />
        <rect x="-6" y="-40" width="12" height="44" rx="5" fill={v('--wood-600')} />
        <circle cx="-22" cy="-56" r="28" fill={`url(#${p}leaf)`} /><circle cx="22" cy="-58" r="30" fill={`url(#${p}leaf)`} /><circle cx="0" cy="-84" r="34" fill={`url(#${p}leaf)`} />
        <ellipse cx="12" cy="-98" rx="14" ry="9" fill={v('--grass-300')} opacity="0.7" />
      </g>
      <g id={`${p}apples`}>
        <path fill={v('--apple-500')} d={dots([[-26, -50, 5.5], [14, -74, 5.5], [28, -50, 5.5], [-6, -92, 5], [-12, -64, 5]])} />
        <path fill={v('--white')} opacity="0.7" d={dots([[-27.5, -51.5, 1.6], [12.5, -75.5, 1.6], [26.5, -51.5, 1.6], [-7.5, -93.5, 1.5], [-13.5, -65.5, 1.5]])} />
      </g>
      <g id={`${p}cloudshape`}>
        <ellipse cx="10" cy="62" rx="120" ry="14" fill={v('--violet-700')} opacity="0.1" />
        <path fill={`url(#${p}cloud)`} d={`${dots([[-48, 18, 34], [0, 0, 48], [52, 14, 38], [92, 30, 26]])}M-63 18A19 19 0 0 0 -63 56H99A19 19 0 0 0 99 18Z`} />
        <ellipse cx="-6" cy="-14" rx="26" ry="14" fill={v('--white')} opacity="0.7" />
      </g>
      {FLOWER_COLOURS.map((c, i) => (
        <g key={c} id={`${p}flower${i}`}>
          <path d="M0 0 C -2 -14 2 -26 0 -38" stroke={v('--grass-700')} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M0 -14 C 8 -20 14 -18 16 -12 C 10 -10 4 -10 0 -14" fill={v('--grass-500')} />
          <path d={petals(5, 8, 5.5, 8.5)} transform="translate(0 -42)" fill={v(c)} />
          <circle cy="-42" r="5.5" fill={v('--sun-600')} />
        </g>
      ))}
      <path id={`${p}tuft`} d="M6 30 C 6 18 4 10 0 4 C 8 10 11 18 12 30 Z M16 30 C 16 14 18 6 22 0 C 22 10 22 20 24 30 Z M27 30 C 28 20 32 12 40 8 C 35 15 33 22 33 30 Z" />
    </defs>
  );
}

const FAR = crest({ base: 506, amp: 26, period: 1100, phase: 0.6, x0: X0, x1: X1, bottom: BOTTOM });
const FAR_LINE = crest({ base: 506, amp: 26, period: 1100, phase: 0.6, x0: X0, x1: X1 });
const MID = crest({ base: 566, amp: 20, period: 860, phase: 2.1, x0: X0, x1: X1, bottom: BOTTOM });
const MID_LINE = crest({ base: 566, amp: 20, period: 860, phase: 2.1, x0: X0, x1: X1 });
const NEAR = crest({ base: 622, amp: 12, period: 1300, phase: 4, x0: X0, x1: X1, bottom: BOTTOM });
const NEAR_LINE = crest({ base: 622, amp: 12, period: 1300, phase: 4, x0: X0, x1: X1 });

/**
 * One butterfly (the landing's, R3 art): fore- and hindwings, patterned, on a slanted body. The whole insect follows a
 * slow figure of eight and its wings beat by a composited horizontal squeeze that never closes edge-on, so it never
 * reads as a stray stroke (games design P1 #5).
 */
function Butterfly({ x, y, c, d }: { x: number; y: number; c: string; d: number }) {
  const wing = (k: 1 | -1) => (
    <g transform={`scale(${k} 1)`}>
      <path d="M-1 -2 C -6 -16 -18 -19 -21 -12 C -24 -5 -16 1 -1 1 Z" fill={v(c)} />
      <path d="M-1 1 C -12 2 -18 8 -15 13 C -12 17 -4 12 -1 4 Z" fill={v(c)} opacity="0.88" />
      <circle cx="-15" cy="-10" r="2.6" fill={v('--white')} opacity="0.9" />
    </g>
  );
  return (
    <div className={`${css.box} ${css.flutter}`} style={{ left: x - 24 + BX, top: y - 24 + BY, width: 48, height: 44, animationDelay: `${-d}s` }}>
      <svg viewBox="-24 -22 48 44" focusable="false">
        <g transform="rotate(-16)">{wing(1)}{wing(-1)}<ellipse cy="1" rx="1.9" ry="10" fill={v('--ink-900')} /><circle cy="-10.5" r="2.4" fill={v('--ink-900')} /></g>
      </svg>
    </div>
  );
}

/**
 * `time` is the level's scene theme; `scale` the stage's (butterflies only where they are big enough to read as
 * butterflies, games design P1 #5); `fringe: false` leaves the grass fringe out where a game draws its own foreground.
 */
export const GladeScene = memo(function GladeScene({ time, scale, fringe = true }: { time: GladeTime; scale: number; fringe?: boolean }) {
  const p = `gl${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const sunset = time === 'sunset';
  return (
    <div className={css.glade} data-glade={time} aria-hidden="true" style={{ left: -BX, top: -BY, width: W, height: H }}>
      <svg className={css.art} viewBox={`${X0} ${-BY} ${W} ${H}`} preserveAspectRatio="none" focusable="false">
        <Defs p={p} time={time} />
        <rect className={css.day} x={X0} y={-BY} width={W} height={H} fill={`url(#${p}day)`} />
        <rect className={css.night} x={X0} y={-BY} width={W} height={H} fill={`url(#${p}night)`} />
        <path className={css.night} d={dots(STARS_FAR.map((s) => [s.x, s.y, s.s] as const))} fill={v('--sun-100')} opacity="0.8" />
        {sunset && <g className={css.day}>
          <circle cx={SUNSET.x} cy={SUNSET.y} r={SUNSET.r * 3.2} fill={`url(#${p}glow)`} />
          <circle cx={SUNSET.x} cy={SUNSET.y} r={SUNSET.r} fill={`url(#${p}sunset)`} />
        </g>}
        {/* far hills (atmospheric), with a line of light on the crest */}
        <path d={FAR} fill={`url(#${p}far)`} opacity="0.94" />
        <path d={FAR} fill={`url(#${p}side)`} />
        <path d={FAR_LINE} fill="none" stroke={v('--sun-100')} strokeWidth="3" opacity="0.4" />
        {/* mid hills with trees */}
        <path d={MID} fill={`url(#${p}mid)`} />
        <path d={MID} fill={`url(#${p}side)`} />
        <path d={MID_LINE} fill="none" stroke={v('--sun-100')} strokeWidth="3" opacity="0.35" />
        {trees(time).map(([x, y, s, apples]) => (
          <g key={`${x},${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
            <use href={`#${p}tree`} />{apples && <use href={`#${p}apples`} />}
          </g>
        ))}
        {/* the near meadow */}
        <path d={NEAR} fill={`url(#${p}near)`} />
        <path d={NEAR} fill={`url(#${p}side)`} />
        <path d={NEAR_LINE} fill="none" stroke={v('--grass-300')} strokeWidth="5" opacity="0.85" />
        <g fill={v('--grass-500')} opacity="0.9">
          {[[-760, 640], [-260, 680], [120, 650], [1480, 660], [1840, 690], [2300, 650], [700, 640]].map(([x, y]) => (
            <use key={x} href={`#${p}tuft`} transform={`translate(${x} ${y}) scale(1.3)`} />
          ))}
        </g>
        {FLOWERS.map((f, i) => <use key={i} href={`#${p}flower${f.c}`} transform={`translate(${r2(f.x)} ${r2(f.y)}) scale(${r2(f.s)})`} />)}
        {/* foreground bushes frame the stage on wide screens */}
        <g fill={`url(#${p}bush)`}>
          <circle cx="-180" cy="930" r="170" /><circle cx="-20" cy="1010" r="140" /><circle cx="1780" cy="930" r="170" /><circle cx="1630" cy="1010" r="140" />
        </g>
        {fringe && <path d={BLADES} fill={v('--grass-700')} opacity="0.9" />}
        {/* light: a warm wash from the sun by day, a warmer one at sunset, a cool tint at night */}
        <rect className={css.day} x={X0} y={-BY} width={W} height={H} fill={`url(#${p}${sunset ? 'dusk' : 'wash'})`} />
        <rect className={css.night} x={X0} y={300} width={W} height={BOTTOM - 300} fill={`url(#${p}tint)`} />
      </svg>

      {/* day: the sun breathes; clouds drift */}
      {!sunset && (
        <div className={`${css.plane} ${css.day}`}>
          <Box x={SUN.x - 190} y={SUN.y - 190} w={380} h={380} className={css.pulse}><circle cx={SUN.x} cy={SUN.y} r="190" fill={`url(#${p}glow)`} /></Box>
          <Box x={SUN.x - SUN.r} y={SUN.y - SUN.r} w={SUN.r * 2} h={SUN.r * 2}><circle cx={SUN.x} cy={SUN.y} r={SUN.r} fill={`url(#${p}sun)`} /></Box>
        </div>
      )}
      <div className={`${css.plane} ${css.day}`}>
        {([[260, 330, 0.7, 0], [1120, 250, 0.55, -24], [-520, 300, 0.9, -40], [2050, 280, 0.8, -12]] as const).map(([x, y, s, d]) => (
          <Box key={x} x={x - 125 * s} y={y - 52 * s} w={260 * s} h={132 * s} vb="-125 -52 260 132" className={css.drift} style={px({ animationDelay: `${d}s` })}>
            <use href={`#${p}cloudshape`} />
          </Box>
        ))}
      </div>
      {time === 'noon' && scale >= 0.6 && (
        <div className={`${css.plane} ${css.day}`}><Butterfly x={1540} y={600} c="--dir-left" d={0} /><Butterfly x={60} y={640} c="--sun-400" d={4.2} /></div>
      )}

      {/* night: twinkling stars over the stage, the crescent moon, fireflies */}
      <div className={`${css.plane} ${css.night}`}>
        {[0, 1, 2].map((k) => (
          <Box key={k} x={-300} y={0} w={2200} h={460} className={css.stars} style={px({ animationDelay: `${-k * 1.2}s` })}>
            <path d={dots(STARS_NEAR.filter((_, i) => i % 3 === k).map((s) => [s.x, s.y, s.s] as const))} fill={v('--sun-100')} />
          </Box>
        ))}
        <Box x={SUN.x - 150} y={SUN.y - 150} w={300} h={300}>
          <circle cx={SUN.x} cy={SUN.y} r="150" fill={`url(#${p}moonglow)`} />
          <path d={`M${SUN.x - 8} ${SUN.y - 56} A56 56 0 1 0 ${SUN.x + 50} ${SUN.y + 22} A48 48 0 0 1 ${SUN.x - 8} ${SUN.y - 56} Z`} fill={v('--sun-100')} />
        </Box>
        {FIREFLIES.map((f, i) => <span key={i} className={css.firefly} style={{ left: f.x + BX, top: f.y + BY, animationDelay: `${-f.d}s` }} />)}
      </div>
      {sunset && (
        <div className={`${css.plane} ${css.day}`}>
          {FIREFLIES.slice(0, 4).map((f, i) => <span key={i} className={css.firefly} style={{ left: f.x + BX, top: f.y + BY, animationDelay: `${-f.d}s` }} />)}
        </div>
      )}
    </div>
  );
});

/** A level's scene theme → the glade's time of day. */
export const gladeTime = (theme: string): GladeTime =>
  theme === 'meadow-noon' ? 'noon' : theme === 'forest-edge' ? 'forest' : theme === 'sunset' ? 'sunset' : theme === 'orchard' ? 'orchard' : 'morning';
