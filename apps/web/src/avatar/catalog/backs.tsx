import type { ReactNode } from 'react';
import { Rigged, type PartPose } from '@poiana/ui';
import { b, both, l, o, p, piece, type Art, type Item } from './draw';

/* What is worn on the back: `art` lies behind the body, `front` (a clasp, the straps) over the clothes. */
export interface BackArt { art: Art; front?: Art }

const SWAY: PartPose = { loop: { rotate: [0, 1.800, 0, -1.500, 0], scaleX: [1, 1.030, 1, 0.980, 1] }, duration: 4.800 };
/** Sways slowly from the shoulders. */
const swaying = (live: boolean, node: ReactNode) => <Rigged at={[60, 78]} p={SWAY} animated={live}>{node}</Rigged>;

export const BACKS: readonly Item<BackArt>[] = [
  piece('cape', 'Pelerină', 'Cape', { tinted: true,
    art: ({ back, live }) => swaying(live, <>{p('M44 74h32c10 8 17 20 19 31q-5 3-10-1-6 4-12.500 0-6 4-12.500 0-6 4-12.500 0-6.500 4-12.500 0-5 4-10 1c2-11 9-23 19-31Z', back.c)}{p('M44 74c-6 8-9 20-9 30M76 74c6 8 9 20 9 30', back.d)}{l('M41 86q-4 8-5 17M79 86q4 8 5 17', back.d, 2.400)}</>),
    front: ({ back }) => <>{l('M47 77q13 7 26 0', back.d, 3.600)}{o(60, 80.500, 3.400, '#ffd23f')}</>,
  }),
  piece('rucksack', 'Rucsac', 'Rucksack', { tinted: true,
    art: ({ back }) => <>{both(l('M44 66q-7-3-7 6', back.d, 3))}{b(33, 68, 54, 37, 12, back.c)}{b(33, 92, 54, 13, 6, back.d)}</>,
    front: ({ back }) => both(<>{l('M46.500 76q-4 9-2.500 20', back.d, 4.600)}{b(42.200, 85, 5, 4, 1.500, back.l)}</>),
  }),
  piece('jetpack', 'Rucsac cu reacție', 'Jetpack', { need: { game: 'bolidul', stars: 6 },
    art: () => both(<>{p('M27.500 99q4.500 12 9 0Z', '#ff9d33')}{p('M29.800 99q2.200 7 4.400 0Z', '#ffe28a')}{b(24, 68, 16, 28, 8, '#c9d6e2')}{p('M24 77c0-7 3-13 8-15 5 2 8 8 8 15Z', '#ff5c5c')}{b(26.500, 94, 11, 6, 2, '#59627a')}</>),
    front: () => both(l('M46.500 76q-4 9-2.500 20', '#59627a', 4.600)),
  }),
];
