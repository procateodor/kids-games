import type { ReactNode } from 'react';
import { Character, type CharacterId } from '@poiana/ui';
import { HAND } from '../firstKeys';
import type { Picture, Pictures } from './types';

/**
 * The tiny moving pictures beside the friend's lines in the thinking games (D-275): the same key as the line, 96 by 64, one loop of 2.6 s.
 * One family: flat shapes with a darker foot, every kind of thing told by its shape as well as its colour, and one hand. With motion off
 * a picture stands as it is at the end of its loop, where the right thing has been done.
 */
type P = readonly [x: number, y: number];
const LOOP = '2.6s';
const INK = 'var(--color-heading)';
/** Ink on white paper (a label, a card, a balloon): paper stays white in the dark. */
const PEN = '#1f4a2c';
const FOOT = 'var(--color-border-strong)';
const GOLD = '#f5b301';
const GREEN = '#4fa83d';
const WOOD = '#c98a4b';

interface Way { still: boolean; children?: ReactNode }

/** From place to place: `to[i]` is reached at `at[i]` (0 to 1) of the loop, and it stays at the last. */
function Go({ still, to, at, children }: Way & { to: readonly P[]; at: readonly number[] }) {
  const last = to[to.length - 1]!;
  if (still) return <g transform={`translate(${last[0]} ${last[1]})`}>{children}</g>;
  return (
    <g>
      <animateTransform attributeName="transform" type="translate" dur={LOOP} repeatCount="indefinite" calcMode="spline"
        values={[to[0]!, ...to, last].map((p) => p.join(' ')).join(';')} keyTimes={[0, ...at.map((n) => Math.max(0.001, n)), 1].join(';')} keySplines={[...to, 0].map(() => '.4 0 .3 1').join(';')} />
      {children}
    </g>
  );
}
/** There from `from` on, or, with `off`, only until then. */
function Show({ still, from, off, children }: Way & { from: number; off?: boolean }) {
  if (still) return off ? null : <g>{children}</g>;
  return (
    <g>
      <animate attributeName="opacity" dur={LOOP} repeatCount="indefinite" values={off ? '1;1;0;0' : '0;0;1;1'} keyTimes={`0;${from};${Math.min(1, from + 0.05)};1`} />
      {children}
    </g>
  );
}
/** Turns about its own middle, by `deg`, between two moments. */
function Turn({ still, deg, from, to, children }: Way & { deg: number; from: number; to: number }) {
  if (still) return <g transform={`rotate(${deg})`}>{children}</g>;
  return (
    <g>
      <animateTransform attributeName="transform" type="rotate" dur={LOOP} repeatCount="indefinite" values={`0;0;${deg};${deg}`} keyTimes={`0;${from};${to};1`} />
      {children}
    </g>
  );
}
/** A soft ring that breathes: here. */
function Ring({ still, x, y, r }: Way & { x: number; y: number; r: number }) {
  return (
    <circle cx={x} cy={y} r={r} fill="none" stroke={GOLD} strokeWidth={2.5}>
      {!still && <animate attributeName="r" dur="1.3s" repeatCount="indefinite" values={`${r};${r + 2.5};${r}`} />}
    </circle>
  );
}
/** The hand, its fingertip at 0, 0. */
const Finger = () => <path data-hand="" d={HAND} transform="translate(-7 -1) scale(.4)" fill="#fff" stroke="#4a3020" strokeWidth={3.4} strokeLinejoin="round" />;
const At = ({ x, y, children }: { x: number; y: number; children: ReactNode }) => <g transform={`translate(${x} ${y})`}>{children}</g>;

/* ---------------- things ---------------- */

/** Four kinds, each its own shape: an apple, a plum, a leaf, a star. */
type Kind = 0 | 1 | 2 | 3;
function Thing({ k, r = 6 }: { k: Kind; r?: number }) {
  if (k === 0) return <g><circle r={r} fill="#e0524a" /><path d={`M0 ${-r}q1 -3 4 -3`} stroke={GREEN} strokeWidth={2} fill="none" /></g>;
  if (k === 1) return <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={r * 0.45} fill="#4a7fd6" />;
  if (k === 2) return <path d={`M0 ${-r * 1.15}L${r * 1.1} ${r * 0.9}H${-r * 1.1}Z`} fill={GREEN} stroke={GREEN} strokeWidth={2} strokeLinejoin="round" />;
  return <path d={star(r * 1.15)} fill={GOLD} stroke={GOLD} strokeWidth={1.5} strokeLinejoin="round" />;
}
function star(r: number): string {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2; const q = i % 2 ? r * 0.5 : r; d += `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }
  return `${d}Z`;
}
const Cross = ({ x, y, r = 6 }: { x: number; y: number; r?: number }) => <path d={`M${x - r} ${y - r}l${r * 2} ${r * 2}M${x + r} ${y - r}l${-r * 2} ${r * 2}`} stroke="#c8332b" strokeWidth={3.5} strokeLinecap="round" />;

/* ---------------- Peticele ---------------- */

const SQ = 10;
const Cell = ({ x, y, c = GREEN }: { x: number; y: number; c?: string }) => <rect x={x + 0.8} y={y + 0.8} width={SQ - 1.6} height={SQ - 1.6} rx={2.4} fill={c} />;
const Weed = () => <path d="M5 9V4M5 6l-3 -3M5 5l3 -3" stroke="#7a4fa3" strokeWidth={2.2} strokeLinecap="round" fill="none" />;
const soil = <rect x={6} y={7} width={54} height={54} rx={5} fill="#9a6a3c" />;
const at = (i: number) => 8 + i * SQ;
const plot = (rows: readonly string[]) => rows.flatMap((row, y) => [...row].map((c, x) => (c === '#' ? <Cell key={`${x}${y}`} x={at(x)} y={at(y) + 1} /> : c === 'w' ? <At key={`${x}${y}`} x={at(x)} y={at(y) + 1}><Weed /></At> : null)));

function Patch({ still, rows, patch, from, to, flash, rest }: Way & { rows: readonly string[]; patch: readonly P[]; from: P; to: P; flash?: number; rest?: ReactNode }) {
  const go = [from, from, [at(to[0]), at(to[1]) + 1]] as const;
  return (
    <>
      {soil}{plot(rows)}{rest}
      <Go still={still} to={go} at={[0, 0.2, 0.55]}>
        {patch.map(([x, y]) => <Cell key={`${x}${y}`} x={x * SQ} y={y * SQ} c="#f08a3c" />)}
        <At x={(Math.max(...patch.map((p) => p[0])) + 1) * SQ * 0.6} y={(Math.max(...patch.map((p) => p[1])) + 1) * SQ * 0.7}><Finger /></At>
      </Go>
      {flash !== undefined && <Show still={still} from={0.62}><rect x={7} y={at(flash)} width={52} height={SQ + 2} rx={4} fill="none" stroke={GOLD} strokeWidth={3} /></Show>}
    </>
  );
}
const BIG: readonly P[] = [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]];

/* ---------------- Perechile ---------------- */

function Cards({ still, up, face = [0, 0], cut, first, all }: Way & { /** Two of eight, four in a row. */ up: readonly [number, number]; face?: readonly [Kind | 'friend' | 'carrot', Kind | 'friend' | 'carrot']; cut?: boolean; first?: boolean; all?: boolean }) {
  const mid = (i: number): P => [15 + (i % 4) * 22, 16 + Math.floor(i / 4) * 29];
  const look = (f: Kind | 'friend' | 'carrot') => (f === 'friend' ? <Pal /> : f === 'carrot' ? <Carrot /> : <Thing k={f} />);
  const [a, b] = [mid(up[0]), mid(up[1])];
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => { const [x, y] = mid(i); return <g key={i}><rect x={x - 9} y={y - 11} width={18} height={25} rx={4} fill="#2f6fb3" /><rect x={x - 9} y={y - 12} width={18} height={24} rx={4} fill="#5aa0e0" /><circle cx={x} cy={y} r={3} fill="#cfe6fb" /></g>; })}
      {cut && <path d="M48 3V61" stroke={INK} strokeWidth={2} strokeDasharray="4 4" />}
      {all ? null : up.map((i, n) => (
        <Show key={i} still={still} from={first && n === 0 ? 0 : n ? 0.6 : 0.22}>
          <rect x={mid(i)[0] - 9} y={mid(i)[1] - 12} width={18} height={24} rx={4} fill="#fff" stroke={GOLD} strokeWidth={2} /><At x={mid(i)[0]} y={mid(i)[1]}>{look(face[n]!)}</At>
        </Show>
      ))}
      <Go still={still} to={all ? [mid(0), mid(1), mid(2), mid(3)] : [a, a, b]} at={all ? [0.05, 0.3, 0.55, 0.8] : [0, 0.25, 0.55]}><Finger /></Go>
    </>
  );
}
/** One of the seven, as they are drawn everywhere (packages/ui/src/characters), about a middle; the picture's own things move, the friend stands. */
const Pal = ({ who = 'tup', x = 0, y = 0, size = 20, talks }: { who?: CharacterId; x?: number; y?: number; size?: number; talks?: boolean }) => <Character who={who} x={x - size / 2} y={y - size / 2} size={size} pose={talks ? 'talk' : 'idle'} motion={false} shadow={false} />;
const Carrot = () => <g><path d="M-3.5 -4H3.5L0 8Z" fill="#f08a3c" stroke="#f08a3c" strokeWidth={2} strokeLinejoin="round" /><path d="M0 -5v-4M0 -5l-3 -3M0 -5l3 -3" stroke={GREEN} strokeWidth={2} strokeLinecap="round" /></g>;

/* ---------------- Livada ---------------- */

/** Rows of three or four fruit; the two at `swap` change places, then the row they make is marked. */
function Crate({ still, rows, swap, under, crate, goal, line }: Way & { rows: ReadonlyArray<readonly (Kind | null)[]>; swap: readonly [P, P]; under?: boolean; crate?: P; goal?: Kind; line: readonly [x: number, y: number, n: number] }) {
  const x0 = goal === undefined ? 48 - (rows[0]!.length * 17) / 2 + 8.5 : 41;
  const spot = ([x, y]: P): P => [x0 + x * 17, 13 + y * 19];
  const [a, b] = swap.map(spot) as [P, P];
  const is = (x: number, y: number, p: P) => p[0] === x && p[1] === y;
  return (
    <>
      <rect x={x0 - 11} y={2} width={rows[0]!.length * 17 + 5} height={rows.length * 19 + 3} rx={6} fill="var(--color-muted)" stroke={WOOD} strokeWidth={2.5} />
      {under && Array.from({ length: line[2] }, (_, i) => { const [x, y] = spot([line[0] + i, line[1]]); return <Show key={i} still={still} from={0.72} off><rect x={x - 8} y={y - 8} width={16} height={16} rx={5} fill="#b5733a" /><path d={`M${x - 5} ${y + 5}L${x + 5} ${y - 5}`} stroke="#e8b27c" strokeWidth={2} /></Show>; })}
      {rows.flatMap((row, y) => row.map((k, x) => {
        if (k === null) return null;
        const p = spot([x, y]);
        const to = is(x, y, swap[0]) ? b : is(x, y, swap[1]) ? a : null;
        return to ? <Go key={`${x}${y}`} still={still} to={[p, p, to]} at={[0, 0.25, 0.5]}><Thing k={k} /></Go> : <At key={`${x}${y}`} x={p[0]} y={p[1]}><Thing k={k} /></At>;
      }))}
      {crate && <Show still={still} from={0.72} off><At x={spot(crate)[0]} y={spot(crate)[1]}><rect x={-8} y={-8} width={16} height={16} rx={2} fill={WOOD} /><path d="M-8 0H8M-8 -5H8M-8 5H8" stroke="#8a5a2c" strokeWidth={1.6} /></At></Show>}
      <Show still={still} from={0.56}><rect x={spot([line[0], line[1]])[0] - 9.5} y={spot([line[0], line[1]])[1] - 9.5} width={line[2] * 17 + 2} height={19} rx={7} fill="none" stroke={GOLD} strokeWidth={3} /></Show>
      {goal !== undefined && <g><rect x={4} y={8} width={22} height={30} rx={6} fill="#fff" stroke={GOLD} strokeWidth={2.5} /><At x={15} y={18}><Thing k={goal} /></At><path d="M9 31l4 4l8 -8" stroke={GREEN} strokeWidth={3} fill="none" strokeLinecap="round" /></g>}
      <Go still={still} to={[a, a, b]} at={[0, 0.25, 0.5]}><Finger /></Go>
    </>
  );
}

/* ---------------- Cosurile ---------------- */

const Basket = ({ x, things, cloth }: { x: number; things: readonly Kind[]; cloth?: number }) => (
  <g>
    <path d={`M${x - 11} 18V57q0 4 4 4h14q4 0 4 -4V18`} fill="#ecc98f" stroke={WOOD} strokeWidth={2.5} strokeLinecap="round" />
    {things.map((k, i) => <At key={i} x={x} y={53 - i * 12}><Thing k={k} r={5} /></At>)}
    {cloth ? <rect x={x - 9} y={59 - cloth * 12} width={18} height={cloth * 12 - 1} rx={3} fill="#d96a6a" /> : null}
  </g>
);
/** A thing goes from one basket to another, over their rims. */
const Hop = ({ still, k, from, to }: Way & { k: Kind; from: P; to: P }) => (
  <Go still={still} to={[from, from, [from[0], 9], [to[0], 9], to]} at={[0, 0.2, 0.35, 0.55, 0.7]}><Thing k={k} r={5} /></Go>
);
const Taps = ({ still, from, to }: Way & { from: P; to: P }) => <Go still={still} to={[from, from, to]} at={[0, 0.3, 0.55]}><Finger /></Go>;
const Bulb = ({ x, y }: { x: number; y: number }) => (
  <At x={x} y={y}><rect x={-18} y={-16} width={36} height={37} rx={9} fill={FOOT} /><rect x={-18} y={-18} width={36} height={36} rx={9} fill={GREEN} />
    <circle cy={-3} r={8} fill="#fff3b0" /><path d="M-4 6H4V10H-4Z" fill="#fff" /><path d="M0 -15v-1M-11 -9l-2 -1M11 -9l2 -1" stroke="#fff3b0" strokeWidth={2.5} strokeLinecap="round" /></At>
);
const Free: Picture = ({ still }) => <><Bulb x={48} y={28} /><Ring still={still} x={48} y={28} r={25} /><Go still={still} to={[[80, 44], [56, 34], [56, 34]]} at={[0, 0.4, 0.8]}><Finger /></Go></>;

/* ---------------- Bulele ---------------- */

type Bubbles = ReadonlyArray<readonly [x: number, y: number, k: Kind]>;
const Bub = ({ k }: { k: Kind }) => <g><circle r={8} fill="#fff" fillOpacity={0.55} stroke="#7fb4dc" strokeWidth={1.4} /><Thing k={k} r={4.4} /></g>;
const Oac = <Pal who="oac" x={48} y={56} size={24} />;
function Pond({ still, there, k, way, falls, flies }: Way & { there: Bubbles; k: Kind; way: readonly P[]; falls?: Bubbles; flies?: P }) {
  const n = way.length;
  return (
    <>
      {Oac}
      {n > 2 && <path d="M91 2V62" stroke={FOOT} strokeWidth={4} strokeLinecap="round" />}
      <path d={`M${way.map((p) => p.join(' ')).join('L')}`} stroke={INK} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="1 6" strokeLinecap="round" fill="none" />
      {there.map(([x, y, q]) => (q === k && !still ? <Show key={`${x}${y}`} still={still} from={0.68} off><At x={x} y={y}><Bub k={q} /></At></Show> : <At key={`${x}${y}`} x={x} y={y}><Bub k={q} /></At>))}
      {falls?.map(([x, y, q]) => <Go key={`${x}${y}`} still={still} to={still ? [[x, y]] : [[x, y], [x, y], [x, 90]]} at={[0, 0.7, 0.95]}><Bub k={q} /></Go>)}
      {flies && <Go still={still} to={still ? [flies] : [flies, flies, [flies[0] + 14, -12]]} at={[0, 0.7, 0.98]}><circle r={7} fill={GOLD} fillOpacity={0.35} /><circle r={3.5} fill={GOLD} /></Go>}
      {still && <At x={way[n - 1]![0]} y={way[n - 1]![1]}><g opacity={0.55}><Bub k={k} /></g></At>}
      <Show still={still} from={0.7} off><Go still={still} to={[way[0]!, ...way]} at={[0, ...way.map((_, i) => 0.25 + (0.37 * i) / (n - 1))]}><Bub k={k} /></Go></Show>
    </>
  );
}

/* ---------------- Bucatelele ---------------- */

type Form = 'tri' | 'sq' | 'round' | 'small' | 'ell';
const FORM: Record<Form, string> = {
  tri: 'M0 -11L12 10H-12Z', sq: 'M-10 -10H10V10H-10Z', round: 'M-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z', small: 'M-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z', ell: 'M-10 -11H0V1H10V11H-10Z',
};
const Hole = ({ f, x, y }: { f: Form; x: number; y: number }) => <path d={FORM[f]} transform={`translate(${x} ${y})`} fill="var(--color-muted)" stroke={INK} strokeWidth={2} strokeDasharray="4 3.5" strokeLinejoin="round" />;
const Piece = ({ f }: { f: Form }) => <path d={FORM[f]} fill="#ef7f45" stroke="#c95f29" strokeWidth={2} strokeLinejoin="round" />;
/** A piece dragged from the left to its outline on the right; its way stays drawn. */
const Fit = ({ still, f, holes, to, big = 1.2 }: Way & { f: Form; holes: ReadonlyArray<readonly [Form, number, number]>; to: P; big?: number }) => (
  <>
    {holes.map(([h, x, y]) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${big})`}><Hole f={h} x={0} y={0} /></g>)}
    <g transform={`translate(20 32) scale(${big})`} opacity={0.3}><Piece f={f} /></g>
    <path d={`M36 32L${to[0] - 17} ${to[1]}`} stroke={INK} strokeOpacity={0.5} strokeWidth={2.4} strokeDasharray="1 6" strokeLinecap="round" />
    <Go still={still} to={[[20, 32], [20, 32], to]} at={[0, 0.25, 0.65]}><g transform={`scale(${big})`}><Piece f={f} /></g><Finger /></Go>
  </>
);

/* ---------------- Camara ---------------- */

const Jar = ({ x, off, children }: { x: number; off?: boolean; children?: ReactNode }) => (
  <g opacity={off ? 0.55 : 1}><rect x={x - 15} y={24} width={30} height={36} rx={7} fill="#d8ebf5" stroke="#7fa9c0" strokeWidth={2.2} /><rect x={x - 12} y={19} width={24} height={6} rx={2.5} fill={WOOD} /><rect x={x - 10.5} y={33} width={21} height={19} rx={3} fill="#fff" stroke={FOOT} strokeWidth={1.4} /><At x={x} y={42.5}>{children}</At></g>
);
const Swatch = ({ c }: { c: string }) => <path d="M-6 2q-1 -7 5 -7q7 0 7 5q0 5 -6 5q-5 0 -6 -3Z" fill={c} />;
/** A thing goes into the jar whose label it fits (the left one). */
const Sorted = ({ still, k, big, left, right }: Way & { k: Kind; big?: boolean; left: ReactNode; right?: ReactNode }) => (
  <>
    <Jar x={30}>{left}</Jar>{right !== undefined && <Jar x={70} off>{right}</Jar>}
    <Go still={still} to={[[60, 10], [60, 10], [34, 8], [30, 11]]} at={[0, 0.25, 0.55, 0.75]}><Thing k={k} r={big ? 9 : 6} /><Finger /></Go>
  </>
);
const Dots = ({ n, all }: { n: number; all?: boolean }) => <>{Array.from({ length: n }, (_, i) => <circle key={i} cx={(i - (n - 1) / 2) * 6} r={2.2} fill={all ? GREEN : PEN} />)}</>;

/* ---------------- Baia ---------------- */

const Bear = <Pal who="martinel" x={38} y={32} size={64} />;
const TOOL: Record<string, ReactNode> = {
  brush: <g><rect x={-9} y={-9} width={18} height={6} rx={2.5} fill="#8a5a2c" /><path d="M-7 -3V4M-3.5 -3V4M0 -3V4M3.5 -3V4M7 -3V4" stroke="#4a7fd6" strokeWidth={2} strokeLinecap="round" /></g>,
  sponge: <g><rect x={-10} y={-7} width={20} height={14} rx={5} fill={GOLD} /><circle cx={-4} cy={-1} r={1.6} fill="#c88f00" /><circle cx={3} cy={2} r={1.9} fill="#c88f00" /></g>,
  shower: <g><path d="M-8 -10H8L5 -4H-5Z" fill="#8fa3b0" /><path d="M-5 0V6M0 0V8M5 0V6" stroke="#4a9fe0" strokeWidth={2.4} strokeLinecap="round" /></g>,
  towel: <g><rect x={-9} y={-9} width={18} height={18} rx={3} fill="#f2f2f2" stroke="#b8c4cc" strokeWidth={1.4} /><path d="M-9 -3H9M-9 3H9" stroke="#e07a9a" strokeWidth={2.2} /></g>,
};
const SPOT: Record<string, ReactNode> = {
  brush: <path d="M-7 3q0 -8 9 -9q1 9 -9 9Z" fill={GREEN} />,
  sponge: <path d="M-8 1q0 -7 7 -7q9 0 9 6q0 7 -8 7q-8 0 -8 -6Z" fill="#6b4423" />,
  shower: <g fill="#fff" stroke="#b8d4e8" strokeWidth={1.2}><circle cx={-4} r={5} /><circle cx={4} cy={1} r={5.5} /><circle cy={-4} r={4.5} /></g>,
  towel: <path d="M-5 0q0 -4 3 -7q3 3 3 7a3 3 0 0 1 -6 0ZM3 4q0 -3 2.5 -6q2.5 3 2.5 6a2.5 2.5 0 0 1 -5 0Z" fill="#4a9fe0" />,
};
const Rub = ({ still, tool }: Way & { tool: string }) => (
  <>
    {Bear}
    <Show still={still} from={0.82} off><At x={46} y={42}>{SPOT[tool === 'hand' ? 'sponge' : tool]}</At></Show>
    <Go still={still} to={[[84, 40], [38, 41], [56, 41], [38, 41], [56, 41]]} at={[0, 0.25, 0.42, 0.6, 0.78]}>{TOOL[tool]}<Finger /></Go>
  </>
);

/* ---------------- Cate sunt?, Istetii ---------------- */

const Num = ({ x, y, n, size = 15, pen = INK }: { x: number; y: number; n: string; size?: number; pen?: string }) => <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={900} fontFamily="var(--font-heading)" fill={pen}>{n}</text>;
/** The finger goes along the things; a number comes over each. */
const Along = ({ still, k = 0, n = 3 }: Way & { k?: Kind; n?: number }) => {
  const x = (i: number) => 48 + (i - (n - 1) / 2) * 25;
  return (
    <>
      {Array.from({ length: n }, (_, i) => <g key={i}><At x={x(i)} y={36}><Thing k={k} r={8.5} /></At><Show still={still} from={0.12 + i * 0.26}><Num x={x(i)} y={18} n={`${i + 1}`} /></Show></g>)}
      <Go still={still} to={Array.from({ length: n }, (_, i): P => [x(i), 42])} at={Array.from({ length: n }, (_, i) => 0.1 + i * 0.26)}><Finger /></Go>
    </>
  );
};
const Bowl = ({ children }: { children?: ReactNode }) => <g>{children}<path d="M34 38H90L84 58q-1 3 -4 3H44q-3 0 -4 -3Z" fill={WOOD} /></g>;
const DotCard = ({ n }: { n: number }) => <g><rect x={4} y={12} width={23} height={38} rx={5} fill="#fff" stroke="#4a7fd6" strokeWidth={2.5} />{Array.from({ length: n }, (_, i) => <circle key={i} cx={15.5} cy={21 + i * 10} r={3.6} fill={PEN} />)}</g>;
const Give = ({ still, how }: Way & { how: 'in' | 'out' }) => (
  <>
    <DotCard n={3} />
    <Bowl>
      <At x={50} y={35}><Thing k={0} r={6.5} /></At><At x={64} y={35}><Thing k={0} r={6.5} /></At>
      {how === 'out' && <At x={78} y={35}><Thing k={0} r={6.5} /></At>}
    </Bowl>
    {how === 'in'
      ? <Go still={still} to={[[78, 8], [78, 8], [78, 33]]} at={[0, 0.3, 0.6]}><Thing k={0} r={6.5} /><Finger /></Go>
      : <Show still={still} from={0.85} off><Go still={still} to={[[71, 24], [71, 24], [90, 4]]} at={[0, 0.3, 0.65]}><Thing k={0} r={6.5} /><Finger /></Go></Show>}
  </>
);
const Pairs2: Picture = ({ still }) => (
  <>
    {[0, 1, 2].map((i) => <g key={i}><At x={18 + i * 20} y={17}><Thing k={0} r={7} /></At>{i < 3 && <At x={18 + i * 20} y={49}><Thing k={3} r={7} /></At>}<Show still={still} from={0.12 + i * 0.18}><path d={`M${18 + i * 20} 27V39`} stroke={INK} strokeWidth={2.5} strokeLinecap="round" /></Show></g>)}
    <At x={78} y={17}><Thing k={0} r={7} /></At><Show still={still} from={0.68}><circle cx={78} cy={17} r={12} fill="none" stroke={GOLD} strokeWidth={3} /></Show>
  </>
);
const Together: Picture = ({ still }) => (
  <>
    {([[16, 20], [16, 44]] as const).map(([x, y]) => <Go key={y} still={still} to={[[x, y], [x, y], [x + 14, y]]} at={[0, 0.2, 0.5]}><Thing k={0} r={7} /></Go>)}
    {([[80, 14], [80, 32], [80, 50]] as const).map(([x, y]) => <Go key={y} still={still} to={[[x, y], [x, y], [x - 24, y]]} at={[0, 0.2, 0.5]}><Thing k={0} r={7} /></Go>)}
    <Show still={still} from={0.55}><rect x={17} y={3} width={54} height={58} rx={16} fill="none" stroke={GOLD} strokeWidth={3} /></Show>
    <Show still={still} from={0.68}><Num x={84} y={38} n="5" size={20} /></Show>
  </>
);
const Row: Picture = ({ still }) => (
  <>
    {[1, 2, 3, 4].map((n, i) => <g key={n}><rect x={3 + i * 23} y={16} width={20} height={30} rx={5} fill="#fff" stroke={i === 3 ? GOLD : '#4a7fd6'} strokeWidth={2.5} strokeDasharray={i === 3 ? '4 3' : undefined} /><Show still={still} from={0.05 + i * 0.2}><text x={13 + i * 23} y={37} textAnchor="middle" fontSize={17} fontWeight={900} fontFamily="var(--font-heading)" fill="#2b3a4a">{n}</text></Show></g>)}
  </>
);
const Fingers: Picture = ({ still }) => (
  <>
    <rect x={26} y={34} width={38} height={26} rx={11} fill="#f3c9a4" /><rect x={62} y={36} width={16} height={9} rx={4.5} fill="#f3c9a4" transform="rotate(-28 62 40)" />
    {[0, 1, 2, 3].map((i) => <g key={i}><rect x={27 + i * 9.4} y={i === 0 || i === 3 ? 16 : 11} width={8} height={30} rx={4} fill="#f3c9a4" /><Show still={still} from={0.08 + i * 0.2}><circle cx={31 + i * 9.4} cy={i === 0 || i === 3 ? 9 : 5} r={3.4} fill={GOLD} /></Show></g>)}
  </>
);
const Waves = ({ still, x, y }: Way & { x: number; y: number }) => <>{[0, 1, 2].map((i) => <Show key={i} still={still} from={0.15 + i * 0.2}><path d={`M${x + i * 8} ${y - 6 - i * 4}q${5 + i * 2} ${6 + i * 4} 0 ${12 + i * 8}`} stroke="#4a7fd6" strokeWidth={3} fill="none" strokeLinecap="round" /></Show>)}</>;
const Say: Picture = ({ still }) => <><Pal x={30} y={32} size={62} talks /><Waves still={still} x={62} y={32} /></>;
const Look: Picture = ({ still }) => (
  <>
    <rect x={26} y={5} width={44} height={36} rx={5} fill="#fff" stroke={WOOD} strokeWidth={3} /><At x={38} y={23}><Thing k={0} r={5} /></At><At x={52} y={23}><Thing k={3} r={5} /></At><circle cx={63} cy={14} r={3} fill={GOLD} />
    <Go still={still} to={[[34, 52], [62, 52], [48, 52]]} at={[0.05, 0.5, 0.9]}><ellipse rx={12} ry={7.5} fill="#fff" stroke={INK} strokeWidth={2.2} /><circle r={4.4} fill="#4a7fd6" /><circle r={2} fill="#1d2b38" /></Go>
  </>
);
const Not: Picture = ({ still }) => (
  <>
    {[0, 1, 2, 3].map((i) => <rect key={i} x={6 + (i % 2) * 44} y={8 + Math.floor(i / 2) * 26} width={40} height={21} rx={6} fill="#fff" stroke="#4a7fd6" strokeWidth={2.2} />)}
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${15 + (i % 2) * 44} ${18.5 + Math.floor(i / 2) * 26}h22`} stroke={FOOT} strokeWidth={4} strokeLinecap="round" />)}
    <Show still={still} from={0.25}><Cross x={26} y={44.5} r={7} /></Show><Show still={still} from={0.5}><Cross x={70} y={18.5} r={7} /></Show>
  </>
);

/* ---------------- Cuvintel ---------------- */

const Stone = ({ x, y, ch, on }: { x: number; y: number; ch: string; on?: boolean }) => <g><circle cx={x} cy={y + 1.5} r={11} fill={on ? '#c88f00' : '#8fa3b0'} /><circle cx={x} cy={y} r={11} fill={on ? '#ffd75e' : '#e6edf2'} /><text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={900} fontFamily="var(--font-heading)" fill="#2b3a4a">{ch}</text></g>;
/** A line drawn through letters that lie side by side. */
const Spell = ({ still, on, off }: Way & { on: ReadonlyArray<readonly [number, number, string]>; off: ReadonlyArray<readonly [number, number, string]> }) => (
  <>
    {off.map(([x, y, c]) => <Stone key={c} x={x} y={y} ch={c} />)}
    {on.map(([x, y, c], i) => <g key={c}><Stone x={x} y={y} ch={c} /><Show still={still} from={0.1 + i * 0.25}>{i > 0 && <path d={`M${on[i - 1]![0]} ${on[i - 1]![1]}L${x} ${y}`} stroke={GOLD} strokeWidth={6} strokeLinecap="round" />}{on.slice(Math.max(0, i - 1), i + 1).map(([a, b, d]) => <Stone key={d} x={a} y={b} ch={d} on />)}</Show></g>)}
    <Go still={still} to={on.map(([x, y]): P => [x, y + 4])} at={on.map((_, i) => 0.1 + i * 0.25)}><Finger /></Go>
  </>
);
const Framed = <g><rect x={8} y={12} width={38} height={38} rx={7} fill="#fff" stroke={WOOD} strokeWidth={3} /><At x={27} y={32}><Thing k={0} r={11} /></At></g>;

/* ---------------- Trosc! ---------------- */

/** A stick held at its middle: bent by moments (`bends`, in px at its ends, reached at `at`), and broken at the end. */
function Stick({ still, bends, times, snap = true, n = 1, extra }: Way & { bends: readonly number[]; times: readonly number[]; snap?: boolean; n?: number; extra?: ReactNode }) {
  const d = (b: number, y: number) => `M8 ${y + b}Q48 ${y - b} 88 ${y + b}`;
  const all = [0, ...bends, bends[bends.length - 1]!];
  const keys = [0, ...times, 1];
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const y = 24 + (i - (n - 1) / 2) * 10;
        const stick = (
          <path d={d(0, y)} stroke={i % 2 ? '#d9a35f' : WOOD} strokeWidth={n > 1 ? 7 : 11} strokeLinecap="round" fill="none">
            {!still && <animate attributeName="d" dur={LOOP} repeatCount="indefinite" values={all.map((b) => d(b, y)).join(';')} keyTimes={keys.join(';')} />}
          </path>
        );
        const broken = <><path d={`M8 ${y + 14}L43 ${y + 1}`} stroke={i % 2 ? '#d9a35f' : WOOD} strokeWidth={n > 1 ? 7 : 11} strokeLinecap="round" /><path d={`M88 ${y + 14}L53 ${y + 1}`} stroke={i % 2 ? '#d9a35f' : WOOD} strokeWidth={n > 1 ? 7 : 11} strokeLinecap="round" /></>;
        const when = 0.74 + i * 0.07;
        return <g key={i}>{snap ? <><Show still={still} from={when} off>{stick}</Show><Show still={still} from={when}>{broken}</Show></> : stick}</g>;
      })}
      {snap && <Show still={still} from={0.76}><path d="M48 6V-1M37 9l-4 -5M59 9l4 -5" transform="translate(0 4)" stroke={GOLD} strokeWidth={3.2} strokeLinecap="round" /></Show>}
      {extra}
      <Go still={still} to={bends.map((b): P => [82, 28 + b])} at={times}><Finger /></Go>
    </>
  );
}

/* ---------------- Eroii ---------------- */

const Face = ({ x, y, who, glow }: { x: number; y: number; who: CharacterId; glow?: boolean }) => <g><rect x={x - 9} y={y - 9} width={18} height={18} rx={6} fill="#fff" stroke={glow ? GOLD : FOOT} strokeWidth={glow ? 3 : 1.6} /><Pal who={who} x={x} y={y} size={16} /></g>;
const TEAM: readonly CharacterId[] = ['tup', 'martinel', 'ilinca', 'oac', 'sori'];
const Spark = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => <At x={x} y={y}><path d={star(r)} fill={GOLD} /></At>;

const DRAWN: Pictures = {
  'blocks.big': ({ still }) => <Patch still={still} rows={['#....', '#....', '##...', '.....', '.....']} patch={BIG} from={[68, 6]} to={[3, 0]} rest={<Cell x={76} y={48} c="#f08a3c" />} />,
  'blocks.row': ({ still }) => <Patch still={still} rows={['.....', '..#..', '##.##', '.#...', '##...']} patch={[[0, 0]]} from={[72, 14]} to={[2, 2]} flash={2} />,
  'blocks.weeds': ({ still }) => <Patch still={still} rows={['#....', '..#..', 'w#.w#', '.....', '.#...']} patch={[[0, 0]]} from={[72, 14]} to={[2, 2]} flash={2} />,
  'blocks.close': ({ still }) => <Patch still={still} rows={['.....', '.....', '#....', '##...', '###..']} patch={[[0, 0], [0, 1], [1, 1]]} from={[68, 10]} to={[2, 2]} />,

  'pairs.near': ({ still }) => <Cards still={still} up={[1, 2]} />,
  'pairs.halves': ({ still }) => <Cards still={still} up={[4, 3]} cut />,
  'pairs.mirror': ({ still }) => <Cards still={still} up={[0, 3]} cut />,
  'pairs.copy': ({ still }) => <Cards still={still} up={[1, 3]} cut />,
  'pairs.belong': ({ still }) => <Cards still={still} up={[1, 6]} face={['friend', 'carrot']} />,
  'pairs.seen': ({ still }) => <Cards still={still} up={[5, 3]} first />,
  'pairs.order': ({ still }) => <Cards still={still} up={[0, 1]} all />,

  'match.three': ({ still }) => <Crate still={still} rows={[[1, 0, 3], [0, 2, 0], [3, 1, 2]]} swap={[[1, 0], [1, 1]]} line={[0, 1, 3]} />,
  'match.pick': ({ still }) => <Crate still={still} goal={0} rows={[[1, 0, 3], [0, 2, 0], [3, 1, 2]]} swap={[[1, 0], [1, 1]]} line={[0, 1, 3]} />,
  'match.leaves': ({ still }) => <Crate still={still} under rows={[[1, 3, 0], [3, 0, 3], [2, 1, 2]]} swap={[[1, 0], [1, 1]]} line={[0, 1, 3]} />,
  'match.crates': ({ still }) => <Crate still={still} rows={[[1, 0, 3, 2], [0, 2, 0, null], [3, 1, 2, 1]]} swap={[[1, 0], [1, 1]]} crate={[3, 1]} line={[0, 1, 3]} />,
  'match.four': ({ still }) => <Crate still={still} rows={[[1, 2, 0, 2], [0, 0, 1, 0], [3, 1, 2, 1]]} swap={[[2, 0], [2, 1]]} line={[0, 1, 4]} />,
  'match.more': ({ still }) => <Crate still={still} rows={[[2, 0, 2], [0, 2, 1], [1, 3, 0]]} swap={[[1, 1], [1, 0]]} line={[0, 0, 3]} />,

  'sort.same': ({ still }) => <><Basket x={16} things={[1, 1]} /><Basket x={48} things={[0, 0]} /><Basket x={80} things={[]} /><Hop still={still} k={0} from={[16, 29]} to={[48, 29]} /><Taps still={still} from={[18, 38]} to={[50, 38]} /></>,
  'sort.full': ({ still }) => <><Basket x={16} things={[1]} /><Basket x={48} things={[0, 3, 3, 0]} /><Basket x={80} things={[0, 0]} /><Cross x={48} y={36} r={10} /><Hop still={still} k={0} from={[16, 41]} to={[80, 29]} /><Taps still={still} from={[18, 44]} to={[82, 44]} /></>,
  'sort.empty': ({ still }) => <><Basket x={16} things={[0, 0, 0]} /><Basket x={48} things={[0]} /><Basket x={80} things={[]} /><Hop still={still} k={1} from={[48, 41]} to={[80, 53]} /><Taps still={still} from={[50, 44]} to={[82, 44]} /></>,
  'sort.cloth': ({ still }) => <><Basket x={24} things={[2, 3]} cloth={1} /><Show still={still} from={0.4} off><rect x={15} y={35} width={18} height={12} rx={3} fill="#d96a6a" /></Show><Basket x={70} things={[1]} /><Hop still={still} k={1} from={[24, 29]} to={[70, 41]} /><Taps still={still} from={[26, 34]} to={[72, 44]} /></>,
  'sort.dead': ({ still }) => <><rect x={30} y={12} width={36} height={39} rx={9} fill={FOOT} /><rect x={30} y={10} width={36} height={38} rx={9} fill={GREEN} /><path d="M41 22l-6 6l6 6M35 28h15a6.5 6.5 0 0 1 0 13h-4" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /><Ring still={still} x={48} y={29} r={26} /><Go still={still} to={[[80, 44], [58, 36], [58, 36]]} at={[0, 0.4, 0.8]}><Finger /></Go></>,
  'sort.free': Free,

  'bubbles.two': ({ still }) => <Pond still={still} there={[[30, 9, 1], [47, 9, 0], [64, 9, 0], [81, 9, 2]]} k={0} way={[[48, 40], [55, 22]]} />,
  'bubbles.swap': ({ still }) => <>{Oac}<At x={39} y={9}><Bub k={0} /></At><At x={56} y={9}><Bub k={0} /></At><Go still={still} to={[[48, 38], [48, 38], [78, 38]]} at={[0, 0.35, 0.65]}><Bub k={1} /></Go><Go still={still} to={[[78, 38], [78, 38], [48, 38]]} at={[0, 0.35, 0.65]}><Bub k={0} /></Go><Go still={still} to={[[86, 44], [79, 40], [79, 40]]} at={[0, 0.3, 0.8]}><Finger /></Go></>,
  'bubbles.wall': ({ still }) => <Pond still={still} there={[[14, 9, 0], [31, 9, 0], [22, 24, 1], [39, 24, 2], [48, 9, 3]]} k={0} way={[[48, 40], [82, 27], [62, 14]]} />,
  'bubbles.hang': ({ still }) => <Pond still={still} there={[[30, 9, 0], [47, 9, 0]]} falls={[[30, 25, 1], [47, 25, 2]]} k={0} way={[[48, 40], [62, 25], [64, 9]]} />,
  'bubbles.flies': ({ still }) => <Pond still={still} there={[[30, 9, 0], [47, 9, 0]]} flies={[38, 24]} k={0} way={[[48, 40], [64, 9]]} />,
  'bubbles.beside': ({ still }) => <><Pond still={still} there={[[30, 9, 1], [47, 9, 3], [81, 9, 2]]} k={0} way={[[48, 40], [64, 9]]} /><At x={14} y={9}><Bub k={2} /></At></>,

  'pieces.shape': ({ still }) => <Fit still={still} f="tri" big={1.05} holes={[['tri', 74, 17], ['sq', 74, 47]]} to={[74, 17]} />,
  'pieces.size': ({ still }) => <Fit still={still} f="round" big={1.15} holes={[['round', 74, 18], ['small', 74, 49]]} to={[74, 18]} />,
  'pieces.turn': ({ still }) => <><g transform="translate(74 32) scale(1.5)"><Hole f="ell" x={0} y={0} /></g><At x={24} y={32}><g transform="rotate(-90) scale(1.5)"><Turn still={still} deg={90} from={0.4} to={0.6}><Piece f="ell" /></Turn></g></At><path d="M40 12a20 20 0 0 1 8 14M48 26l-6 -4M48 26l4 -6" stroke="#4a7fd6" strokeWidth={3} fill="none" strokeLinecap="round" /><Go still={still} to={[[44, 44], [27, 34], [27, 34]]} at={[0, 0.35, 0.75]}><Finger /></Go></>,
  'pieces.place': ({ still }) => <><path d="M10 6H86V58H10Z" fill={INK} fillOpacity={0.28} /><At x={26} y={22}><rect x={-14} y={-14} width={28} height={28} rx={2} fill="#4a7fd6" /></At><Go still={still} to={[[30, 34], [30, 34], [70, 34]]} at={[0, 0.3, 0.65]}><g transform="scale(1.4)"><Piece f="sq" /></g><Finger /></Go></>,
  'pieces.drag': ({ still }) => <Fit still={still} f="sq" big={1.5} holes={[['sq', 74, 32]]} to={[74, 32]} />,

  'tidy.hue': ({ still }) => <Sorted still={still} k={0} left={<Swatch c="#e0524a" />} right={<Swatch c="#4a7fd6" />} />,
  'tidy.size': ({ still }) => <Sorted still={still} k={0} big left={<circle r={7.5} fill={PEN} />} right={<circle r={3} fill={PEN} />} />,
  'tidy.shape': ({ still }) => <Sorted still={still} k={3} left={<path d={star(7)} fill="none" stroke={PEN} strokeWidth={2} />} right={<rect x={-5.5} y={-5.5} width={11} height={11} fill="none" stroke={PEN} strokeWidth={2} />} />,
  'tidy.food': ({ still }) => <Sorted still={still} k={0} left={<Thing k={0} r={5.5} />} right={<g transform="scale(.8)"><Carrot /></g>} />,
  'tidy.two': ({ still }) => <Sorted still={still} k={0} big left={<><At x={-4.5} y={0}><g transform="scale(.7)"><Swatch c="#e0524a" /></g></At><circle cx={5} r={4.6} fill={PEN} /></>} right={<><At x={-4.5} y={0}><g transform="scale(.7)"><Swatch c="#e0524a" /></g></At><circle cx={5} r={2} fill={PEN} /></>} />,
  'tidy.count': ({ still }) => <><Jar x={70} off><Dots n={2} all /></Jar><At x={64} y={28}><Thing k={0} r={4.5} /></At><At x={76} y={28}><Thing k={0} r={4.5} /></At><Jar x={30}><Dots n={3} /></Jar><Go still={still} to={[[58, 9], [58, 9], [34, 8], [30, 11]]} at={[0, 0.25, 0.55, 0.75]}><Thing k={0} /><Finger /></Go></>,
  'tidy.each': ({ still }) => <><Jar x={34}><At x={-5} y={0}><Thing k={0} r={3.4} /></At><At x={5} y={0}><Thing k={3} r={3.4} /></At></Jar><At x={28} y={28}><Thing k={0} r={5} /></At><Go still={still} to={[[78, 12], [78, 12], [44, 9], [41, 12]]} at={[0, 0.25, 0.55, 0.75]}><Thing k={3} r={5} /><Finger /></Go></>,
  'tidy.other': ({ still }) => <><Jar x={18} off><Thing k={0} r={5} /></Jar><Jar x={52} off><Thing k={3} r={5} /></Jar><path d="M70 34H94L91 57q0 3 -3 3H76q-3 0 -3 -3Z" fill={WOOD} /><Go still={still} to={[[36, 9], [36, 9], [78, 9], [82, 14]]} at={[0, 0.25, 0.55, 0.75]}><Thing k={1} /><Finger /></Go></>,
  'tidy.drag': ({ still }) => <Sorted still={still} k={0} left={<Thing k={0} r={5.5} />} />,

  'care.brush': ({ still }) => <Rub still={still} tool="brush" />,
  'care.sponge': ({ still }) => <Rub still={still} tool="sponge" />,
  'care.shower': ({ still }) => <Rub still={still} tool="shower" />,
  'care.towel': ({ still }) => <Rub still={still} tool="towel" />,
  'care.rub': ({ still }) => <Rub still={still} tool="hand" />,
  'care.food': ({ still }) => <><Pal who="martinel" x={28} y={33} size={60} /><path d="M60 14a9 9 0 0 1 17 -4a8 8 0 0 1 9 13a7 7 0 0 1 -9 5H64a8 8 0 0 1 -4 -14Z" fill="#fff" stroke={FOOT} strokeWidth={2} /><circle cx={56} cy={33} r={2.4} fill="#fff" stroke={FOOT} strokeWidth={1.5} /><At x={73} y={18}><g transform="scale(.75)"><Carrot /></g></At><Go still={still} to={[[80, 40], [80, 40], [34, 36]]} at={[0, 0.3, 0.7]}><Carrot /><Finger /></Go></>,

  'howmany.tap': ({ still }) => <Along still={still} />,
  'howmany.count': ({ still }) => <Along still={still} k={3} />,
  'howmany.give': ({ still }) => <Give still={still} how="in" />,
  'howmany.over': ({ still }) => <Give still={still} how="out" />,
  'howmany.under': ({ still }) => <Give still={still} how="in" />,
  'howmany.pairs': Pairs2,
  'howmany.together': Together,
  'howmany.row': Row,

  'quiz.count': ({ still }) => <Along still={still} k={0} />,
  'quiz.fingers': Fingers,
  'quiz.say': Say,
  'quiz.look': Look,
  'quiz.not': Not,

  'words.say': ({ still }) => <><Pal x={26} y={33} size={60} talks /><path d="M52 12q0 -7 7 -7h26q7 0 7 7v20q0 7 -7 7H64l-9 8v-9q-3 -1 -3 -6Z" fill="#fff" stroke={FOOT} strokeWidth={2} /><Show still={still} from={0.25}><Num x={64} y={29} n="M" size={19} pen={PEN} /></Show><Show still={still} from={0.5}><circle cx={77} cy={25} r={2} fill={PEN} /><circle cx={84} cy={25} r={2} fill={PEN} /></Show></>,
  'words.picture': ({ still }) => <>{Framed}<Waves still={still} x={58} y={32} /><Go still={still} to={[[46, 44], [30, 36], [30, 36]]} at={[0, 0.2, 0.8]}><Finger /></Go></>,
  'words.near': ({ still }) => <Spell still={still} on={[[16, 18, 'M'], [38, 14, 'A'], [58, 22, 'C']]} off={[[82, 48, 'R'], [84, 16, 'I']]} />,
  'words.free': Free,
  'words.any': ({ still }) => <><path d="M34 14H62V20q5 3 5 9v24q0 7 -7 7H36q-7 0 -7 -7V29q0 -6 5 -9Z" fill="#d8ebf5" stroke="#7fa9c0" strokeWidth={2.4} /><path d="M37 50h22M37 42h22" stroke={GREEN} strokeWidth={5} strokeLinecap="round" /><Go still={still} to={[[48, -6], [48, -6], [48, 34]]} at={[0, 0.15, 0.6]}><rect x={-12} y={-3} width={24} height={6} rx={3} fill="#f08a3c" /></Go><Show still={still} from={0.7}><Spark x={78} y={18} /></Show></>,

  'snap.plain': ({ still }) => <Stick still={still} bends={[0, 14, 14]} times={[0.2, 0.7, 0.9]} />,
  'snap.brisk': ({ still }) => <Stick still={still} bends={[0, 0, 15]} times={[0.3, 0.6, 0.72]} extra={<Show still={still} from={0.58}><path d="M72 8h12M68 15h12" stroke={INK} strokeWidth={2.5} strokeLinecap="round" /></Show>} />,
  'snap.gentle': ({ still }) => <Stick still={still} bends={[4, 8, 12]} times={[0.25, 0.5, 0.73]} extra={<path d="M10 56h6M24 56h6M38 56h6" stroke={INK} strokeWidth={3} strokeLinecap="round" />} />,
  'snap.hold': ({ still }) => <Stick still={still} bends={[9, 9, 9]} times={[0.25, 0.5, 0.73]} extra={<><path d="M66 38h10" stroke={GREEN} strokeWidth={3.6} strokeLinecap="round" /><path d="M66 38l-5 -4v8Z" fill={GREEN} /></>} />,
  'snap.order': ({ still }) => <Stick still={still} snap={false} bends={[0, 0, 0]} times={[0.2, 0.5, 0.9]} extra={<><path d="M34 20v12M62 20v12" stroke="#7a4f25" strokeWidth={2.4} strokeDasharray="3 2" /><circle cx={34} cy={42} r={2.8} fill={INK} /><circle cx={59} cy={42} r={2.8} fill={INK} /><circle cx={66} cy={42} r={2.8} fill={INK} /><Show still={still} from={0.2}><circle cx={34} cy={26} r={11} fill="none" stroke={GOLD} strokeWidth={3} /></Show><Show still={still} from={0.6}><circle cx={62} cy={26} r={11} fill="none" stroke={GOLD} strokeWidth={3} /></Show></>} />,
  'snap.fits': ({ still }) => <><rect x={8} y={10} width={80} height={14} rx={7} fill={WOOD} /><path d="M60 8v18" stroke="#7a4f25" strokeWidth={2.4} strokeDasharray="3 2" /><rect x={34} y={40} width={28} height={14} rx={7} fill="none" stroke={INK} strokeWidth={2.2} strokeDasharray="4 3" /><Show still={still} from={0.4}><rect x={59} y={7} width={32} height={20} rx={9} fill="none" stroke={GOLD} strokeWidth={3} /></Show><Go still={still} to={[[74, 20], [74, 20], [48, 42]]} at={[0, 0.5, 0.75]}><Finger /></Go></>,
  'snap.beat': ({ still }) => <Stick still={still} bends={[0, 0, 14]} times={[0.3, 0.62, 0.73]} extra={<><path d="M48 16v20" stroke="#7a4f25" strokeWidth={2.4} strokeDasharray="3 2" /><Go still={still} to={[[14, 8], [48, 8], [48, 8]]} at={[0.05, 0.6, 0.8]}><circle r={7} fill={GOLD} fillOpacity={0.35} /><circle r={3.6} fill={GOLD} /></Go></>} />,
  'snap.fro': ({ still }) => <Stick still={still} bends={[10, -10, 10, -10]} times={[0.17, 0.35, 0.52, 0.72]} extra={<path d="M22 44v14M18 48l4 -4l4 4M18 54l4 4l4 -4" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />} />,
  'snap.spring': ({ still }) => <Stick still={still} bends={[5, 10, 15]} times={[0.3, 0.5, 0.72]} extra={<path d="M22 42v17M17 54l5 5l5 -5" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />} />,
  'snap.pile': ({ still }) => <Stick still={still} n={3} bends={[5, 10, 14]} times={[0.25, 0.5, 0.74]} />,
  'snap.heave': ({ still }) => <><Stick still={still} bends={[0, 13, 13]} times={[0.25, 0.65, 0.9]} /><Go still={still} to={[[13, 34], [13, 47], [13, 47]]} at={[0.25, 0.65, 0.9]}><Pal size={26} /></Go></>,

  'heroes.best': ({ still }) => <><rect x={18} y={43} width={60} height={18} rx={7} fill={FOOT} /><rect x={18} y={41} width={60} height={18} rx={7} fill={GOLD} /><Spark x={32} y={50} r={6} /><path d="M42 50h28" stroke="#5a3d00" strokeWidth={4} strokeLinecap="round" />{TEAM.map((c, i) => <Show key={c} still={still} from={0.4 + i * 0.07}><Face x={12 + i * 18} y={i % 2 ? 26 : 14} who={c} /></Show>)}<Show still={still} from={0.4} off><Go still={still} to={[[76, 44], [62, 44]]} at={[0, 0.3]}><Finger /></Go></Show></>,
  'heroes.go': ({ still }) => <>{TEAM.map((c, i) => <Face key={c} x={12 + i * 18} y={i % 2 ? 26 : 14} who={c} />)}<rect x={26} y={41} width={44} height={20} rx={8} fill="#3f8f2f" /><rect x={26} y={39} width={44} height={19} rx={8} fill="#5cb84a" /><path d="M43 43l9 5.5l-9 5.5Z" fill="#fff" stroke="#fff" strokeWidth={2} strokeLinejoin="round" /><Go still={still} to={[[80, 44], [62, 44], [62, 44]]} at={[0, 0.4, 0.9]}><Finger /></Go></>,
  'heroes.spark': ({ still }) => <>{TEAM.slice(0, 3).map((c, i) => <Face key={c} x={20 + i * 28} y={42} who={c} glow={i === 1} />)}<Ring still={still} x={48} y={42} r={15} /><Go still={still} to={[[70, 44], [52, 43], [52, 43]]} at={[0, 0.35, 0.9]}><Finger /></Go><Show still={still} from={0.45}><Spark x={48} y={15} r={12} /></Show></>,
};

/** By the key of the line (tips.board.*.ts). */
export const PICTURES_BOARD: Pictures = Object.fromEntries(Object.entries(DRAWN).map(([tell, Drawn]): [string, Picture] => [tell, ({ still }) => (
  <svg viewBox="0 0 96 64" width={96} height={64} aria-hidden data-picture={tell}><Drawn still={still} /></svg>
)]));
