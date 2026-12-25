import type { ReactNode } from 'react';
import { INK, PAPER, at, both, e, l, many, o, p, piece, type Art, type Item } from './draw';

/*
 * Heads of hair, for a child and for any creature that would like one. `back` hangs behind the head and the body,
 * `top` stands above the head (behind it, and under a hat it is gone), `front` lies on the forehead and beside the cheeks.
 */
export interface HairArt { back?: Art; top?: Art; front?: Art }

/** Hair close to the head, from temple to temple; `line` is the hairline, from the right temple back to the left one. */
const cap = (line: string) => `M31 57C28.5 38 41 28 60 28S91.5 38 89 57${line}Z`;
/** A thick lock with round ends, `w` wide. */
const lock = (d: string, c: string, w: number) => l(d, c, w);
/** A plait hanging down from x, y: strands that cross, `n` times. */
const plait = (x: number, y: number, n: number, c: string, d: string) => <>{Array.from({ length: n }, (_, i) => <g key={i}>{e(x - 2.3, y + i * 5.4, 4.3, 2.9, c, 38)}{e(x + 2.3, y + 2.7 + i * 5.4, 4.3, 2.9, d, -38)}</g>)}</>;
/** A thin braid: round knots along a line. */
const braid = (d: string, c: string, w: number, step: number) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeDasharray={`0.1 ${step}`} />;
/** Coils: a rim of round curls, `r` big, set on an ellipse about 60, `cy`, from one angle to another (degrees, 0 to the right). */
const coils = (cy: number, rx: number, ry: number, r: number, from: number, to: number, n: number, c: string): ReactNode => (
  <>{Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
    return <circle key={i} cx={+(60 + rx * Math.cos(a)).toFixed(1)} cy={+(cy + ry * Math.sin(a)).toFixed(1)} r={r} fill={c} />;
  })}</>
);
const RIBBON = '#ff5c7c';
/** A rubber duck, afloat on the foam. */
const DUCK = at(61, 9, <>{p('M7-2.5 11-6.5q1 5-1.5 8Z', '#ffc928')}{e(1.5, 0.5, 9, 5.5, '#ffd84d')}{o(-5, -5, 4.6, '#ffd84d')}{l('M-9-4.5h-2.5', '#ff8a2a', 3)}{o(-6, -5.8, 0.9, INK)}{e(3, 0, 4, 2.4, '#f2b705')}</>);

export const HAIR: readonly Item<HairArt>[] = [
  piece('short', 'Păr scurt', 'Short hair', { tinted: true,
    top: ({ hair }) => p('M32 46C28 29 38 21 52 22c4-4 12-5 18-2 12 1 21 11 18 26Z', hair.c),
    front: ({ hair }) => <>{p(cap('c-1.5-4-3-7-6-9.5-11 .5-20-2-27-7-6 6-13 9-20 9-2.5 2-4.5 4.5-6 7.5'), hair.c)}{l('M44 36q9-1.5 14-6', hair.d, 1.8)}</>,
  }),
  piece('quiff', 'Moț', 'Quiff', { tinted: true,
    top: ({ hair }) => <>{p('M33 48C29 31 41 25 60 25s31 6 27 23Z', hair.c)}{p('M41 33C36 19 47 7 64 7c11 0 16 8 11 13 7 0 11 6 7 13Z', hair.d)}{p('M42 34c-5-12 4-23 18-23 10 0 14 7 8 11 6 .5 8 6 5 12Z', hair.c)}{l('M50 27q0-8 8-10', hair.l, 2)}</>,
    front: ({ hair }) => p(cap('q-2-9-7-13-22-6-44 0-5 4-7 13'), hair.c),
  }),
  piece('fringe', 'Breton drept', 'Straight fringe', { tinted: true,
    top: ({ hair }) => p('M31 48C28 30 42 24 60 24s32 6 29 24Z', hair.c),
    front: ({ hair }) => <>{p('M31 57C28.5 38 41 28 60 28S91.5 38 89 57Q89.5 66 85.5 66T81 60L80.5 48.5Q60 52 39.5 48.5L39 60Q38.5 66 34.5 66T31 57Z', hair.c)}{l('M48 41v5M60 41.5v5.5M72 41v5', hair.d, 1.8)}</>,
  }),
  piece('bob', 'Bob', 'Bob', { tinted: true,
    back: ({ hair }) => p('M60 26C38 26 25 38 26 56c.5 9-2 16-4 21 9 6 20 6 26 2h24c6 4 17 4 26-2-2-5-4.5-12-4-21 1-18-12-30-34-30Z', hair.d),
    front: ({ hair }) => <>{p('M62 27C40 24 26 36 27 57c.3 9-2 15-4 19 6 3 11 2 14-1 2-5 1-10 1-16 1-8 5-13 11-16 6-3 11-6 13-16Z', hair.c)}{p('M60 27c22-3 34 9 33 30-.3 9 2 15 4 19-6 3-11 2-14-1-2-5-1-10-1-16-1-9-6-15-13-18-5-2-9-6-9-14Z', hair.c)}{l('M59.5 29q-3 8-10 11.5', hair.d, 1.8)}</>,
  }),
  piece('long', 'Păr lung', 'Long hair', { box: [11, 7, 98], tinted: true,
    back: ({ hair }) => <>{p('M60 26C38 26 25 38 26 56c.5 16-1 31-6 43 10 7 21 6 27 0h26c6 6 17 7 27 0-5-12-6.5-27-6-43 1-18-12-30-34-30Z', hair.d)}</>,
    front: ({ hair }) => <>{both(<>{p('M61 27C39 24 26 37 27 57c.3 14-1.5 26-5 37 6 3 11 1 14-3 3-9 2.5-19 2-30 0-9 4-14 10-18 7-4 12-8 13-16Z', hair.c)}{l('M31.5 62q.3 14-2.5 25', hair.d, 1.8)}</>)}</>,
  }),
  piece('wavy', 'Păr ondulat', 'Wavy hair', { box: [13, 6, 94], tinted: true,
    back: ({ hair }) => p('M60 25C37 25 23 38 26 54c1 5-6 7-6 14s6 7 5 13-7 6-6 13c8 8 22 8 29 0h24c7 8 21 8 29 0 1-7-5-7-6-13s5-6 5-13-7-9-6-14c3-16-11-29-34-29Z', hair.d),
    front: ({ hair }) => <>{p('M66 27C40 23 25 36 27 53c1 6-5 8-5 14s6 7 5 12-6 6-5 11c6 4 12 1 14-4s-3-8-1-13 6-7 4-13c-1-7 4-11 11-13 8-2 14-9 16-20Z', hair.c)}{p('M62 28c20-3 33 8 31 25-1 6 5 8 5 14s-6 7-5 12 6 6 5 11c-6 4-12 1-14-4s3-8 1-13-6-7-4-13c1-9-3-14-9-17-5-3-9-8-10-15Z', hair.c)}{both(l('M30.5 66q-3 5 0 10', hair.d, 1.8))}</>,
  }),
  piece('curls', 'Bucle', 'Curls', { tinted: true,
    back: ({ hair }) => <>{o(60, 56, 28, hair.d)}{both(<>{o(31, 46, 8, hair.d)}{o(26.5, 56, 8.5, hair.d)}{o(29.5, 68, 8, hair.d)}</>)}</>,
    top: ({ hair }) => <>{o(60, 46, 30, hair.d)}{o(60, 25, 10, hair.c)}{both(<>{o(46, 26, 9.5, hair.c)}{o(35, 34, 9, hair.c)}</>)}</>,
    front: ({ hair }) => <>{o(60, 33, 7, hair.c)}{both(<>{o(48.5, 34, 7, hair.c)}{o(38.5, 40, 7, hair.c)}{o(33, 50, 6, hair.c)}{o(31, 60, 4.5, hair.c)}{l('M45.5 31.5q3.5-3 6.5 0', hair.l, 1.8)}{l('M34.5 38.5q2-3 5-2.5', hair.l, 1.8)}</>)}</>,
  }),
  piece('coils', 'Păr creț scurt', 'Short coils', { tinted: true,
    top: ({ hair }) => coils(50, 29, 23, 5.5, 190, 350, 11, hair.c),
    front: ({ hair }) => <>{p(cap('q-2-8-7-11-22-6-44 0-5 3-7 11'), hair.c)}{coils(50, 27, 11.5, 3.8, 192, 348, 11, hair.c)}{coils(48, 21, 15, 0.95, 200, 340, 7, hair.l)}</>,
  }),
  piece('afro', 'Afro', 'Afro', { box: [11, 2, 98], tinted: true,
    back: ({ hair }) => both(<>{o(27, 50, 8, hair.d)}{o(25.5, 60, 7, hair.d)}{o(31, 69, 7, hair.d)}</>),
    top: ({ hair }) => <>{o(60, 47, 34, hair.d)}{o(60, 40, 33.5, hair.c)}{coils(41, 33, 31.5, 6.5, 172, 368, 15, hair.c)}{coils(42, 27, 25.5, 1.2, 190, 350, 9, hair.l)}</>,
    front: ({ hair }) => <>{p(cap('q-2-9-8-12-21-6-42 0-6 3-8 12'), hair.c)}{coils(53, 27, 13, 4.6, 190, 350, 10, hair.c)}</>,
  }),
  piece('puffs', 'Două pufuri', 'Two puffs', { tinted: true,
    top: ({ hair }) => both(<>{o(33, 25, 11.5, hair.c)}{many([[22, 25], [24.5, 17], [32, 13.5], [40, 16.5], [43.5, 23], [23.5, 32.5]], o(0, 0, 4.8, hair.c))}{many([[30, 20], [36, 23], [29, 27]], o(0, 0, 1.1, hair.l))}{l('M35 36.5q5-1 8-5', RIBBON, 3.6)}</>),
    front: ({ hair }) => <>{p(cap('q-1.5-8-6-11-15-1-23-6-8 5-23 6-4.5 3-6 11'), hair.c)}{l('M60 29.5v9', hair.l, 1.5)}</>,
  }),
  piece('plaits', 'Codițe împletite', 'Plaits', { box: [11.5, 7, 97], tinted: true,
    back: ({ hair }) => both(<>{plait(26, 64, 6, hair.c, hair.d)}{l('M26 98v5', hair.c, 6.5)}{l('M22 97h8', RIBBON, 4)}</>),
    top: ({ hair }) => p('M32 46C29 30 42 25 60 25s31 5 28 21Z', hair.c),
    front: ({ hair }) => <>{both(p('M61 27.5C40 25 28 36 30 58q1.5 5 5 5C35 54 39 47 47 43q9-4 14-10.5Z', hair.c))}{l('M60 28.5v5', hair.l, 1.5)}</>,
  }),
  piece('braids', 'Codițe cu mărgele', 'Beaded braids', { box: [13, 6, 94], tinted: true,
    back: ({ hair }) => <>{o(60, 55, 30, hair.d)}{both(<>{braid('M33 50Q23 66 23 88', hair.c, 6.5, 4)}{braid('M34 56Q30.5 72 31 92', hair.c, 6.5, 4)}{braid('M38 60Q38 78 39.5 90', hair.d, 6.5, 4)}{o(23, 93, 3, '#ffd23f')}{o(31, 97, 3, '#2fc5bf')}{o(39.5, 95, 3, '#ff80ba')}</>)}</>,
    top: ({ hair }) => p('M32 46C29 30 42 25 60 25s31 5 28 21Z', hair.c),
    front: ({ hair }) => <>{p(cap('q-2-9-7-12.5-10-1.5-22-6-12 4.5-22 6-5 3.5-7 12.5'), hair.c)}{both(l('M57 29q-4 6-9 9.5M47.5 31q-4 5-9 9M39 36q-3 4-5 8', hair.l, 1.5))}</>,
  }),
  piece('locs', 'Șuvițe răsucite', 'Locs', { tinted: true,
    back: ({ hair }) => both(<>{lock('M60 34Q28 34 26 58T21 86', hair.d, 8)}{lock('M60 40Q36 44 34 64t-3 28', hair.d, 8)}{lock('M42 60v24', hair.d, 7)}</>),
    top: ({ hair }) => p('M32 46C29 29 42 23 60 23s31 6 28 23Z', hair.c),
    front: ({ hair }) => <>{both(<>{lock('M58 31Q34 31 30.5 50T27 78', hair.c, 7.5)}{lock('M58 36Q42 38 37 48t-3 15', hair.c, 7)}{l('M55 33.5Q38 35 34 50T31.5 74M40 33Q31 38 28 52', hair.d, 1.6)}{l('M25 74.5q2 .8 4 .2M32 60.5q2 .8 4 .2', hair.l, 1.6)}</>)}</>,
  }),
  piece('ponytail', 'Coadă de cal', 'Ponytail', { tinted: true,
    top: ({ hair }) => <>{p('M74 30C76 14 96 10 102 24c4 10-3 18 2 30-10 0-17-7-16-17 0-6-5-7-14-7Z', hair.d)}{p('M74 30c4-12 17-15 22-5 4 8-2 15 1 23-7-2-9-8-9-14 0-5-6-5-14-4Z', hair.c)}{l('M72.5 27.5l8 7', RIBBON, 4.6)}</>,
    front: ({ hair }) => <>{p(cap('c-1-5-3-9-6-11.5-8 1.5-17-1-23-6-7 6-16 8-24 7.5-2.5 2.5-4 6-5 10'), hair.c)}{l('M48 38q8-1.5 12-6.5M70 34q6 3 12 3', hair.d, 1.8)}</>,
  }),
  piece('bun', 'Coc', 'Bun', { tinted: true,
    top: ({ hair }) => <>{o(60, 18, 11, hair.c)}{l('M54 15q6-5 11 0t-3 8', hair.d, 1.8)}{l('M51 28q9 4 18 0', '#2fc5bf', 4.6)}</>,
    front: ({ hair }) => <>{p(cap('q-1.5-9-6-12.5-15-.5-23-5.5-8 5-23 5.5-4.5 3.5-6 12.5'), hair.c)}{l('M50 30q-7 4-10 9M70 30q7 4 10 9M60 29.5v5.5', hair.d, 1.6)}</>,
  }),
  piece('buns', 'Două coculețe', 'Two buns', { tinted: true,
    top: ({ hair }) => both(<>{o(38, 24, 9.5, hair.c)}{l('M33 22q5-5 9 0t-4 6', hair.d, 1.8)}</>),
    front: ({ hair }) => <>{both(p('M61 27.5C40 25 28 36 30 58q1.5 4 5 4.5C35 54 39 47 47 43q9-4 14-10.5Z', hair.c))}{both(l('M34 33.5q5 1 9-3.5', '#ffd23f', 3.4))}</>,
  }),
  piece('spiky', 'Păr țepos', 'Spiky hair', { tinted: true,
    top: ({ hair }) => p('M32 50 22.5 40.5q-.5-1.5 1-1.7l7.5-.8-4.5-11q0-1.5 1.5-1l10.5 4-.5-12.5q.5-1.5 1.5-.5l9.5 9L58.5 11q1.5-2 3 0L71.5 26l9.5-9q1.5-1 1.5.5L82 30l10.5-4q1.5-.5 1.5 1L89.5 38l7.5.8q1.5.2 1 1.7L88 50Z', hair.c),
    front: ({ hair }) => p('M31 57C28.5 38 41 28 60 28S91.5 38 89 57Q87 51 84.5 48L79.5 53.5 76 45l-7 7-3.5-8-5.5 7-5.5-7-3.5 8-7-7-3.5 8.5L35.5 48Q33 51 31 57Z', hair.c),
  }),
  piece('mohawk', 'Creastă', 'Mohawk', { tinted: true,
    top: ({ hair }) => <>{l('M53 36 44 17M67 36l9-19', hair.d, 9)}{l('M56 36 51.5 11M64 36l4.5-25', hair.c, 9)}{l('M60 36V8', hair.l, 9)}</>,
    front: ({ hair }) => <>{p('M48.5 32.5q11.5-4 23 0 .5 7-3 12.5l-4-3-4.5 5-4.5-5-4 3q-3.5-5.5-3-12.5Z', hair.c)}{both(many([[38, 39.5], [42.5, 35.5], [35, 45], [43, 41], [39.5, 45]], o(0, 0, 0.9, hair.c)))}</>,
  }),
  piece('scarf', 'Năframă', 'Headscarf', { tinted: true,
    back: ({ hair }) => p('M40 66c-6 8-9 15-9 21 9 6 49 6 58 0 0-6-3-13-9-21Z', hair.d),
    front: ({ hair }) => <>
      <path fillRule="evenodd" d="M60 25.5C36 25.5 26 39 26 56c0 13 7 22 15 26q19 9 38 0c8-4 15-13 15-26 0-17-10-30.5-34-30.5ZM60 37c14 0 22 7.5 22 20 0 11-8.5 18.5-22 18.5S38 68 38 57c0-12.5 8-20 22-20Z" fill={hair.c} />
      {p('M38 80q22 11 44 0c3 5-1 10-7 11q-19 4-32-1c-5-2-7-6-5-10Z', hair.c)}{l('M41 82q16 10 38 1M46 89q10 3 21 1', hair.d, 1.8)}{both(many([[55, 31.3], [45, 33.5], [36.5, 40], [32, 49.5], [32.5, 60.5], [37.5, 70.5]], o(0, 0, 1.3, hair.l)))}
    </>,
  }),
  piece('mane', 'Coamă', 'Flowing mane', { tinted: true,
    back: ({ hair }) => <>{p('M60 25C38 22 24 34 25 54c.5 14-6 24-12 30 12 6 23 2 29-10V40Z', hair.d)}{p('M58 26C38 25 27 36 28 54c.5 11-3 19-8 25 9 2 17-3 20-12Z', hair.c)}</>,
    top: ({ hair }) => <>{o(47, 27, 7.5, hair.c)}{o(60, 24, 8, hair.c)}{o(73, 27, 7.5, hair.c)}</>,
    front: ({ hair }) => <>{p('M76 28C52 22 32 30 28 52c-.5 7 1 12 5 13 1-13 9-18 19-20 11-2 19-7 24-17Z', hair.c)}{l('M34 48q8-10 24-12', hair.l, 2)}{l('M37 53q7-6 15-8', hair.d, 1.8)}</>,
  }),
  piece('lion', 'Coamă de leu', 'Lion mane', { tinted: true,
    back: ({ hair }) => <>{coils(53, 35, 33, 8.5, -18, 198, 13, hair.d)}{coils(54, 28.5, 27, 8, -22, 202, 11, hair.c)}</>,
    top: ({ hair }) => <>{coils(53, 35, 33, 8.5, 198, 342, 9, hair.d)}{coils(54, 28.5, 27, 8, 202, 338, 7, hair.c)}</>,
    front: ({ hair }) => <>{p('M44 32c6-5 26-5 32 0 1 5-3 9-7 8-1 4-6 6-9 5-3 1-8-1-9-5-4 1-8-3-7-8Z', hair.c)}{l('M56 34q0 4 1.5 6M64.5 34q0 4-1.5 6', hair.d, 1.6)}</>,
  }),
  piece('foam', 'Frizură din spumă', 'Foam hairdo', { box: [9, -2, 102], need: { game: 'baia', stars: 9 },
    back: () => both(<>{o(29, 47, 8.5, '#cfe6f7')}{o(27.5, 58, 6, '#cfe6f7')}</>),
    top: () => <>{many([[47, 25, 0, 1.1], [73, 25, 0, 1.1], [60, 20, 0, 1.3], [36, 34, 0, 1], [84, 34, 0, 1]], o(0, 0, 9, '#dcefff'))}{DUCK}</>,
    front: () => <>{many([[60, 33, 0, 1], [48, 35, 0, 0.95], [72, 35, 0, 0.95], [38, 42, 0, 0.85], [82, 42, 0, 0.85], [33.5, 51, 0, 0.6], [86.5, 51, 0, 0.6]], <>{o(0, 0, 8, PAPER)}{l('M-4-2q1-3 4-3.5', '#ffffff', 2)}</>)}{o(24, 34, 2.6, '#bfe3fb')}{o(97, 40, 3.2, '#bfe3fb')}{o(92, 27, 1.8, '#bfe3fb')}</>,
  }),
  piece('rainbow', 'Coamă-curcubeu', 'Rainbow mane', { need: { stars: 120 },
    back: () => <>{['#ff6b6b', '#ff9d33', '#ffd23f', '#6ccb3c', '#2fabef', '#a97be3'].map((c, i) => <g key={c}>{both(l(`M${42 - i * 1.5} ${34 + i * 2}C${24 + i * 2} ${44 + i} ${32 + i} 62 ${19.5 + i * 4.2} ${84 + i * 2.6}`, c, 6))}</g>)}</>,
    top: () => <>{['#a97be3', '#2fabef', '#6ccb3c', '#ffd23f', '#ff9d33', '#ff6b6b'].map((c, i) => <path key={c} d={`M${29 + i * 1.7} 50C${28 + i * 2} ${22 + i * 2} 47 ${17 + i * 2} 60 ${17 + i * 2.2}S${92 - i * 2} ${22 + i * 2} ${91 - i * 1.7} 50Z`} fill={c} />)}</>,
    front: () => <>{p(cap('q-1.5-8-6-11-15-1-23-6-8 5-23 6-4.5 3-6 11'), '#ff6b6b')}{p('M34.5 52C34 38 45 32 60 32s26 6 25.5 20q-2-5-5-7-13-1-20.5-6-7.5 5-20.5 6-3 2-5 7Z', '#ff9d33')}{p('M39 46C42 38 50 35.5 60 35.5S78 38 81 46q-14-1-21-7-7 6-21 7Z', '#ffd23f')}</>,
  }),
];
