import { PAPER_D, STAR, at, b, both, e, l, many, o, p, piece, type Art, type Item, HEART, WHITE } from './draw';
import { flickering, floating, fluttering, swaying } from './live';

/*
 * What is worn on the back: `art` lies behind the body and the head, so what is to be seen of it stands beside them
 * (left of 34, right of 86); `front` (a clasp, the straps, a wheel's hand rim) lies over the clothes.
 */
export interface BackArt { art: Art; front?: Art }

const GOLD = '#ffc928';
const SHOULDERS = [60, 78] as const;
/** Two straps over the shoulders. */
const straps = (c: string, buckle?: string) => both(<>{l('M46.5 76q-4 9-2.5 20', c, 4.6)}{buckle && b(42, 85, 5.4, 4, 1.5, buckle)}</>);
/** Feathers or rays spread like a fan on the left, from the topmost (longest) to the lowest. */
const fan = (cs: readonly string[], from: number, to: number, long: number, short: number, w: number) => cs.map((c, i) => {
  const t = i / (cs.length - 1);
  const r = (long + (short - long) * t) / 2;
  return <ellipse key={i} cx={+(50 - r).toFixed(1)} cy={80} rx={+r.toFixed(1)} ry={w} fill={c} transform={`rotate(${Math.round(from + (to - from) * t)} 50 80)`} />;
});
/** A leaf 13 long, hanging from its stalk. */
const LEAF = 'M0-7Q6-1 4 4 2.5 7 0 8-2.5 7-4 4-6-1 0-7Z';
const RAINBOW = ['#ff5c6c', '#ff9d33', '#ffd23f', '#6ccb3c', '#2fabef', '#7d7ff0', '#c06be0'];
const RAINBOW_L = ['#ffa3ab', '#ffc98a', '#ffe99a', '#b5e896', '#99d9fb', '#bfc0fb', '#e2b4f2'];

/** The key of what reaches far to both sides. */
const WIDE = [-3, -1, 126] as const;

export const BACKS: readonly Item<BackArt>[] = [
  piece('cape', 'Pelerină', 'Cape', { tinted: true,
    art: ({ back, live }) => swaying(live, SHOULDERS, <>{p('M44 74h32c13 7 22 17 24 30q-5.5 4-11 .5-7 4-14.5.5-7 3.5-14.5 0-7.5 3.5-14.5 0-8 3.5-14.5-.5-5.5 3.5-11-.5C22 91 31 81 44 74Z', back.c)}{l('M37 84q-7 8-9 18M83 84q7 8 9 18', back.d, 2.6)}{l('M31 86q-4 5-6 11', back.l, 2.2)}</>),
    front: ({ back }) => <>{l('M46 77q14 8 28 0', back.d, 3.8)}{o(60, 81, 3.6, GOLD)}</>,
  }),
  piece('rucksack', 'Rucsac', 'Rucksack', { tinted: true,
    art: ({ back }) => <>{both(l('M44 66q-7-3-7 6', back.d, 3))}{b(31, 67, 58, 38, 13, back.c)}{b(31, 91, 58, 14, 7, back.d)}{both(b(27.5, 86, 9, 14, 4, back.d))}</>,
    front: ({ back }) => straps(back.d, back.l),
  }),
  piece('hiker', 'Rucsac de munte', 'Hiking rucksack', { box: WIDE, tinted: true,
    art: ({ back }) => <>{b(29, 66, 62, 39, 11, back.c)}{b(29, 88, 62, 17, 7, back.d)}{b(20, 59, 80, 12.5, 6.2, '#2fc5bf')}{both(<>{o(24.5, 65.2, 6.2, '#158d88')}{l('M24.5 65.2q2-1.8 0-3-3.5 0-3.5 3.2t3.5 3.5', '#a5ece8', 1.5)}{b(23, 84, 9, 15, 4, back.d)}</>)}{l('M95 78v6', '#8ea0b3', 2)}{b(91, 84, 9, 9, 2.5, '#c9d6e2')}{l('M100 86q3.5 2.5 0 5', '#c9d6e2', 1.8)}</>,
    front: ({ back }) => straps(back.d, GOLD),
  }),
  piece('butterfly', 'Aripi de fluture', 'Butterfly wings', { box: WIDE, tinted: true,
    art: ({ back, live }) => fluttering(live, SHOULDERS, both(<>{p('M54 82C38 82 18 82 12 92c-3.5 8 4 15 14 13 13-2 23-10 28-19Z', back.d)}{p('M54 84C46 60 24 40 8 44c-8 3-6 20 1 29 7 8 21 12 45 11Z', back.d)}{p('M50 80C42 62 24 47 12 49c-5 2.5-3.5 15 2 21.5 6 6.5 18 9.5 36 9.5Z', back.c)}{o(19, 59, 5, back.l)}{o(30, 67, 3.4, back.l)}{o(25, 95, 4.2, back.l)}</>)),
  }),
  piece('dragonfly', 'Aripi de libelulă', 'Dragonfly wings', { box: WIDE,
    art: ({ live }) => fluttering(live, SHOULDERS, both(<>{e(31, 90, 24, 6.5, '#7fd3e8', -16)}{e(27, 68, 28, 8, '#a5e4f3', 24)}{l('M46 77 9 60M46 84 14 97', '#e3f8fd', 1.7)}{o(8.5, 57.5, 2.6, '#2fabc9')}{o(13, 98, 2.2, '#2fabc9')}</>)),
  }),
  piece('feathers', 'Aripi cu pene', 'Feather wings', { box: WIDE,
    art: ({ live }) => fluttering(live, SHOULDERS, both(<>{fan(['#c3d2e0', '#cfdbe7', '#c3d2e0', '#cfdbe7', '#c3d2e0'], 52, -18, 50, 26, 6)}{fan(['#e9f0f7', '#f4f8fc', '#e9f0f7', '#f4f8fc'], 48, -10, 34, 20, 6)}</>)),
  }),
  piece('dragon', 'Aripi de dragon', 'Dragon wings', { box: WIDE, need: { gems: 300 }, tinted: true,
    art: ({ back, live }) => fluttering(live, SHOULDERS, both(<>{p('M54 82C46 62 30 46 10 38c1 7-1 12-6 16 6 2 9 7 8 14 5-2 10 1 11 7 5-3 10-1 12 5 6-2 12 0 19 5Z', back.c)}{l('M52 80C44 64 30 50 12 41M50 80C38 72 26 68 13 67M50 81Q36 77 24 75', back.d, 2.6)}{p('M10 38q-1-5-5-7-1 6 2 9Z', back.l)}</>)),
  }),
  piece('ladybird', 'Aripi de buburuză', 'Ladybird wings', { box: WIDE,
    art: ({ live }) => fluttering(live, SHOULDERS, both(<>{e(28, 92, 20, 8, '#c9e6f2', -22)}{p('M56 76C46 60 26 56 16 68c-8 11-4 25 8 28 12 2 24-6 32-14Z', '#d83440')}{p('M54 76C45 63 27 59 18.5 70c-6 9-3 20 7 22.5 11 1.5 21-5.5 28.5-12.5Z', '#ff5c5c')}{o(24, 74, 4, '#33262e')}{o(33, 84, 3.4, '#33262e')}{o(34, 69, 2.9, '#33262e')}</>)),
  }),
  piece('leaves', 'Pelerină de frunze', 'Cape of leaves', {
    art: ({ live }) => swaying(live, SHOULDERS, <>{both(<>{many([[27, 101, 34, 1.2], [38, 104, 14, 1.2], [51, 105, 4, 1.2]], p(LEAF, '#4d9a2a'))}{many([[30, 92, 40, 1.1], [41, 95, 18, 1.1], [53, 96, 6, 1.1]], p(LEAF, '#6cbf3f'))}{many([[35, 83, 46, 1], [45, 85, 22, 1]], p(LEAF, '#8fd05f'))}</>)}</>),
    front: () => <>{both(<>{at(47, 81, p(LEAF, '#6cbf3f'), 60, 0.62)}{at(54, 84, p(LEAF, '#8fd05f'), 76, 0.56)}</>)}{o(60, 82.5, 3, '#ff5c5c')}{o(63.5, 86, 2.4, '#ff5c5c')}</>,
  }),
  piece('bow', 'Fundă mare', 'Big bow', { box: [8, 34, 104], tinted: true,
    art: ({ back }) => both(<>{p('M56 86c-10 4-20 9-27 20l8-1 3 6c4-9 9-15 18-19Z', back.d)}{p('M58 84C46 68 24 60 15 68c-5 6-5 22 1 28 9 6 30-1 42-12Z', back.c)}{p('M54 83C44 74 28 70 23 75c-3 4-3 11 1 14 6 4 20 0 30-6Z', back.d)}{l('M20 72q3-4 8-4', back.l, 2.4)}</>),
  }),
  piece('guitar', 'Chitară', 'Guitar', { box: WIDE,
    art: () => <>{l('M36 90 98 34', '#7a4a24', 7)}{l('M37 89 97 35', '#b5763f', 2)}{at(101, 31, <>{b(-5.5, -8, 11, 15, 3, '#5a3a24')}{both(many([[-7, -5], [-7, 0], [-7, 5]], o(0, 0, 1.8, PAPER_D)), 0)}</>, 48)}{o(27, 96, 15, '#ff9d33')}{o(40, 84, 11.5, '#ff9d33')}{o(28, 94.5, 11, '#ffb85c')}{l('M20 98l7 7', '#7a4a24', 3)}</>,
    front: () => <>{l('M46.5 76Q58 92 80 99', '#5a3a24', 4)}{o(57, 86.5, 1.7, GOLD)}</>,
  }),
  piece('plane', 'Avion de carton', 'Cardboard aeroplane', { box: WIDE, tinted: true,
    art: ({ back }) => <>{p('M88 78l8-18q1-2 3-2h6q2 0 1.5 2L101 80Z', back.c)}{b(3, 77, 114, 15, 7, '#d9a663')}{b(3, 77, 114, 9, 4.5, '#ecc48a')}{both(<>{p('M14 77h9v15h-9Z', back.c)}{p('M14 86h9v6h-9Z', back.d)}{l('M27 81v7', '#c28d4e', 1.6)}</>)}</>,
    front: () => <>{straps('#c28d4e')}{l('M41 89q19 5 38 0', '#c28d4e', 3.6)}</>,
  }),
  piece('wheelchair', 'Scaun rulant', 'Wheelchair', { tinted: true,
    art: ({ back }) => <>{both(<>{l('M37 70l-7-3', '#59627a', 4.6)}{l('M37 70v33', '#8ea0b3', 3.6)}</>)}{b(35, 66, 50, 34, 9, back.c)}{b(35, 88, 50, 13, 6, back.d)}{both(<>{e(27, 89.5, 7.5, 19, '#3d455b')}{e(26, 89.5, 5, 15.5, PAPER_D)}{l('M26 76v27M22.5 83l7 13M29.5 83l-7 13', '#8ea0b3', 1.3)}{e(26, 89.5, 2.3, 4, back.c)}</>)}</>,
    front: ({ back }) => both(<>{l('M35 90.5h7', back.d, 4.6)}{l('M41 98v8', '#8ea0b3', 3)}{l('M37.5 107h13', '#59627a', 3.6)}{o(39.5, 107.5, 2.6, '#3d455b')}</>),
  }),
  piece('shell', 'Carapace de țestoasă', 'Turtle shell', { tinted: true, box: [10, 30, 100],
    art: ({ back }) => <>{e(60, 80, 46, 26, back.d)}{e(60, 77.5, 44, 26, back.c)}{both(<>{p('M40 57 53 55 55 73 41 79 31 69Z', back.d)}{p('M27.5 63.5 29 72 21.5 79 18 77Q19.5 69 27.5 63.5Z', back.d)}{p('M31.5 75 39 82 35 96Q24 93 19.5 83Z', back.d)}</>)}{l('M22 66q4-5 9-7.5', back.l, 2.4)}</>,
    front: ({ back }) => straps(back.d, back.l),
  }),
  piece('balloons', 'Buchet de baloane', 'Bunch of balloons', { box: WIDE,
    art: ({ live }) => floating(live, [0, 0], <>{l('M20 58Q30 76 46 84M10 30Q22 66 46 84M30 24Q33 60 46 84M100 58Q90 76 74 84M110 30Q98 66 74 84M90 24Q87 60 74 84', '#a6b3c0', 1.4)}{([[30, 13, '#ffc928', '#fff0b8'], [90, 13, '#a97be3', '#e4d0fb'], [10, 25, '#ff5c5c', '#ffc9c6'], [110, 25, '#2fabef', '#c5ecfb'], [18, 49, '#6ccb3c', '#d5f3bf'], [102, 49, '#ff80ba', '#ffd9ea']] as const).map(([x, y, c, light]) => <g key={c}>{p(`M${x} ${y + 10}l-3 5h6Z`, c)}{e(x, y, 10.5, 12.5, c)}{l(`M${x - 6} ${y - 3}q.5-4 4-5.5`, light, 2.2)}</g>)}</>),
    front: () => both(l('M46.5 76q-3 8-1 15', '#8d9bab', 3)),
  }),
  piece('jetpack', 'Rucsac cu reacție', 'Jetpack', { box: WIDE, need: { game: 'bolidul', stars: 6 },
    art: ({ live }) => both(<>{flickering(live, [26, 97], <>{p('M19.5 96q6.5 18 13 0Z', '#ff9d33')}{p('M22.5 96q3.5 10 7 0Z', '#ffe28a')}</>)}{b(16.5, 62, 19, 32, 9, PAPER_D)}{p('M16.5 74c0-9 4-16 9.5-19 5.5 3 9.5 10 9.5 19Z', '#ff5c5c')}{o(26, 81, 4, '#7fd0ff')}{b(19, 92, 14, 6, 2, '#59627a')}{p('M16.5 80l-6 8q-1 2 1 2l5-1Z', '#ff5c5c')}{l('M22 66q1-3.5 3-5', '#ffb3b3', 1.8)}</>),
    front: () => <>{straps('#59627a')}{b(52, 89, 16, 7, 3, '#59627a')}{o(56.5, 92.5, 1.7, '#ff5c5c')}{o(63.5, 92.5, 1.7, '#6ccb3c')}</>,
  }),
  piece('sun', 'Aripi din raze de soare', 'Sunbeam wings', { box: WIDE, need: { game: 'paznicii', stars: 6 },
    art: ({ live }) => fluttering(live, SHOULDERS, both(<>{fan(['#ff9d33', '#ffb63d', '#ff9d33', '#ffb63d', '#ff9d33', '#ffb63d'], 60, -24, 56, 30, 4.6)}{fan(['#ffd23f', '#ffe07a', '#ffd23f', '#ffe07a', '#ffd23f'], 53, -16, 44, 26, 4.2)}{fan(['#fff2c9', '#fff2c9', '#fff2c9'], 40, -6, 26, 18, 3)}{many([[17.5, 27.5, 0, 0.7], [4, 48, 0, 0.5], [2.5, 70, 0, 0.5]], p(STAR, '#ffe07a'))}</>)),
  }),
  piece('hero', 'Pelerina eroilor', 'Heroes’ cape', { box: WIDE, need: { game: 'eroii', stars: 9 },
    art: ({ live }) => swaying(live, SHOULDERS, <><g transform="matrix(-1 0 0 1 120 0)">{p('M46 74h30c14-1 26-6 35-15 6 14 5 32-4 44-5-3-10-2-13 2-4-2-8-2-11-1L60 90 44 96Z', '#b3203a')}{p('M46 74h30c13-1 24-5 33-13 5 12 4 27-3 37.5-5-2.5-10-2-14 1.5-4-2-7-2-10-1L60 88 44 94Z', '#f0394f')}{l('M88 80q6 8 4 18M99 74q5 8 3 20', '#b3203a', 2.2)}</g>{at(23, 86, p(STAR, GOLD), -10, 1.7)}</>),
    front: () => <>{l('M46 77q14 8 28 0', GOLD, 4.2)}{at(60, 82.5, <>{o(0, 0, 5.5, '#b3203a')}{p(STAR, '#ffe28a')}</>)}</>,
  }),
  piece('rainbow', 'Aripi-curcubeu', 'Rainbow wings', { box: WIDE, need: { stars: 350 },
    art: ({ live }) => fluttering(live, SHOULDERS, both(<>{fan(RAINBOW, 66, -30, 66, 34, 7)}{fan(RAINBOW_L, 60, -24, 46, 26, 5.6)}{fan(['#ffffff', '#fff3c2', '#ffffff', '#fff3c2'], 50, -14, 28, 20, 4.6)}{many([[23, 17, 0, 0.9], [6, 33, 10, 0.8], [-1, 54, 0, 0.7], [2, 75, 0, 0.6], [9, 93, 0, 0.5]], p(STAR, GOLD))}</>)),
    front: () => <>{l('M47 77q13 8 26 0', GOLD, 3.4)}{at(60, 82.5, p(STAR, GOLD), 0, 1.05)}</>,
  }),
  piece('stickers', 'Aripi din abțibilduri', 'Wings of stickers', { box: WIDE, need: { pages: 10 },
    art: ({ live }) => fluttering(live, SHOULDERS, both(<>{[[46, 92, 9, '#a97be3'], [31, 97, 9, '#ff8a2a'], [42, 77, 11, '#6ccb3c'], [25, 81, 11, '#ff5c7c'], [29, 60, 12, '#2fabef'], [10, 66, 11, '#ffc928'], [13, 45, 12, '#ff80ba']].map(([x, y, r, c]) => <g key={c}>{o(x as number, y as number, (r as number) + 2, WHITE)}{o(x as number, y as number, r as number, c as string)}</g>)}{at(13, 45, p(STAR, WHITE), -14, 1.4)}{at(29, 60, p(HEART, WHITE), -10, 1.25)}{at(10, 66, p(HEART, '#ff7a59'), -10, 1.1)}{at(25, 81, p(STAR, '#ffe28a'), 0, 1.2)}{at(31, 97, p(HEART, WHITE), 0, 0.85)}</>)),
  }),
];
