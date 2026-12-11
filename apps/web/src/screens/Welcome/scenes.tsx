import type { ReactNode } from 'react';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { Carrot } from '@/ui/stickers/Carrot';
import { Sticker } from '@/ui/Sticker';
import css from './scenes.module.css';

/*
 * The three looping dioramas of the landing tiles. Painted art: palette colours are written as SVG attributes, the
 * motion lives in scenes.module.css (transforms and opacity only). Every scene is decorative (aria-hidden) and runs
 * only while its tile is on screen (`data-live` on the tile, set by useInView).
 */
const v = (n: string) => `var(${n})`;

/* ---- Țup's path: a 5 × 3 meadow grid, an arrow on every step, Țup hops to the carrot and cheers ---- */
const CELL = 80; const X0 = 50; const Y0 = 56;
const STEPS: Array<[number, number, 'right' | 'up']> = [[0, 2, 'right'], [1, 2, 'right'], [2, 2, 'up'], [2, 1, 'right'], [3, 1, 'up'], [3, 0, 'right']];
const centre = (c: number, r: number) => [X0 + CELL * c + CELL / 2, Y0 + CELL * r + CELL / 2] as const;
const TRAIL = [...STEPS.map(([c, r]) => centre(c, r)), centre(4, 0)].map(([x, y]) => `${x},${y}`).join(' ');

function Arrow({ c, r, dir }: { c: number; r: number; dir: 'right' | 'up' }) {
  const [x, y] = centre(c, r);
  return (
    <g transform={`translate(${x} ${y}) rotate(${dir === 'up' ? -90 : 0})`} opacity="0.9">
      <circle r="17" fill={v(dir === 'up' ? '--dir-up' : '--dir-right')} />
      <path d="M-6 -8 L5 0 L-6 8" fill="none" stroke={v('--white')} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function PathScene() {
  return (
    <div className={css.scene}>
      <svg viewBox="0 0 500 500" className={css.art} focusable="false">
        {Array.from({ length: 15 }, (_, i) => (
          <g key={i}>
            <rect x={X0 + CELL * (i % 5) + 4} y={Y0 + CELL * Math.floor(i / 5) + 9} width={CELL - 8} height={CELL - 8} rx="16" fill={v('--grass-500')} opacity="0.55" />
            <rect x={X0 + CELL * (i % 5) + 4} y={Y0 + CELL * Math.floor(i / 5) + 4} width={CELL - 8} height={CELL - 8} rx="16" fill={v('--grass-300')} opacity="0.9" />
          </g>
        ))}
        <polyline className={css.trail} points={TRAIL} fill="none" stroke={v('--sun-100')} strokeWidth="22" strokeLinecap="round" strokeLinejoin="round"
          pathLength={100} />
        {STEPS.map(([c, r, d]) => <Arrow key={`${c}-${r}`} c={c} r={r} dir={d} />)}
        <g className={css.carrot}>
          <svg x={X0 + CELL * 4} y={Y0} width={CELL} height={CELL} viewBox="0 0 100 100" overflow="visible"><Carrot /></svg>
        </g>
        <g className={css.sparkles}>
          {([[-34, -30], [36, -26], [0, -46]] as const).map(([dx, dy], i) => (
            <path key={i} transform={`translate(${centre(4, 0)[0] + dx} ${centre(4, 0)[1] + dy})`} d="M0 -9 L2.5 -2.5 L9 0 L2.5 2.5 L0 9 L-2.5 2.5 L-9 0 L-2.5 -2.5 Z"
              fill={v('--sun-400')} style={{ animationDelay: `${i * 60}ms` }} />
          ))}
        </g>
      </svg>
      <div className={css.hopper}><div className={css.hop}><CharacterRenderer character="tup" size={96} idle /></div></div>
    </div>
  );
}

/* ---- Martinel's balance: 5 on the left, 2 on the right; a 3 drops in, the beam swings and settles level ---- */
function Block({ x, y, w, n, face, edge }: { x: number; y: number; w: number; n: number; face: string; edge: string }) {
  return (
    <g>
      <rect x={x} y={y + 6} width={w} height="44" rx="10" fill={v(edge)} />
      <rect x={x} y={y} width={w} height="44" rx="10" fill={v(face)} />
      <text x={x + w / 2} y={y + 33} textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="30" fill={v('--white')}>{n}</text>
    </g>
  );
}

function Pan({ x, children }: { x: number; children?: ReactNode }) {
  return (
    <g>
      <path d={`M${x} 150 L${x - 46} 236 M${x} 150 L${x + 46} 236`} stroke={v('--wood-800')} strokeWidth="3" opacity="0.7" />
      {children}
      <path d={`M${x - 62} 236 H${x + 62} Q${x + 56} 262 ${x} 264 Q${x - 56} 262 ${x - 62} 236 Z`} fill={v('--stone-500')} />
      <rect x={x - 64} y="230" width="128" height="10" rx="5" fill={v('--stone-300')} />
    </g>
  );
}

export function BalanceScene() {
  const PX = 314; const ARM = 112;
  return (
    <div className={css.scene}>
      <svg viewBox="0 0 500 500" className={css.art} focusable="false">
        <ellipse cx={PX} cy="338" rx="120" ry="18" fill={v('--water-600')} opacity="0.18" />
        <path d={`M${PX - 16} 150 L${PX - 30} 336 H${PX + 30} L${PX + 16} 150 Z`} fill={v('--wood-600')} />
        <rect x={PX - 70} y="320" width="140" height="22" rx="11" fill={v('--wood-800')} />
        <g className={css.beam} style={{ transformOrigin: `${PX}px 150px` }}>
          <rect x={PX - ARM - 20} y="142" width={2 * ARM + 40} height="16" rx="8" fill={v('--wood-800')} />
        </g>
        <g className={css.panLeft}>
          <Pan x={PX - ARM}><Block x={PX - ARM - 40} y={186} w={80} n={5} face="--carrot-500" edge="--carrot-700" /></Pan>
        </g>
        <g className={css.panRight}>
          <Pan x={PX + ARM}>
            <Block x={PX + ARM - 34} y={186} w={34} n={2} face="--sky-400" edge="--water-600" />
            <g className={css.drop}><Block x={PX + ARM + 2} y={186} w={44} n={3} face="--leaf-500" edge="--grass-700" /></g>
          </Pan>
        </g>
        <circle cx={PX} cy="150" r="13" fill={v('--sun-400')} />
        <g className={css.equals} style={{ transformOrigin: `${PX}px 86px` }}>
          <circle cx={PX} cy="86" r="34" fill={v('--success-500')} />
          <rect x={PX - 15} y="72" width="30" height="8" rx="4" fill={v('--white')} />
          <rect x={PX - 15} y="92" width="30" height="8" rx="4" fill={v('--white')} />
        </g>
      </svg>
      <div className={css.bear}><CharacterRenderer character="martinel" size={118} idle /></div>
    </div>
  );
}

/* ---- The album: a fan of stickers bobbing; a new one drops in with a sparkle ---- */
const FAN = ['apple/sun', 'carrot/violet', 'scale/mint', 'butterfly/sun', 'number-block/violet'];

export function AlbumScene() {
  return (
    <div className={css.scene}>
      <div className={css.fan}>
        {FAN.map((id, i) => (
          <span key={id} className={css.fanItem} style={{ '--_i': i - 2 } as React.CSSProperties}><Sticker id={id} size="fill" /></span>
        ))}
        <span className={css.newcomer}><Sticker id="bear-paw/mint" size="fill" /></span>
      </div>
    </div>
  );
}
