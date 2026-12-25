import type { ReactNode } from 'react';
import { e, l, many, o, p, piece, type Item } from './draw';

/*
 * The place behind, in a 200 x 200 picture that is cut to any box: the ground lies along its foot (from 160 down) and
 * what is worth seeing stands in the middle third, so a wide box and a tall one both keep it. `disc` is the ground of the face's round picture.
 */
export interface SceneArt { art: ReactNode; disc: string }

export const SCENES: readonly Item<SceneArt>[] = [
  piece('meadow', 'Poiana', 'The meadow', { disc: '#cdeef9', art: <><rect x={-400} y={-400} width={1000} height={1000} fill="#cdeef9" />{o(150, 45, 16, '#ffe07a')}{e(40, 175, 110, 45, '#a5dc7a')}{e(170, 178, 110, 42, '#8fd05f')}{p('M-400 168q100-10 300-4t700 0v500h-1000Z', '#79c24a')}{many([[30, 180], [70, 190], [140, 184], [175, 192]], <>{o(0, 0, 2.600, '#ffffff')}{o(0, 0, 1.100, '#ffd23f')}</>)}</> }),
  piece('night', 'Noapte cu stele', 'Starry night', { disc: '#3b4a86', art: <><rect x={-400} y={-400} width={1000} height={1000} fill="#2d3a6e" />{o(150, 45, 15, '#fff1b8')}{o(143, 41, 13, '#2d3a6e')}{many([[25, 30], [60, 55, 0, 0.700], [95, 22], [40, 90, 0, 0.600], [180, 85], [115, 70, 0, 0.600]], o(0, 0, 1.800, '#fff6d6'))}{p('M-400 165q200-12 500-2t500 0v500h-1000Z', '#3f5b7f')}{l('M20 172q10-6 20 0', '#57789d', 3)}</> }),
];
