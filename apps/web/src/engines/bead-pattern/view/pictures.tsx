import type { ReactNode } from 'react';
import { SlabShape } from '@/engine-kit/art/Slab';
import css from './Scene.module.css';

/*
 * The story pictures (games plan §2.C, „New art”): egg, chick, hen, seed, sprout, tree, apples, each on a cream card
 * in a 0…100 box. Soft-3D like the stickers: flat palette colours, a highlight and a darker underside per part.
 */
const v = (n: string) => `var(${n})`;
const O = { stroke: v('--ink-900'), strokeWidth: 2.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

const Soil = () => (
  <>
    <path d="M8 86C22 74 40 72 50 72C62 72 80 74 92 86Z" fill={v('--earth-500')} />
    <path d="M8 86C22 78 40 76 50 76C62 76 80 78 92 86Z" fill={v('--earth-700')} opacity="0.35" />
  </>
);
const Nest = () => (
  <>
    <path d="M16 70C20 88 80 88 84 70C70 78 30 78 16 70Z" fill={v('--wood-600')} />
    <path d="M18 71C30 77 70 77 82 71M22 76C34 82 66 82 78 76M26 80L36 84M48 81L58 85M66 80L74 83" stroke={v('--wood-400')} strokeWidth="2.2" fill="none" strokeLinecap="round" />
  </>
);
const Egg = ({ x = 50, y = 50, s = 1 }: { x?: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -26C14 -26 22 -6 22 6C22 18 12 26 0 26C-12 26 -22 18 -22 6C-22 -6 -14 -26 0 -26Z" fill={v('--cream-50')} {...O} />
    <path d="M-12 -12C-9 -18 -5 -21 -1 -22" stroke={v('--white')} strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M10 18C4 22 -6 22 -12 18" stroke={v('--stone-300')} strokeWidth="4" fill="none" strokeLinecap="round" />
  </g>
);
const Chick = () => (
  <g>
    <path d="M30 80L70 80L64 88H36Z" fill={v('--cream-50')} {...O} />
    <path d="M30 80L36 72L42 80L48 72L54 80L60 72L66 80" fill={v('--cream-50')} {...O} />
    <path d="M50 30C64 30 70 42 68 52C78 56 80 70 70 76C62 82 38 82 30 76C22 68 26 56 34 52C30 40 38 30 50 30Z" fill={v('--sun-400')} {...O} />
    <path d="M36 62C42 58 50 62 50 68" fill="none" stroke={v('--sun-600')} strokeWidth="3" strokeLinecap="round" />
    <path d="M56 42L66 46L56 50Z" fill={v('--carrot-500')} {...O} />
    <circle cx="51" cy="42" r="3.2" fill={v('--ink-900')} />
    <circle cx="52" cy="41" r="1" fill={v('--white')} />
    <circle cx="44" cy="48" r="3.5" fill={v('--blush')} opacity="0.6" />
    <path d="M44 31C44 25 50 24 50 30" fill="none" stroke={v('--sun-600')} strokeWidth="3" strokeLinecap="round" />
  </g>
);
const Hen = () => (
  <g>
    <path d="M40 84V76M56 84V76M36 84H44M52 84H60" stroke={v('--carrot-700')} strokeWidth="3.5" strokeLinecap="round" />
    <path d="M18 40C24 46 26 54 26 58C24 70 34 80 52 80C70 80 80 70 78 56C76 44 70 40 66 32C62 22 52 18 46 24C42 28 44 36 40 42C34 40 26 36 18 40Z" fill={v('--earth-500')} {...O} />
    <path d="M18 40C14 30 20 22 26 28C26 20 34 20 34 30" fill={v('--earth-700')} {...O} />
    <path d="M40 58C48 52 62 54 66 64C58 70 46 68 40 58Z" fill={v('--earth-300')} {...O} />
    <path d="M46 24C46 16 52 14 54 20C56 12 64 14 62 22C68 20 70 28 64 30" fill={v('--apple-500')} {...O} />
    <path d="M66 36L76 40L66 43Z" fill={v('--sun-400')} {...O} />
    <path d="M64 44C66 50 62 52 60 48" fill={v('--apple-500')} {...O} />
    <circle cx="58" cy="34" r="3.2" fill={v('--ink-900')} />
    <circle cx="59" cy="33" r="1" fill={v('--white')} />
  </g>
);
const Seed = () => (
  <g>
    <Soil />
    <path d="M50 58C60 58 66 64 64 70C62 76 54 78 48 76C40 74 36 68 38 63C40 60 44 58 50 58Z" fill={v('--wood-600')} {...O} />
    <path d="M44 64C48 62 54 62 58 64" stroke={v('--wood-400')} strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M24 82l3 -2M70 80l4 1M40 84l2 -1" stroke={v('--earth-300')} strokeWidth="2.5" strokeLinecap="round" />
  </g>
);
const Leaf = ({ d }: { d: string }) => <path d={d} fill={v('--leaf-500')} {...O} />;
const Sprout = () => (
  <g>
    <Soil />
    <path d="M50 76C50 64 50 54 51 44" stroke={v('--grass-700')} strokeWidth="4" fill="none" strokeLinecap="round" />
    <Leaf d="M50 50C40 52 30 46 28 36C40 34 48 40 50 50Z" />
    <Leaf d="M51 46C58 40 70 38 76 44C70 54 58 54 51 46Z" />
    <path d="M34 39C40 41 45 45 48 49M70 45C64 46 58 47 54 47" stroke={v('--grass-300')} strokeWidth="2" fill="none" strokeLinecap="round" />
  </g>
);
const Tree = ({ apples }: { apples: boolean }) => (
  <g>
    <Soil />
    <path d="M45 80C47 70 47 60 46 50L54 50C53 60 53 70 55 80Z" fill={v('--wood-600')} {...O} />
    <path d="M50 12C64 12 72 20 72 28C82 32 84 46 76 54C72 62 60 64 50 60C40 64 28 62 24 54C16 46 18 32 28 28C28 20 36 12 50 12Z" fill={v('--leaf-500')} {...O} />
    <path d="M34 24C38 18 46 16 52 17" stroke={v('--grass-300')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
    {apples && [[36, 38], [56, 30], [64, 48], [44, 52], [28, 50]].map(([x, y], i) => (
      <g key={i}>
        <circle cx={x} cy={y} r="6.5" fill={v('--apple-500')} {...O} />
        <circle cx={x! - 2} cy={y! - 2} r="1.8" fill={v('--white')} opacity="0.7" />
      </g>
    ))}
  </g>
);

const ART: Record<string, () => ReactNode> = {
  egg: () => <><Nest /><Egg x={50} y={52} /></>,
  chick: () => <Chick />,
  hen: () => <Hen />,
  seed: () => <Seed />,
  sprout: () => <Sprout />,
  tree: () => <Tree apples={false} />,
  apples: () => <Tree apples />,
};

/** A story picture on its card: a thin slab (D-120), cream on a wooden edge, lit from the top left. */
export function Picture({ name }: { name: string }) {
  const Art = ART[name] ?? ART.egg!;
  return (
    <svg className={css.card} viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" focusable="false" data-picture={name}>
      <SlabShape x={3} y={2} width={94} height={97} r={12} face="--cream-50" edge="--wood-400" depth={6} flat>
        <rect className={css.cardFace} x="3" y="2" width="94" height="91" rx="12" />
      </SlabShape>
      <rect className={css.cardInner} x="9" y="8" width="82" height="80" rx="8" />
      <Art />
    </svg>
  );
}
