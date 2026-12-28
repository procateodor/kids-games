import type { ReactNode } from 'react';
import { INK, PAPER, PAPER_D, STAR, WHITE, at, b, both, e, flower, l, many, o, p, piece, type Art, type Item } from './draw';
import { spinning, swinging } from './live';

/*
 * Hats. The rim lies across the forehead, from 32 to 88 at y 43 or so, above the eyes. `back` is behind the head and
 * the hair. Ears stand behind a hat, their tips over it; a helmet covers them (`tuck`).
 */
export interface HatArt { art: Art; back?: Art; ears?: 'tuck'; /** The square of the face's round picture (left, top, side), for a hat too tall for the usual one. */ face?: readonly [number, number, number] }

/** A dome over the head, down to y `rim`. */
const dome = (rim: number, top = 24) => `M30 ${rim}C28 ${top + 6} 42 ${top} 60 ${top}s32 6 30 ${rim - top}Z`;
const GOLD = '#ffc928';
const GOLD_D = '#e39a1a';
const STRAW = '#f2cd72';
const STRAW_D = '#d5a744';
const RED = '#ff5c5c';
const RED_D = '#d63b46';
const DROP = 'M0-5C2.5-1.5 3.8 0 3.8 2a3.8 3.8 0 0 1-7.6 0C-3.8 0-2.5-1.5 0-5Z';
const LEAF = 'M-7 0Q0-6 7 0 0 6-7 0Z';
/** A ring round the head: the rim of a glass bowl. */
const ring = (r: number, inner: number, c: string): ReactNode => <circle cx={60} cy={53} r={(r + inner) / 2} fill="none" stroke={c} strokeWidth={r - inner} />;
const blossom = (x: number, y: number, c: string, size = 1, turn = 0) => at(x, y, flower(c), turn, size);

export const HATS: readonly Item<HatArt>[] = [
  piece('cap', 'Șapcă', 'Cap', { tinted: true,
    art: ({ hat }) => <>{p(dome(43), hat.c)}{p('M60 24c10 0 21 3 27 11l1 8H71C71 34 68 28 60 24Z', hat.d)}{o(60, 24, 2.6, hat.l)}{p('M29 42.5q31-7 62 0c3 1 3 6-1 6.5Q60 43 30 49c-4-.5-4-5.5-1-6.5Z', hat.l)}</>,
  }),
  piece('beanie', 'Căciulă cu ciucure', 'Bobble hat', { tinted: true,
    art: ({ hat }) => <>{o(60, 17.5, 7.5, hat.l)}{many([[54, 14], [60, 11], [66, 14], [67, 20], [53, 20]], o(0, 0, 2.6, hat.l))}{p(dome(42, 22), hat.c)}{l('M46 27l-3 9M60 25v11M74 27l3 9', hat.d, 2)}{b(28.5, 37, 63, 10.5, 5.2, hat.d)}{l('M38 40v4.5M46.5 40v4.5M55.5 40v4.5M64.5 40v4.5M73.5 40v4.5M82 40v4.5', hat.c, 2)}</>,
  }),
  piece('straw', 'Pălărie de paie', 'Straw hat', {
    art: () => <>{e(60, 41, 44, 7.5, STRAW_D)}{p('M37 40c0-15 7-23 23-23s23 8 23 23Z', STRAW)}{e(60, 39.5, 43, 6.5, STRAW)}{p('M37 38.5q0-3 .8-6 22.2 5 44.4 0 .8 3 .8 6-23 5-46 0Z', RED)}{l('M44 25l5 4M55 20.5l5 4M67 21l5 4M22 39l6 2.5M34 42.5l6 2M80 44.5l6-2M92 41.5l5-2.5', STRAW_D, 1.6)}</>,
  }),
  piece('beret', 'Beretă', 'Beret', { tinted: true,
    art: ({ hat }) => <>{l('M66 19l3-6', hat.d, 3.6)}{p('M27 36C24 24 42 15 64 17c18 1.5 33 9 32 18-.6 6-12 8-20 8H40c-6 0-12-2-13-7Z', hat.c)}{l('M40 25q9-4 19-3.5', hat.l, 2.8)}{p('M34 39q26 6 52 0 .5 3-.5 5.5-25.5 5-51 0-1-2.5-.5-5.5Z', hat.d)}</>,
  }),
  piece('wreath', 'Coroniță de flori', 'Flower crown', {
    art: () => <>{l('M31 45Q60 33 89 45', '#5fae34', 4)}{l('M38 38l-3-4M52 35l-1-5M68 35l1-5M82 38l3-4', '#83cb4e', 3)}{blossom(33, 44, '#ff80ba', 1.2)}{blossom(45, 38, '#ffffff', 1.3)}{blossom(60, 35.5, '#ff7a59', 1.6)}{blossom(75, 38, '#a97be3', 1.3)}{blossom(87, 44, '#ffffff', 1.2)}</>,
  }),
  piece('bow', 'Bentiță cu fundă', 'Hairband with a bow', { tinted: true,
    art: ({ hat }) => <>{l('M32.5 45Q35 29 60 29t27.5 16', hat.d, 5)}{at(74, 31, <>{p('M0 0C-5-9-15-10-16-4c-.5 5-1 8 1 11C-10 9-4 5 0 0ZM0 0c5-9 15-10 16-4 .5 5 1 8-1 11C10 9 4 5 0 0Z', hat.c)}{l('M-5-1.5l-6-1M5-1.5l6-1', hat.d, 2)}{o(0, 0, 4, hat.l)}</>, 14)}</>,
  }),
  piece('headphones', 'Căști de muzică', 'Headphones', { tinted: true,
    art: ({ hat }) => <>{l('M31 56C28 34 42 25.5 60 25.5S92 34 89 56', hat.d, 6)}{l('M44 28.5q15-5 32 0', hat.l, 2.2)}{both(<>{b(24.5, 47, 11, 20, 5.5, hat.d)}{b(22, 49, 9, 16, 4.5, hat.c)}{b(24.5, 53, 3, 8, 1.5, hat.l)}</>)}</>,
  }),
  piece('party', 'Coif de petrecere', 'Party hat', { tinted: true,
    art: ({ hat }) => <>{l('M33 47Q35 41 42 39M87 47q-2-6-9-8', hat.d, 1.8)}{p('M40 40 58.5 5q1.5-2 3 0L80 40q-20 6-40 0Z', hat.c)}{p('M44.5 31.5l4.5-8.5q12 5 24.5 5l3 5.5q-17 2.5-32-2ZM53.5 14.5l3.5-6.5q6 4 9.5 4.5l2 4q-8 1-15-2Z', hat.l)}{l('M41 40.5q19 5 38 0', hat.d, 4)}{many([[60, 4], [55, 6], [65, 6], [57.5, 0.5], [62.5, 0.5]], o(0, 0, 3.4, '#fff2c9'))}</>,
  }),
  piece('propeller', 'Șapcă cu elice', 'Propeller cap', { tinted: true,
    art: ({ hat, live }) => <>{l('M60 25V13', '#5b6b80', 2.6)}{spinning(live, [60, 12], <>{e(49, 12, 11, 3.2, RED)}{e(71, 12, 11, 3.2, '#2fabef')}</>)}{o(60, 12, 2.8, GOLD)}{p(dome(43), hat.c)}{p('M60 24c-7 4-10 11-10.5 19h21C70 35 67 28 60 24Z', hat.l)}{p('M60 24c10 0 21 3 27 11l1 8H79C79 34 71 27 60 24Z', hat.d)}{p('M29 42.5q31-7 62 0c3 1 3 6-1 6.5Q60 43 30 49c-4-.5-4-5.5-1-6.5Z', hat.d)}</>,
  }),
  piece('wizard', 'Pălărie de vrăjitor', 'Wizard’s hat', { tinted: true,
    art: ({ hat }) => <>{e(60, 41, 43, 7.5, hat.d)}{p('M38 39C44 24 48 10 63 5c8-2 16 1 18 6-4-1-8 0-10 3 3 8 7 17 11 25-14 6-30 6-44 0Z', hat.c)}{p('M38 39q1.5-3.5 2.8-7 19.2 6 38.2 0l3 7q-22 7-44 0Z', hat.l)}{at(57, 22, p(STAR, GOLD), -10, 1.1)}{many([[67, 27, 0, 0.5], [51, 30, 0, 0.4], [66, 13, 0, 0.45]], p(STAR, GOLD))}</>,
  }),
  piece('chef', 'Bonetă de bucătar', 'Chef’s hat', {
    art: () => <>{many([[41, 22], [79, 22]], o(0, 0, 12.5, '#d3dfea'))}{o(60, 16, 15, '#e9f0f7')}{p('M37 24q23-9 46 0l-3 17H40Z', '#e9f0f7')}{l('M49.5 27l1 8M60 25.5v9M70.5 27l-1 8', '#c3d2e0', 2.2)}{p('M38.5 36.5q21.5 4.5 43 0l-.6 8q-20.9 4-41.8 0Z', '#c3d2e0')}{l('M52 7.5q4-2.5 8-2.5', '#ffffff', 2.2)}</>,
  }),
  piece('pirate', 'Pălărie de pirat', 'Pirate hat', {
    art: () => <>{p('M20 43C22 22 40 12 60 12s38 10 40 31c-9 4-16 0-20 1-13 3-27 3-40 0-4-1-11 3-20-1Z', '#2c3350')}{p('M20 43c9 4 16 0 20 1 13 3 27 3 40 0 4-1 11 3 20-1l-.6-4.5c-8 2.5-14-1.5-20-.5-13 2.5-26 2.5-39 0-6-1-12 3-19.8.5Z', GOLD)}{at(60, 27, <>{l('M0-6.5V6M-5 2Q-4.5 6.5 0 6.5T5 2M-3-3.5h6', WHITE, 2.3)}{l('M0-8.5v.1', WHITE, 4)}</>)}</>,
  }),
  piece('cowboy', 'Pălărie de văcar', 'Cowboy hat', { box: [14, -17, 92],
    art: () => <>{p('M15 36c5-4 11 1 18 2h54c7-1 13-6 18-2 2 6-9 13-25 14-13 1-27 1-40 0C24 49 13 42 15 36Z', '#9a5f33')}{p('M37 41c-1-13 3-26 10-26 5 0 8 4 13 4s8-4 13-4c7 0 11 13 10 26-15 4-31 4-46 0Z', '#c28145')}{p('M37 41q-.2-4 .2-8 22.8 5.5 45.6 0 .4 4 .2 8-23 5.5-46 0Z', '#6e3f1f')}{at(60, 39.5, p(STAR, GOLD), 0, 0.75)}</>,
  }),
  piece('woolly', 'Căciulă ciobănească', 'Shepherd’s fleece hat', {
    art: () => <>{p('M30.5 44C30 30 37 13 50 7.5c10-4 21-.5 21 6 0 3-2 5-4 6 13 4 22.5 12 22.5 24.5Z', '#e8d5ae')}{p('M50 7.5c10-4 21-.5 21 6 0 3-2 5-4 6-5-1-13-5-17-12Z', '#f6ead0')}{many([[35, 41], [44.5, 44], [55, 45.3], [65.5, 45.3], [76, 44], [85, 41]], o(0, 0, 5.6, '#cfb482'))}{l('M42 33q2-3 5-2M52 24q2-3 5-1.5M59 35q2.5-3 5.5-1M73 32q2-2.5 5-.5M45 21q1-2 3-2M66 26q2-2 4-.5', '#cfb482', 2.2)}</>,
  }),
  piece('paper', 'Pălărie de ziar', 'Newspaper hat', {
    art: () => <>{p('M34 38 58.5 9q1.5-1.7 3 0L86 38Z', PAPER)}{p('M60 8.5q.8 0 1.5.500L86 38H60Z', PAPER_D)}{l('M50 27.5h8M46.5 32h11.5', '#a9b9c9', 1.8)}{l('M64 27.5h6M64 32h10', '#9aabbd', 1.8)}{p('M22 35.5q38 5.5 76 0l-7.5 11q-1 1.2-2.5 1-28-3.5-56 0-1.5.200-2.5-1Z', '#f8fbfd')}{l('M33 41.5q9 .8 17 1M56 42.7h9M71 42.4q8-.3 15-1', '#a9b9c9', 1.8)}</>,
  }),
  piece('mushroom', 'Pălărie de hrib', 'Mushroom hat', { need: { gems: 100 },
    art: () => <>{p('M22 40c0-17 16-28 38-28s38 11 38 28c0 5-5 6-10 6H32c-5 0-10-1-10-6Z', '#b5713a')}{p('M24 41c10-5 62-5 72 0 0 4-4 5.5-8 5.5H32c-4 0-8-1.5-8-5.5Z', '#f4e2bd')}{l('M34 26q6-7 15-8.5', '#d59a62', 3.6)}{l('M42 40.5v4M51 39.8v4.7M60 39.5v5M69 39.8v4.7M78 40.5v4', '#dcc08c', 1.6)}</>,
  }),
  piece('rain', 'Pălărie de ploaie', 'Rain hat', {
    art: () => <>{p('M22 45C30 40 32 35 34 29c3-9 14-13 26-13s23 4 26 13c2 6 4 11 12 16 2 2 0 5-3 4.5-22-6-48-6-70 0-3 .5-5-2.5-3-4.5Z', '#ffc928')}{p('M34 29c3-9 14-13 26-13 4 0 5 9 5 21-12-.5-22 .5-33 3 .8-3 1-7 2-11Z', '#ffdf6e')}{l('M32.5 40.5q27.5-6 55 0', '#e0a100', 2.4)}{at(24, 24, p(DROP, '#6cc4f5'), 0, 0.9)}{at(97, 27, p(DROP, '#6cc4f5'), 0, 1.2)}</>,
  }),
  piece('bike', 'Cască de bicicletă', 'Bike helmet', { box: [22, 7, 76], ears: 'tuck',
    art: () => <>{l('M34 46Q36 66 45 74M86 46q-2 20-11 28', '#2b3550', 2.4)}{p('M27 45C24 27 40 17 60 17s36 10 33 28q-33 6-66 0Z', '#21c1b4')}{p('M27 45q-.4-3-.2-5.5 33.2 6 66.4 0 .2 2.5-.2 5.5-33 6-66 0Z', '#12897f')}{both(p('M42 37c-1-6 1-11 5-14l5-1.5q-4 7-3.5 16.5Z', '#0f6f67'))}{p('M56.5 37.5q-1-9 1.5-17.5h4q2.5 8.5 1.5 17.5Z', '#0f6f67')}{l('M33 33q2-6 6-9', '#8cece2', 2.6)}</>,
  }),
  piece('fire', 'Cască de pompier', 'Firefighter’s helmet', { ears: 'tuck',
    art: () => <>{p('M23 45c5-1 7-5 8-10 3-13 14-19 29-19s26 6 29 19c1 5 3 9 8 10 2 5-3 6-8 5-19-4-39-4-58 0-5 1-10 0-8-5Z', RED_D)}{p('M31 40c0-15 12-24 29-24s29 9 29 24c-19-4-39-4-58 0Z', RED)}{p('M56.5 14h7l1 23h-9Z', '#ffd84d')}{p('M52 27h16v8q0 5-8 8-8-3-8-8Z', '#ffd84d')}{p('M60 30c4 3 4 5 3 7.5q-3 2-6 0C56 35 58 34 60 30Z', RED)}</>,
  }),
  piece('nest', 'Cuib cu pui', 'Nest with a chick', { need: { gems: 200 },
    art: () => <>{o(61, 21, 9.5, '#ffd84d')}{o(58, 19.5, 1.3, INK)}{o(65, 19.5, 1.3, INK)}{p('M59.5 21.5h4l-2 3Z', '#ff8a2a')}{l('M61 12q-1-3 2-4', '#ffd84d', 2.4)}{o(47, 26, 5, '#bfe6f5')}{o(76, 26, 5, '#bfe6f5')}{p('M35 28q25 8 50 0 1 13-7 17-18 4-36 0-8-4-7-17Z', '#a4703f')}{l('M33 31l15 3M44 28l16 6M58 33l15-4M72 34l15-5M38 38l17 1M52 42l16-3M66 40l16-2M31 26l7 4M89 25l-6 5M44 45l-7-3', '#c9935a', 2.2)}{l('M40 34l12 2M62 37l14-1', '#7d5228', 2)}</>,
  }),
  piece('astronaut', 'Cască de astronaut', 'Astronaut’s helmet', { box: [12, 3, 96], ears: 'tuck', need: { game: 'racheta', stars: 9 },
    back: () => <>{o(60, 53, 37, PAPER_D)}{o(60, 53, 32, '#cfeafc')}</>,
    art: () => <>{ring(37, 31.5, PAPER)}{l('M37 75q23 14 46 0', '#ff9d33', 4.5)}{both(<>{b(18, 45, 9, 18, 4.5, '#ff9d33')}{b(20, 49, 4, 10, 2, '#ffd0a0')}</>)}{l('M88 25l5-9', PAPER_D, 2.6)}{o(94, 13.5, 3.6, RED)}{l('M35.5 41q4-9 12-13', WHITE, 3.6)}{l('M32.5 50v.1', WHITE, 3.6)}</>,
  }),
  piece('builder', 'Cască de constructor', 'Builder’s helmet', { ears: 'tuck', need: { game: 'zidul', stars: 6 },
    art: () => <>{p('M30 42C28 24 42 15 60 15s32 9 30 27Z', '#ffb91f')}{p('M53 14.5q0-3 3-3h8q3 0 3 3L68 42H52Z', '#ffd566')}{both(p('M42 42q-1-13 4-20.5l3-1.5q-3 9-2 22Z', '#e29200'))}{p('M25 42.5q35-7.5 70 0c3 1.5 2.5 6.5-1 6.5-22-4.5-46-4.5-68 0-3.5 0-4-5-1-6.5Z', '#ffd566')}{at(60, 29, <>{b(-9, -5, 18, 9, 1.5, '#d9633f')}{l('M-9-.5H9M-3-5v4.5M4-5v4.5M0-.5V4', '#ffd9c4', 1.3)}</>)}</>,
  }),
  piece('fruit', 'Pălărie cu fructe', 'Fruit hat', { need: { game: 'culesul', stars: 9 },
    art: () => <>{o(43, 25, 8.5, '#ff9a2e')}{o(59, 19, 9.5, '#f0484f')}{l('M59 11q0-4 3-6', '#7d5228', 2.2)}{p('M61 8q5-5 10-2-4 5-10 2Z', '#6cbf3f')}{p('M69 26c-1-9 4-15 9-14 1 3 3 4 5 7 3 5 1 11-4 12-5 .5-9-1-10-5Z', '#b9d94a')}{many([[86, 31, 0, 1], [80, 33, 0, 1], [83, 26, 0, 1], [90, 26, 0, 1]], o(0, 0, 4.2, '#8e5bd0'))}{p('M27 27C33 21 41 26 48 34l-6 5C37 34 31 32 27 27Z', '#ffdc4a')}{e(60, 40.5, 44, 7.5, STRAW_D)}{e(60, 38.5, 43.5, 6.5, STRAW)}{p('M28 37q32 7 64 0l-2 4q-30 6-60 0Z', '#5fae34')}{o(41, 27, 1.3, '#ffc583')}{l('M53 17q1-4 4-5', '#ff9296', 2.2)}{at(50, 34, p(LEAF, '#83cb4e'), -20)}{at(70, 35, p(LEAF, '#83cb4e'), 30)}</>,
  }),
  piece('tower', 'Turn de pălării', 'Tower of hats', { need: { game: 'turnul', stars: 9 },
    art: () => <>{at(62, 11, <>{p('M-9 4C-8-4-4-8 1-13c1 6 6 9 8 17Z', '#a97be3')}{e(0, 4.5, 14, 3.2, '#7a4fc0')}{at(0, -2, p(STAR, GOLD), 0, 0.55)}</>, 8)}{at(58, 24, <>{p('M-13 5V-6q0-3 3-3h20q3 0 3 3V5Z', '#2fc5bf')}{p('M-13 0h26v5h-26Z', '#fff2c9')}{e(0, 5, 21, 3.6, '#158d88')}</>, -6)}{p('M34 42c0-9 9-13 26-13s26 4 26 13Z', '#ff7a59')}{p('M34 42q0-3 1-5.5 25 6 50 0 1 2.5 1 5.5Z', '#ffd84d')}{e(60, 42.5, 42, 6, '#d9502f')}</>,
  }),
  piece('graduate', 'Tocă cu ciucure', 'Graduation cap', { need: { game: 'istetii', stars: 6 },
    art: ({ live }) => <>{p('M35 28h50v13q-25 8-50 0Z', '#33467f')}{p('M60 12 104 26 60 40 16 26Z', '#4a63ad')}{p('M60 12 104 26 60 30 16 26Z', '#5d79c9')}{o(60, 25.5, 2.6, GOLD)}{l('M60 25.5q20 .5 31 6.5', GOLD, 2.4)}{swinging(live, [91, 32], <>{l('M91 32v10', GOLD, 2.4)}{p('M88.5 40h5l1.5 9h-8Z', GOLD_D)}{o(91, 40, 3, GOLD)}</>)}</>,
  }),
  piece('crown', 'Coroană', 'Crown', { need: { stars: 175 },
    art: () => <>{p('M34 41 28.5 19q0-2.5 2.5-1.5L45 27.5 58 11q2-2 4 0l13 16.5 14-10q2.5-1 2.5 1.5L86 41q-26 6-52 0Z', GOLD)}{p('M34 41l-1.6-6.5q27.6 7 55.2 0L86 41q-26 6-52 0Z', GOLD_D)}{o(60, 26.5, 3.6, '#ff4b6e')}{both(<>{o(46, 33, 2.5, '#2fabef')}{o(29.5, 17, 3, '#ffe28a')}</>)}{o(60, 9.5, 3.4, '#ffe28a')}{l('M39 30l-2.5-5', '#ffe28a', 2)}</>,
  }),
];
