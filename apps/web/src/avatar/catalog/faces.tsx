import type { ReactNode } from 'react';
import { Pupils, type Expression, type Mouth, type Pt } from '@poiana/ui';
import { HEART, INK, PAPER, PUZZLE, STAR, WHITE, at, b, both, e, flower, l, many, o, p, piece, type Art, type Dress, type Item, stuck } from './draw';

/*
 * Eyes and mouths. Each knows the rig's own expressions, so a character blinks, winks, beams and sleeps with any of
 * them: an eye is open (or `big`, `wide`), a happy arc, or shut.
 */

export type EyeState = 'open' | 'big' | 'wide' | 'sad' | 'arc' | 'shut';
export const MOUTH_AT: Pt = [60, 68];
export const EYE_AT: readonly [Pt, Pt] = [[49, 57], [71, 57]];
const STATES: Record<Expression, readonly [EyeState, EyeState]> = {
  happy: ['open', 'open'], excited: ['big', 'big'], wink: ['open', 'arc'], surprised: ['wide', 'wide'], sad: ['sad', 'sad'], sleepy: ['shut', 'shut'],
};
const inkOf = (body: string, bare?: true) => (bare && isDark(body) ? '#ffeadc' : INK);
/** A colour on which the near-black of the eyes is hard to see. */
const isDark = (hex: string) => [1, 3, 5].reduce((sum, i, k) => sum + (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 * [0.21, 0.72, 0.07][k]!, 0) < 0.14;
/** How much an open eye grows with what the face says. */
const GROW: Record<EyeState, number> = { open: 1, big: 1.2, wide: 1.15, sad: 0.95, arc: 1, shut: 1 };

export interface EyeArt {
  /** The part that looks about (a pupil), drawn at 0, 0 for the right eye; the left one is its mirror. */
  dot?: ReactNode;
  /** What stays still behind it (the white of the eye). */
  white?: ReactNode;
  /** Half the width and height of the white that a dot without one gets on a dark face, where it would be lost. */
  rim?: Pt;
  /** Over it: a lid. */
  lid?: Art;
  /** Always there, open or shut: lashes, a brow. */
  lash?: Art;
}

/** The lines of a face: near-black, or light where a dark face has no paler muzzle under them (`inkOf`). */
const line = (d: string) => l(d, 'currentColor', 2.3);
const HAPPY = line('M-4.3 1.3Q0-4.5 4.3 1.3');
const SHUT = line('M-4.3-.5Q0 3.8 4.3-.5');
const iris = (c: string): EyeArt => ({ white: e(0, 0, 6.4, 6.9, WHITE), dot: <>{o(0, 0.3, 4.2, c)}{o(0, 0.3, 2.2, INK)}</> });
const DOT = e(0, 0, 3.2, 4, INK);

export const EYES: readonly Item<EyeArt>[] = [
  piece('dots', 'Punctișoare', 'Dots', { dot: DOT, rim: [4.9, 5.8] }),
  piece('tiny', 'Mărgeluțe', 'Beads', { dot: o(0, 0, 2.3, INK), rim: [4, 4.2] }),
  piece('big', 'Mari', 'Big', { dot: e(0, 0, 4.5, 5.5, INK), rim: [6.2, 7.2] }),
  piece('lashes', 'Cu gene', 'Lashes', { dot: DOT, rim: [4.9, 5.8], lash: () => l('M2.2-3.2 5.2-5.5M3.4-1l3.7-1.3', INK, 1.7) }),
  piece('almond', 'Migdalați', 'Almond', { rim: [6.2, 5.2], dot: p('M-4.5.8C-3.8-2.8.5-4.6 5.6-3.3 5 1.3 2.5 3.7-.5 3.7-2.7 3.7-4.1 2.5-4.5.8Z', INK) }),
  piece('brows', 'Cu sprâncene', 'Eyebrows', { dot: DOT, rim: [4.9, 5.8], lash: ({ hair }) => l('M-3.8-8.2Q0-11 4.2-8.4', hair.d, 2.6) }),
  piece('brave', 'Curajoși', 'Brave', { dot: DOT, rim: [4.9, 5.8], lash: ({ hair }) => l('M-3.9-6.6 4.3-9.3', hair.d, 2.6) }),
  piece('round', 'Rotunzi', 'Round', { white: o(0, 0, 6.8, WHITE), dot: o(0, 0, 3.7, INK) }),
  piece('brown', 'Căprui', 'Brown', iris('#a4683a')),
  piece('blue', 'Albaștri', 'Blue', iris('#2fabef')),
  piece('green', 'Verzi', 'Green', iris('#4fb03c')),
  piece('dreamy', 'Visători', 'Dreamy', { white: o(0, 0, 6.8, WHITE), dot: o(0, 1.4, 3.7, INK), lid: ({ body }) => p('M-7.2-1.3a7.3 7.3 0 0 1 14.4 0Q0-3.6-7.2-1.3Z', body.d) }),
  piece('happy', 'Veseli', 'Joyful', { white: HAPPY }),
  piece('sparkle', 'Sclipitori', 'Sparkling', { rim: [6.2, 7.2], dot: <>{e(0, 0, 4.7, 5.7, INK)}{p('M1.3-4.3Q1.7-1.9 4-1.5 1.7-1.1 1.3 1.3.9-1.1-1.4-1.5.9-1.9 1.3-4.3Z', WHITE)}{o(-1.7, 2.6, 1, WHITE)}</> }),
  piece('cat', 'De pisică', 'Cat eyes', { white: e(0, 0, 5.8, 6.4, '#ffd84d'), dot: e(0, 0, 1.7, 5, INK) }),
  piece('buttons', 'Nasturi', 'Buttons', { need: { gems: 100 }, white: <>{o(0, 0.7, 5.6, '#2d4785')}{o(0, 0, 5.6, '#4464ad')}{many([[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]], o(0, 0, 0.95, '#d5dff6'))}</> }),
  piece('lights', 'Beculețe', 'Lights', { white: b(-5, -6, 10, 12, 3.6, '#21476b'), dot: b(-2.7, -3.7, 5.4, 7.4, 2, '#7be0ff') }),
  piece('stars', 'Steluțe', 'Stars', { white: <>{at(0, 0.9, p(STAR, '#d98a00'), 0, 1.5)}{at(0, 0, p(STAR, '#ffc928'), 0, 1.5)}</>, dot: o(0, 0.4, 2.1, INK) }),
  piece('hearts', 'Inimioare', 'Hearts', { need: { stars: 20 }, white: at(0, 0.3, p(HEART, '#ff4b6e'), 0, 1.3) }),
];

export function EyesOf({ art, dress, expression, look, bare, places = EYE_AT }: { bare?: true; art: EyeArt; dress: Dress; expression: Expression; look: Pt; places?: readonly [Pt, Pt] }) {
  const states = STATES[expression];
  return (
    <g data-piece="eyes" color={inkOf(dress.body.c, bare)}>
      {places.map(([x, y], i) => {
        const s = states[i]!;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${i ? 1 : -1} 1)`}>
            {s === 'arc' ? HAPPY : s === 'shut' ? SHUT : (
              <g transform={`scale(${GROW[s]})`}>
                {art.white ?? (art.rim && isDark(dress.body.c) && e(0, 0, ...art.rim, PAPER))}
                <Pupils look={[i ? look[0] : -look[0], look[1]]} glance={dress.live}>{art.dot}</Pupils>
                {art.lid?.(dress)}
              </g>
            )}
            {art.lash?.(dress)}
            {s === 'sad' && l('M-4.4-9.3 3.4-6.9', INK, 2)}
            {s === 'wide' && l('M-3.6-9.5Q0-12.5 3.6-9.5', INK, 2)}
          </g>
        );
      })}
    </g>
  );
}

export type MouthState = 'smile' | 'grin' | 'o' | 'frown' | 'snore' | 'hmm' | 'open';
const MOUTH_STATES: Record<Expression, MouthState> = { happy: 'smile', excited: 'grin', wink: 'smile', surprised: 'o', sad: 'frown', sleepy: 'snore' };
export const mouthState = (expression: Expression, mouth?: Mouth): MouthState => (
  expression === 'sleepy' ? 'snore' : mouth === 'talk' ? 'open' : mouth === 'hmm' ? 'hmm' : MOUTH_STATES[expression]
);

export interface MouthArt {
  /** The mouth at rest and when it beams, about 0, 0; the rest (asleep, pondering, surprised) every mouth shares. */
  smile: ReactNode;
  grin?: ReactNode;
  /** Always there, whatever the mouth does: behind it (a beard) or over it (a blade of grass). */
  under?: Art;
  over?: Art;
}

const LAUGH = 'M-5.6-1.6h11.2q1 0 .9 1.1C5.9 4.5 3.2 6.6 0 6.6S-5.9 4.5-6.5-.5q-.1-1.1.9-1.1Z';
const GRIN = p(LAUGH, INK);
const TOOTH = 'M-4.5-1.6h9v2q0 .9-.9.9h-7.2q-.9 0-.9-.9Z';
const smile = line('M-4 0Q0 4.8 4 0');
const teeth = (node: ReactNode) => ({ smile: <g transform="scale(.9)">{GRIN}{node}</g>, grin: <g transform="scale(1.15)">{GRIN}{node}</g> });
const SHARED: Record<Exclude<MouthState, 'smile' | 'grin'>, ReactNode> = {
  o: e(0, 1, 2, 2.7, 'currentColor'), frown: line('M-3 2.2Q0-1.2 3 2.2'), snore: e(0, 1, 1.5, 1.2, 'currentColor'), hmm: line('M-2.8 1.4Q0-.3 3.2-1.2'), open: e(0, 1.2, 3, 2.8, 'currentColor'),
};

export const MOUTHS: readonly Item<MouthArt>[] = [
  piece('smile', 'Zâmbet', 'Smile', { smile }),
  piece('wide', 'Zâmbet larg', 'Wide smile', { smile: line('M-6.8-1Q0 7 6.8-1') }),
  piece('shy', 'Timid', 'Shy', { smile: line('M-2.2.3Q0 2.7 2.2.3') }),
  piece('smirk', 'Zâmbet ștrengar', 'Cheeky smile', { smile: line('M-3.8 1Q1 3.6 4.6-1.6') }),
  piece('laugh', 'Râs', 'Laugh', { smile: <>{GRIN}{e(0, 4.6, 3, 1.7, '#ff7d93')}</>, grin: <g transform="scale(1.2)">{GRIN}{e(0, 4.6, 3, 1.7, '#ff7d93')}</g> }),
  piece('teeth', 'Cu dințișori', 'Toothy', teeth(p(TOOTH, WHITE))),
  piece('gap', 'Fără un dinte', 'Missing tooth', teeth(p('M-4.5-1.6h3.3v3h-2.3q-1 0-1-1ZM1.6-1.6h2.9v2q0 1-1 1H1.6Z', WHITE))),
  piece('braces', 'Aparat dentar', 'Braces', teeth(<>{p(TOOTH, WHITE)}{l('M-3.9-.2h7.8', '#2fabef', 0.9)}{many([[-2.9, -0.2], [0, -0.2], [2.9, -0.2]], b(-0.9, -0.9, 1.8, 1.8, 0.5, '#2fabef'))}</>)),
  piece('fang', 'Cu un colțișor', 'Little fang', teeth(p('M1-1.6h3.7l-1.7 3.8Z', WHITE))),
  piece('tongue', 'Cu limba scoasă', 'Tongue out', { smile: <>{p('M-.6 1.5H4.2v3.3q0 2.3-2.4 2.3T-.6 4.8Z', '#ff7d93')}{smile}</> }),
  piece('cat', 'Botic', 'Muzzle', { smile: line('M-5.2-.2q2.6 4 5.2 0 2.6 4 5.2 0') }),
  piece('gum', 'Gumă de mestecat', 'Bubble gum', { need: { gems: 60 }, smile: <>{o(0, 2.7, 6, '#ff8fc4')}{l('M-3 .8q.7-1.9 2.5-2.3', '#ffd3e8', 1.6)}</> }),
  piece('grass', 'Fir de iarbă', 'Blade of grass', { smile, under: () => l('M3 1.5Q10 2.5 16-3.5M11 .8q.5-3 3-4.5', '#5fae34', 1.9) }),
  piece('moustache', 'Mustață', 'Moustache', { smile: line('M-3 2.2Q0 5.2 3 2.2'), grin: <g transform="translate(0 2)">{GRIN}</g>, over: ({ hair }) => p('M0-2.3c2-2.7 5.5-2.5 7.6-.3 1.2 1.2 2.6 1.3 4.1.4-.7 3.6-3.3 5-6.5 4.5C2.9 2 1.2 1 0-.2-1.2 1-2.9 2-5.2 2.3c-3.2.5-5.8-.9-6.5-4.5 1.5.9 2.9.8 4.1-.4 2.1-2.2 5.6-2.4 7.6.3Z', hair.c) }),
  piece('beard', 'Barbă', 'Beard', { box: [29, 42, 62], smile, under: ({ hair }) => <>{p('M-28.2-7c0 9 2 15 7 19.5q-1 5 3.5 5.5 1 4.5 6 4 2 4.5 6.7 3.5L0 29l5-3.5q4.7 1 6.7-3.5 5 .5 6-4 4.5-.5 3.5-5.5c5-4.5 7-10.5 7-19.5-5 5-10 5.5-16 3-5-2-7.2-.5-12.2-.5s-7.2-1.5-12.2.5c-6 2.5-11 2-16-3Z', hair.c)}{l('M-13 10q2 5 6 7M13 10q-2 5-6 7M0 13v7', hair.d, 1.8)}{e(0, 1.8, 7.5, 4.6, hair.d)}</> }),
  piece('speaker', 'Difuzor', 'Speaker', { smile: <>{b(-7, -2.5, 14, 8, 2.8, '#2a3b57')}{l('M-3.8-.2v3.4M0-.2v3.4M3.8-.2v3.4', '#8fd6ff', 1.5)}</>, grin: <>{b(-8.5, -3, 17, 10, 3.4, '#2a3b57')}{l('M-5.4 0v4M-1.8-1v6M1.8-1v6M5.4 0v4', '#7be0ff', 1.6)}</> }),
  piece('breadstick', 'Grisină ronțăită', 'Crunchy breadstick', { need: { game: 'trosc', stars: 9 }, smile, over: () => <>{l('M4 2.5 19-6', '#c98a3c', 5)}{l('M4 1.9 19-6.6', '#eab566', 3.4)}{l('M8.5-2l1.3 2M12.5-4.3l1.3 2', '#c98a3c', 1.3)}{many([[7, 7.5], [11, 5.5, 0, 0.7], [3.5, 9.5, 0, 0.7], [21.5, -10, 0, 0.8], [23, -5, 0, 0.7]], o(0, 0, 1.1, '#eab566'))}</> }),
];

export function MouthOf({ art, dress, expression, mouth, bare, place: [x, y] = MOUTH_AT }: { bare?: true; art: MouthArt; dress: Dress; expression: Expression; mouth?: Mouth; place?: Pt }) {
  const s = mouthState(expression, mouth);
  return (
    <g data-piece="mouth" color={inkOf(dress.body.c, bare)}>
      {at(x, y, <>{art.under?.(dress)}{s === 'smile' ? art.smile : s === 'grin' ? (art.grin ?? p(LAUGH, 'currentColor')) : SHARED[s]}{art.over?.(dress)}</>)}
    </g>
  );
}

/** Freckles, stripes, face paint: on the head, under the eyes; `body` is what shows of it on the body, under the clothes. */
export interface MarkArt { art: Art; body?: Art }

export const MARKS: readonly Item<MarkArt>[] = [
  piece('freckles', 'Pistrui', 'Freckles', { art: ({ body }) => both(<>{o(39.5, 63.5, 1.3, body.d)}{o(44, 65.5, 1.3, body.d)}{o(40.5, 68.5, 1.3, body.d)}{o(48.5, 67, 1.3, body.d)}</>) }),
  piece('blush', 'Obrăjori rumeni', 'Rosy cheeks', { art: () => both(o(40.5, 66.5, 6, '#ff8f8f')) }),
  piece('spots', 'Buline', 'Spots', { art: ({ body }) => many([[44, 38, 0, 1.2], [53, 34, 0, 0.7], [77, 39, 0, 1.3], [83, 49, 0, 0.7], [36, 49, 0, 0.8], [67, 34, 0, 0.6], [37, 70, 0, 0.7], [82, 70, 0, 0.9]], o(0, 0, 3.3, body.d)), body: ({ body }) => many([[47, 88, 0, 1], [73, 86, 0, 0.8], [76, 97, 0, 1.1], [45, 99, 0, 0.7]], o(0, 0, 3.3, body.d)) }),
  piece('stripes', 'Dungi', 'Stripes', { art: ({ body }) => <>{both(p('M31 50.5l9 1.7q1.2 1 0 1.9L31.5 55ZM31 59.5l10 .7q1.2 1 0 2l-9 1.5ZM34 68l8-.5q1.2.9.2 1.9L37 72.5Z', body.d))}{p('M57.5 29.5h5L61 40q-1 1.3-2 0ZM48 30.5l4.5-.7L53 37q-.6 1.3-1.9.3ZM72 30.5l-4.5-.7L67 37q.6 1.3 1.9.3Z', body.d)}</>, body: ({ body }) => both(p('M41 86l8 1.5q1 1 0 1.9l-9 .1ZM39 94.5l9 1q1 1 0 1.9l-9.5.6Z', body.d)) }),
  piece('patch', 'Pată la ochi', 'Patch round the eye', { art: ({ body }) => e(48.5, 56.5, 10.5, 12.5, body.d, 14), body: ({ body }) => e(72, 92, 7, 8.5, body.d, 20) }),
  piece('pale', 'Pete deschise', 'Light patches', { art: ({ body }) => p('M71 45c6-1 11 3 11 8 1 5-1 9-6 11-4 2-10 1-12-4-2-6 0-14 7-15ZM43 46c5-2 11 2 11 8s-3 11-9 11-10-4-9-10c1-4 3-7 7-9ZM51 73c2-4 6-6 11-5 5 0 8 3 8 6q-4 4-10 4t-9-5Z', body.l), body: ({ body }) => p('M39 92c6-3 12 0 12 5s-6 7-12.5 6.5Z', body.l) }),
  piece('star', 'Stea pe obraz', 'Star on the cheek', { art: () => at(79, 66, p(STAR, '#ffc928'), 12, 1.15) }),
  piece('heart', 'Inimioară pe obraz', 'Heart on the cheek', { art: () => at(79, 66, p(HEART, '#ff4b6e'), 10) }),
  piece('rainbow', 'Curcubeu pe obraz', 'Rainbow on the cheek', { need: { gems: 60 }, art: () => <>{l('M73.5 69.5a6.5 6.5 0 0 1 13 0', '#ff5c5c', 2.2)}{l('M75.7 69.5a4.3 4.3 0 0 1 8.6 0', '#ffd23f', 2.2)}{l('M77.9 69.5a2.1 2.1 0 0 1 4.2 0', '#2fabef', 2.2)}</> }),
  piece('leaf', 'Frunzulițe', 'Little leaves', { art: () => <>{p('M75 70c-1-6 3-10 10-11 1 7-3 11-10 11Z', '#5fae34')}{p('M75 70c-5-.5-7-4-6.5-8.5 5 .5 7.5 4 6.5 8.5Z', '#83cb4e')}{l('M75 70q3-5 7-8', '#3f8420', 1.2)}</> }),
  piece('flowers', 'Floricele pictate', 'Painted flowers', { art: () => <>{at(79, 65, flower('#ff80ba'), 10)}{at(85, 58, flower('#ffffff', 1.6), 0)}{at(72.5, 71, flower('#a97be3', 1.5))}{at(40, 41, flower('#ff80ba', 1.9), 20)}</> }),
  piece('butterfly', 'Fluture pictat', 'Butterfly face paint', { need: { gems: 140 }, art: () => <>{both(<>{p('M58 58C52 43 40 38 32.5 44c-2 7 1 14 8 16.5 6 2 13 1 17.5-2.5Z', '#a97be3')}{p('M58 60c-6 0-14 1-17 6-2 4 1 8 6 7 6-1 10-7 11-13Z', '#ff80ba')}{p('M55 53C50 45.5 42 42 36.5 45.5 36 50 38 54 42 56c5 1.5 10 .5 13-3Z', '#d9c2fb')}</>)}{b(58.2, 45, 3.6, 19, 1.8, '#5b3a93')}{both(l('M59.5 46q-1-5-5-6.5', '#5b3a93', 1.5))}</> }),
  piece('whiskers', 'Mustăți pictate', 'Painted whiskers', { art: () => <>{both(l('M46 65.5l-10.5-2.5M46 69l-11 .8M47 72.5l-9.5 3.5', INK, 1.6))}{e(60, 62.7, 3.8, 2.8, '#ff6f91')}</> }),
  piece('plaster', 'Plasture vesel', 'Cheerful plaster', { art: () => at(75.5, 41.5, <>{b(-8.5, -3.8, 17, 7.6, 3.8, '#2fc5bf')}{b(-3.6, -3.8, 7.2, 7.6, 1, '#cdf5f2')}{at(0, 0.2, p(STAR, '#ff9d33'), 0, 0.56)}{many([[-6, -1.3], [-6, 1.3], [6, -1.3], [6, 1.3]], o(0, 0, 0.6, '#cdf5f2'))}</>, 24) }),
  piece('hearing', 'Aparat auditiv', 'Hearing aid', { art: () => <>{l('M86.5 47.5q7 1 6.5 9.5-.3 5-3 8', '#5f43b8', 5)}{l('M86.5 47q6.5 1 6.3 9', '#a97be3', 3.6)}{l('M86 47.5q-2.5 4-.5 9.5', '#cfe9ff', 1.8)}{o(85.7, 57.5, 2.4, '#7fd0ff')}{at(90.2, 62.5, p(STAR, '#ffd23f'), 0, 0.45)}</> }),
  piece('mud', 'Stropi de noroi', 'Mud splashes', { art: () => <>{p('M35 40c3-5 9-6 12-3 4-1 5 4 2 6 0 4-5 5-7 2-4 2-8-1-7-5Z', '#8a5a36')}{p('M74 72c-1-3 2-6 5-5 3-3 8 0 6 4-2 3-9 5-11 1Z', '#8a5a36')}{many([[52, 34], [39, 50, 0, 0.7], [86, 62, 0, 0.9], [70, 74, 0, 0.7], [81, 37, 0, 1.2], [76, 34, 0, 0.6]], o(0, 0, 1.7, '#8a5a36'))}</>, body: () => many([[46, 95, 0, 1.6], [52, 100], [75, 90, 0, 1.3], [72, 101, 0, 0.8]], o(0, 0, 2.2, '#8a5a36')) }),
  piece('puzzle', 'Piese de puzzle', 'Puzzle pieces', { need: { game: 'bucatele', stars: 9 }, art: () => <>{at(78, 66, p(PUZZLE, '#2fabef'), 14)}{at(43, 40.5, p(PUZZLE, '#ffc928'), -12, 1.1)}{at(82, 47, p(PUZZLE, '#ff5c7c'), 40, 0.75)}</>, body: () => at(72, 94, p(PUZZLE, '#6ccb3c'), -10, 1.25) }),
  piece('stardust', 'Praf de stele', 'Stardust', { need: { stars: 5 }, art: () => <>{many([[78, 66, 12, 0.85], [86, 58, 0, 0.5], [70, 73, 0, 0.45], [41, 41, -10, 0.9], [50, 35, 0, 0.5], [36, 50, 0, 0.5]], p(STAR, '#ffc928'))}{many([[84, 70], [74, 60.5, 0, 0.7], [44, 48, 0, 0.7], [58, 33.5, 0, 0.7], [38, 68], [43, 72, 0, 0.7]], o(0, 0, 1.1, '#ffe28a'))}</> }),
  piece('stickers', 'Abțibilduri pe obraz', 'Stickers on the cheek', { need: { pages: 3 }, art: () => <>{at(75.5, 65, stuck(STAR, '#ffc928'), 12, 0.85)}{at(43, 39, stuck(HEART, '#ff5c7c'), -14, 0.8)}{at(41, 68, <>{o(0, 0, 4.6, WHITE)}{o(0, 0, 3.4, '#2fabef')}</>)}</>, body: () => at(72, 94, stuck(HEART, '#6ccb3c'), 10, 1.05) }),
];
