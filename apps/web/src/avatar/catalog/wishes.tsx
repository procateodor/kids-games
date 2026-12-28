import type { ReactNode } from 'react';
import type { BackArt } from './backs';
import type { ClothesArt } from './clothes';
import type { HandArt } from './hands';
import type { HatArt } from './hats';
import type { PalArt } from './pals';
import type { SceneArt } from './scenes';
import { INK, STAR, at, b, both, e, l, many, o, p, piece, type Item } from './draw';
import { RIDERS, blinking, circling, circlingFar, fanning, fanningBack, flickering, floating, nodding, swimming, swimmingBack, swinging, upright, wheeling } from './live';

/*
 * The long wishes (D-289): one in each of six drawers, at its end, for a child who has been here for months and has nothing left to
 * save for. The same flat drawing as the rest, with more in it, and each does something of its own while things may move.
 */
const GOLD = '#ffc928';
const GOLD_D = '#e39a1a';
const GOLD_L = '#ffe99a';
const NIGHT = '#33407f';

/** A horse of the merry-go-round on its pole, about 0, 0 (its saddle), at a gallop to the right. */
const horse = (coat: string, mane: string, saddle: string) => <>
  {l('M0-14V12', GOLD, 1.7)}
  {l('M-7-1.5q-4.5 0-4 6', mane, 2.6)}
  {l('M-5 2.5q-1 3-4 4M-3 3l.5 4.5M3.5 3l2 4M5 2q3 .5 4.5 3.5', coat, 2.4)}
  {b(-8, -4, 14.5, 8, 4, coat)}
  {p('M.5-2 4.2-10.5 4.8-13q1.7.5 2.2 2.3l5 2.2q1.7.9.9 2.5-.7 1.3-2.2 1L8-5.5 7 1Z', coat)}
  {l('M3.8-10.5Q.8-7 .5-3', mane, 2.6)}
  {o(8.2, -8.3, 0.85, INK)}
  {p('M-4-4.2h5.5v3.7q-2.7 2.3-5.5 0Z', saddle)}
</>;
const HORSES = [horse('#ffffff', '#c79bf5', '#2fabef'), horse('#ffd98a', '#ff7a59', '#2fc5bf'), horse('#c5ecfb', '#5f86e0', '#ff80ba')];
/** The scallops round the roof, 7 wide to each side, every other one white. */
const scallops = (xs: readonly number[], c: string) => many(xs.map((x) => [x, 11] as const), p('M-7.2 0h14.4a7.2 5 0 0 1-14.4 0Z', c));

export const WISH_HAT: Item<HatArt> = piece('carousel', 'Pălărie-carusel', 'Merry-go-round hat', { box: [18, -19, 84], face: [10, -13, 100], need: { gems: 800 },
  art: ({ live }) => <>
    {b(30, 10, 60, 28, 2, '#8a4a9e')}{b(51, 10, 18, 28, 2, '#a565b8')}
    {e(60, 42.5, 41, 6.5, '#c93b6a')}{e(60, 39.5, 41, 6.5, '#ff6f9c')}{e(60, 38.5, 34, 4.2, '#ff94b8')}
    {RIDERS.map(({ x, ride }, i) => <g key={x}>{ride(live, [60 + x, 26], floating(live, [0, 0], at(60 + x, 27, HORSES[i])))}</g>)}
    {many([[23, 41.5], [32, 44], [41, 45.7], [50.5, 46.6], [60, 46.9], [69.5, 46.6], [79, 45.7], [88, 44], [97, 41.5]], o(0, 0, 2, GOLD_L))}
    {p('M24 8.5Q48 5.5 60-2.5 72 5.5 96 8.5v3H24Z', '#ff5c7c')}
    {p('M38.4 11.5 41 5.6Q53 2.4 60-2.5 57 3.5 52.8 11.5ZM67.2 11.5Q63 3.5 60-2.5 67 2.4 79 5.6l2.6 5.9Z', '#fff6ea')}
    {scallops([31.2, 60, 88.8], '#ff5c7c')}{scallops([45.6, 74.4], '#fff6ea')}
    {l('M24.5 10.5h71', GOLD, 2.6)}{o(60, -1.8, 2.7, GOLD)}
  </>,
});

/** One long feather of the peacock's tail, from 0, 0 up: its plume, and the eye near its tip. */
const feather = (r: number, w: number, c: string, d: string) => <>
  {p(`M0 0C-3-${r * 0.4}-${w}-${r * 0.6}-${w}-${r - w}a${w} ${w} 0 0 1 ${w * 2} 0C${w}-${r * 0.6} 3-${r * 0.4} 0 0Z`, c)}
  {l(`M0-14V${-(r - w * 1.4)}`, d, 1.6)}
  {e(0, -(r - w * 1.06), w * 0.7, w * 0.84, GOLD)}{e(0, -(r - w * 1.1), w * 0.48, w * 0.6, '#1fb6c9')}
  {at(0, -(r - w * 1.12), p('M0 3.4C-2.4 1.8-3.8.4-3.8-1.3-3.8-2.6-2.8-3.4-1.7-3.4-.9-3.4-.3-3 0-2.3.3-3 .9-3.4 1.7-3.4 2.8-3.4 3.8-2.6 3.8-1.3 3.8.4 2.4 1.8 0 3.4Z', NIGHT), 0, w / 10.5)}
</>;
/** Feathers in a fan about 60, 86: from `from` degrees to the other side, `n` of them. */
const tail = (n: number, from: number, r: number, w: number, cs: readonly [string, string], d: string) => (
  <>{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(60 86) rotate(${from - (i * 2 * from) / (n - 1)})`}>{feather(r - Math.abs(i - (n - 1) / 2) * 2.2, w, cs[i % 2]!, d)}</g>)}</>
);

export const WISH_BACK: Item<BackArt> = piece('peacock', 'Coadă de păun', 'Peacock’s tail', { box: [-9.5, -13, 139], need: { gems: 1200 },
  art: ({ live }) => <>
    {fanning(live, [60, 86], tail(11, 100, 77, 10.5, ['#17907c', '#1ea58d'], '#0f7466'))}
    {fanningBack(live, [60, 86], tail(8, 98, 50, 8, ['#5cc258', '#74d168'], '#3a9a47'))}
  </>,
  front: () => <>{l('M46.5 77q13.5 8 27 0', '#17907c', 4)}{at(60, 82.5, <>{o(0, 0, 5, GOLD)}{o(0, 0, 3, '#1fb6c9')}{o(-0.9, -0.9, 1, '#d6f7fb')}</>)}</>,
});

export const WISH_CLOTHES: Item<ClothesArt> = piece('aquarium', 'Costum-acvariu', 'Aquarium costume', { box: [24, 55, 72], need: { gems: 1000 },
  art: ({ live }) => <>
    {p('M41 76.5h38c10 4 14.5 10.5 14.5 16.5 0 8.5-7 14.3-17 14.3h-33c-10 0-17-5.8-17-14.3 0-6 4.5-12.5 14.5-16.5Z', '#c9eefb')}
    {p('M34.5 82h51c3.4 3 5.2 7 5.2 11 0 7-6 11.5-14.2 11.5h-33C35.3 104.5 29.3 100 29.3 93c0-4 1.8-8 5.2-11Z', '#45b9ea')}
    {p('M34.5 82h51l2.3 2.6q-6.4 2.5-13.8.3t-14 0-14 0-13.8-.3Z', '#8fdaf6')}
    {p('M31.2 99q8-4 17-1.5t18-.5 22.5 2c-2.7 3.6-7 5.5-12.2 5.5h-33q-8 0-12.3-5.5Z', '#ffe0a0')}
    {swinging(live, [36, 100], l('M36 100.5q-3-4 0-7.5t0-6.5', '#1f8f57', 3))}{swinging(live, [41, 101], l('M41 101.5q2.5-3 0-5.5', '#36ad6c', 2.8))}
    {l('M83 101v-9.5M83 97l-3.7-3.5M83 95.5l3.3-3.3', '#ff6f86', 2.8)}
    {p('M60 101.5q-6-1.5-6-6.5 6-3 12 0 0 5-6 6.5Z', '#c79bf5')}{l('M57 95l1.8 4.5M60 94.5v5M63 95l-1.8 4.5', '#a97be3', 1.2)}
    {swimming(live, [50, 90], <>{p('M44.5 90.5l-6.5-5q-1.2 5 0 10Z', '#ff7a2f')}{e(50.5, 90.5, 7.8, 5.3, '#ff9d33')}{l('M49.5 86.2q-2 4.3 0 8.6', '#fff1dc', 2.3)}{o(54.6, 89.3, 1.35, INK)}</>)}
    {swimmingBack(live, [73, 91], <>{p('M77 91.5l5-4q1 4 0 8Z', '#db4a90')}{e(72.5, 91.5, 5.8, 4, '#ff80ba')}{l('M74 88.4q1.5 3 0 6.2', '#ffd3e7', 1.7)}{o(69.5, 90.6, 1.15, INK)}</>)}
    {floating(live, [0, 0], many([[60, 88, 0, 1.1], [63.5, 85.5, 0, 0.7], [84.5, 88, 0, 0.9]], o(0, 0, 1.5, '#dcf5fd')))}
    {l('M32.5 93q-.5-4.5 3.3-8.3', '#ffffff', 2.6)}
    {l('M41 77.5q19 4 38 0', GOLD, 5)}{l('M44.5 77.5q15 3 27 .8', GOLD_L, 1.7)}
  </>,
  sleeve: () => ({ c: '#2c78b8', cuff: GOLD, long: true }), foot: () => '#ff8a2a',
});

/** A head of the three-headed dragon on its neck, from 0, 0 up to its crown: what is on the face is its own. */
const dragonHead = (crest: string, face: ReactNode) => <>
  {many([[-3.8, -15.5, -18], [0, -17, 0], [3.8, -15.5, 18]], p('M-2 1 0-4.5 2 1Z', crest))}
  {b(-7.3, -15.5, 14.6, 12.5, 5.8, '#6ccb4a')}{e(0, -5.6, 5.4, 3.3, '#e3f6c8')}
  {many([[-1.5, -7], [1.5, -7]], o(0, 0, 0.6, '#3f8f2c'))}{face}
</>;
const awake = (live: boolean, r = 1.45) => blinking(live, [0, -10.5], both(o(-3.3, -10.5, r, INK), 0));

export const WISH_PAL: Item<PalArt> = piece('balaur', 'Balaur cu trei capete', 'Three-headed dragon', { box: [-23, -52, 54], need: { gems: 1350 },
  art: ({ live }) => <>
    {l('M8-4q10 2 12-5', '#4aa336', 4.6)}{p('M17-9q1-6 5-7 1.6 4.5 0 8.5Z', '#ff7a59')}
    {nodding[0](live, [-3, -12], <>{l('M-2-11Q-9-15-9-24', '#5bb83e', 6.2)}{at(-9.5, -20, dragonHead('#ff7a59', <>{awake(live)}{l('M-2-5q2 2.2 4 0', INK, 1.3)}</>), -8)}</>)}
    {nodding[2](live, [6, -12], <>{l('M4-11Q12-14 13-21', '#5bb83e', 6.2)}{at(14, -17, dragonHead('#2fabef', <>{both(l('M-4.6-10q1.3 1.3 2.6 0', INK, 1.4), 0)}{e(0, -4.4, 1.3, 1, INK)}</>), 10)}</>)}
    {p('M-10-1C-13-13-6-20 2-20S16-13 13-1Q1.5 1.5-10-1Z', '#6ccb4a')}{e(1.5, -6.5, 7, 6.8, '#e3f6c8')}{l('M-3.5-9.5q5 1.5 10 0M-4.5-5.5q6 1.8 12 0', '#bfe39a', 1.5)}
    {nodding[1](live, [2, -14], <>{l('M2-14V-30', '#6ccb4a', 7)}{at(2, -28, dragonHead(GOLD, <>{awake(live, 1.7)}{p('M-2.6-5.5h5.2q-.4 3-2.6 3t-2.6-3Z', '#d43a5c')}</>), 0, 1.12)}</>)}
    {both(<>{e(-6, -0.5, 4, 2.3, '#4aa336')}{many([[-8.2, 0.3], [-6, 0.9], [-3.8, 0.3]], o(0, 0, 0.7, '#fff0cf'))}</>, 1.5)}
  </>,
});

export const WISH_HAND: Item<HandArt> = piece('planets', 'Sistem solar pe băț', 'Solar system on a stick', { box: [-38, -57, 70], need: { gems: 600 },
  art: ({ live }) => <>
    {l('M1 10-3-16', '#7e52ba', 3.8)}{l('M1 10l-.6-4', GOLD, 3.8)}
    {o(-6, -33, 18, GOLD_D)}{o(-6, -34, 18, GOLD)}{o(-6, -34, 15.5, NIGHT)}
    <circle cx={-6} cy={-34} r={8.2} fill="none" stroke="#5a69b3" strokeWidth={1.1} /><circle cx={-6} cy={-34} r={12.6} fill="none" stroke="#5a69b3" strokeWidth={1.1} />
    {many([[-15, -43], [3, -44], [4, -25, 0, 0.8], [-16, -27, 0, 0.8]], o(0, 0, 0.9, '#e9e3ff'))}
    {circlingFar(live, [-6, -34], <>{at(-18, -38, <>{o(0, 0, 3.2, '#ff9d5c')}{l('M-5 1.5Q0 2.5 5-1.5', '#ffe0a8', 1.5)}</>)}{o(5.2, -28.5, 2.5, '#8fdc78')}</>)}
    {circling(live, [-6, -34], <>{o(0.4, -39.2, 2.3, '#5fd0ee')}{o(-13, -29.7, 1.8, '#ff80ba')}</>)}
    {flickering(live, [-6, -34], many(Array.from({ length: 8 }, (_, i) => [-6, -34, i * 45] as const), p('M-1.5-4.5 0-7.3 1.5-4.5Z', '#ff9d33')))}{o(-6, -34, 4.8, '#ffd84d')}{o(-7.3, -35.3, 1.4, '#fff3c2')}
    {p('M-8-17.5h6.5l-1.8 5h-2.6Z', GOLD)}{at(-6, -53.5, p(STAR, GOLD), 0, 0.75)}
  </>,
});

const CABINS = ['#ff5c7c', '#ffc928', '#2fc5bf', '#ff9d33', '#7fd0ff', '#ff80ba', '#8fdc78', '#ffe99a', '#ff7a59', '#c79bf5'];
const WHEEL = [100, 76] as const;
const cabin = (c: string) => <>{l('M0-4V2', '#efe6ff', 2)}{p('M-8 3q0-6 8-6t8 6Z', '#ffffff')}{p('M-7.5 3h15v3.5q0 6.5-7.5 6.5T-7.5 6.5Z', c)}</>;
const tent = (c: string) => <>{p('M-20-22h40v24h-40Z', '#fff6ea')}{many([[-14, 0], [0, 0], [14, 0]], b(-3.4, -22, 6.8, 24, 0, c))}{p('M-25-20 0-46 25-20q-2.5 5-6.25 5T-12.5-17Q-15-15-18.75-15-22.5-15-25-20Z', c)}{p('M-25-20q2 5 6.25 5t6.25-5q2 5 6.25 5T0-20q2 5 6.25 5t6.25-5q2 5 6.25 5T25-20Z', '#fff6ea')}{l('M0-46v-7', '#efe6ff', 1.8)}{p('M0-54l9 3-9 3Z', GOLD)}</>;

export const WISH_SCENE: Item<SceneArt> = piece('funfair', 'Parcul cu roata mare', 'The big wheel park', { need: { gems: 1500 }, disc: '#6f5fc0',
  art: (live) => <>
    <rect x={-400} y={-400} width={1000} height={1000} fill="#5a4bab" />
    {p('M-400 96q100-14 200 0t200 0 200 0 200 0 200 0v300h-1000Z', '#7a64c9')}{p('M-400 128q100-12 200 0t200 0 200 0 200 0 200 0v300h-1000Z', '#a47ddb')}
    {many([[18, 24, 0, 1], [150, 6, 0, 0.6], [30, 62, 0, 0.6], [184, 88, 0, 0.6], [100, -30, 0, 0.9], [40, -50, 0, 0.7], [160, -70, 0, 0.8], [-40, 30, 0, 1], [-86, 74, 0, 0.7], [238, 26, 0, 0.9], [284, 70, 0, 0.7]], p(STAR, '#ffe9a0'))}
    {floating(live, [0, 0], at(177, 44, <>{o(0, 0, 14, '#ff5c7c')}{e(0, 0, 8, 14, '#ffd98a')}{e(0, 0, 3, 14, '#ff5c7c')}{l('M-6 12-3.5 20M6 12 3.5 20', '#efe6ff', 1.3)}{b(-4, 19, 8, 6, 2, '#b5793f')}</>))}
    {l('M100 76 70 168M100 76l30 92', '#d9cdf5', 6)}
    {wheeling(live, WHEEL, <>
      <circle cx={100} cy={76} r={62} fill="none" stroke="#efe6ff" strokeWidth={4.5} /><circle cx={100} cy={76} r={50} fill="none" stroke="#c7b5ef" strokeWidth={2.4} />
      {CABINS.map((c, i) => <g key={c} transform={`rotate(${i * 36} 100 76)`}>{l('M100 76V14', '#c7b5ef', 2.2)}{o(119.2, 17, 2.6, '#ffe99a')}</g>)}
      {CABINS.map((c, i) => { const [x, y] = [100 + 62 * Math.sin((i * Math.PI) / 5), 76 - 62 * Math.cos((i * Math.PI) / 5)].map((v) => +v.toFixed(2)) as [number, number]; return <g key={c}>{upright(live, [x, y], at(x, y, cabin(c)))}</g>; })}
    </>)}
    {o(100, 76, 9, GOLD)}{at(100, 76, p(STAR, '#fff3c2'), 0, 1.2)}
    {p('M-400 158q100-8 200 0t200 0 200 0 200 0 200 0v500h-1000Z', '#4f9e6a')}
    {at(16, 168, tent('#ff5c7c'), 0, 0.85)}{at(186, 168, tent('#2fc5bf'), 0, 0.85)}{at(-70, 170, tent('#ff9d33'), 0, 1.2)}{at(272, 170, tent('#ff80ba'), 0, 1.2)}
    {p('M-400 168q100-6 200 0t200 0 200 0 200 0 200 0v500h-1000Z', '#6fbf6a')}{e(100, 188, 74, 13, '#f3dca6')}
  </>,
});
