import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import type { CharacterId, CharacterSpec } from './types';
import { FUR, FUR_LIGHT, FUR_SHADE, INK, c } from './paint';

/*
 * The cast (D-125, redrawn in D-129), original characters on one rig. Each is a few geometric shapes in three flat
 * tones: the body; a darker shade for whatever sits behind it (arms, feet, the backs of ears); one light patch (a belly,
 * a muzzle). Solid dot eyes, a short mouth, no outlines, no gradients, no gloss, no texture.
 * Each spec only places shapes on the shared 120 × 120 box; the rig in Character.tsx animates the parts, and `idle`
 * gives each character one small movement of its own.
 */

/** A flick: the part rests, darts to `to`, overshoots a little the other way and settles. */
const flick = (to: number, duration: number, delay = 0) => ({
  loop: { rotate: [0, 0, to, -to * 0.3, 0, 0] },
  times: [0, 0.74, 0.8, 0.88, 0.94, 1],
  duration,
  delay,
});

/** A loop that never stops: the curve bends one way, comes back, bends a little the other way and rests. */
const BEND = { duration: 3.6, times: [0, 0.3, 0.55, 0.78, 1], repeat: Infinity, ease: 'easeInOut' as const };

/**
 * A bendy part drawn as one thick round stroke (an ear, an antenna): a curve from `root` to `tip`, whose tip leans by
 * `lean` units as it bends. Animated, its curve changes smoothly and keeps going, the way a tail swishes; still, it
 * holds the resting curve. `inner` draws a thinner stroke along it (the inside of an ear).
 */
function Bendy({ root, tip, lean, width, color, inner, delay = 0, animated, children }: {
  root: readonly [number, number]; tip: readonly [number, number]; lean: number; width: number; color: string;
  inner?: { width: number; color: string }; delay?: number; animated: boolean; children?: (tipX: number) => ReactNode;
}) {
  const [x0, y0] = root;
  const [x1, y1] = tip;
  // the curve with its tip moved `k` × lean sideways: the root stays put, the middle follows half as far
  const curve = (k: number, from = 0) => {
    const dx = lean * k;
    const sx = x0 + (x1 - x0) * from;
    const sy = y0 + (y1 - y0) * from;
    return `M${sx} ${sy} C${x0 + (x1 - x0) * 0.35 + dx * 0.15} ${y0 + (y1 - y0) * 0.4} ${x0 + (x1 - x0) * 0.75 + dx * 0.6} ${y0 + (y1 - y0) * 0.75} ${x1 + dx} ${y1}`;
  };
  const frames = [0, 1, 0, -0.45, 0];
  const transition = animated ? { ...BEND, delay } : { duration: 0 };
  const stroke = { fill: 'none', strokeLinecap: 'round' as const };
  return (
    <>
      <motion.path {...stroke} stroke={color} strokeWidth={width} initial={false} d={curve(0)}
        animate={animated ? { d: frames.map((k) => curve(k)) } : { d: curve(0) }} transition={transition} />
      {inner && (
        <motion.path {...stroke} stroke={inner.color} strokeWidth={inner.width} initial={false} d={curve(0, 0.18)}
          animate={animated ? { d: frames.map((k) => curve(k * 0.92, 0.18)) } : { d: curve(0, 0.18) }} transition={transition} />
      )}
      {children && (
        <motion.g initial={false} animate={animated ? { x: frames.map((k) => lean * k) } : { x: 0 }} transition={transition}>
          {children(x1)}
        </motion.g>
      )}
    </>
  );
}

/** Țup's ear: a thick sand stroke with a pink one inside, bending as it sways. */
const tupEar = (side: -1 | 1, delay: number) => (animated: boolean) => (
  <Bendy root={[60 + side * 11.6, 44]} tip={[60 + side * 16.8, 16.5]} lean={side * 4.5} width={15} color={FUR_SHADE}
    inner={{ width: 6, color: c('red-200') }} delay={delay} animated={animated} />
);

const tup: CharacterSpec = {
  id: 'tup',
  name: 'Țup',
  blurb: 'Iepurașul cel bun: prietenul principal, te întâmpină și te ajută.',
  colors: { body: FUR, shade: FUR_SHADE },
  ears: {
    l: { pivot: [48, 46], node: tupEar(-1, 0.22) },
    r: { pivot: [72, 46], node: tupEar(1, 0) },
  },
  head: {
    pivot: [60, 100],
    node: (
      <>
        <rect x={33} y={41} width={54} height={63} rx={27} fill={FUR} />
        <ellipse cx={60} cy={90} rx={15} ry={11.5} fill={FUR_LIGHT} />
      </>
    ),
  },
  faceExtras: <path d="M57.6 69.4 h4.8 l-2.4 2.6 z" fill={c('pink-500')} stroke={c('pink-500')} strokeWidth={1.6} strokeLinejoin="round" />,
  eyes: { l: [50, 63], r: [70, 63], size: 3, style: 'dot' },
  mouth: { x: 60, y: 75.5, w: 8 },
  cheeks: { l: [42, 71], r: [78, 71], r0: 4, color: c('red-200'), opacity: 1 },
  arms: { l: [36, 78], r: [84, 78], len: 14, w: 9 },
  feet: { l: [47, 106], r: [73, 106], rx: 9, ry: 3.8, kind: 'long' },
  // the ears bend on their own all the time (Bendy); on top, one flicks now and then and the other answers a beat later
  idle: { earR: flick(12, 5.4), earL: flick(-7, 5.4, 0.12) },
  fxAnchor: [90, 28],
};

const BEAR = c('bronze-600');
const BEAR_SHADE = c('gold-700');
const BEAR_LIGHT = c('bronze-500');

const BEADS = [
  [45, 84.6, 'blue-500'],
  [52.5, 87.2, 'gold-500'],
  [60, 88.1, 'red-500'],
  [67.5, 87.2, 'purple-500'],
  [75, 84.6, 'green-500'],
] as const;

const martinel: CharacterSpec = {
  id: 'martinel',
  name: 'Martinel',
  blurb: 'Ursulețul cu mărgele: numără, sortează și face modele.',
  colors: { body: BEAR, shade: BEAR_SHADE },
  ears: {
    l: { pivot: [41, 47], node: <circle cx={38} cy={42} r={10.5} fill={BEAR_SHADE} /> },
    r: { pivot: [79, 47], node: <circle cx={82} cy={42} r={10.5} fill={BEAR_SHADE} /> },
  },
  head: {
    pivot: [60, 100],
    node: <rect x={29} y={39} width={62} height={65} rx={29} fill={BEAR} />,
  },
  // his beads: five flat discs strung under the muzzle
  bodyFront: <g>{BEADS.map(([x, y, col]) => <circle key={x} cx={x} cy={y} r={3.3} fill={c(col)} />)}</g>,
  faceExtras: (
    <>
      <ellipse cx={60} cy={70.5} rx={12} ry={9} fill={BEAR_LIGHT} />
      <ellipse cx={60} cy={66} rx={4.2} ry={3} fill={INK} />
    </>
  ),
  eyes: { l: [47, 58], r: [73, 58], size: 3, style: 'dot' },
  mouth: { x: 60, y: 72.6, w: 7 },
  cheeks: { l: [39, 68], r: [81, 68], r0: 4, color: c('pink-500'), opacity: 0.4 },
  arms: { l: [33, 79], r: [87, 79], len: 13, w: 11 },
  feet: { l: [46, 106], r: [74, 106], rx: 10, ry: 4 },
  idle: { earL: flick(-10, 5.2), earR: flick(10, 5.2, 0.5) },
  fxAnchor: [94, 30],
};

/** Ilinca's antenna: a thin green stroke that bends, with a yellow ball on its tip. */
const ilincaAntenna = (side: -1 | 1, delay: number) => (animated: boolean) => (
  <Bendy root={[64 + side * 7, 42]} tip={[64 + side * 17.2, 21]} lean={side * 3.4} width={3.2} color={c('green-700')} delay={delay} animated={animated}>
    {(tipX) => <circle cx={tipX} cy={20} r={4.8} fill={c('yellow-500')} />}
  </Bendy>
);

/** Ilinca's segments, tail first: [cx, cy, r, light?]. */
const SEGMENTS = [
  [18, 99, 8, false],
  [31, 97, 10.5, true],
  [46, 95.5, 12.5, false],
  [63, 94, 14, true],
] as const;

const ilinca: CharacterSpec = {
  id: 'ilinca',
  name: 'Ilinca',
  blurb: 'Omida grădinăriță: cuvinte, flori și grădina ei.',
  colors: { body: c('green-500'), shade: c('green-700') },
  // a ripple runs down her body, from the segment under her head to her tail, then rests
  body: (animated) => (
    <>
      {SEGMENTS.map(([x, y, r, light], i) => (
        <motion.g key={x} initial={false} animate={animated ? { y: [0, -2.4, 0, 0] } : { y: 0 }}
          transition={animated ? { duration: 2.8, times: [0, 0.18, 0.36, 1], delay: (SEGMENTS.length - 1 - i) * 0.16, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}>
          <ellipse cx={x} cy={y + r - 0.5} rx={r * 0.4} ry={2.6} fill={c('green-700')} />
          <circle cx={x} cy={y} r={r} fill={c(light ? 'green-300' : 'green-500')} />
        </motion.g>
      ))}
    </>
  ),
  // her antennae: thin strokes that bend, each with a yellow ball riding its tip
  ears: {
    l: { pivot: [57, 40], node: ilincaAntenna(-1, 0.2) },
    r: { pivot: [71, 40], node: ilincaAntenna(1, 0) },
  },
  head: {
    pivot: [64, 68],
    node: <circle cx={64} cy={60} r={24.5} fill={c('green-500')} />,
  },
  // her flower: five round petals about a yellow centre
  accessory: (
    <g transform="translate(46 43) rotate(-12)">
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={0} cy={-4.6} r={3.5} fill={c('pink-500')} transform={`rotate(${a})`} />)}
      <circle r={2.8} fill={c('yellow-500')} />
    </g>
  ),
  eyes: { l: [56, 59], r: [73, 59], size: 3, style: 'dot' },
  mouth: { x: 64.5, y: 70, w: 8 },
  cheeks: { l: [47, 67], r: [82, 67], r0: 4, color: c('yellow-500'), opacity: 0.8 },
  arms: { l: [44, 72], r: [84, 72], len: 12, w: 7.5, kind: 'nub' },
  feet: { l: [55, 107], r: [73, 107], rx: 6, ry: 3.2, kind: 'tiny' },
  fxAnchor: [92, 32],
};

const oac: CharacterSpec = {
  id: 'oac',
  name: 'Oac',
  blurb: 'Broscuța cu ochi mari: misiuni și provocări.',
  colors: { body: c('green-300'), shade: c('green-600') },
  head: {
    pivot: [60, 100],
    node: (
      <>
        <g fill={c('green-300')}>
          <rect x={27} y={54} width={66} height={50} rx={25} />
          <circle cx={43} cy={53} r={13.5} />
          <circle cx={77} cy={53} r={13.5} />
        </g>
        <ellipse cx={60} cy={92} rx={19} ry={9} fill={c('green-100')} />
      </>
    ),
  },
  eyes: { l: [43, 52], r: [77, 52], size: 4.2, style: 'goggle' },
  mouth: { x: 60, y: 74, w: 16 },
  cheeks: { l: [36, 76], r: [84, 76], r0: 4.2, color: c('green-500'), opacity: 1 },
  arms: { l: [31, 86], r: [89, 86], len: 11, w: 9 },
  feet: { l: [44, 106], r: [76, 106], rx: 10.5, ry: 3.8 },
  // a croak: the body puffs out twice, then rests
  idle: {
    torso: { loop: { scaleX: [1, 1.045, 1, 1.045, 1, 1], scaleY: [1, 0.97, 1, 0.97, 1, 1] }, times: [0, 0.08, 0.16, 0.24, 0.32, 1], duration: 3.4 },
  },
  fxAnchor: [96, 34],
};

const mimi: CharacterSpec = {
  id: 'mimi',
  name: 'Mimi',
  blurb: 'Inimioara cu fundiță: scuturi, bonusuri și încurajări.',
  colors: { body: c('pink-500'), shade: c('pink-600') },
  head: {
    pivot: [60, 100],
    node: (
      <path d="M60 103 C47 93 27 80 27 59 C27 46 36 38 46 38 C53 38 58 42 60 47 C62 42 67 38 74 38 C84 38 93 46 93 59 C93 80 73 93 60 103 Z" fill={c('pink-500')} />
    ),
  },
  // a plain bow on the right lobe: two loops and a knot
  accessory: (
    <g transform="rotate(16 80 40)">
      <path d="M80 40 C74 32 67 34.5 68 40 C67 45.5 74 48 80 40 Z" fill={c('red-500')} />
      <path d="M80 40 C86 32 93 34.5 92 40 C93 45.5 86 48 80 40 Z" fill={c('red-500')} />
      <circle cx={80} cy={40} r={3.4} fill={c('red-600')} />
    </g>
  ),
  eyes: { l: [50, 64], r: [70, 64], size: 3, style: 'dot' },
  mouth: { x: 60, y: 74.5, w: 8 },
  cheeks: { l: [40, 71], r: [80, 71], r0: 4.2, color: c('red-500'), opacity: 0.4 },
  arms: { l: [32, 70], r: [88, 70], len: 12, w: 8.5, kind: 'nub' },
  // a heart stands on its point: no legs
  feet: { l: [53, 105], r: [67, 105], rx: 6, ry: 3.4, kind: 'none' },
  // a heartbeat: two soft beats, then a rest
  idle: {
    torso: { loop: { scale: [1, 1.055, 1, 1.04, 1, 1] }, times: [0, 0.07, 0.15, 0.22, 0.32, 1], duration: 2.6 },
    shadow: { loop: { scale: [1, 1.05, 1, 1.035, 1, 1] }, times: [0, 0.07, 0.15, 0.22, 0.32, 1], duration: 2.6 },
  },
  fxAnchor: [96, 34],
};

const nori: CharacterSpec = {
  id: 'nori',
  name: 'Nori',
  blurb: 'Norișorul cu căciulă: povești, desene și locuri goale.',
  colors: { body: c('blue-300'), shade: c('blue-500') },
  head: {
    pivot: [60, 100],
    node: (
      <g fill={c('blue-300')}>
        <rect x={25} y={70} width={70} height={34} rx={17} />
        <circle cx={42} cy={73} r={15} />
        <circle cx={62} cy={63} r={20} />
        <circle cx={81} cy={75} r={13} />
      </g>
    ),
  },
  // a beanie: a dome, a band and a pompom
  accessory: (
    <g transform="rotate(-7 62 52)">
      <circle cx={62} cy={36.5} r={5.4} fill={c('orange-300')} />
      <path d="M45 54 C45 35 79 35 79 54 Z" fill={c('orange-500')} />
      <rect x={42.5} y={49} width={39} height={8.5} rx={4.25} fill={c('orange-600')} />
    </g>
  ),
  eyes: { l: [52, 78], r: [71, 78], size: 3, style: 'dot' },
  mouth: { x: 61.5, y: 87, w: 8 },
  cheeks: { l: [42, 86], r: [81, 86], r0: 4.2, color: c('pink-500'), opacity: 0.5 },
  arms: { l: [29, 88], r: [91, 88], len: 11, w: 8.5, kind: 'nub' },
  feet: { l: [48, 106], r: [72, 106], rx: 8, ry: 4, kind: 'none' },
  // a cloud floats: up and down, its shadow shrinking as it rises
  idle: {
    root: { loop: { y: [0, -3.5, 0] }, duration: 3.8 },
    shadow: { loop: { scale: [1, 0.86, 1] }, duration: 3.8 },
  },
  fxAnchor: [94, 32],
};

/** Sori's rays: rounded bars about the disc's centre, every 30° but for the two places its arms take. */
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30).filter((deg) => deg !== 120 && deg !== 240);

const sori: CharacterSpec = {
  id: 'sori',
  name: 'Sori',
  blurb: 'Soarele cu raze: sfaturi, citit și răbdare.',
  // two of the rays are its arms: at rest they sit in the ring, and one lifts to wave or point
  colors: { body: c('yellow-500'), shade: c('orange-500') },
  back: {
    pivot: [60, 69],
    node: (
      <g fill={c('orange-500')}>
        {RAYS.map((deg) => <rect key={deg} x={56.2} y={31} width={7.6} height={16} rx={3.8} transform={`rotate(${deg} 60 69)`} />)}
      </g>
    ),
  },
  head: {
    pivot: [60, 100],
    node: <circle cx={60} cy={69} r={25.5} fill={c('yellow-500')} />,
  },
  eyes: { l: [51, 66], r: [69, 66], size: 3, style: 'dot' },
  mouth: { x: 60, y: 76, w: 8 },
  cheeks: { l: [42, 74], r: [78, 74], r0: 4.2, color: c('orange-500'), opacity: 0.55 },
  arms: { l: [40.5, 80.2], r: [79.5, 80.2], len: 15.5, w: 8.6, rest: 60 },
  feet: { l: [48, 106], r: [72, 106], rx: 8, ry: 4, kind: 'none' },
  // the sun shines: the rays (and the two that are arms) swell a little and settle
  idle: {
    back: { loop: { scale: [1, 1.07, 1] }, duration: 3 },
    armL: { loop: { scale: [1, 1.07, 1] }, duration: 3 },
    armR: { loop: { scale: [1, 1.07, 1] }, duration: 3 },
  },
  fxAnchor: [98, 28],
};

/** Every character's drawing, by id. */
export const CAST: Record<CharacterId, CharacterSpec> = { tup, martinel, ilinca, oac, mimi, nori, sori };
