import { useId } from 'react';
import { SlabShape } from '@/engine-kit/art/Slab';
import { WATER } from './layout';
import css from './Scene.module.css';
import { S } from './styles';

/*
 * The painted brook (games plan §2.A, „Scene”; D-102): soft-3D shapes lit from the upper left, in the palette of the
 * landing. Colours come from the scene's own custom properties (Scene.module.css), which the dark theme turns into
 * the night version and the contrast theme into flat, outlined shapes.
 */

const W0 = -900;
const W1 = 2500;
/** Below the stage too: on screens taller than 16:9 the near shore continues to the bottom edge. */
const H = 1500;

/** Water, banks, reeds, pebbles: everything behind the stones and Țup. Wider than the stage, so wide screens see more brook. */
export function BrookArt() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const t = WATER.top;
  const b = WATER.bottom;
  return (
    <svg viewBox={`${W0} 0 ${W1 - W0} ${H}`} width={W1 - W0} height={H} style={{ ...S.brook, left: W0 }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}w`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--_water-far)" />
          <stop offset="1" stopColor="var(--_water-near)" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--_bank-top)" />
          <stop offset="1" stopColor="var(--_bank-low)" />
        </linearGradient>
        <radialGradient id={`${id}l`} cx="0.3" cy="0.2" r="0.9">
          <stop offset="0" stopColor="var(--white)" stopOpacity="0.35" />
          <stop offset="0.45" stopColor="var(--white)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--ink-900)" stopOpacity="0.18" />
        </radialGradient>
      </defs>
      {/* the far bank's lip and the water */}
      <path d={`M${W0} ${t - 24} C 0 ${t - 40}, 500 ${t - 14}, 900 ${t - 30} S 1800 ${t - 18}, ${W1} ${t - 34} V ${t + 30} H ${W0} Z`} fill="var(--_bank-far)" />
      <path d={`M${W0} ${t} C 0 ${t - 14}, 500 ${t + 12}, 900 ${t - 6} S 1800 ${t + 8}, ${W1} ${t - 10} V ${b + 40} H ${W0} Z`} fill={`url(#${id}w)`} />
      <path d={`M${W0} ${t + 2} C 0 ${t - 12}, 500 ${t + 14}, 900 ${t - 4} S 1800 ${t + 10}, ${W1} ${t - 8}`} stroke="var(--_water-rim)" strokeWidth="6" fill="none" opacity="0.7" />
      {/* still reflections of the sky; the moving shimmer is the Scene's */}
      <g fill="var(--_water-light)" opacity="0.55">
        <ellipse cx="420" cy={t + 46} rx="150" ry="7" /><ellipse cx="1060" cy={t + 34} rx="110" ry="6" />
        <ellipse cx="760" cy={b - 40} rx="190" ry="8" /><ellipse cx="1300" cy={b - 70} rx="90" ry="6" />
      </g>
      {/* reeds on the far bank */}
      <g className={css.extra} stroke="var(--_reed)" strokeWidth="7" strokeLinecap="round" fill="none">
        <path d={`M300 ${t + 6} q -6 -60 4 -96 M316 ${t + 8} q 8 -50 22 -76 M1240 ${t + 2} q -4 -58 8 -92 M1258 ${t + 4} q 10 -44 26 -66`} />
      </g>
      <g className={css.extra} fill="var(--wood-600)">
        <rect x="294" y={t - 112} width="16" height="40" rx="8" /><rect x="1240" y={t - 108} width="16" height="40" rx="8" />
      </g>
      {/* Țup's bank (left) and the carrot's bank (right), reaching into the brook from the near shore */}
      <Bank d={`M${W0} ${t + 10} C -300 ${t - 10}, 120 ${t + 22}, 222 ${t + 70} C 290 ${t + 104}, 296 ${t + 176}, 240 ${t + 214} C 200 ${b + 16}, 120 ${b + 30}, 60 ${b + 40} H ${W0} Z`} id={id} />
      <Bank d={`M${W1} ${t + 4} C 1900 ${t - 16}, 1480 ${t + 20}, 1378 ${t + 70} C 1310 ${t + 104}, 1304 ${t + 176}, 1360 ${t + 214} C 1400 ${b + 16}, 1480 ${b + 30}, 1540 ${b + 40} H ${W1} Z`} id={id} />
      {/* the near shore, where the stones to place lie */}
      <path d={`M${W0} ${b + 10} C 0 ${b - 8}, 400 ${b + 22}, 800 ${b + 6} S 1600 ${b - 6}, ${W1} ${b + 14} V ${H} H ${W0} Z`} fill="var(--_earth)" />
      <path d={`M${W0} ${b + 22} C 0 ${b + 6}, 400 ${b + 34}, 800 ${b + 18} S 1600 ${b + 6}, ${W1} ${b + 26} V ${H} H ${W0} Z`} fill={`url(#${id}g)`} />
      <g fill="var(--_pebble)">
        <ellipse cx="40" cy={b + 26} rx="22" ry="10" /><ellipse cx="72" cy={b + 34} rx="12" ry="6" /><ellipse cx="1520" cy={b + 30} rx="20" ry="9" />
        <ellipse cx="1556" cy={b + 38} rx="10" ry="5" /><ellipse cx="660" cy={b + 26} rx="14" ry="6" />
      </g>
      <g className={css.extra} stroke="var(--_reed)" strokeWidth="6" strokeLinecap="round" fill="none">
        <path d={`M 20 ${b + 120} l -8 -26 M 30 ${b + 120} l 2 -32 M 40 ${b + 120} l 10 -24 M 1560 ${b + 130} l -8 -26 M 1570 ${b + 130} l 2 -30 M 1580 ${b + 130} l 10 -22`} />
      </g>
    </svg>
  );
}

function Bank({ d, id }: { d: string; id: string }) {
  return (
    <g>
      <path d={d} fill="var(--_earth)" transform="translate(0 14)" />
      <path d={d} fill={`url(#${id}g)`} />
      <path d={d} fill={`url(#${id}l)`} />
    </g>
  );
}

/** How a stone looks: in the brook (given, or a tile placed on it), dry in the tray, or a landing of a jump. */
export type StoneLook = 'given' | 'placed' | 'tray' | 'landing';

/** The dots of a value as a ten-frame: one row up to 5, two rows of 5 up to 10 (games plan §2.A, „Lint”). */
function TenFrame({ value, cy, r, gap }: { value: number; cy: number; r: number; gap: number }) {
  const rows = value > 5 ? [5, value - 5] : [value];
  const dy = rows.length > 1 ? gap * 0.95 : 0;
  return (
    <g className={css.dots}>
      {rows.map((n, row) => Array.from({ length: n }, (_, i) => (
        <circle key={`${row}-${i}`} cx={60 + (i - (rows.length > 1 ? 2 : (n - 1) / 2)) * gap} cy={cy - dy / 2 + row * dy} r={r} />
      )))}
    </g>
  );
}

const BODY = 'M6 64 C 4 38, 30 20, 60 20 C 90 20, 116 38, 114 64 C 113 86, 92 98, 60 98 C 28 98, 7 88, 6 64 Z';
const FACE = 'M14 54 C 18 36, 38 27, 60 27 C 82 27, 102 36, 106 52 C 86 44, 34 44, 14 54 Z';
const MOSS = 'M18 46 C 22 34, 36 27, 50 27 C 46 32, 40 31, 34 36 C 30 34, 24 40, 18 46 Z';
/** The slab recipe (D-120, engine-kit/art/Slab.tsx) on a stone: its edge stands this far under the face. */
const DEPTH = 8;
/** A placed stone has sunk onto its edge (a quarter of the depth still shows). */
const SUNK = 6;

/**
 * One stepping stone with its number: dots, dots and a numeral, or a numeral (120 × 112 box). Built like the app's
 * slab (D-120): a painted face, its edge in a darker paint 8 units under it, the light from the top left, a soft
 * ground shadow (rings on the water in the brook); a stone the child placed sits sunk onto its edge, and a tray stone
 * sinks while it is held or chosen (Scene.module.css, `.face`).
 */
export function StoneArt({ value, show, look }: { value: number | null; show: 'dots' | 'dots+numerals' | 'numerals'; look: StoneLook }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const digits = value === null ? 1 : String(value).length;
  const size = digits >= 3 ? 44 : digits === 2 ? 54 : 60;
  const tile = look === 'placed' || look === 'tray';
  return (
    <svg data-look={look} viewBox="0 0 120 112" width="100%" height="100%" overflow="visible" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={id} cx="0.28" cy="0.1" r="1.05" fx="0.28" fy="0.1">
          <stop offset="0" stopColor="var(--white)" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="var(--white)" stopOpacity="0" />
          <stop offset="0.72" stopColor="var(--ink-900)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--ink-900)" stopOpacity="0.24" />
        </radialGradient>
      </defs>
      {look === 'tray'
        ? <ellipse cx="60" cy={100 + DEPTH} rx="52" ry="6" fill="rgba(36, 31, 71, 0.2)" />
        : <g className={css.ring}><ellipse cx="60" cy="96" rx="60" ry="15" fill="var(--_water-light)" opacity="0.45" /><ellipse cx="60" cy="96" rx="60" ry="15" fill="none" stroke="var(--white)" strokeWidth="3" opacity="0.6" /><ellipse cx="60" cy={98 + DEPTH / 2} rx="50" ry="6" fill="rgba(36, 31, 71, 0.2)" /></g>}
      <path d={BODY} transform={`translate(0 ${DEPTH})`} fill={tile ? 'var(--_tile-side)' : 'var(--_stone-side)'} />
      <g className={look === 'tray' ? css.face : undefined} transform={look === 'placed' ? `translate(0 ${SUNK})` : undefined}>
        <path className={css.stoneBody} d={BODY} fill={tile ? 'var(--_tile)' : 'var(--_stone)'} />
        <path d={FACE} fill="var(--_stone-face)" opacity="0.8" />
        {look === 'given' && <path className={css.extra} d={MOSS} fill="var(--_moss)" />}
        <path d={BODY} fill={`url(#${id})`} />
        {value !== null && show === 'numerals' && <text className={css.numeral} x="60" y={64 + size * 0.34} fontSize={size} textAnchor="middle">{value}</text>}
        {value !== null && show === 'dots+numerals' && (
          <>
            <text className={css.numeral} x="60" y="62" fontSize="44" textAnchor="middle">{value}</text>
            <TenFrame value={value} cy={value > 5 ? 80 : 82} r={4.4} gap={12} />
          </>
        )}
        {value !== null && show === 'dots' && <TenFrame value={value} cy={63} r={value >= 5 ? 8 : 9.5} gap={value >= 5 ? 19 : 22} />}
      </g>
    </svg>
  );
}

/**
 * The tray (D-120): a wooden plank on the near bank that the stones to place lie on, a slab like the app's panels.
 * `x`…`x + w` spans the tray's places; drawn under the tiles, never pressed.
 */
export function TrayPlank({ x, w, y }: { x: number; w: number; y: number }) {
  return (
    <svg style={S.svgLayer(5)} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false" data-testid="tray-plank">
      <g className={css.plank}>
        <SlabShape x={x} y={y} width={w} height={84} r={26} face="--wood-400" edge="--wood-600" depth={10} />
      </g>
    </svg>
  );
}

/** The sleepy frog on its stone (jump mode, D-120): eyes shut and a slow „z” while it sleeps, wide awake when Țup comes. */
export function FrogArt({ awake }: { awake: boolean }) {
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" overflow="visible" aria-hidden="true" focusable="false">
      <ellipse cx="60" cy="108" rx="44" ry="7" fill="rgba(36, 31, 71, 0.22)" />
      <path d="M22 98 C 20 76, 36 58, 60 58 C 84 58, 100 76, 98 98 C 90 106, 30 106, 22 98 Z" fill="var(--grass-500)" transform="translate(0 6)" />
      <path className={css.frogBody} d="M22 98 C 20 76, 36 58, 60 58 C 84 58, 100 76, 98 98 C 90 106, 30 106, 22 98 Z" fill="var(--grass-400)" />
      <path d="M34 94 C 40 84, 80 84, 86 94 C 76 100, 44 100, 34 94 Z" fill="var(--sun-100)" opacity="0.8" />
      <circle cx="42" cy="58" r="13" fill="var(--grass-400)" /><circle cx="78" cy="58" r="13" fill="var(--grass-400)" />
      {awake ? (
        <g>
          <circle cx="42" cy="57" r="8.5" fill="var(--white)" /><circle cx="78" cy="57" r="8.5" fill="var(--white)" />
          <circle cx="43" cy="58" r="4.6" fill="var(--ink-900)" /><circle cx="77" cy="58" r="4.6" fill="var(--ink-900)" />
          <ellipse cx="60" cy="80" rx="9" ry="6" fill="var(--carrot-700)" />
        </g>
      ) : (
        <g stroke="var(--ink-700)" strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d="M35 58 q7 5 14 0 M71 58 q7 5 14 0" />
          <path d="M50 78 q10 6 20 0" />
        </g>
      )}
      <path d="M30 70 C 34 62, 42 58, 50 58" stroke="var(--white)" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.45" />
      {!awake && <text className={`${css.zzz} ambient`} x="96" y="40" fontSize="30">z</text>}
    </svg>
  );
}

/** An empty place in the row: rings on the water, a dashed outline and a soft „?”. */
export function EmptyStoneArt() {
  return (
    <svg viewBox="0 0 120 112" width="100%" height="100%" aria-hidden="true" focusable="false">
      <ellipse cx="60" cy="88" rx="56" ry="18" fill="var(--_water-light)" opacity="0.35" />
      <ellipse cx="60" cy="72" rx="52" ry="34" fill="none" stroke="var(--_empty-line)" strokeWidth="5" strokeDasharray="14 10" />
      <text className={css.question} x="60" y="84" fontSize="48" textAnchor="middle">?</text>
    </svg>
  );
}

/** The carrot on the far bank, with its leaves; `bitten` after Țup's crunch (two bites out of its side). */
export function CarrotArt({ bitten }: { bitten: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg viewBox="0 0 120 170" width="100%" height="100%" overflow="visible" aria-hidden="true" focusable="false">
      {bitten && (
        <mask id={id}>
          <rect x="-20" y="-20" width="160" height="210" fill="white" />
          <circle cx="92" cy="86" r="15" fill="black" /><circle cx="86" cy="108" r="13" fill="black" />
        </mask>
      )}
      <ellipse cx="60" cy="160" rx="44" ry="9" fill="var(--ink-900)" opacity="0.16" />
      <g transform="rotate(10 60 100)" mask={bitten ? `url(#${id})` : undefined}>
        <path d="M54 64 C 44 44, 30 30, 30 12 C 46 16, 56 34, 60 58 Z" fill="var(--leaf-500)" />
        <path d="M66 60 C 76 40, 92 28, 106 32 C 102 48, 86 58, 68 64 Z" fill="var(--leaf-500)" />
        <path d="M58 60 C 52 40, 56 20, 66 6 C 76 22, 72 42, 64 62 Z" fill="var(--grass-500)" />
        <path d="M32 70 C 32 52, 88 52, 88 70 C 88 96, 72 134, 64 156 C 62 162, 58 162, 56 156 C 48 134, 32 96, 32 70 Z" fill="var(--carrot-500)" />
        <path d="M40 74 q8 3 14 0 M62 88 q8 3 14 -1 M46 106 q6 2 11 0" stroke="var(--carrot-700)" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.6" />
        <path d="M40 66 C 40 84, 46 104, 52 122" stroke="var(--white)" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.45" />
      </g>
    </svg>
  );
}

/** A jump button's face: an arc and the size, „+2” (or „−2” on a line that counts down). */
export function JumpArt({ label }: { label: string }) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }} aria-hidden="true">
      <svg viewBox="0 0 120 40" width="96" height="32" focusable="false">
        <path d="M10 34 C 30 0, 90 0, 110 34" stroke="currentColor" strokeWidth="6" strokeLinecap="round" fill="none" strokeDasharray="2 12" />
        <path d="M100 22 L 110 34 L 96 36" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
      <span className={css.jumpLabel}>{label}</span>
    </span>
  );
}

/** The moon and a few stars: drawn only at night (the dark theme), over the backdrop's daytime sky. */
export function NightSky() {
  const stars = [[180, 230], [420, 330], [610, 214], [980, 262], [1150, 330], [1330, 240], [760, 350], [300, 380]];
  return (
    <div className={css.night} aria-hidden="true">
      <div style={S.nightTint} />
      <svg style={S.sky} viewBox="0 0 1600 460" width="1600" height="460" overflow="visible" focusable="false">
        <defs>
          <radialGradient id="sirMoonGlow">
            <stop offset="0" stopColor="var(--sun-100)" stopOpacity="0.32" />
            <stop offset="0.6" stopColor="var(--sun-100)" stopOpacity="0.1" />
            <stop offset="1" stopColor="var(--sun-100)" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* a soft glow that fades out round the moon, not a flat disc */}
        <circle cx="1240" cy="290" r="96" fill="url(#sirMoonGlow)" />
        <circle cx="1240" cy="290" r="48" fill="var(--sun-100)" />
        <circle cx="1225" cy="280" r="9" fill="var(--stone-300)" opacity="0.5" /><circle cx="1256" cy="304" r="7" fill="var(--stone-300)" opacity="0.5" />
        {stars.map(([x, y], i) => <circle key={i} className={css.star} cx={x} cy={y} r={i % 3 ? 3 : 4.5} fill="var(--sun-100)" style={{ animationDelay: `${-i * 700}ms` }} />)}
      </svg>
    </div>
  );
}
