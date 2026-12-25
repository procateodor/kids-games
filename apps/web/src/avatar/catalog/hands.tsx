import { e, l, o, p, piece, type Art, type Item } from './draw';

/*
 * What is held in the left hand, drawn about the hand at 0, 0 and standing upright. The arm turns it; `hang` is what
 * hangs from the hand and stays level however high the arm goes.
 */
export interface HandArt { art: Art; hang?: true }

export const HANDS: readonly Item<HandArt>[] = [
  piece('flower', 'Floare', 'Flower', { art: () => <>{l('M0 6V-20', '#4d9a2a', 2.600)}{p('M0-4q-8 0-9-7 8-1 9 7Z', '#6ccb3c')}{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={0} cy={-29.500} r={4.800} fill="#ff80ba" transform={`rotate(${a} 0 -23.500)`} />)}{o(0, -23.500, 3.800, '#ffd23f')}</> }),
  piece('balloon', 'Balon', 'Balloon', { art: () => <>{l('M0 3Q3-8-2-20', '#8d9bab', 1.500)}{p('M-2-18l-3 4h6Z', '#d43a3a')}{e(-2, -31, 10.500, 12.500, '#ff5c5c')}{l('M-8-34q1-4 4-5.500', '#ffd3d0', 2.400)}</> }),
  piece('bubbles', 'Baghetă cu bule', 'Bubble wand', { need: { game: 'bulele', stars: 6 }, art: () => <>{l('M0 5V-12', '#a97be3', 3)}<circle cx={0} cy={-18} r={6} fill="#d3f0ff" fillOpacity={0.700} stroke="#a97be3" strokeWidth={2.800} />{o(-8, -31, 4.500, '#bfe9ff')}{o(3, -36, 3.200, '#e3d6ff')}{o(-4, -42, 2.300, '#ffd9ec')}{l('M-10.200-32.500q.600-1.500 2-1.800', '#ffffff', 1.300)}</> }),
];
