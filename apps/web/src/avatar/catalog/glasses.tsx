import type { ReactNode } from 'react';
import { STAR, at, both, l, o, p, piece, type Art, type Item } from './draw';

/*
 * Glasses and masks, about the eyes at 49 and 71 across, 57 down. `lens` is the glass itself: it lies under the eyes, so
 * the eyes stay as dark and as clear behind any pair as without one; `art` is the frame, over them.
 */
export interface GlassesArt { art: Art; lens?: Art }

const outline = (d: string, c: string, w = 2.8) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinejoin="round" />;
/** A pane of tinted glass. */
const pane = (d: string, c: string, tint = 0.6) => <path d={d} fill={c} fillOpacity={tint} />;
/** Two rims in a frame `c`, a bridge between, and the arms that reach round the head. */
const frame = (rim: ReactNode, c: string, y = 56) => <>{both(<>{rim}{l(`M40.5 ${y}l-7.5-2.5`, c, 2.8)}</>)}{l(`M56.5 ${y}q3.5-2.4 7 0`, c, 2.8)}</>;
/** The same for a pair whose rims are one line `d` round one glass. */
const pair = (d: string, c: string, glass: string, y?: number, w?: number): GlassesArt => ({ lens: () => both(pane(d, glass)), art: () => frame(outline(d, c, w), c, y) });
/** A big soft star with a round window in it. */
const STAR_RIM = 'M0-13.5q1.3 0 2 1.7l2.6 5.5 6.2.8q3.3.5 1 3L7.6 1.8l1.1 6.2q.4 3.2-2.5 1.7L0 6.8l-6.2 2.9q-2.9 1.5-2.5-1.7l1.1-6.2-4.2-4.3q-2.3-2.5 1-3l6.2-.8 2.6-5.5q.7-1.7 2-1.7ZM5.9-.5A5.9 5.9 0 1 0-5.9-.5 5.9 5.9 0 0 0 5.9-.5Z';
const ROUND = 'M40.7 57a8.3 8.3 0 0 0 16.6 0a8.3 8.3 0 0 0-16.6 0Z';
const MASK = 'M45 47h30q7 0 7 7v5q0 8-8 8h-6q-3 0-4.5-2.5-3.5-4-7 0Q55 67 52 67h-6q-8 0-8-8v-5q0-7 7-7Z';
const SHADES = 'M39.5 50.5h17q1.5 0 1.5 1.5c0 7-3.5 12-9.5 12s-10-4.5-10.5-12q0-1.5 1.5-1.5Z';
const RALLY = 'M44 46h32q8 0 8 8v4q0 9-9 9h-5q-3 0-5-2.5-5-5-10 0Q53 67 50 67h-5q-9 0-9-9v-4q0-8 8-8Z';

export const GLASSES: readonly Item<GlassesArt>[] = [
  piece('round', 'Ochelari rotunzi', 'Round glasses', pair(ROUND, '#3f63b8', '#e4f4ff')),
  piece('square', 'Ochelari pătrați', 'Square glasses', pair('M43 49.5h12q2.5 0 2.5 2.5v8.5q0 4-4 4h-9q-4 0-4-4V52q0-2.5 2.5-2.5Z', '#e0482f', '#fff1ea', 54.5)),
  piece('cat', 'Ochelari-pisică', 'Cat-eye glasses', pair('M37 47.5c4 3 9 2.5 14 2.5 4.5 0 6.5 2.5 6 6.5-.7 5.5-4 8.3-8.5 8.3-5.5 0-9-3.5-9.3-9-.2-3.5-1-6-2.2-8.3Z', '#9152d1', '#f3e6ff', 55)),
  piece('sun', 'Ochelari de soare', 'Sunglasses', { art: () => <>{both(<>{pane(SHADES, '#4a3b66', 0.62)}{outline(SHADES, '#2b2733', 3)}{l('M42.5 54l3.5 3.5', '#cbb8ea', 1.9)}</>)}{l('M56 51.5h8M38 52l-5-1M82 52l5-1', '#2b2733', 3.2)}</> }),
  piece('heart', 'Ochelari-inimă', 'Heart glasses', pair('M49 66.5c-5-3.5-9.5-7-9.5-11.8 0-3.2 2.3-5.2 5-5.2 2 0 3.7 1 4.5 2.7.8-1.7 2.5-2.7 4.5-2.7 2.7 0 5 2 5 5.2 0 4.8-4.5 8.3-9.5 11.8Z', '#ff4b6e', '#ffdbe3', 54, 3)),
  piece('flower', 'Ochelari-floare', 'Flower glasses', {
    lens: () => both(<>{Array.from({ length: 8 }, (_, i) => <circle key={i} cx={49} cy={47} r={3.7} fill={i % 2 ? '#ffb02e' : '#ffcf4a'} transform={`rotate(${i * 45} 49 57)`} />)}{o(49, 57, 8.3, '#fff6dc')}</>),
    art: () => frame(outline(ROUND, '#ff8a2a', 3), '#ff8a2a'),
  }),
  piece('threeD', 'Ochelari 3D', '3D glasses', { need: { gems: 100 },
    lens: () => <>{pane('M40 52l.8 12h13l3-12Z', '#ff6474', 0.9)}{pane('M80 52l-.8 12h-13l-3-12Z', '#45b8f5', 0.9)}</>,
    art: () => <>{<path fillRule="evenodd" d="M34 48.5q26-3 52 0 1.7 0 1.5 2l-1 13q-.3 3-3 3H66q-2 0-3-2l-1.5-3q-1.5-2-3 0l-1.5 3q-1 2-3 2H36.5q-2.7 0-3-3l-1-13q-.2-2 1.5-2ZM40 52.5l.8 11h13l2.7-10.5ZM80 52.5l-16.5.5 2.7 10.5h13Z" fill="#e9f0f7" />}{l('M34 48.5q26-3 52 0M60.5 61.5', '#b9c8d8', 2)}{l('M36.5 66.5h16M67.5 66.5h16', '#b9c8d8', 1.6)}</>,
  }),
  piece('diver', 'Mască de scafandru', 'Diving mask', { box: [28, 14, 74], lens: () => pane(MASK, '#d5f6fb', 0.75), art: () => <>
    {l('M33 55l5 1M87 55l-5 1', '#2b3550', 5)}{l('M88 70q8-1 8-10V26', '#ff9d33', 5)}{l('M96 34V26', '#ffe28a', 5)}{outline(MASK, '#1f9fb5', 3.6)}{l('M42.5 53q.5-1.5 2.5-2', '#ffffff', 2.2)}
  </> }),
  piece('mask', 'Mască de erou', 'Hero’s mask', { art: () => <>
    <path fillRule="evenodd" d="M32 50c9-6 20-5 28-1 8-4 19-5 28 1 1 8-3 17-13 17.5-6 .3-10-3.5-15-3.5s-9 3.8-15 3.5C35 67 31 58 32 50ZM57.5 57.5c0-5-4-8-8.5-8s-8.5 3-8.5 7.5 4 7.5 8.5 7.5 8.5-2.5 8.5-7ZM79.5 57c0-4.5-4-7.5-8.5-7.5s-8.5 3-8.5 8 4 7 8.5 7 8.5-3 8.5-7.5Z" fill="#24b3a6" />
    {l('M35 51q8-4 16-3.5M69 47.5q8-.5 16 3.5', '#7fe3d6', 2)}
  </> }),
  piece('patch', 'Ochelari cu plasture', 'Glasses with a patch', { lens: () => pane(ROUND, '#e2f7f5'), art: () => <>{o(71, 57, 8.3, '#ff8fbb')}{at(71, 57.5, p(STAR, '#ffe28a'), 8, 1.2)}{frame(outline(ROUND, '#158d88'), '#158d88')}</> }),
  piece('monocle', 'Monoclu', 'Monocle', { box: [47, 41, 46], lens: () => o(71, 57, 8.6, '#eef8ff'), art: () => <>{l('M79 61c5 5 6 12 3 19', '#e39a1a', 1.5)}{o(82, 80, 1.5, '#e39a1a')}<circle cx={71} cy={57} r={8.6} fill="none" stroke="#f5b821" strokeWidth={3} /></> }),
  piece('disguise', 'Ochelari cu nas și mustață', 'Nose and moustache glasses', { need: { gems: 140 }, lens: () => both(pane(ROUND, '#ffffff')), art: () => <>{frame(outline(ROUND, '#2b2733', 3.2), '#2b2733')}{l('M44 46.5q5-3 9-.5M67 46q4-2.5 9 .5', '#2b2733', 3)}{p('M60 63.5c3.5-1.5 8-1 11 1 1.5 1 3 1 4.5.3-.5 3.2-3.5 4.7-7 4.2-3.5-.4-6-1.5-8.5-3-2.5 1.5-5 2.6-8.5 3-3.5.5-6.5-1-7-4.2 1.5.7 3 .7 4.5-.3 3-2 7.5-2.5 11-1Z', '#2b2733')}{p('M57 56h6l1.5 4.5q0 4.5-4.5 4.5t-4.5-4.5Z', '#f2a37e')}{both(o(58.5, 61, 0.8, '#d47f5b'))}</> }),
  piece('goggles', 'Ochelari de raliu', 'Rally goggles', { need: { game: 'dealuri', stars: 9 }, lens: () => pane(RALLY, '#ffe9a8', 0.85), art: () => <>
    {both(<>{l('M32.5 53.5q3 1 6 1.5', '#2b3550', 7)}{l('M33 53q3 1 6 1.5', '#ff7a2f', 2.4)}{o(37, 63.5, 1.5, '#2b3550')}</>)}
    {outline(RALLY, '#ff7a2f', 4.4)}{l('M41.5 53q.5-2 3-2.5', '#ffffff', 2)}{l('M52 45.5h16', '#ffc18f', 2.4)}
  </> }),
  piece('cherries', 'Ochelari-cireșe', 'Cherry glasses', { need: { game: 'livada', stars: 9 }, lens: () => both(o(49, 57.5, 8.6, '#ffd3d9')), art: () => <>
    {both(<>{l('M49 49q2-9 11-13', '#4d9a2a', 2.2)}<circle cx={49} cy={57.5} r={8.6} fill="none" stroke="#e8364f" strokeWidth={3.8} /></>)}
    {l('M57.5 57q2.5-1.8 5 0', '#e8364f', 2.8)}{p('M60 36.5c1-6 7-8 13-6-2 6-7.5 8-13 6Z', '#6ccb3c')}{l('M61 36q4-1 8-3.5', '#4d9a2a', 1.3)}{o(60, 36.5, 1.7, '#4d9a2a')}
  </> }),
  piece('stars', 'Ochelari-stea', 'Star glasses', { need: { stars: 45 }, lens: () => both(o(49, 57, 6.5, '#fff9e3')), art: () => <>
    {both(<>{at(49, 57.5, <>{at(0, 1.3, <path d={STAR_RIM} fillRule="evenodd" fill="#f08a1c" />)}<path d={STAR_RIM} fillRule="evenodd" fill="#ffc928" /></>)}{l('M38 53l-5-1.5', '#ffc928', 2.8)}</>)}{l('M57.5 55.5h5', '#ffc928', 3)}
  </> }),
];
