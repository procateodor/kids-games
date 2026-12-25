import { INK, both, l, o, p, piece, type Art, type Item } from './draw';

/* Glasses and masks, about the eyes at 49 and 71 across, 57 down. */
export const GLASSES: readonly Item<{ art: Art }>[] = [
  piece('round', 'Ochelari rotunzi', 'Round glasses', { art: () => <>{both(<><circle cx={49} cy={57} r={8.200} fill="#dff3ff" fillOpacity={0.350} stroke="#3f63b8" strokeWidth={2.600} />{l('M40.800 56l-7-2', '#3f63b8', 2.600)}</>)}{l('M57 56q3-2.200 6 0', '#3f63b8', 2.600)}</> }),
  piece('sun', 'Ochelari de soare', 'Sunglasses', { art: () => <>{both(<>{p('M38 50.500h18.500q2 0 2 2c0 7-3.500 11.500-10 11.500-7 0-12-4-12.500-11.500q0-2 2-2Z', INK)}{l('M42 54.500l4 4', '#6f7690', 2)}</>)}{l('M56 52h8M36 52.500l-3.500-1', INK, 3)}</> }),
  piece('cherries', 'Ochelari-cireșe', 'Cherry glasses', { need: { game: 'livada', stars: 6 }, art: () => <>
    {both(<><circle cx={49} cy={57.500} r={8.600} fill="#ff8fa0" fillOpacity={0.400} stroke="#e8364f" strokeWidth={3.400} />{l('M49 49q2-9 11-13', '#4d9a2a', 2.200)}{l('M43 53.500q1.500-2.500 4-3', '#ffffff', 1.800)}</>)}
    {l('M57.500 57q2.500-1.800 5 0', '#e8364f', 2.600)}{p('M60 36.500c1-6 7-8 13-6-2 6-7.500 8-13 6Z', '#6ccb3c')}{o(60, 36.500, 1.600, '#4d9a2a')}
  </> }),
];
