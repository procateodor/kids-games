import type { CharacterId, CharacterSpec } from './types';
import { FUR, FUR_SHADE, INK, WHITE, c, lipped, sheen } from './paint';

/*
 * The cast (D-125), original characters on one rig: bold geometric silhouettes in flat colour with one darker shade
 * (the `lipped` crescent), big eyes (a white ringed in the body's shade, a pupil with two catchlights, glancing about when idle), tiny limbs, and a soft felt finish added by the clay filter.
 * Each spec only places shapes on the shared 120 × 120 box; the rig in Character.tsx animates the parts.
 */

const tup: CharacterSpec = {
  id: 'tup',
  name: 'Țup',
  blurb: 'Iepurașul cel bun: prietenul principal, te întâmpină și te ajută.',
  colors: { body: FUR, shade: FUR_SHADE },
  ears: {
    l: {
      pivot: [49, 42],
      node: (
        <>
          {lipped((f) => <ellipse cx={47} cy={22} rx={8.5} ry={20} fill={f} transform="rotate(-10 47 22)" />, FUR, FUR_SHADE, 2.5)}
          <ellipse cx={47} cy={24} rx={3.8} ry={13} fill={c('red-200')} transform="rotate(-10 47 24)" />
        </>
      ),
    },
    r: {
      pivot: [71, 42],
      node: (
        <>
          {lipped((f) => <ellipse cx={74} cy={23} rx={8.5} ry={20} fill={f} transform="rotate(14 74 23)" />, FUR, FUR_SHADE, 2.5)}
          <ellipse cx={74} cy={25} rx={3.8} ry={13} fill={c('red-200')} transform="rotate(14 74 25)" />
        </>
      ),
    },
  },
  head: {
    pivot: [60, 100],
    node: (
      <>
        {lipped((f) => <path d="M60 38 C80 38 91 54 91 74 C91 94 79 103 60 103 C41 103 29 94 29 74 C29 54 40 38 60 38 Z" fill={f} />, FUR, FUR_SHADE)}
        <ellipse cx={60} cy={90} rx={17} ry={10} fill={WHITE} />
        {sheen(44, 52, 10, 6)}
      </>
    ),
  },
  faceExtras: <path d="M57.2 68.6 h5.6 l-2.8 3 z" fill={c('pink-500')} stroke={c('pink-500')} strokeWidth={1.4} strokeLinejoin="round" />,
  eyes: { l: [49, 62], r: [71, 62], size: 4.6, style: 'dot' },
  mouth: { x: 60, y: 75, w: 10 },
  cheeks: { l: [40, 71], r: [80, 71], r0: 5, color: c('pink-500'), opacity: 0.35 },
  arms: { l: [33, 80], r: [87, 80], len: 14, w: 9, kind: 'mitten' },
  feet: { l: [46, 106], r: [74, 106], rx: 9.5, ry: 4.5, kind: 'long' },
  fxAnchor: [88, 30],
};

const BEADS = [
  [44, 86.4, 'blue-500'],
  [52, 89.6, 'gold-500'],
  [60, 90.8, 'red-500'],
  [68, 89.6, 'purple-500'],
  [76, 86.4, 'green-500'],
] as const;

const martinel: CharacterSpec = {
  id: 'martinel',
  name: 'Martinel',
  blurb: 'Ursulețul cu mărgele: numără, sortează și face modele.',
  colors: { body: c('bronze-600'), shade: c('gold-700'), accent: c('bronze-500') },
  // a bear, not a ball: a broad head with a flatter top and full cheeks, round ears on its corners, on a chunky pear body
  ears: {
    l: {
      pivot: [40, 44],
      node: (
        <>
          {lipped((f) => <circle cx={37} cy={38} r={9.5} fill={f} />, c('bronze-600'), c('gold-700'), 2.5)}
          <circle cx={37} cy={38} r={4.8} fill={c('bronze-500')} />
        </>
      ),
    },
    r: {
      pivot: [80, 44],
      node: (
        <>
          {lipped((f) => <circle cx={83} cy={38} r={9.5} fill={f} />, c('bronze-600'), c('gold-700'), 2.5)}
          <circle cx={83} cy={38} r={4.8} fill={c('bronze-500')} />
        </>
      ),
    },
  },
  body: (
    <>
      {lipped((f) => <path d="M60 66 C78 66 88 78 89 90 C90 100 80 105 60 105 C40 105 30 100 31 90 C32 78 42 66 60 66 Z" fill={f} />, c('bronze-600'), c('gold-700'))}
      <ellipse cx={60} cy={93} rx={15} ry={9.5} fill={c('bronze-500')} />
    </>
  ),
  head: {
    pivot: [60, 80],
    node: (
      <>
        {lipped((f) => <path d="M60 34 C76 34 90 40 92 54 C94 66 86 78 72 81 C66 82.5 54 82.5 48 81 C34 78 26 66 28 54 C30 40 44 34 60 34 Z" fill={f} />, c('bronze-600'), c('gold-700'), 2.5)}
        {sheen(44, 44, 9, 5, -20, 0.18)}
      </>
    ),
  },
  bodyFront: (
    <g>
      <path d="M43 85 Q60 93.5 77 85" fill="none" stroke={c('gold-800')} strokeWidth={1.2} />
      {BEADS.map(([x, y, col]) => <circle key={x} cx={x} cy={y} r={3.2} fill={c(col)} />)}
    </g>
  ),
  faceExtras: (
    <>
      <ellipse cx={60} cy={68} rx={12} ry={9} fill={c('bronze-500')} />
      <ellipse cx={60} cy={63.5} rx={4.6} ry={3.3} fill={INK} />
      <ellipse cx={58.7} cy={62.7} rx={1.3} ry={0.8} fill={WHITE} opacity={0.7} />
    </>
  ),
  eyes: { l: [48, 54], r: [72, 54], size: 4.2, style: 'dot' },
  mouth: { x: 60, y: 71, w: 7 },
  cheeks: { l: [38, 66], r: [82, 66], r0: 4.4, color: c('pink-500'), opacity: 0.4 },
  arms: { l: [38, 80], r: [82, 80], len: 12, w: 10.5, kind: 'paw' },
  feet: { l: [46, 105], r: [74, 105], rx: 10, ry: 4.8, kind: 'paw' },
  fxAnchor: [92, 30],
};

/** Ilinca's segments, tail first: [cx, cy, r, light?]. */
const SEGMENTS = [
  [18, 100, 7.5, false],
  [30, 98, 10, true],
  [45, 96, 12.5, false],
  [63, 94, 14, true],
] as const;

const ilinca: CharacterSpec = {
  id: 'ilinca',
  name: 'Ilinca',
  blurb: 'Omida grădinăriță: cuvinte, flori și grădina ei.',
  colors: { body: c('green-500'), shade: c('green-700'), arm: c('green-600') },
  body: (
    <>
      {SEGMENTS.map(([x, y, r]) => <ellipse key={`f${x}`} cx={x} cy={y + r - 1} rx={r * 0.38} ry={2.6} fill={c('green-700')} />)}
      {SEGMENTS.map(([x, y, r, light]) => (
        <g key={x}>
          {lipped((f) => <circle cx={x} cy={y} r={r} fill={f} />, c(light ? 'green-300' : 'green-500'), c(light ? 'green-600' : 'green-700'), 2.5)}
        </g>
      ))}
    </>
  ),
  ears: {
    l: {
      pivot: [57, 38],
      node: (
        <>
          <path d="M57 40 C55 30 51 24 47 20" fill="none" stroke={c('green-700')} strokeWidth={3} strokeLinecap="round" />
          <circle cx={46.5} cy={19} r={4.6} fill={c('yellow-500')} />
          <circle cx={45.2} cy={17.6} r={1.4} fill={WHITE} opacity={0.6} />
        </>
      ),
    },
    r: {
      pivot: [71, 38],
      node: (
        <>
          <path d="M71 40 C73 30 77 24 81 20" fill="none" stroke={c('green-700')} strokeWidth={3} strokeLinecap="round" />
          <circle cx={81.5} cy={19} r={4.6} fill={c('yellow-500')} />
          <circle cx={80.2} cy={17.6} r={1.4} fill={WHITE} opacity={0.6} />
        </>
      ),
    },
  },
  head: {
    pivot: [64, 66],
    node: (
      <>
        {lipped((f) => <circle cx={64} cy={60} r={25} fill={f} />, c('green-500'), c('green-700'))}
        {sheen(54, 46, 8, 5)}
      </>
    ),
  },
  accessory: (
    <g transform="translate(46 42) rotate(-12)">
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-4.2} rx={3} ry={4.4} fill={c('pink-500')} transform={`rotate(${a})`} />)}
      <circle r={2.6} fill={c('yellow-500')} />
    </g>
  ),
  eyes: { l: [55, 59], r: [73, 59], size: 4.6, style: 'dot' },
  mouth: { x: 64, y: 71, w: 10 },
  cheeks: { l: [45, 68], r: [83, 68], r0: 4.6, color: c('yellow-500'), opacity: 0.75 },
  arms: { l: [47, 80], r: [81, 80], len: 11, w: 7, kind: 'thin' },
  feet: { l: [55, 107], r: [73, 107], rx: 6, ry: 3.4, kind: 'tiny' },
  fxAnchor: [90, 32],
};

const oac: CharacterSpec = {
  id: 'oac',
  name: 'Oac',
  blurb: 'Broscuța cu ochi mari și lăbuțe cu degete: misiuni și provocări.',
  colors: { body: c('green-300'), shade: c('green-600') },
  head: {
    pivot: [60, 100],
    node: (
      <>
        {lipped((f) => (
          <g fill={f}>
            <rect x={28} y={52} width={64} height={51} rx={25} />
            <circle cx={43} cy={52} r={13} />
            <circle cx={77} cy={52} r={13} />
          </g>
        ), c('green-300'), c('green-600'))}
        <ellipse cx={60} cy={92} rx={19} ry={9} fill={c('green-100')} />
        {sheen(37, 62, 6, 3.6)}
      </>
    ),
  },
  eyes: { l: [43, 51], r: [77, 51], size: 4.4, style: 'goggle' },
  mouth: { x: 60, y: 74, w: 18 },
  cheeks: { l: [34, 76], r: [86, 76], r0: 4.6, color: c('pink-500'), opacity: 0.45 },
  arms: { l: [31, 86], r: [89, 86], len: 11, w: 8, kind: 'webbed' },
  feet: { l: [44, 106], r: [76, 106], rx: 10, ry: 4.5, kind: 'webbed' },
  fxAnchor: [94, 36],
};

const mimi: CharacterSpec = {
  id: 'mimi',
  name: 'Mimi',
  blurb: 'Inimioara cu fundiță cu buline: scuturi, bonusuri și încurajări.',
  colors: { body: c('pink-500'), shade: c('pink-600') },
  head: {
    pivot: [60, 100],
    node: (
      <>
        {lipped((f) => (
          <path d="M60 101 C47 92 27 79 27 59 C27 46 36 38 46 38 C53 38 58 42 60 47 C62 42 67 38 74 38 C84 38 93 46 93 59 C93 79 73 92 60 101 Z" fill={f} />
        ), c('pink-500'), c('pink-600'))}
        {sheen(38, 58, 6, 4)}
      </>
    ),
  },
  // a polka-dot bow on the right lobe
  accessory: (
    <g transform="rotate(16 80 41)">
      <path d="M80 41 C74 33.5 67.5 35.5 68.5 41 C67.5 46.5 74 48.5 80 41 Z" fill={c('red-500')} />
      <path d="M80 41 C86 33.5 92.5 35.5 91.5 41 C92.5 46.5 86 48.5 80 41 Z" fill={c('red-500')} />
      <g fill={WHITE} opacity={0.92}>
        <circle cx={72.5} cy={39} r={1.15} /><circle cx={75.5} cy={43.6} r={1} /><circle cx={87.5} cy={39} r={1.15} /><circle cx={84.5} cy={43.6} r={1} />
      </g>
      <circle cx={80} cy={41} r={3.2} fill={c('red-600')} />
    </g>
  ),
  eyes: { l: [50, 66], r: [70, 66], size: 3.4, style: 'dot' },
  mouth: { x: 60, y: 76, w: 8 },
  cheeks: { l: [39, 72], r: [81, 72], r0: 4.4, color: c('red-600'), opacity: 0.3 },
  arms: { l: [31, 72], r: [89, 72], len: 11, w: 8, kind: 'nub' },
  // a heart stands on its point: no legs
  feet: { l: [53, 105], r: [67, 105], rx: 6, ry: 3.4, kind: 'none' },
  fxAnchor: [94, 34],
};

const nori: CharacterSpec = {
  id: 'nori',
  name: 'Nori',
  blurb: 'Norișorul cu căciulă tricotată: povești, desene și locuri goale.',
  colors: { body: c('blue-300'), shade: c('blue-500') },
  head: {
    pivot: [60, 100],
    node: (
      <>
        {lipped((f) => <path d="M60 42 C82 42 93 58 93 77 C93 95 81 103 60 103 C39 103 27 95 27 77 C27 58 38 42 60 42 Z" fill={f} />, c('blue-300'), c('blue-500'))}
        {sheen(42, 58, 8, 5)}
      </>
    ),
  },
  // a knitted beanie: a soft dome, a ribbed band and a pompom
  accessory: (
    <g transform="rotate(-6 60 44)">
      <circle cx={60} cy={30.5} r={5.4} fill={c('orange-300')} />
      <path d="M38 50 C38 31 82 31 82 50 Z" fill={c('orange-500')} />
      <rect x={35.5} y={45.5} width={49} height={9.5} rx={4.75} fill={c('orange-600')} />
      <path d="M41 47.5 v5.5 M46 47.5 v5.5 M51 47.5 v5.5 M56 47.5 v5.5 M61 47.5 v5.5 M66 47.5 v5.5 M71 47.5 v5.5 M76 47.5 v5.5" stroke={c('gold-700')} strokeOpacity={0.35} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  ),
  eyes: { l: [50, 69], r: [70, 69], size: 3.4, style: 'dot' },
  mouth: { x: 60, y: 80, w: 8 },
  cheeks: { l: [40, 77], r: [80, 77], r0: 4.4, color: c('pink-500'), opacity: 0.45 },
  arms: { l: [30, 84], r: [90, 84], len: 11, w: 8.5, kind: 'nub' },
  feet: { l: [48, 106], r: [72, 106], rx: 8, ry: 4, kind: 'none' },
  fxAnchor: [92, 34],
};

const sori: CharacterSpec = {
  id: 'sori',
  name: 'Sori',
  blurb: 'Soarele-bulină cu raze moi: sfaturi, citit și răbdare.',
  colors: { body: c('yellow-500'), shade: c('yellow-700') },
  // soft rounded rays around the top (in the ear slot, so they sway with the head)
  ears: {
    l: {
      pivot: [60, 74],
      node: (
        <g fill={c('orange-500')}>
          {[-162, -130, -98, -66, -34].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x = 60 + Math.cos(rad) * 32.5;
            const y = 74 + Math.sin(rad) * 30.5;
            return <ellipse key={deg} cx={x} cy={y} rx={5} ry={5.8} transform={`rotate(${deg + 90} ${x} ${y})`} />;
          })}
        </g>
      ),
    },
  },
  head: {
    pivot: [60, 100],
    node: (
      <>
        {lipped((f) => <rect x={30} y={44} width={60} height={59} rx={27} fill={f} />, c('yellow-500'), c('yellow-700'))}
        {sheen(42, 57, 7, 4.5, -24, 0.3)}
      </>
    ),
  },
  // a few freckles
  accessory: (
    <g fill={c('orange-500')} opacity={0.55}>
      <circle cx={40} cy={77} r={0.9} /><circle cx={43.5} cy={79.5} r={0.9} /><circle cx={38.5} cy={81} r={0.9} />
      <circle cx={80} cy={77} r={0.9} /><circle cx={76.5} cy={79.5} r={0.9} /><circle cx={81.5} cy={81} r={0.9} />
    </g>
  ),
  eyes: { l: [49, 69], r: [71, 69], size: 3.2, style: 'dot' },
  mouth: { x: 60, y: 85, w: 8 },
  cheeks: { l: [37, 81], r: [83, 81], r0: 4.2, color: c('orange-500'), opacity: 0.45 },
  arms: { l: [31, 86], r: [89, 86], len: 10, w: 8, kind: 'nub' },
  feet: { l: [48, 106], r: [72, 106], rx: 8, ry: 4, kind: 'none' },
  fxAnchor: [92, 34],
};

/** Every character's drawing, by id. */
export const CAST: Record<CharacterId, CharacterSpec> = { tup, martinel, ilinca, oac, mimi, nori, sori };
