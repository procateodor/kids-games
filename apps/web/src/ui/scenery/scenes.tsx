import { useId, type ReactNode } from 'react';
import { ChildHand } from '@/ui/scenery/ChildHand';
import { Backdrop, KeyFace, Mascot, NumberBlock, Paw, Shadow, Sparkle, Sprite, StickerDisc, v } from './sceneParts';
import css from './scenes.module.css';

/*
 * The three looping dioramas of the landing tiles, each a short, honest demo of the real screen (doc 03 §6.1, the
 * design review of D-100): the same pieces, colours and rules as the game, re-drawn here because screens never import
 * engine art. A scene is a 500 × 500 unit square; everything that moves stays above y 270, so the frosted plate over
 * the lower third only ever frosts still art. Static art is one SVG; the moving pieces are sprites (scenes.module.css).
 * The base styles of every sprite are the solved picture, which is what reduced motion shows.
 * Every scene is decorative (the tile is aria-hidden around it) and runs only while its tile is on screen.
 */

const TEXT = { fontFamily: 'var(--font-display)', fontWeight: 800 } as const;

/* ============================== Drumul lui Țup: make a plan, watch it run ============================== */
/* Board 4 × 2 cells of 70 at (22, 128); Țup starts at (0, 1), the rock is at (1, 0), the carrot at (3, 0).
   The plan → → ↑ → goes into the strip's slots, the run button plays it, Țup hops the four steps to the carrot and
   leaves paw prints on the cells he crossed. Țup is 62 tall with his feet at y 184 and hops at most 16 up, so his ear
   tips stay below y 104, clear of the strip (which ends at 96). The palette ends at y 262, above the plate on phones. */
const CX = (c: number) => 57 + 70 * c;
const CY = (r: number) => 163 + 70 * r;
const SLOT_X = (i: number) => 44 + 58 * i;
const PLAN = ['right', 'right', 'up', 'right'] as const;
const KEY = 40;
const KEYS = { up: [378, 126], left: [330, 170], right: [426, 170], down: [378, 214] } as const;
const TUP_FEET = 184;

function Tile({ c, r }: { c: number; r: number }) {
  const x = 22 + 70 * c; const y = 128 + 70 * r;
  return (
    <g>
      <rect x={x + 3} y={y + 9} width="64" height="58" rx="13" fill={v('--grass-700')} />
      <rect x={x + 3} y={y + 3} width="64" height="58" rx="13" fill={v((c + r) % 2 ? '--grass-300' : '--grass-400')} />
    </g>
  );
}

function Rock({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <svg x={x} y={y} width={s} height={s} viewBox="0 0 100 100" overflow="visible">
      <ellipse cx="50" cy="86" rx="36" ry="7" fill="rgba(36,31,71,0.18)" />
      <path d="M14 80c0-26 14-46 34-46 8 0 12 4 16 8 14 0 24 16 24 38z" fill={v('--stone-500')} />
      <path d="M12 78c0-24 13-42 32-42 8 0 12 4 15 7 13 0 22 15 22 35z" fill={v('--stone-300')} />
      <path d="M30 50l10-8 8 6" stroke={v('--white')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

function Carrot({ cx, cy, h }: { cx: number; cy: number; h: number }) {
  const w = (h * 50) / 72;
  return (
    <svg x={cx - w / 2} y={cy - h / 2} width={w} height={h} viewBox="0 0 50 72" overflow="visible">
      <g transform="rotate(12 25 40)">
        <path d="M18 14c-6-10 2-14 7-6M25 14c0-12 8-12 6-2M30 14c6-8 12-4 6 4" stroke={v('--leaf-500')} strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M12 18h26c2 0 3 2 2 4L27 68c-1 3-3 3-4 0L10 22c-1-2 0-4 2-4z" fill={v('--carrot-700')} />
        <path d="M12 18h22c2 0 3 2 2 4L25 64c-1 3-2 3-3 0L10 22c-1-2 0-4 2-4z" fill={v('--carrot-500')} />
        <path d="M18 30h8M20 42h6" stroke={v('--carrot-700')} strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const SlotNumber = ({ i }: { i: number }) => (
  <text x={SLOT_X(i) + 26} y="68" textAnchor="middle" {...TEXT} fontSize="22" fill={v('--ink-500')}>{i + 1}</text>
);

/** A command in a slot: the key's face, 52 wide with a 4-unit edge, exactly over the dashed slot. */
const Chip = ({ i }: { i: number }) => <KeyFace dir={PLAN[i] ?? 'right'} x={SLOT_X(i)} y={34} s={52} edge={4} />;

/** One step of the trail: a soft band over the cells and two paw prints, left and right foot, pointing the way he went. */
function Step({ paw, x, y, w, h, prints }: { paw: string; x: number; y: number; w: number; h: number; prints: readonly (readonly [number, number, number])[] }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) / 2} fill={v('--sun-100')} opacity="0.85" />
      {prints.map(([px, py, r]) => <use key={`${px}${py}`} href={`#${paw}`} x="-7" y="-7" width="14" height="14" transform={`translate(${px} ${py}) rotate(${r})`} />)}
    </>
  );
}

export function PathScene() {
  const paw = `paw${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const R = KEYS.right; const U = KEYS.up;
  return (
    <div className={css.scene}>
      <Backdrop>
        <defs><symbol id={paw} viewBox="-7 -7 14 14" overflow="visible"><Paw x={0} y={0} fill={v('--earth-500')} /></symbol></defs>
        {/* the meadow under the plate: still art only */}
        <path d="M0 300 Q120 272 260 292 T500 284 V500 H0 Z" fill={v('--grass-500')} opacity="0.5" />
        {[[60, 330], [170, 318], [330, 326], [430, 312]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill={v('--white')} opacity="0.55" />)}
        {/* the program strip: five numbered slots and the green run button (the numbers of the four slots the plan
            fills are sprites below: each fades as its command lands, so no digit shows round a key) */}
        <rect x="30" y="28" width="440" height="72" rx="20" fill="rgba(36,31,71,0.12)" />
        <rect x="30" y="24" width="440" height="72" rx="20" fill={v('--cream-100')} />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x={SLOT_X(i) + 1} y="35" width="50" height="50" rx="12" fill="none" stroke={v('--ink-300')} strokeWidth="2.5" strokeDasharray="6 4" />
            {i === 4 && <SlotNumber i={i} />}
          </g>
        ))}
        <rect x="386" y="38" width="72" height="48" rx="14" fill={v('--success-ink')} />
        {/* the board */}
        <rect x="14" y="120" width="296" height="160" rx="22" fill={v('--grass-700')} opacity="0.3" />
        {[0, 1].map((r) => [0, 1, 2, 3].map((c) => <Tile key={`${c}${r}`} c={c} r={r} />))}
        <Rock x={CX(1) - 31} y={CY(0) - 36} s={62} />
        {/* the palette: four direction keys on a cream panel */}
        <rect x="316" y="124" width="164" height="142" rx="20" fill="rgba(36,31,71,0.12)" />
        <rect x="316" y="120" width="164" height="142" rx="20" fill={v('--cream-100')} />
        {(['up', 'right'] as const).map((d) => <rect key={d} x={KEYS[d][0]} y={KEYS[d][1] + 4} width={KEY} height={KEY} rx="9" fill={v(`--dir-${d}-edge`)} />)}
        <KeyFace dir="left" x={KEYS.left[0]} y={KEYS.left[1]} s={KEY} edge={4} />
        <KeyFace dir="down" x={KEYS.down[0]} y={KEYS.down[1]} s={KEY} edge={4} />
      </Backdrop>

      {/* the trail Țup leaves, one step per move, with his paw prints */}
      <Sprite at={[CX(0), CY(1)]} box={[48, 225, 88, 16]} className={css.pTrail0}>
        <Step paw={paw} x={48} y={225} w={88} h={16} prints={[[76, 229, 0], [104, 237, 0]]} />
      </Sprite>
      <Sprite at={[CX(1), CY(1)]} box={[118, 225, 88, 16]} className={css.pTrail1}>
        <Step paw={paw} x={118} y={225} w={88} h={16} prints={[[146, 229, 0], [174, 237, 0]]} />
      </Sprite>
      <Sprite at={[CX(2), CY(1)]} box={[189, 154, 16, 88]} className={css.pTrail2}>
        <Step paw={paw} x={189} y={154} w={16} h={88} prints={[[193, 212, -90], [201, 184, -90]]} />
      </Sprite>
      <Sprite at={[CX(2), CY(0)]} box={[188, 155, 88, 16]} className={css.pTrail3}>
        <Step paw={paw} x={188} y={155} w={88} h={16} prints={[[216, 159, 0], [244, 167, 0]]} />
      </Sprite>

      <Sprite at={[CX(3), TUP_FEET]} box={[CX(3) - 30, 118, 60, 70]} className={css.pTup} inner={css.pHop}>
        <Shadow x={CX(3)} y={TUP_FEET - 2} rx={21} />
        <Mascot who="tup" x={CX(3)} y={TUP_FEET} h={62} />
      </Sprite>
      <Sprite at={[CX(3), 175]} box={[240, 128, 56, 60]} className={css.pCarrot}><Carrot cx={CX(3)} cy={160} h={52} /></Sprite>
      <Sprite at={[CX(3), 120]} box={[220, 76, 96, 56]} className={css.pSparkles}>
        <Sparkle x={228} y={126} r={9} /><Sparkle x={306} y={114} r={11} /><Sparkle x={294} y={88} r={7} fill={v('--white')} />
      </Sprite>

      {/* the two keys the hand presses, and the run button's face */}
      <Sprite at={[R[0] + KEY / 2, R[1] + KEY / 2]} box={[R[0], R[1], KEY, KEY]} className={css.pKeyRight}><KeyFace dir="right" x={R[0]} y={R[1]} s={KEY} /></Sprite>
      <Sprite at={[U[0] + KEY / 2, U[1] + KEY / 2]} box={[U[0], U[1], KEY, KEY]} className={css.pKeyUp}><KeyFace dir="up" x={U[0]} y={U[1]} s={KEY} /></Sprite>
      <Sprite at={[422, 58]} box={[386, 34, 72, 48]} className={css.pRun}>
        <rect x="386" y="34" width="72" height="48" rx="14" fill={v('--success-500')} />
        <rect x="392" y="37" width="60" height="14" rx="7" fill={v('--white')} opacity="0.2" />
        <path d="M415 47 L432 58 L415 69 Z" fill={v('--white')} stroke={v('--white')} strokeWidth="4" strokeLinejoin="round" />
      </Sprite>

      {[css.pNum0, css.pNum1, css.pNum2, css.pNum3].map((cls, i) => (
        <Sprite key={i} at={[SLOT_X(i) + 26, 60]} box={[SLOT_X(i) + 10, 46, 32, 28]} className={cls}><SlotNumber i={i} /></Sprite>
      ))}
      {/* the plan: each command flies from its key into its slot; a ring marks the one that runs */}
      {[css.pChip0, css.pChip1, css.pChip2, css.pChip3].map((cls, i) => (
        <Sprite key={i} at={[SLOT_X(i) + 26, 60]} box={[SLOT_X(i), 34, 52, 52]} className={cls}><Chip i={i} /></Sprite>
      ))}

      <Sprite at={[70, 60]} box={[34, 24, 72, 72]} className={css.pRing}>
        <rect x="36" y="26" width="68" height="68" rx="19" fill="none" stroke={v('--sun-600')} strokeWidth="5" />
        <rect x="36" y="26" width="68" height="68" rx="19" fill="none" stroke={v('--sun-400')} strokeWidth="2.5" />
      </Sprite>
      <Sprite at={[446, 190]} box={[424, 168, 44, 44]} className={css.pRipple}>
        <circle cx="446" cy="190" r="20" fill="none" stroke={v('--white')} strokeWidth="3.5" />
      </Sprite>
      <Sprite at={[446, 190]} box={[424, 184, 58, 76]} className={css.pHand} inner={css.pTap} under={<Shadow x={452} y={254} rx={18} o={1.1} />}>
        <g transform="translate(446 190) scale(1.3)"><ChildHand sleeve="--violet-500" /></g>
      </Sprite>
    </div>
  );
}

/* ============================== Balanța lui Martinel: find the cube that weighs the same ============================== */
/* Level 9 of the real game: 4 + 2 locked on the left pan; the candidates 3, 5 and 6 wait on the tray, which is a 0–10
   number line, each block above its own number. 5 is too light (Martinel tilts his head, a „?” puffs up); 6 levels the
   beam and completes the ribbon „4 + 2 = 6” (a heart pops over Martinel). Pivot (306, 154), arms of 120, pans 68 below. */
const PIVOT = [306, 154] as const;
const RIM = 222;
const LINE_X = (n: number) => 30 + 44 * n;
const BW = 42; const BH = 44;
const TRAY_TOP = 62;
const TRAY = { 3: LINE_X(3) - BW / 2, 5: LINE_X(5) - BW / 2, 6: LINE_X(6) - BW / 2 } as const;

function Pan({ x, children }: { x: number; children?: ReactNode }) {
  return (
    <g>
      <path d={`M${x} ${PIVOT[1]} L${x - 53} ${RIM + 2} M${x} ${PIVOT[1]} L${x + 53} ${RIM + 2}`} stroke={v('--wood-800')} strokeWidth="2.5" strokeLinecap="round" />
      {children}
      <path d={`M${x - 55} ${RIM + 4} H${x + 55} L${x + 45} ${RIM + 20} Q${x + 43} ${RIM + 23} ${x + 39} ${RIM + 23} H${x - 39} Q${x - 43} ${RIM + 23} ${x - 45} ${RIM + 20} Z`} fill={v('--sun-600')} />
      <rect x={x - 55} y={RIM} width="110" height="7" rx="3.5" fill={v('--sun-400')} />
    </g>
  );
}

export function BalanceScene() {
  return (
    <div className={css.scene}>
      <Backdrop>
        {/* the meadow behind the scale */}
        <path d="M0 236 Q90 214 190 232 T400 226 T500 222 V280 H0 Z" fill={v('--grass-300')} />
        <path d="M0 256 Q120 240 250 254 T500 248 V280 H0 Z" fill={v('--grass-400')} />
        {/* the equation ribbon: 4 + 2, the scale glyph, an empty place */}
        <rect x="24" y="12" width="220" height="46" rx="23" fill="rgba(36,31,71,0.12)" />
        <rect x="24" y="8" width="220" height="46" rx="23" fill={v('--cream-100')} />
        <text y="42" {...TEXT} fontSize="30" textAnchor="middle" fill={v('--ink-900')}>
          <tspan x="52">4</tspan><tspan x="82" fill={v('--ink-700')}>+</tspan><tspan x="112">2</tspan>
        </text>
        <path d="M160 21 V44 M151 45 H169" stroke={v('--ink-400')} strokeWidth="3.2" strokeLinecap="round" />
        <rect x="200" y="14" width="30" height="34" rx="7" fill="none" stroke={v('--ink-300')} strokeWidth="2.5" strokeDasharray="5 4" />
        {/* the tray: a 0–10 number line; 3 stays on it */}
        <rect x="12" y="108" width="476" height="22" rx="8" fill="rgba(36,31,71,0.12)" />
        <rect x="12" y="104" width="476" height="22" rx="8" fill={v('--cream-100')} />
        <path d={Array.from({ length: 11 }, (_, n) => `M${LINE_X(n)} 104 v${n % 5 ? 4 : 6}`).join(' ')} stroke={v('--ink-400')} strokeWidth="2" strokeLinecap="round" />
        <text y="123" {...TEXT} fontSize="13" textAnchor="middle" fill={v('--ink-500')}>
          {Array.from({ length: 11 }, (_, n) => <tspan key={n} x={LINE_X(n)}>{n}</tspan>)}
        </text>
        <NumberBlock n={3} x={TRAY[3]} y={TRAY_TOP} w={BW} h={BH} />
        {/* the post (behind the beam) */}
        <rect x="297" y={PIVOT[1]} width="18" height={268 - PIVOT[1]} rx="6" fill={v('--wood-600')} />
        <rect x="300" y={PIVOT[1] + 6} width="4" height={256 - PIVOT[1]} rx="2" fill={v('--white')} opacity="0.18" />
        {/* under the plate: the floor */}
        <rect x="0" y="288" width="500" height="212" fill="var(--_tile-edge)" opacity="0.18" />
      </Backdrop>

      <Sprite at={[70, 280]} box={[16, 148, 108, 136]} className={css.bBear}><Mascot who="martinel" x={70} y={280} h={116} /></Sprite>
      {/* Martinel's reactions: a „?” while 5 is too light, a heart when the beam is level */}
      <Sprite at={[118, 150]} box={[98, 128, 40, 42]} className={css.bThink}>
        <circle cx="118" cy="146" r="17" fill={v('--white')} /><circle cx="104" cy="166" r="4" fill={v('--white')} />
        <text x="118" y="155" textAnchor="middle" {...TEXT} fontSize="24" fill={v('--violet-600')}>?</text>
      </Sprite>
      <Sprite at={[112, 146]} box={[88, 120, 50, 50]} className={css.bJoy}>
        <path d="M112 162 C 96 150 94 138 102 133 C 107 130 111 133 112 137 C 113 133 117 130 122 133 C 130 138 128 150 112 162 Z" fill={v('--dir-left')} />
        <Sparkle x={131} y={128} r={7} /><Sparkle x={93} y={142} r={5} fill={v('--white')} />
      </Sprite>

      <Sprite at={[186, RIM]} box={[128, PIVOT[1] - 2, 116, 96]} className={css.bPanL}>
        <Pan x={186}><NumberBlock n={4} x={142} y={RIM + 2 - BH} w={BW} h={BH} locked /><NumberBlock n={2} x={188} y={RIM + 2 - BH} w={BW} h={BH} locked /></Pan>
      </Sprite>
      <Sprite at={[426, RIM]} box={[368, PIVOT[1] - 2, 116, 96]} className={css.bPanR}><Pan x={426} /></Sprite>
      <Sprite at={[426, RIM]} box={[403, RIM - BH, 46, 50]} className={css.bPan5}><NumberBlock n={5} x={405} y={RIM + 2 - BH} w={BW} h={BH} /></Sprite>
      <Sprite at={[426, RIM]} box={[403, RIM - BH, 46, 50]} className={css.bPan6}><NumberBlock n={6} x={405} y={RIM + 2 - BH} w={BW} h={BH} /></Sprite>

      <Sprite at={PIVOT} box={[164, PIVOT[1] - 16, 284, 32]} className={css.bBeam}>
        <rect x="174" y={PIVOT[1] - 7} width="264" height="14" rx="7" fill={v('--wood-600')} />
        <rect x="174" y={PIVOT[1] - 7} width="264" height="10" rx="5" fill={v('--wood-400')} />
        <rect x="184" y={PIVOT[1] - 5} width="244" height="3" rx="1.5" fill={v('--white')} opacity="0.3" />
        <circle cx="186" cy={PIVOT[1]} r="9" fill={v('--wood-600')} /><circle cx="426" cy={PIVOT[1]} r="9" fill={v('--wood-600')} />
        <circle cx={PIVOT[0]} cy={PIVOT[1]} r="13" fill={v('--sun-400')} /><circle cx={PIVOT[0]} cy={PIVOT[1]} r="5" fill={v('--sun-600')} />
      </Sprite>
      <Sprite at={PIVOT} box={[262, PIVOT[1] - 44, 88, 88]} className={css.bHalo}>
        <circle cx={PIVOT[0]} cy={PIVOT[1]} r="40" fill="none" stroke={v('--success-500')} strokeWidth="4" />
      </Sprite>

      {/* the ribbon's moving parts: the glyph tilts with the beam; „=” and the answer arrive when it is level */}
      <Sprite at={[160, 21]} box={[136, 13, 50, 20]} className={css.bGlyph}>
        <path d="M142 21 H178" stroke={v('--ink-400')} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M142 21 L137.5 30 H146.5 Z M178 21 L173.5 30 H182.5 Z" fill={v('--ink-400')} strokeLinejoin="round" stroke={v('--ink-400')} strokeWidth="1.5" />
      </Sprite>
      <Sprite at={[160, 31]} box={[132, 12, 56, 38]} className={css.bEquals}>
        <rect x="133" y="13" width="54" height="36" rx="18" fill={v('--success-tint')} />
        <rect x="150" y="23.5" width="20" height="5" rx="2.5" fill={v('--success-ink')} /><rect x="150" y="33.5" width="20" height="5" rx="2.5" fill={v('--success-ink')} />
      </Sprite>
      <Sprite at={[215, 31]} box={[196, 9, 38, 44]} className={css.bAnswer}>
        <rect x="197" y="10" width="36" height="42" rx="9" fill={v('--cream-100')} />
        <text x="215" y="43" textAnchor="middle" {...TEXT} fontSize="30" fill={v('--ink-900')}>6</text>
      </Sprite>

      {/* the blocks the hand tries, from their places on the number line */}
      <Sprite at={[LINE_X(5), TRAY_TOP + BH / 2]} box={[TRAY[5] - 2, TRAY_TOP - 2, BW + 4, BH + 4]} className={css.bBlock5}><NumberBlock n={5} x={TRAY[5]} y={TRAY_TOP} w={BW} h={BH} /></Sprite>
      <Sprite at={[LINE_X(6), TRAY_TOP + BH / 2]} box={[TRAY[6] - 2, TRAY_TOP - 2, BW + 4, BH + 4]} className={css.bBlock6}><NumberBlock n={6} x={TRAY[6]} y={TRAY_TOP} w={BW} h={BH} /></Sprite>
      <Sprite at={[256, 92]} box={[234, 86, 58, 76]} className={css.bHand} inner={css.bGrip} under={<Shadow x={262} y={156} rx={18} o={1.1} />}>
        <g transform="translate(256 92) scale(1.3)"><ChildHand sleeve="--violet-500" /></g>
      </Sprite>

      <Backdrop front>
        {/* the table Martinel sits behind, and the scale's foot on it */}
        <rect x="0" y="272" width="500" height="18" fill={v('--wood-600')} />
        <rect x="0" y="272" width="500" height="12" fill={v('--wood-400')} />
        <rect x="0" y="274" width="500" height="3" fill={v('--white')} opacity="0.25" />
        <rect x="258" y="262" width="96" height="14" rx="7" fill={v('--wood-800')} />
        <rect x="266" y="264" width="80" height="3" rx="1.5" fill={v('--white')} opacity="0.2" />
      </Backdrop>
    </div>
  );
}

/* ============================== The album: the page fills ============================== */
/* A cream album page (the real album: numbered dashed circles under a header with Țup and the count „6/75”, one sticker
   per level of every game), tilted −3°. Six stickers are already there; slot 7 calls, a new sticker falls into it and
   is glued down with a sparkle and a glint. */
// The album's total: the levels of the games this scene was drawn for (they are being rebuilt; the scene keeps its count).
const ALL = 173;
const BAR = (n: number) => (190 * n) / ALL;
const TILT = -3;
const ROT = (x: number, y: number): [number, number] => {
  const a = (TILT * Math.PI) / 180; const dx = x - 250; const dy = y - 150;
  return [250 + dx * Math.cos(a) - dy * Math.sin(a), 150 + dx * Math.sin(a) + dy * Math.cos(a)];
};
const SLOT_AT = (i: number): [number, number] => [125 + 80 * (i % 4), 135 + 80 * Math.floor(i / 4)];
const HAVE = ['carrot/sun', 'rock/mint', 'butterfly/violet', 'burrow/sun', 'bush/mint', 'apple/violet'];
const BREATHE = [css.aBreathe0, css.aBreathe1, css.aBreathe2, css.aBreathe3, css.aBreathe4, css.aBreathe5];
const Tilted = ({ children }: { children: ReactNode }) => <g transform={`rotate(${TILT} 250 150)`}>{children}</g>;

function DashedSlot({ i }: { i: number }) {
  const [x, y] = SLOT_AT(i);
  return (
    <g>
      <circle cx={x} cy={y} r="33" fill={v('--white')} opacity="0.55" stroke={v('--ink-500')} strokeWidth="2.5" strokeDasharray="6 5" />
      <text x={x} y={y + 8} textAnchor="middle" {...TEXT} fontSize="23" fill={v('--ink-700')}>{i + 1}</text>
    </g>
  );
}

/** The bar's new step: its right end where seven stickers end. */
const STEP_X = 222 + Math.max(14, BAR(7)) - 12;

export function AlbumScene() {
  const seven = ROT(...SLOT_AT(6));
  const flap = ROT(SLOT_AT(6)[0] + 22, SLOT_AT(6)[1] - 22);
  const box = (i: number): [number, number, number, number] => { const [x, y] = ROT(...SLOT_AT(i)); return [x - 42, y - 42, 84, 88]; };
  return (
    <div className={css.scene}>
      <Backdrop>
        <Tilted>
          {/* the pages under the open one, then the page with its lip and spine */}
          {[18, 12, 6].map((d, i) => <rect key={d} x={56 + i * 4} y={36 + d} width={388 - i * 8} height="240" rx="26" fill={v(i % 2 ? '--cream-50' : '--cream-100')} stroke="rgba(36,31,71,0.08)" />)}
          <rect x="50" y="36" width="400" height="240" rx="28" fill="rgba(36,31,71,0.12)" />
          <rect x="50" y="30" width="400" height="240" rx="28" fill={v('--cream-50')} />
          <path d="M78 30 H62 Q50 30 50 46 V254 Q50 270 62 270 H78 Z" fill={v('--dir-left')} />
          <path d="M64 30 V270" stroke={v('--white')} strokeWidth="2" opacity="0.35" />
          {/* the game's header: Țup, the count of stickers (written by the sprites below) and the progress bar */}
          <Mascot who="tup" x={100} y={88} h={42} />
          <rect x="222" y="64" width="190" height="14" rx="7" fill={v('--ink-100')} />
          <rect x="222" y="64" width={Math.max(14, BAR(6))} height="14" rx="7" fill={v('--dir-left')} />
          <DashedSlot i={7} />
        </Tilted>
      </Backdrop>

      {HAVE.map((id, i) => {
        const at = ROT(...SLOT_AT(i));
        return (
          <Sprite key={id} at={at} box={box(i)} className={BREATHE[i]}>
            <Tilted><StickerDisc id={id} cx={SLOT_AT(i)[0]} cy={SLOT_AT(i)[1]} r={34} /></Tilted>
          </Sprite>
        );
      })}
      {/* the counter turns from 6 to 7 and the bar grows one step when the sticker lands */}
      {([[css.aCount6, 6], [css.aCount7, 7]] as const).map(([cls, n]) => {
        const at = ROT(166, 72);
        return (
          <Sprite key={n} at={at} box={[at[0] - 46, at[1] - 26, 92, 52]} className={cls}>
            <Tilted><text x="166" y="82" textAnchor="middle" {...TEXT} fontSize="30" fill={v('--ink-900')}>{n}<tspan fontSize="20" fill={v('--ink-500')} dx="2">/{ALL}</tspan></text></Tilted>
          </Sprite>
        );
      })}
      <Sprite at={ROT(STEP_X + 6, 71)} box={[ROT(STEP_X + 6, 71)[0] - 12, ROT(STEP_X + 6, 71)[1] - 12, 24, 24]} className={css.aStep}>
        <Tilted><rect x={STEP_X} y="64" width="12" height="14" rx="5" fill={v('--dir-left')} /></Tilted>
      </Sprite>
      <Sprite at={seven} box={box(6)} className={css.aSlot}><Tilted><DashedSlot i={6} /></Tilted></Sprite>

      <Sprite at={seven} box={[seven[0] - 50, seven[1] - 50, 100, 100]} className={css.aBurst}>
        {[0, 72, 144, 216, 288].map((a, i) => {
          const r = (a - 90) * (Math.PI / 180);
          return <Sparkle key={a} x={seven[0] + 46 * Math.cos(r)} y={seven[1] + 46 * Math.sin(r)} r={i % 2 ? 6 : 8} fill={v(i % 2 ? '--white' : '--sun-400')} />;
        })}
      </Sprite>
      <Sprite at={seven} box={box(6)} className={css.aNew} inner={css.aSquash}
        after={(
          <Sprite rel={seven} at={flap} box={[flap[0] - 16, flap[1] - 16, 32, 32]} className={css.aFlap}>
            <Tilted>
              <path d={`M${SLOT_AT(6)[0] + 9} ${SLOT_AT(6)[1] - 33} L${SLOT_AT(6)[0] + 33} ${SLOT_AT(6)[1] - 9} L${SLOT_AT(6)[0] + 34} ${SLOT_AT(6)[1] - 33} Z`}
                fill={v('--white')} stroke={v('--ink-100')} strokeWidth="1.5" strokeLinejoin="round" />
              <path d={`M${SLOT_AT(6)[0] + 9} ${SLOT_AT(6)[1] - 33} L${SLOT_AT(6)[0] + 33} ${SLOT_AT(6)[1] - 9}`} stroke="rgba(36,31,71,0.18)" strokeWidth="3" />
            </Tilted>
          </Sprite>
        )}>
        <Tilted><StickerDisc id="bear-paw/sun" cx={SLOT_AT(6)[0]} cy={SLOT_AT(6)[1]} r={34} /></Tilted>
      </Sprite>
      <div className={css.glintClip} style={{ left: `${(seven[0] - 34) / 5}%`, top: `${(seven[1] - 34) / 5}%` }}>
        <div className={css.aGlint}>
          <svg viewBox="0 0 68 68" className={css.glintArt} focusable="false"><path d="M30 -10 H44 L30 78 H16 Z" fill={v('--white')} opacity="0.7" /></svg>
        </div>
      </div>
    </div>
  );
}

