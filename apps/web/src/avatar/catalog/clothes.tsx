import { HEART, PAPER, PAPER_D, STAR, at, b, both, e, l, many, o, p, piece, type Art, type Dress, type Item, stuck } from './draw';
import { TORSO } from './kinds';

/*
 * Clothes lie on the body (47 to 73 at the neck, 38 to 82 at the foot, 74 to 106 down) and move with it; the head is
 * drawn over them, so no collar ever reaches the mouth. `sleeve` covers the arm, `foot` the feet.
 */
export interface ClothesArt {
  art: Art;
  sleeve?: (d: Dress) => { c: string; cuff?: string; long?: boolean };
  foot?: (d: Dress) => string;
  /** Worn over the body and no garment of its own: the child kind has the plain ones under it (`UNDER`). */
  over?: true;
}
/** A garment cut like the body itself, a little wider; one that ends at the waist; and what is worn under that. */
const COAT = 'M46.5 73h27c6.5 7 9 15.5 9 24.5q0 7.5-7.5 7.5h-30q-7.5 0-7.5-7.5c0-9 2.5-17.5 9-24.5Z';
const SHIRT = 'M46.5 73h27c5.5 5.5 8.5 13 9.3 21H37.2c.8-8 3.8-15.5 9.3-21Z';
const HEM = 'M37.3 93h45.4q.3 2.5.3 5-23 2.5-46 0 0-2.5.3-5Z';
const NAVY = '#3f5488';
const BOOT = '#3a4668';
/** Trousers under a top: the body's own shape, two legs. */
const trousers = (c: string, seam: string) => <>{p(TORSO, c)}{l('M60 99.5v5', seam, 1.8)}</>;
/** What the child kind wears under a scarf, a bow tie or a swimming ring: a pale top and trousers, unlike any skin. */
export const UNDER: ClothesArt = {
  art: () => <>{trousers(NAVY, BOOT)}{p(SHIRT, '#dcebf8')}{l('M50 79.5q10 6 20 0', '#a9c8e4', 2.6)}</>,
  sleeve: () => ({ c: '#b7d2ea' }), foot: () => BOOT,
};
const GOLD = '#ffc928';
/** A small stitched diamond of the traditional blouse. */
const DIAMOND = 'M0-2.3 1.9 0 0 2.3-1.9 0Z';
/** Bibs with braces: dungarees over what is worn below. */
const bibs = (c: string) => <>{p('M37 98q1-4 6-4h5V86q0-2 2-2h20q2 0 2 2v8h5q5 0 6 4 .5 7.5-7.5 7.5h-31Q36.5 105.5 37 98Z', c)}{both(l('M50.5 86l-4-11', c, 4))}</>;

/** The word game's own piece. */
const LETTERS: Item<ClothesArt> = piece('letters', 'Pulover cu litere', 'Letter jumper', { need: { game: 'cuvintel', stars: 9 },
  art: () => <>{trousers('#5f43b8', '#472f92')}{p(SHIRT, '#fff1d6')}{p(HEM, '#ffcf4a')}{l('M49 79q11 6 22 0', '#ffcf4a', 4)}{l('M43.5 92l3.3-8 3.3 8M45 89.8h3.6', '#ff5c7c', 2.6)}{l('M57 84v8M57 84q5 0 5 2t-5 2q6 0 6 2t-6 2', '#2f9fe0', 2.6)}{l('M76 85.5q-5.500-3-6.500 2.500t6.500 3', '#5fae34', 2.6)}</>,
  sleeve: () => ({ c: '#f0d9ab', cuff: '#ff5c7c', long: true }), foot: () => '#ff5c7c',
});

export const CLOTHES: readonly Item<ClothesArt>[] = [
  piece('shirt', 'Tricou', 'T-shirt', { tinted: true,
    art: ({ clothes }) => <>{trousers(NAVY, BOOT)}{p(SHIRT, clothes.c)}{l('M50 79.5q10 6 20 0', clothes.d, 2.6)}{l('M41 91.5h38', clothes.d, 1.6)}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d }), foot: () => BOOT,
  }),
  piece('stripes', 'Bluză cu dungi', 'Striped top', { tinted: true,
    art: ({ clothes }) => <>{trousers(NAVY, BOOT)}{p(SHIRT, PAPER)}{l('M42.5 83h35', clothes.c, 3.2)}{l('M40.5 89h39', clothes.c, 3.2)}{l('M50 79.5q10 6 20 0', clothes.d, 2.4)}</>,
    sleeve: ({ clothes }) => ({ c: PAPER_D, cuff: clothes.c, long: true }), foot: ({ clothes }) => clothes.d,
  }),
  piece('jumper', 'Pulover cu stea', 'Star jumper', { tinted: true,
    art: ({ clothes }) => <>{trousers(NAVY, BOOT)}{p(SHIRT, clothes.c)}{p(HEM, clothes.d)}{l('M49 79q11 6 22 0', clothes.d, 4)}{at(60, 88, p(STAR, GOLD), 0, 1.15)}{l('M44 94v3M50 94.5v3M56 95v3M64 95v3M70 94.5v3M76 94v3', clothes.c, 1.4)}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d, cuff: clothes.l, long: true }), foot: () => BOOT,
  }),
  piece('hoodie', 'Hanorac cu glugă', 'Hoodie', { tinted: true,
    art: ({ clothes }) => <>{trousers(NAVY, BOOT)}{p(SHIRT, clothes.c)}{p(HEM, clothes.d)}{both(p('M44 70c-7 2-9 9-5 13 6 1 13-1 17-5Z', clothes.d))}{p('M51 95l2.5-7h13l2.5 7Z', clothes.d)}{l('M55.5 81.5v5M64.5 81.5v5', PAPER, 1.8)}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d, cuff: clothes.c, long: true }), foot: () => '#e8eef5',
  }),
  piece('jacket', 'Geacă de iarnă', 'Winter jacket', { tinted: true,
    art: ({ clothes }) => <>{p(COAT, clothes.c)}{l('M41.5 87.5q9.5 3 18.5 3t18.5-3M38.5 96q10.5 3 21.5 3t21.5-3', clothes.d, 2.2)}{l('M60 82v23', clothes.l, 2.2)}{many([[45, 78.5], [52, 81.5], [60, 82.5], [68, 81.5], [75, 78.5]], o(0, 0, 4.4, PAPER))}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d, cuff: PAPER, long: true }), foot: () => '#8a5a36',
  }),
  piece('overalls', 'Salopetă', 'Dungarees', { tinted: true,
    art: ({ clothes }) => <>{p(COAT, PAPER)}{l('M43 82q17 5 34 0M41.5 88h37', PAPER_D, 2)}{bibs(clothes.c)}{both(o(51, 87.5, 1.8, GOLD))}{p('M54 90h12v4q0 3-3 3h-6q-3 0-3-3Z', clothes.d)}{l('M60 100v5', clothes.d, 1.8)}</>,
    sleeve: () => ({ c: PAPER_D }), foot: () => '#7a5236',
  }),
  piece('dress', 'Rochiță cu buline', 'Spotted dress', { tinted: true,
    art: ({ clothes }) => <>{p('M46.5 73h27l1.5 11c4.5 6 9.5 12 11.5 18.5q-26.5 6-53 0C35.5 96 40.5 90 45 84Z', clothes.c)}{l('M34.5 101.5q25.5 5.5 51 0', clothes.d, 2.6)}{p('M45.5 82.5q14.5 5 29 0l.5 3.5q-15 5-30 0Z', clothes.d)}{many([[48, 92.5], [60, 94], [72, 92.5], [42.5, 98.5], [54, 99.5], [66, 99.5], [77.5, 98.5]], o(0, 0, 1.5, clothes.l))}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d }), foot: ({ clothes }) => clothes.d,
  }),
  piece('tutu', 'Fustă de balet', 'Ballet skirt', { tinted: true,
    art: ({ clothes }) => <>{p('M46.5 73h27c3 3.5 5 8 6 13H40.5c1-5 3-9.5 6-13Z', clothes.c)}{many([[34, 94], [42, 97], [51, 98.5], [60, 99], [69, 98.5], [78, 97], [86, 94]], o(0, 0, 5.4, clothes.l))}{many([[37, 90], [46, 92.5], [55.5, 93.5], [64.5, 93.5], [74, 92.5], [83, 90]], o(0, 0, 5.2, clothes.c))}{l('M42 87q18 5 36 0', clothes.d, 3.4)}{at(60, 82.5, p(HEART, clothes.l), 0, 0.7)}</>,
    foot: ({ clothes }) => clothes.d,
  }),
  piece('ie', 'Ie cu râuri', 'Romanian blouse', {
    art: () => <>{trousers('#33405f', '#1f2a45')}{p(SHIRT, '#f7f1e4')}{both(<>{l('M51 82l-1.5 9', '#d9343f', 3)}{many([[45.5, 84.5], [44, 90]], p(DIAMOND, '#33405f'))}</>)}{l('M60 83v6', '#33405f', 1.6)}{l('M49 79q11 6 22 0', '#d9343f', 3)}{p('M37.6 91.5h44.8q.5 3 .5 5.5-23 2-46 0 0-2.5.7-5.5Z', '#d9343f')}{many([[43, 94.5], [51.5, 95], [60, 95.2], [68.5, 95], [77, 94.5]], p(DIAMOND, '#ffd97a'))}</>,
    sleeve: () => ({ c: '#e8dcc4', cuff: '#d9343f', long: true }), foot: () => '#7a4a24',
  }),
  piece('raincoat', 'Haină de ploaie', 'Raincoat', {
    art: () => <>{both(p('M44 70c-7 2-9 9-5 13 6 1 13-1 17-5Z', '#e0a100'))}{p(COAT, GOLD)}{l('M60 82v23', '#e0a100', 2)}{l('M50 79q10 6 20 0', '#e0a100', 2.8)}{many([[56, 88], [56, 94], [56, 100]], o(0, 0, 1.5, '#fff3c2'))}{both(l('M42.5 96.5h7', '#e0a100', 2.4))}</>,
    sleeve: () => ({ c: '#e0a100', cuff: '#ffe28a', long: true }), foot: () => '#ff5c5c',
  }),
  piece('football', 'Echipament de fotbal', 'Football kit', { tinted: true,
    art: ({ clothes }) => <>{trousers(PAPER, PAPER_D)}{p(SHIRT, clothes.c)}{both(l('M43.5 82l-2 11', clothes.l, 2.6))}{l('M50 79.5q10 6 20 0', clothes.l, 2.6)}{l('M56 85h7.5l-4.5 7.5', PAPER, 2.8)}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d, cuff: clothes.l }), foot: () => '#2c3350',
  }),
  piece('judo', 'Kimono de judo', 'Judo suit', { tinted: true,
    art: ({ clothes }) => <>{p(COAT, PAPER)}{l('M70 78 57 92', PAPER_D, 3)}{l('M50 78l12 14', '#b7c7d6', 3)}{l('M60 99.5v5.5', PAPER_D, 2)}{p('M37.7 90.5h44.6l.5 5q-22.8 2.5-45.6 0Z', clothes.c)}{l('M58.5 95l-4 7M61.5 95l4 7', clothes.c, 3.4)}{b(56.5, 90, 7, 6.5, 2.4, clothes.d)}</>,
    sleeve: () => ({ c: PAPER_D, long: true }),
  }),
  piece('pyjamas', 'Pijama cu steluțe', 'Starry pyjamas', { tinted: true,
    art: ({ clothes }) => <>{p(COAT, clothes.c)}{l('M60 83v12', clothes.d, 1.6)}{both(p('M49 77l11 6-6 5-8-7Z', clothes.l))}{many([[47, 91, 10, 0.55], [53, 99, 0, 0.5], [73, 90, -10, 0.5], [68, 98, 10, 0.55], [43.5, 99, 0, 0.4], [77, 98, 0, 0.4]], p(STAR, '#ffe28a'))}{many([[60, 88], [60, 93.5]], o(0, 0, 1.4, clothes.l))}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d, cuff: clothes.l, long: true }), foot: () => '#ff9ac2',
  }),
  piece('doctor', 'Halat de doctor', 'Doctor’s coat', {
    art: () => <>{p(TORSO, '#4cc0b8')}{both(p('M46.5 73c-6.5 7-9 15.5-9 24.5q0 7.5 7.5 7.5h12.5V92L48.5 76Z', PAPER))}{both(l('M49 77.5l8 14.5', PAPER_D, 2.6))}{l('M52.5 78q-1 7 5 9.5 6 2 9-9.5M59 88q0 6 6 6', '#4a5a78', 2)}{o(67, 94, 2.6, '#4a5a78')}{o(67, 94, 1.1, PAPER)}{at(46, 95, p(HEART, '#ff5c7c'), 0, 0.7)}</>,
    sleeve: () => ({ c: PAPER_D, long: true }), foot: () => '#4cc0b8',
  }),
  piece('gardener', 'Șorț de grădinar', 'Gardener’s apron', { tinted: true,
    art: ({ clothes }) => <>{trousers(NAVY, BOOT)}{p(SHIRT, clothes.c)}{both(l('M50.5 85l-3.5-10M47 94l-8.5-1.5', '#3f8420', 2.6))}{p('M50 83.5h20l1 8q3 2.5 3.5 8 0 4-4 4h-21q-4 0-4-4 .5-5.5 3.5-8Z', '#5fae34')}{l('M55.5 92v-4.5M55.5 88l-3-2M55.5 88l2.5-2.5', '#a5dc7a', 1.8)}{l('M63.5 93l1.5-7', '#ff8a2a', 3.6)}{p('M50.5 92h19l-1 6.5q-.5 2-2.5 2H54q-2 0-2.5-2Z', '#3f8420')}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d }), foot: () => '#ff9d33',
  }),
  piece('pirate', 'Cămașă de pirat', 'Pirate’s shirt', {
    art: () => <>{trousers('#7a5236', '#5a3a24')}{p(SHIRT, PAPER)}{l('M50 83.5h20M50 88.5h20', '#ff5c5c', 2.8)}{both(p('M46.5 73c-6.5 7-9.3 13-9.5 21h12c-1-6 0-12 2.5-17.5Z', '#33405f'))}{p('M37.4 92.5h45.2q.3 2.5.3 5-23 2.5-46 0 0-2.5.5-5Z', '#2b2733')}{b(54, 91.5, 12, 8, 2.2, GOLD)}{b(57, 94, 6, 3, 1, '#2b2733')}</>,
    sleeve: () => ({ c: PAPER_D, cuff: '#ff5c5c', long: true }), foot: () => '#2b2733',
  }),
  piece('knight', 'Tunică de cavaler', 'Knight’s tunic', { tinted: true,
    art: ({ clothes }) => <>{p(COAT, '#a9b8c8')}{many([[41.5, 90], [41, 96], [43, 101], [78.5, 90], [79, 96], [77, 101]], l('M-2 0q2 1.8 4 0', '#7f91a5', 1.4))}{p('M47 73h26l1.5 29q-7 4-14.5 1-7.5 3-14.5-1Z', clothes.c)}{p('M60 73h13l1.5 29q-7 4-14.5 1Z', clothes.d)}{at(60, 88, <>{Array.from({ length: 8 }, (_, i) => <path key={i} d="M-1.7-4 0-7.6 1.7-4Z" fill={GOLD} transform={`rotate(${i * 45})`} />)}{o(0, 0, 3.7, GOLD)}</>)}{l('M46 97q14 3.5 28 0', '#6e4a2c', 3)}</>,
    sleeve: () => ({ c: '#8ea0b3', cuff: '#c9d6e2', long: true }), foot: () => '#8ea0b3',
  }),
  piece('hero', 'Costum de erou', 'Hero suit', { tinted: true,
    art: ({ clothes }) => <>{p(COAT, clothes.c)}{p('M38 95h44l.3 3q0 7-7.3 7H45q-7.3 0-7.3-7Z', clothes.d)}{l('M39 95.5q21 3 42 0', GOLD, 3.8)}{p('M60 80.5l9.5 4.5q-1 7.5-9.5 10.5-8.5-3-9.5-10.5Z', GOLD)}{at(60, 87.5, p(STAR, clothes.d), 0, 0.85)}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d, cuff: GOLD, long: true }), foot: ({ clothes }) => clothes.d,
  }),
  piece('space', 'Costum spațial', 'Space suit', {
    art: () => <>{p(COAT, PAPER)}{both(l('M42.5 85q-2.5 6-2.5 13', '#ff9d33', 2.8))}{l('M48 79q12 7 24 0', '#ff9d33', 4)}{b(49, 86.5, 22, 11, 3.5, PAPER_D)}{o(54, 90.5, 2, '#ff5c5c')}{o(60, 90.5, 2, GOLD)}{o(66, 90.5, 2, '#35b6f0')}{l('M52.5 94.5h15', '#8ea0b3', 1.8)}</>,
    sleeve: () => ({ c: PAPER_D, cuff: '#ff9d33', long: true }), foot: () => '#8ea0b3',
  }),
  piece('pumpkin', 'Costum de dovleac', 'Pumpkin costume', { need: { gems: 200 },
    art: () => <>{both(<>{e(38.5, 92, 9, 11.5, '#e06d00')}{e(47, 92, 10.5, 13.5, '#ff8a1f')}</>)}{e(60, 92.5, 9.5, 14, '#ffa347')}{both(p('M60 77c-5-1-12-2-17 .5 1 3 4 5 7 5 0 2 1 4 3 5.5 3-1 5-3 7-6Z', '#5fae34'))}{l('M60 80v7M49 80l5 2M71 80l-5 2', '#3f8420', 1.6)}</>,
    foot: () => '#3f8420',
  }),
  piece('ring', 'Colac de înot', 'Swimming ring', { over: true,
    art: () => <>{l('M35.5 90.5Q60 103 84.5 90.5', '#d8404a', 12)}{l('M35.5 89.5Q60 102 84.5 89.5', '#ff6b6b', 10)}<path d="M35.5 89.5Q60 102 84.5 89.5" fill="none" stroke={PAPER} strokeWidth={10} strokeDasharray="8.5 9.3" strokeDashoffset={-9} />{l('M37 87.5Q60 98.5 83 87.5', '#ffffff', 1.6)}</>,
  }),
  piece('scarf', 'Fular', 'Scarf', { over: true, tinted: true,
    art: ({ clothes }) => <>{p('M63 82l9-1.5 4 17-9 2Z', clothes.d)}{l('M67.5 100.5l.5 2.5M71 99.7l.7 2.5M74.5 98.8l.7 2.5', clothes.d, 1.5)}{l('M68 91l7-1.6', clothes.l, 2.4)}{l('M44.5 79Q60 88.5 75.5 79', clothes.c, 7.5)}{l('M50.5 79.5l-1.5 4M59 81.5v5M68 80.5l1 4', clothes.l, 2.2)}</>,
  }),
  piece('bowtie', 'Papion', 'Bow tie', { over: true, tinted: true,
    art: ({ clothes }) => <>{both(p('M60 80 48.5 77.5q-3 4 0 8.5l6-1Z', PAPER))}{at(60, 84.5, <>{p('M0 0-9.5-5q-2.5-.5-2.5 2v6q0 2.5 2.5 2ZM0 0l9.5-5q2.5-.5 2.5 2v6q0 2.5-2.5 2Z', clothes.c)}{l('M-9-1.5v3M9-1.5v3', clothes.d, 1.8)}{b(-2.8, -3.3, 5.6, 6.6, 2.2, clothes.d)}</>)}</>,
  }),
  piece('car', 'Mașină de carton', 'Cardboard car', { tinted: true, need: { game: 'autostrada', stars: 9 },
    art: ({ clothes }) => <>{trousers(NAVY, BOOT)}{p(SHIRT, clothes.c)}{both(l('M45 88l2-13', '#a8743d', 3.5))}{p('M30 90q0-5 5-5h50q5 0 5 5v9q0 5-5 5H35q-5 0-5-5Z', '#e2b173')}{p('M30 96.5h60V99q0 5-5 5H35q-5 0-5-5Z', '#c28d4e')}{both(<>{o(38, 91.5, 4, '#fff3c2')}{o(38, 91.5, 2, GOLD)}{e(41, 104, 6.5, 4.8, '#3d455b')}{e(41, 104, 2.8, 2.1, PAPER_D)}</>)}{b(50, 88, 20, 6, 3, '#a8743d')}{l('M54 91h12', '#e2b173', 1.6)}{b(54, 98, 12, 4.6, 1.4, PAPER)}{l('M57 100.3h6', '#8ea0b3', 1.5)}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d }), foot: () => BOOT,
  }),
  piece('runner', 'Tricou și ghete cu aripi', 'Running kit with winged shoes', { box: [23, 48, 74], need: { game: 'goana', stars: 9 },
    art: () => <>{trousers('#2f3f73', '#1f2b55')}{p(SHIRT, '#ff7a2f')}{both(<>{l('M43.5 82l-2.5 11', '#ffd23f', 2.8)}{p('M42.5 102.5c-6 3-14 1.5-18-4.5 2.5.5 4.5.3 6-.5-2.5-1-4-3-4.8-5.5 2.5.8 4.8.7 6.3 0-1-1.5-1.5-3.5-1.3-5.5 6 2 11 7 11.8 16Z', '#ffe28a')}{l('M40 101q-4 0-7.5-2M40 98q-3-1-5-3.5', '#e9b22e', 1.5)}</>)}{l('M50 79.5q10 6 20 0', '#d95a12', 2.6)}{b(51.5, 84, 17, 9.5, 2, PAPER)}{l('M58.5 87l2-1.2v5.7', '#2f3f73', 2.2)}</>,
    sleeve: () => ({ c: '#d95a12' }), foot: () => '#f5b821',
  }),
  piece('patches', 'Salopetă din petice', 'Patchwork dungarees', { need: { game: 'peticele', stars: 6 },
    art: () => <>{p(COAT, '#fff1d6')}{l('M43 82q17 5 34 0M41.5 88h37', '#f0d9ab', 2)}{bibs('#4f8fe0')}{p('M50 84h10v10.5H48V86q0-2 2-2Z', '#ff80ba')}{p('M60 84h10q2 0 2 2v8.5H60Z', '#ffcf4a')}{p('M37 98q1-3.5 6-3.5h8v11h-6.5Q36.5 105.5 37 98Z', '#6ccb3c')}{p('M69 94.5h8q5 0 6 3.5.5 7.5-7.5 7.5H69Z', '#ff7a59')}{many([[52.5, 88], [56, 91], [53, 92.5], [57, 87]], o(0, 0, 0.9, '#ffd9ea'))}{l('M63 91.5l6-5M66 93l4.5-4', '#fff1b8', 1.3)}{at(76, 100, p(HEART, '#ffd9ce'), 0, 0.6)}{o(43.5, 100, 2, '#c9efae')}<path d="M60 85v20M48.5 94.5h23M51 95v10M69 95v10" fill="none" stroke="#ffffff" strokeWidth={1.3} strokeDasharray="2 1.9" />{both(o(51, 86.5, 1.7, '#ffffff'))}</>,
    sleeve: () => ({ c: '#f0d9ab' }), foot: () => '#7e52ba',
  }),
  piece('belt', 'Centură de campion', 'Champion’s belt', { need: { game: 'turnirul', stars: 9 },
    art: () => <>{trousers('#8b1f33', '#6d1426')}{p('M49 73h22c2 6 6 9 10.5 11l1.3 10H37.2l1.3-10C43 82 47 79 49 73Z', '#e8364f')}{p('M36.8 89.5q23.2 4 46.4 0 .8 5 .3 9.5-23.5 4.5-47 0-.5-4.5.3-9.5Z', '#33405f')}{both(<>{b(40, 91.3, 6.5, 8.4, 2.2, '#ffdf7a')}{o(43.2, 95.5, 1.5, '#e39a1a')}</>)}{p('M60 85.5c3 2.5 8 1.5 10.5 3 2 3 2 11-1.5 13.5-3.5 1-6 3-9 4-3-1-5.5-3-9-4-3.5-2.5-3.5-10.5-1.5-13.5 2.5-1.5 7.5-.5 10.5-3Z', GOLD)}{at(60, 95.5, p(STAR, '#fff3c2'), 0, 1.35)}</>,
    foot: () => '#6d1426',
  }),
  LETTERS,
  piece('stickers', 'Geacă plină de abțibilduri', 'Jacket full of stickers', { need: { pages: 6 },
    art: () => <>{trousers('#4a5f96', '#33467f')}{p(SHIRT, '#2fc5bf')}{p(HEM, '#158d88')}{p('M54 73h12l-6 9Z', '#fff1d6')}{l('M54 73.5l6 9 6-9', '#158d88', 2.4)}{l('M60 83v14', '#ffffff', 1.8)}{at(48.5, 86.5, stuck(STAR, '#ffc928'), -10, 0.9)}{at(71, 85, stuck(HEART, '#ff5c7c'), 12, 0.85)}{at(68, 92.5, <>{o(0, 0, 3.9, '#ffffff')}{o(0, 0, 2.8, '#a97be3')}</>)}</>,
    sleeve: () => ({ c: '#158d88' }), foot: () => '#ffc928',
  }),
];
