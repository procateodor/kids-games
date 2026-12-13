import { useId, type CSSProperties, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/Button';
import { StickerCut } from '@/ui/Sticker';
import { useInView } from './motion';
import { MascotSvg, NumberBlock } from './sceneParts';
import css from './Underground.module.css';

/*
 * „Gata de joacă?” as a peek under the glade (D-098): a full-width band where the page tears open (an earthen lip, crumbs
 * and roots), showing layered soil with glow-worms, crystals and stickers buried like treasure, Țup's pantry of preserve
 * jars, and the den: a reading corner under a jar of glow-worms, where Martinel holds a picture book open and Țup points
 * at its letter „Ț” with a twig, a shelf of jars and books on the wall, the 4 and 2 blocks of the scale on the floor.
 * A tunnel with a ladder comes down from the tear into the den and another leaves its floor, bending away to the right
 * before it goes down (a straight, centred stem under the round den read as a mushroom); the tear closes again below. Painted colours
 * are inline palette tokens; text is semantic.
 * Motion: every loop is a transform or opacity on an HTML box (the compositor runs it), all on one 8 s period with no
 * delays, and none of them exists while the band is off screen (data-live). The base styles are the still picture that
 * reduced motion shows.
 */
const v = (n: string) => `var(${n})`;
const px = (o: Record<string, string | number>) => o as CSSProperties;
const GLOWWORMS = [[6, 44], [14, 78], [27, 58], [44, 86], [58, 26], [69, 80], [86, 30], [95, 64]] as const;
/*
 * Crystals, buried stickers and pebbles share one system: x and y in percent of the band, so none can land on another
 * at any width (the pebbles used to be in the soil picture's own units, which slice-scale differently). On wide screens
 * they keep to the soil the words and the den leave free: the band under the words, the strip between the tunnel from
 * the tear and the right edge, and the corner left of the tunnel out of the den (measured from 900 to 1920 px: the den
 * spans x 52–97 % and y 28–72 %, the words x 3–49 % and y 33–67 %). On phones (`p`: [left, top] as CSS) two stickers
 * flank the heading and a crystal sits under the den's left side, where the tunnel does not run (no pebbles).
 */
type Spot = { x: number; y: number; r: number; p?: readonly [string, string] };
const TOP = 'calc(var(--_sy, 72px) * 0.5 + 76px)';
const CRYSTALS: readonly (Spot & { c: string; s: number })[] = [
  { x: 24, y: 20, c: '--violet-300', r: -14, s: 1 }, { x: 49, y: 77, c: '--water-400', r: 10, s: 0.8, p: ['8%', 'calc(100% - 122px)'] },
  { x: 92, y: 17, c: '--violet-300', r: 8, s: 1.1 },
];
const BURIED: readonly (Spot & { id: string })[] = [
  { id: 'apple/sun', x: 30, y: 75, r: -24, p: ['4%', TOP] }, { id: 'bear-paw/mint', x: 8, y: 77, r: 18 },
  { id: 'carrot/mint', x: 44, y: 18, r: -30, p: ['calc(96% - 40px)', `calc(${TOP} + 10px)`] }, { id: 'butterfly/sun', x: 58, y: 75, r: 14 },
];
/** Pebbles: [x %, y %, rx px, ry px]. */
const PEBBLES = [[1, 30, 18, 11], [40, 84, 18, 11], [66, 83, 14, 9], [98, 58, 20, 12], [80, 21, 16, 10], [26, 31, 12, 8]] as const;
const spot = (o: Spot) => px({ '--_x': `${o.x}%`, '--_y': `${o.y}%`, ...(o.p && { '--_px': o.p[0], '--_py': o.p[1] }), rotate: `${o.r}deg` });
/** The three glow-worm pulses (one 8 s period, three phases), by index. */
const GLOW = (i: number) => [css.glowA, css.glowB, css.glowC][i % 3];

/*
 * The torn rim. Two hand-shaped tiles of tear, 360 units wide, each with its lip of lighter earth, a shadow, roots and
 * crumbs; both start and end at y 44, so they join in any order and mirrored. A rim is twelve tiles (4320 units) in a
 * fixed order, scaled to the band's height and cropped at the sides (slice), so the tear keeps its shape at every width
 * instead of being stretched: about one and a half tiles on a phone, four on a desktop. Each rim starts at a different
 * place in the order, so no two edges on the page are the same.
 */
const TILES = [
  {
    edge: 'M0 -20 H360 V44 L344 47 L338 47 L331 51 L321 55 L308 51 L300 53 L295 50 L288 49 L282 45 L267 38 L260 36 L254 39 L244 36 L228 33 L216 34 L200 35 L182 38 L175 42 L166 36 L154 36 L137 35 L124 37 L109 37 L91 45 L75 61 L64 70 L57 61 L45 50 L40 56 L34 49 L22 47 L8 46 L0 44 Z',
    lip: 'M0 -20 H360 V51 L344 53 L338 53 L331 57 L321 64 L308 56 L300 58 L295 58 L288 56 L282 53 L267 47 L260 41 L254 44 L244 46 L228 38 L216 39 L200 45 L182 44 L175 51 L166 43 L154 40 L137 44 L124 45 L109 42 L91 55 L75 68 L64 76 L57 70 L45 59 L40 64 L34 53 L22 54 L8 53 L0 51 Z',
    shade: 'M0 -20 H360 V57 L344 59 L338 59 L331 63 L321 70 L308 62 L300 64 L295 64 L288 62 L282 59 L267 53 L260 47 L254 50 L244 52 L228 44 L216 45 L200 51 L182 50 L175 57 L166 49 L154 46 L137 50 L124 51 L109 48 L91 61 L75 74 L64 82 L57 76 L45 65 L40 70 L34 59 L22 60 L8 59 L0 57 Z',
    roots: 'M120 44 c -4 10 2 20 -2 32 M230 38 c 6 9 -2 18 3 28 M318 62 c -3 8 3 14 0 22',
    crumbs: [[96, 72, 4], [150, 56, 3], [262, 58, 5], [340, 70, 3]],
  },
  {
    edge: 'M0 -20 H360 V44 L354 46 L337 50 L322 50 L317 51 L305 50 L294 43 L283 44 L267 39 L250 39 L241 42 L232 44 L227 40 L212 35 L195 37 L181 34 L163 38 L153 43 L146 49 L139 43 L128 37 L118 42 L102 45 L84 47 L72 43 L58 44 L48 51 L40 45 L27 49 L15 48 L5 45 L0 44 Z',
    lip: 'M0 -20 H360 V51 L354 53 L337 56 L322 55 L317 56 L305 56 L294 49 L283 52 L267 46 L250 45 L241 48 L232 54 L227 48 L212 45 L195 46 L181 40 L163 43 L153 52 L146 59 L139 50 L128 44 L118 50 L102 53 L84 53 L72 50 L58 49 L48 60 L40 50 L27 56 L15 55 L5 52 L0 51 Z',
    shade: 'M0 -20 H360 V57 L354 59 L337 62 L322 61 L317 62 L305 62 L294 55 L283 58 L267 52 L250 51 L241 54 L232 60 L227 54 L212 51 L195 52 L181 46 L163 49 L153 58 L146 65 L139 56 L128 50 L118 56 L102 59 L84 59 L72 56 L58 55 L48 66 L40 56 L27 62 L15 61 L5 58 L0 57 Z',
    roots: 'M60 50 c 5 10 -3 20 2 30 M200 46 c -5 8 3 18 -2 26 M300 56 c 4 8 -2 14 1 20',
    crumbs: [[30, 66, 4], [120, 60, 3], [236, 64, 5], [330, 68, 4]],
  },
] as const;
/** [tile, mirrored] for each 360-unit place of a rim. */
const ORDER = [[0, 0], [1, 0], [0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0], [1, 1], [0, 1], [1, 0], [0, 0]] as const;
const START = { top: 0, bottom: 3, footer: 4 } as const;

/** Țup's carrot patch on the footer's rim: the root goes down into the soil, the leaves stand up on the page. */
const CARROT_X = 2010;
const CARROT_Y = 37;

export function Crack({ variant = 'top' }: { variant?: keyof typeof START }) {
  const id = `rim${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const carrot = variant === 'footer';
  return (
    <svg className={css.crack} data-bottom={variant === 'bottom' || undefined} viewBox="0 0 4320 110" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <defs>
        {TILES.map((t, i) => (
          <g key={i} id={`${id}-${i}`}>
            <path d={t.shade} fill={v('--night-900')} opacity="0.4" />
            <path d={t.lip} fill={v('--earth-300')} />
            <path d={t.roots} stroke={v('--wood-800')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
            <path d={t.edge} fill="currentColor" />
            {t.crumbs.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill={v(k % 2 ? '--earth-300' : '--wood-600')} />)}
          </g>
        ))}
      </defs>
      {carrot && (
        <g transform={`translate(${CARROT_X} ${CARROT_Y}) scale(0.85)`}>
          <path d="M-11 0 C -11 22 -4 44 1 64 C 7 44 11 22 11 0 Z" fill={v('--carrot-500')} />
          <path d="M4 0 C 6 22 5 42 1 64 C 7 44 11 22 11 0 Z" fill={v('--carrot-700')} opacity="0.55" />
          <path d="M-8 16 h7 M-5 30 h6 M-3 44 h5" stroke={v('--carrot-700')} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {/* the carrot's long root down into the soil, with its hair roots (wide screens: on phones the burrow is below) */}
      {carrot && (
        <g className={css.carrotRoot} fill="none" strokeLinecap="round">
          <path d="M2011 90 C 2008 130 2018 170 2010 210 C 2004 240 2012 262 2008 292" stroke={v('--carrot-700')} strokeWidth="2.4" opacity="0.8" />
          <path d="M2010 128 c -10 4 -16 10 -24 12 M2013 164 c 10 2 16 8 24 8 M2009 200 c -8 6 -12 12 -20 14 M2011 240 c 8 4 12 10 18 12 M2008 272 c -6 4 -9 9 -14 10"
            stroke={v('--earth-300')} strokeWidth="1.8" opacity="0.7" />
        </g>
      )}
      {ORDER.map((_, i) => {
        const [t, m] = ORDER[(i + START[variant]) % ORDER.length]!;
        return m
          ? <use key={i} href={`#${id}-${t}`} transform={`translate(${i * 360 + 360} 0) scale(-1 1)`} />
          : <use key={i} href={`#${id}-${t}`} x={i * 360} />;
      })}
      {carrot && (
        <g transform={`translate(${CARROT_X} ${CARROT_Y}) scale(0.85)`} fill="none" strokeLinecap="round">
          <path d="M-2 4 C -6 -8 -14 -16 -20 -22 M0 4 C 0 -10 2 -22 5 -32 M2 4 C 6 -6 14 -12 22 -16" stroke={v('--leaf-500')} strokeWidth="6" />
          <path d="M-4 -4 C -8 -10 -12 -14 -16 -18 M1 -6 C 1 -14 2 -20 4 -26" stroke={v('--grass-700')} strokeWidth="1.6" opacity="0.6" />
        </g>
      )}
    </svg>
  );
}

/* The ladder stands in the lower, nearly straight stretch of the tunnel from the tear, its foot down in the den. */
const LADDER_A = [166, 676] as const;
const LADDER_B = [252, 904] as const;
function ladder() {
  const [ax, ay] = LADDER_A; const [bx, by] = LADDER_B;
  const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
  const nx = -uy * 12; const ny = ux * 12;
  const f = (n: number) => n.toFixed(1);
  const rails = `M${f(ax + nx)} ${f(ay + ny)} L${f(bx + nx)} ${f(by + ny)} M${f(ax - nx)} ${f(ay - ny)} L${f(bx - nx)} ${f(by - ny)}`;
  let rungs = '';
  for (let d = 14; d < len; d += 26) rungs += `M${f(ax + ux * d + nx)} ${f(ay + uy * d + ny)} L${f(ax + ux * d - nx)} ${f(ay + uy * d - ny)} `;
  return { rails, rungs };
}
const LADDER = ladder();

/** A tunnel through the soil: a packed-earth rim, then the dark hollow, so it joins the den without a seam. */
function Tunnel({ out = false, d }: { out?: boolean; d: string }) {
  return (
    <svg className={out ? css.tunnelOut : css.tunnelIn} viewBox={out ? '0 0 208 900' : '0 0 300 900'} preserveAspectRatio={out ? 'xMidYMin meet' : 'xMidYMax meet'} focusable="false">
      <path d={d} stroke={v('--earth-300')} strokeOpacity="0.45" strokeWidth="76" fill="none" strokeLinecap="round" />
      <path d={d} stroke={v('--wood-800')} strokeWidth="62" fill="none" strokeLinecap="round" />
      <path d={d} stroke={v('--ink-900')} strokeOpacity="0.4" strokeWidth="62" fill="none" strokeLinecap="round" />
      <path d={d} stroke={v('--ink-900')} strokeOpacity="0.25" strokeWidth="26" fill="none" strokeLinecap="round" />
      {!out && (
        <g stroke={v('--wood-400')} strokeLinecap="round" fill="none">
          <path d={LADDER.rungs} strokeWidth="4" />
          <path d={LADDER.rails} strokeWidth="5" />
        </g>
      )}
    </svg>
  );
}

function Soil() {
  return (
    <svg className={css.soil} viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {/* strata: wavy layers of earth */}
      <path d="M0 150 C 240 120 480 180 720 150 C 960 120 1200 170 1440 140 V420 H0 Z" fill={v('--earth-700')} opacity="0.35" />
      <path d="M0 250 C 260 220 520 280 760 246 C 1000 214 1220 270 1440 240 V420 H0 Z" fill={v('--wood-800')} opacity="0.35" />
      <path d="M0 340 C 300 312 560 370 820 340 C 1060 312 1260 360 1440 334 V420 H0 Z" fill={v('--wood-800')} opacity="0.45" />
      {/* the dashed seams run only on the den's side, never through the words */}
      <g className={css.seams} stroke={v('--earth-300')} strokeWidth="2" strokeDasharray="2 14" strokeLinecap="round" opacity="0.22" fill="none">
        <path d="M800 202 C 960 186 1140 176 1300 206 C 1360 200 1400 194 1440 192" /><path d="M820 296 C 960 276 1120 270 1300 302 C 1360 296 1400 290 1440 288" />
      </g>
      {/* a fossil snail shell, just for fun */}
      <g transform="translate(250 360) rotate(-12)" fill="none" stroke={v('--earth-300')} strokeWidth="3" strokeLinecap="round" opacity="0.55">
        <path d="M0 0 m-14 0 a14 14 0 1 1 28 0 a10 10 0 1 1 -20 0 a6 6 0 1 1 12 0 a2.5 2.5 0 1 1 -5 0" />
      </g>
    </svg>
  );
}

/** The pebbles, in percent of the band like the stickers (an SVG without a viewBox: % centres, radii in px). */
function Pebbles() {
  return (
    <svg className={css.pebbles} aria-hidden="true" focusable="false">
      {PEBBLES.map(([x, y, rx, ry], i) => (
        <g key={i}>
          <ellipse cx={`${x}%`} cy={`${y}%`} rx={rx} ry={ry} fill={v(i % 2 ? '--stone-500' : '--stone-300')} />
          <ellipse cx={`${x}%`} cy={`${y}%`} rx={rx * 0.35} ry={ry * 0.25} transform={`translate(${-rx * 0.3} ${-ry * 0.35})`} fill={v('--white')} opacity="0.4" />
        </g>
      ))}
    </svg>
  );
}

/** A preserve jar, drawn once per section (in the den) and <use>d by both pantries: the body takes the jam colour. */
function JarSymbol({ id }: { id: string }) {
  return (
    <symbol id={id} viewBox="0 0 30 40" overflow="visible">
      <path d="M5 10 h20 q3 0 3 4 v20 q0 6 -6 6 h-14 q-6 0 -6 -6 v-20 q0 -4 3 -4 z" />
      <rect x="3" y="3" width="24" height="8" rx="3" fill={v('--white')} />
      <path d="M3 7 h24" stroke={v('--apple-500')} strokeWidth="2" strokeDasharray="3 3" />
      <rect x="7" y="20" width="16" height="10" rx="2" fill={v('--cream-100')} />
      <path d="M7 15 v20" stroke={v('--white')} strokeWidth="3" strokeLinecap="round" opacity="0.45" />
    </symbol>
  );
}

/** A small carrot lying on a shelf, root to the right (+x), about 50 long. */
function ShelfCarrot({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 -7 C 20 -7 40 -3 50 0 C 40 3 20 7 0 7 Q -3 0 0 -7 Z" fill={v('--carrot-500')} />
      <path d="M14 -3 v4 M28 -2 v3" stroke={v('--carrot-700')} strokeWidth="2" strokeLinecap="round" />
      <path d="M-1 0 c -8 -8 -13 -6 -14 -3 M-1 0 c -9 1 -12 6 -12 8" stroke={v('--leaf-500')} strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </g>
  );
}

/** Țup's pantry (cămara) in the soil above the words, on wide screens: two shelves of preserve jars and carrots. */
function Pantry({ jar }: { jar: string }) {
  const JARS = [[40, 46, '--apple-500'], [80, 42, '--sun-400'], [120, 46, '--violet-500'], [40, 108, '--violet-500'], [80, 104, '--apple-500']] as const;
  return (
    <svg className={css.pantry} viewBox="0 0 250 160" focusable="false">
      {/* the niche: a packed-earth rim, the dark hollow with an arched top */}
      <path d="M6 156 V44 Q6 6 52 6 H198 Q244 6 244 44 V156 Z" fill={v('--earth-300')} opacity="0.45" />
      <path d="M13 152 V46 Q13 13 54 13 H196 Q237 13 237 46 V152 Z" fill={v('--wood-800')} />
      <path d="M13 152 V46 Q13 13 54 13 H196 Q237 13 237 46 V152 Z" fill={v('--ink-900')} opacity="0.35" />
      {[86, 148].map((y) => (
        <g key={y}>
          <rect x="16" y={y} width="218" height="8" rx="2" fill={v('--wood-600')} />
          <rect x="16" y={y + 6} width="218" height="3" rx="1.5" fill={v('--wood-800')} />
        </g>
      ))}
      {JARS.map(([x, y, c]) => <use key={`${x}${y}`} href={`#${jar}`} x={x - 15} y={y - 5} width="30" height="40" fill={v(c)} />)}
      {/* a big jar of honey on the top shelf and a stack of carrots on the lower one */}
      <use href={`#${jar}`} x="150" y="28" width="40" height="54" fill={v('--sun-600')} />
      <ShelfCarrot x={150} y={140} /><ShelfCarrot x={176} y={140} /><ShelfCarrot x={163} y={128} />
    </svg>
  );
}

/*
 * The den is a room of 520 × 340 units. Its still furniture is one SVG in those units: roots, a shelf dug into the back
 * wall (two jars, a stack of picture books, a carrot), the 4 and 2 blocks on the floor. The friends, the book they read,
 * the turning page, Țup's twig and the jar are HTML boxes placed in percent of the room.
 */
function DenFurniture({ jar }: { jar: string }) {
  return (
    <svg className={css.furniture} viewBox="0 0 520 340" focusable="false">
      <defs><JarSymbol id={jar} /></defs>
      {/* floor shade and two roots from the ceiling; the middle one curls into the hook the jar hangs from */}
      <ellipse cx="260" cy="306" rx="200" ry="20" fill={v('--ink-900')} opacity="0.18" />
      <g stroke={v('--wood-800')} fill="none" strokeLinecap="round">
        <path d="M228 4 C 232 24 250 28 254 42 C 258 54 272 54 270 63 C 268 70 258 69 259 62" strokeWidth="5" />
        <path d="M368 18 C 360 32 374 44 366 60" strokeWidth="3.5" opacity="0.8" />
      </g>
      {/* the shelf in the back wall: a niche with an arched top, a plank, two jars, three picture books, a carrot */}
      <path d="M70 164 V114 Q70 92 94 92 H170 Q194 92 194 114 V164 Z" fill={v('--earth-300')} opacity="0.45" />
      <path d="M76 160 V116 Q76 98 96 98 H168 Q188 98 188 116 V160 Z" fill={v('--wood-800')} />
      <path d="M76 160 V116 Q76 98 96 98 H168 Q188 98 188 116 V160 Z" fill={v('--ink-900')} opacity="0.35" />
      <use href={`#${jar}`} x="82" y="118" width="22" height="30" fill={v('--apple-500')} />
      <use href={`#${jar}`} x="104" y="114" width="25" height="34" fill={v('--sun-400')} />
      {[[134, 14, '--violet-500'], [148, 12, '--water-400'], [160, 15, '--apple-500']].map(([x, w, c], i) => (
        <g key={i} transform={i === 2 ? 'rotate(14 167 148)' : undefined}>
          <rect x={x as number} y={i === 1 ? 118 : 122} width={w as number} height={i === 1 ? 30 : 26} rx="2" fill={v(c as string)} />
          <rect x={(x as number) + 2} y={i === 1 ? 124 : 128} width={(w as number) - 4} height="3" fill={v('--white')} opacity="0.45" />
        </g>
      ))}
      <rect x="78" y="148" width="108" height="7" rx="2" fill={v('--wood-600')} />
      <rect x="78" y="153" width="108" height="3" rx="1.5" fill={v('--wood-800')} />
      {/* the 4 and the 2 of Martinel's scale, ready on the floor */}
      <NumberBlock n={4} x={418} y={268} w={26} h={28} locked />
      <NumberBlock n={2} x={421} y={241} w={26} h={28} locked />
    </svg>
  );
}

/**
 * What the friends hold, in the den's units: the picture book open on Martinel's lap (the letter „Ț” on the left page,
 * Țup's face on the right), with Martinel's paws on its corners.
 */
function Book() {
  return (
    <svg className={css.book} viewBox="0 0 520 340" focusable="false">
      <path d="M335 226 Q306 218 280 224 V278 Q306 274 335 280 Q364 274 390 278 V224 Q364 218 335 226 Z" fill={v('--violet-500')} />
      <path d="M335 222 Q310 215 286 219 V271 Q310 267 335 274 Z" fill={v('--cream-50')} />
      <path d="M335 222 Q360 215 384 219 V271 Q360 267 335 274 Z" fill={v('--cream-100')} />
      <path d="M335 222 V274" stroke={v('--ink-300')} strokeWidth="1.5" />
      {/* „Ț” drawn as shapes, not text: it is part of the picture (Țup's letter), the same in every language */}
      <g fill={v('--ink-900')}>
        <rect x="300.5" y="232" width="21" height="6" rx="1.8" />
        <rect x="308" y="232" width="6" height="25" rx="1.8" />
        <path d="M309.2 260.5 h4.4 c0.4 3.4 -0.8 6.2 -3.6 7.8 l-1.2 -1.4 c1.3 -1.2 1.8 -2.6 1.6 -4 h-1.2 z" />
      </g>
      {/* Țup's face on the right page */}
      <g stroke={v('--fur-300')} strokeWidth="1.2">
        <ellipse cx="353" cy="236" rx="3.6" ry="9" transform="rotate(-12 353 236)" fill={v('--white')} />
        <ellipse cx="367" cy="236" rx="3.6" ry="9" transform="rotate(12 367 236)" fill={v('--white')} />
        <circle cx="360" cy="252" r="10.5" fill={v('--white')} />
      </g>
      <path d="M353 231 v8 M367 231 v8" stroke={v('--ear-pink')} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="356" cy="251" r="1.7" fill={v('--ink-900')} /><circle cx="364" cy="251" r="1.7" fill={v('--ink-900')} />
      <circle cx="360" cy="255.5" r="1.6" fill={v('--ear-pink')} />
      {/* Martinel's paws on the corners */}
      {[290, 380].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="268" rx="10" ry="8" fill={v('--bear-500')} />
          <ellipse cx={x} cy="270" rx="5.5" ry="4" fill={v('--muzzle-200')} />
        </g>
      ))}
    </svg>
  );
}

/** The page that turns: a plain page, so it reads the same both ways round; it shows only while it lifts and turns. */
function Page() {
  return (
    <svg viewBox="335 215 50 60" preserveAspectRatio="none" focusable="false">
      <path d="M335 222 Q360 215 384 219 V271 Q360 267 335 274 Z" fill={v('--cream-50')} />
      <path d="M344 234 H374 M344 244 H370 M344 254 H372" stroke={v('--ink-100')} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Țup's twig: his paw holds it at (200, 258); its tip points at the „Ț” (it taps from the paw, an HTML box). */
function Twig() {
  return (
    <svg viewBox="0 0 520 340" focusable="false">
      <path d="M196 262 Q252 246 300 238" stroke={v('--wood-600')} strokeWidth="3.6" fill="none" strokeLinecap="round" />
      <path d="M226 252 q4 -10 14 -12 q-2 10 -14 12 z" fill={v('--leaf-500')} />
      <ellipse cx="199" cy="260" rx="8" ry="6.5" fill={v('--fur-100')} stroke={v('--fur-300')} strokeWidth="1.4" />
    </svg>
  );
}

/** The jar of glow-worms that lights the den, hanging from the root's hook (it swings a little; the light stays). */
function Jar() {
  return (
    <svg viewBox="0 0 40 60" focusable="false">
      <path d="M12 12 Q20 -2 28 12" stroke={v('--wood-800')} strokeWidth="2.5" fill="none" />
      <rect x="9" y="10" width="22" height="7" rx="3" fill={v('--stone-500')} />
      <path d="M8 17 h24 q4 0 4 6 v24 q0 10 -10 10 h-12 q-10 0 -10 -10 v-24 q0 -6 4 -6 z" fill={v('--sun-100')} opacity="0.92" />
      {[[15, 30, 3], [25, 27, 2.6], [20, 41, 3.2], [27, 47, 2.4], [13, 48, 2.2]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={v('--sun-400')} />)}
      <path d="M9 24 v20" stroke={v('--white')} strokeWidth="3" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

/**
 * `joined`: the footer follows directly, in the same earth, so the band's tear does not close at its foot and the tunnel
 * out of the den is left out (the footer has no burrow for it to lead to then).
 */
export function Underground({ sectionRef, shown, onEnter, joined = false }: { sectionRef: Ref<HTMLElement>; shown: boolean; onEnter(): void; joined?: boolean }) {
  const { t } = useTranslation('shell');
  const [live, inView] = useInView<HTMLSpanElement>({ live: true, margin: '0px' });
  const jar = `jar${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <section ref={sectionRef} className={css.under} data-reveal data-shown={shown || undefined} data-live={inView || undefined} data-joined={joined || undefined} aria-labelledby="ready-title"
      style={px({ '--_soil-a': v('--earth-500'), '--_soil-b': v('--earth-700'), '--_soil-c': v('--wood-800'), '--_night': v('--night-900'),
        '--_den-a': v('--wood-600'), '--_den-b': v('--wood-800'), '--_lamp': v('--sun-400') })}>
      <span ref={live} className={css.sentinel} aria-hidden="true" />
      <Crack />
      <Soil />
      <Pebbles />
      <div className={css.life} aria-hidden="true">
        <svg className={css.roots} viewBox="0 0 1440 160" preserveAspectRatio="none" focusable="false">
          <g stroke={v('--wood-800')} strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.7">
            <path d="M560 0 C 550 40 572 70 558 118" />
            <path d="M1020 0 C 1036 60 1010 96 1030 160" /><path d="M1026 90 C 1002 102 998 116 976 124" /><path d="M1320 0 C 1310 36 1332 64 1318 100" />
          </g>
        </svg>
        <Pantry jar={jar} />
        {GLOWWORMS.map(([x, y], i) => <span key={i} className={`${css.glow} ${GLOW(i)}`} style={px({ left: `${x}%`, top: `${y}%` })} />)}
        {CRYSTALS.map((c, i) => (
          <span key={i} className={css.crystal} data-phone={c.p ? '' : undefined} style={{ ...spot(c), scale: c.s }}>
            <svg viewBox="0 0 40 50" focusable="false">
              <path d="M20 0 L34 16 L28 48 H12 L6 16 Z" fill={v(c.c)} /><path d="M20 0 L34 16 L20 22 Z" fill={v('--white')} opacity="0.5" />
              <path d="M20 22 L28 48 H20 Z" fill={v('--night-700')} opacity="0.25" />
            </svg>
          </span>
        ))}
        {BURIED.map((b) => (
          <span key={b.id} className={css.buried} data-phone={b.p ? '' : undefined} style={spot(b)}><StickerCut id={b.id} /></span>
        ))}
      </div>

      <div className={css.inner}>
        <div className={css.text}>
          <h2 id="ready-title" className={css.title}>{t('welcome.readyTitle')}</h2>
          <p className={css.lead}>{t('welcome.readyLead')}</p>
          <Button size="lg" variant="secondary" icon="play" onClick={onEnter}>{t('welcome.readyButton')}</Button>
        </div>
        <div className={css.denWrap} aria-hidden="true">
          <Tunnel d="M60 0 C 60 320 80 520 160 660 C 215 760 240 830 250 900" />
          {!joined && <Tunnel out d="M34 0 C 40 70 110 96 146 150 C 170 186 176 236 176 300 V900" />}
          <div className={css.den}>
            <span className={css.lamp} />
            <DenFurniture jar={jar} />
            <span className={css.jar}><Jar /></span>
            <span className={`${css.friend} ${css.tup}`}><span className={css.breathe}><MascotSvg who="tup" /></span></span>
            <span className={`${css.friend} ${css.martinel}`}><span className={css.breathe}><MascotSvg who="martinel" className={css.faceLeft} /></span></span>
            <span className={css.reading}>
              <Book />
              <span className={css.page}><Page /></span>
              <span className={css.twig}><Twig /></span>
            </span>
          </div>
        </div>
      </div>
      {!joined && <Crack variant="bottom" />}
    </section>
  );
}
