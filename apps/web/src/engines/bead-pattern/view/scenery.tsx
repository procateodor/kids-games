import { SlabShape } from '@/engine-kit/art/Slab';
import { CORD, cordPath, COUNTER, MAT, STALL, type CordKind } from './layout';
import css from './Scene.module.css';

/*
 * The painted scene of „Mărgelele lui Martinel” (games plan §2.C, D-102): two blossoming apple branches in early
 * spring, the red-and-white mărțișor cord between them with its tassels, and Martinel's stall with a felt mat and a
 * pot of snowdrops. At night (dark theme) a veil dims the orchard, stars come out and a lantern lights the cord.
 * The felt tray, the nests the tiles rest on and the broken necklace's counter are slabs (D-120): a painted face on a
 * darker edge, lit from the top left; a nest whose tile is on the cord, and a found chip, sink onto their edge.
 * Decorative only: no pointer events, hidden from assistive technology.
 */
const v = (n: string) => `var(${n})`;

const BLOSSOM = 'M0 -9C4 -9 5 -4 3 -2C7 -4 10 0 7 3C10 6 5 10 2 7C2 11 -4 11 -3 7C-6 10 -10 6 -7 3C-10 0 -6 -4 -3 -2C-5 -4 -4 -9 0 -9Z';
function Blossoms({ at }: { at: Array<[number, number, number]> }) {
  return (
    <g data-fx="">
      {at.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s}) rotate(${(i * 47) % 360})`}>
          <path d={BLOSSOM} fill={v('--white')} stroke={v('--ear-pink')} strokeWidth="1.2" />
          <circle r="2.6" fill={v('--sun-400')} />
        </g>
      ))}
    </g>
  );
}

/** A branch reaching in from the top corner to the cord's end; the right one is the left one mirrored. */
function Branch({ side }: { side: 'left' | 'right' }) {
  const flip = side === 'right' ? 'translate(1600 0) scale(-1 1)' : undefined;
  return (
    <g transform={flip}>
      <path className={css.wood} d="M-90 118C10 128 104 182 128 270C146 336 104 404 40 440L26 428C84 392 118 334 104 276C84 204 8 160 -90 150Z" />
      <path className={css.wood} d="M58 176C92 146 140 134 184 140L182 152C144 150 104 160 74 190Z" />
      <path className={css.wood} d="M112 236C150 222 190 226 222 244L216 254C186 240 152 238 120 250Z" />
      <path className={css.wood} d="M118 318C146 318 170 330 186 350L176 356C160 340 140 332 116 332Z" />
      <path className={css.woodLight} d="M-60 130C20 142 92 190 112 262" />
      <path d="M184 140C200 128 216 134 212 148C204 152 192 150 184 140ZM222 244C238 236 252 246 244 258C234 260 226 254 222 244ZM186 350C200 346 212 356 204 366C196 368 188 362 186 350ZM92 214C106 204 118 210 114 222C106 226 96 222 92 214Z"
        fill={v('--leaf-500')} />
      <Blossoms at={[[176, 128, 1.7], [150, 150, 1.3], [200, 156, 1.2], [214, 234, 1.6], [186, 252, 1.2], [238, 262, 1.1], [180, 342, 1.5], [160, 362, 1.1],
        [118, 200, 1.4], [70, 160, 1.3], [20, 138, 1.5], [-20, 128, 1.2], [128, 300, 1.2], [96, 380, 1.3]]} />
    </g>
  );
}

/** Red-and-white tassels hanging from the cord's end, with a small pompom. */
function Tassel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} ${CORD.y})`}>
      <path d="M-6 0C-10 30 -12 56 -14 78M0 0C0 30 0 56 0 80M6 0C10 30 12 56 14 78" stroke={v('--apple-500')} strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M-3 0C-5 30 -6 56 -7 80M3 0C5 30 6 56 7 80" stroke={v('--white')} strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <circle cy="4" r="9" fill={v('--apple-500')} stroke={v('--apple-700')} strokeWidth="2" />
      <circle cx="-3" cy="1" r="3" fill={v('--white')} opacity="0.7" />
    </g>
  );
}

/** Sky and branches, behind the cord. */
export function Backdrop() {
  return (
    <svg className={css.back} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">
      <g className={css.night} data-fx="">
        {[[180, 120], [420, 70], [640, 150], [980, 90], [1230, 140], [1460, 60], [300, 230], [1120, 230], [820, 60]].map(([x, y], i) => (
          <path key={i} className={css.star} d={`M${x} ${y! - 7}L${x! + 2} ${y! - 2}L${x! + 7} ${y}L${x! + 2} ${y! + 2}L${x} ${y! + 7}L${x! - 2} ${y! + 2}L${x! - 7} ${y}L${x! - 2} ${y! - 2}Z`}
            fill={v('--sun-100')} style={{ animationDelay: `${i * 0.7}s` }} />
        ))}
        {/* the moon, in the free sky below the instruction banner and left of the lantern */}
        <defs>
          <radialGradient id="modMoonGlow">
            <stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.32" />
            <stop offset="0.55" stopColor={v('--sun-100')} stopOpacity="0.1" />
            <stop offset="1" stopColor={v('--sun-100')} stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* a soft glow that fades out, not a flat disc */}
        <circle cx="1270" cy="320" r="88" fill="url(#modMoonGlow)" />
        <path d="M1242 292a44 44 0 1 0 54 64a36 36 0 1 1 -54 -64Z" fill={v('--sun-100')} />
      </g>
      <Branch side="left" />
      <Branch side="right" />
      <g className={css.lantern} data-fx="" transform="translate(44 -96)">
        <path d="M1478 300V346" stroke={v('--wood-800')} strokeWidth="3" />
        <circle cx="1478" cy="380" r="90" fill="url(#modGlow)" />
        <path d="M1462 346H1494L1500 360V404L1494 414H1462L1456 404V360Z" fill={v('--sun-400')} stroke={v('--wood-800')} strokeWidth="4" strokeLinejoin="round" />
        <path d="M1470 362V400M1486 362V400" stroke={v('--wood-800')} strokeWidth="3" />
        <defs>
          <radialGradient id="modGlow"><stop offset="0" stopColor={v('--sun-400')} stopOpacity="0.55" /><stop offset="1" stopColor={v('--sun-400')} stopOpacity="0" /></radialGradient>
        </defs>
      </g>
    </svg>
  );
}

/** The twisted red-and-white cord and its tassels (games plan §2.C). */
export function Cord() {
  const d = cordPath();
  return (
    <svg className={css.cord} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false" data-el="cord">
      <path d={d} fill="none" stroke={v('--apple-700')} strokeWidth="13" strokeLinecap="round" opacity="0.55" transform="translate(0 4)" />
      <path d={d} fill="none" stroke={v('--white')} strokeWidth="10" strokeLinecap="round" />
      <path d={d} fill="none" stroke={v('--apple-500')} strokeWidth="10" strokeDasharray="9 9" />
      <path d={d} fill="none" stroke={v('--white')} strokeWidth="2.5" strokeDasharray="2 16" strokeDashoffset="4" opacity="0.8" />
      <Tassel x={CORD.x0 + 4} />
      <Tassel x={CORD.x1 - 4} />
    </svg>
  );
}

/** Martinel's stall: a counter, a raised felt tray with stitches (a slab), a red-and-white valance, a pot of snowdrops. */
export function Stall({ pot }: { pot: boolean }) {
  const scallops = Array.from({ length: 23 }, (_, i) => STALL.x + 12 + i * 60);
  return (
    <svg className={css.stall} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">
      <path className={css.counterTop} d={`M${STALL.x + 20} ${STALL.top}H1620V880H${STALL.x}Z`} />
      <path className={css.counterGrain} d={`M${STALL.x + 40} 700H1620M${STALL.x + 30} 770H1620M${STALL.x + 20} 840H1620`} />
      <SlabShape x={MAT.x} y={MAT.y - 6} width={MAT.w} height={MAT.h + 6} r={34} face="--mod-mat-face" edge="--mod-mat-edge" depth={14}>
        <rect className={css.matStitch} x={MAT.x + 12} y={MAT.y + 6} width={MAT.w - 24} height={MAT.h - 32} rx="24" />
      </SlabShape>
      <path className={css.counterFront} d={`M${STALL.x} 868H1620V920H${STALL.x}Z`} />
      <g>
        {scallops.map((x, i) => (
          <path key={x} d={`M${x} 866h60v10a30 22 0 0 1 -60 0Z`} fill={v(i % 2 ? '--white' : '--apple-500')} stroke={v(i % 2 ? '--stone-300' : '--apple-700')} strokeWidth="2" />
        ))}
      </g>
      {pot && (
        <g transform={`translate(${STALL.x + 26} 560)`}>
          <path d="M14 22C8 6 18 -18 22 -26M30 22C30 2 34 -14 40 -22M44 22C48 6 54 -6 60 -10" stroke={v('--grass-700')} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M22 -26C28 -22 26 -12 20 -8C14 -12 14 -22 22 -26ZM40 -22C46 -18 44 -8 38 -4C32 -8 32 -18 40 -22ZM60 -10C66 -6 64 4 58 8C52 4 52 -6 60 -10Z" fill={v('--white')} stroke={v('--stone-500')} strokeWidth="2" />
          <path d="M6 22H66L60 78H12Z" fill={v('--carrot-500')} stroke={v('--carrot-700')} strokeWidth="3" strokeLinejoin="round" />
          <rect x="2" y="18" width="68" height="12" rx="4" fill={v('--carrot-700')} />
        </g>
      )}
    </svg>
  );
}

/** The small mărțișor Martinel wears once the cord is tied. */
export function Pin() {
  return (
    <svg viewBox="-30 -24 60 70" width="54" height="63" aria-hidden="true" focusable="false">
      <path d="M0 0C-16 -18 -30 -10 -26 0C-30 10 -16 18 0 0Z" fill={v('--apple-500')} stroke={v('--apple-700')} strokeWidth="2" />
      <path d="M0 0C16 -18 30 -10 26 0C30 10 16 18 0 0Z" fill={v('--white')} stroke={v('--stone-500')} strokeWidth="2" />
      <path d="M-2 2C-6 16 -8 28 -6 38M2 2C6 16 10 26 12 36" stroke={v('--apple-500')} strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle r="6" fill={v('--sun-400')} stroke={v('--sun-600')} strokeWidth="2" />
    </svg>
  );
}

/** A wooden clothes peg holding a picture card on the cord. */
export function Peg() {
  return (
    <svg className={css.peg} viewBox="0 0 30 64" width="30" height="64" aria-hidden="true" focusable="false">
      <rect x="3" y="2" width="11" height="60" rx="5" fill={v('--wood-400')} stroke={v('--wood-800')} strokeWidth="2" />
      <rect x="16" y="2" width="11" height="60" rx="5" fill={v('--wood-400')} stroke={v('--wood-800')} strokeWidth="2" />
      <rect x="1" y="24" width="28" height="7" rx="3" fill={v('--stone-500')} />
    </svg>
  );
}

/** The bow Martinel ties at the cord's end („Leagă!”, games plan §2.C). */
export function Bow() {
  return (
    <svg viewBox="-60 -40 120 110" width="120" height="110" aria-hidden="true" focusable="false">
      <path d="M0 0C-30 -34 -58 -20 -50 0C-58 20 -30 34 0 0Z" fill={v('--apple-500')} stroke={v('--apple-700')} strokeWidth="3" strokeLinejoin="round" />
      <path d="M0 0C30 -34 58 -20 50 0C58 20 30 34 0 0Z" fill={v('--white')} stroke={v('--stone-500')} strokeWidth="3" strokeLinejoin="round" />
      <path d="M-2 2C-12 26 -20 46 -18 62M2 2C10 26 22 44 26 58" stroke={v('--apple-500')} strokeWidth="7" strokeLinecap="round" fill="none" />
      <circle r="10" fill={v('--apple-500')} stroke={v('--apple-700')} strokeWidth="3" />
    </svg>
  );
}

/**
 * The nests on the felt tray, one under each tile's home (D-120): small slabs the beads or picture cards rest on.
 * While its tile is on the cord a nest stands empty, sunk onto its edge.
 */
export function Nests({ homes, size, kind, away }: { homes: ReadonlyArray<{ x: number; y: number }>; size: number; kind: CordKind; away: readonly boolean[] }) {
  const pad = 7;
  return (
    <svg className={css.nests} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">
      {homes.map((h, i) => (
        <g key={i} data-nest={i} data-away={away[i] || undefined}>
          <SlabShape x={h.x - pad} y={h.y - pad + 4} width={size + 2 * pad} height={size + 2 * pad + 4} r={kind === 'pic' ? 20 : 30}
            face="--mod-nest-face" edge="--mod-nest-edge" depth={10} pressed={away[i]} flat />
        </g>
      ))}
    </svg>
  );
}

/**
 * The broken necklace's counter (D-120): a chip per wrong bead on the counter above „Leagă!”, a question mark until
 * it is found, then a tick on a chip that sinks. Decorative: `describe` says how many wrong beads are left.
 */
export function DecoyCounter({ of, found }: { of: number; found: number }) {
  const { x, y, chip, gap } = COUNTER;
  return (
    <svg className={css.counter} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false" data-testid="decoy-counter"
      data-found={found}>
      {Array.from({ length: of }, (_, i) => {
        const done = i < found;
        return (
          <g key={i} data-chip={done ? 'found' : 'left'}>
            <SlabShape x={x + i * (chip + gap)} y={y} width={chip} height={chip + 6} r={16} depth={7} pressed={done}
              face={done ? '--success-500' : '--cream-50'} edge={done ? '--success-ink' : '--mod-mat-edge'}>
              {done
                ? <path className={css.chipTick} d={`M${x + i * (chip + gap) + 14} ${y + 26}l8 8l15 -16`} />
                : <text className={css.chipText} x={x + i * (chip + gap) + chip / 2} y={y + 36}>?</text>}
            </SlabShape>
          </g>
        );
      })}
    </svg>
  );
}
