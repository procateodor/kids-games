import type { ReactNode } from 'react';
import { circle, ellipse, HI, Part as P, PaintScope, rrect } from '@/ui/stickers/paint';
import type { PictureId } from '../logic/words';

/*
 * The word pictures of „Cuvintele Ilincăi” (games plan §2.B, „Picture library”), each in a 0…100 box, in the stickers'
 * soft-3D paint (one light from the top left per part; ink outlines instead in the contrast theme). Everyday things a
 * child names at once: apples, pears, a carrot, a butterfly, a bunny, a bear and a bear cub, a sack, a cloud, a tree,
 * a house, a toy cube, the scales and the village well; for the word chains and the long words (D-120) a table, a bar
 * of soap, a cat, a puppy, a tulip, a swing, a fish, a phone, pyjamas, a ladybird and a toy car.
 */
const v = (n: string) => `var(${n})`;
const line = (d: string, stroke: string, w = 3) => <path d={d} stroke={stroke} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
const gloss = (cx: number, cy: number, rx: number, ry: number, rot = -30) => <path d={ellipse(cx, cy, rx, ry)} fill={HI} opacity="0.7" transform={`rotate(${rot} ${cx} ${cy})`} />;
const eyes = (x1: number, x2: number, y: number, r = 3) => (
  <g>
    <circle cx={x1} cy={y} r={r} fill={v('--ink-900')} /><circle cx={x2} cy={y} r={r} fill={v('--ink-900')} />
    <circle cx={x1 - r / 3} cy={y - r / 3} r={r / 3} fill={v('--white')} /><circle cx={x2 - r / 3} cy={y - r / 3} r={r / 3} fill={v('--white')} />
  </g>
);

const apple = (x: number, y: number, s: number) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <P d="M0 -14C-8 -22 -26 -20 -26 0C-26 18 -12 28 0 24C12 28 26 18 26 0C26 -20 8 -22 0 -14Z" fill={v('--apple-500')} />
    {line('M0 -14C0 -20 2 -24 5 -27', v('--wood-800'), 3.2)}
    <P d="M4 -22C10 -30 20 -28 22 -24C16 -18 8 -18 4 -22Z" fill={v('--leaf-500')} />
    {gloss(-13, -6, 5, 3)}
  </g>
);
const pear = (x: number, y: number, s: number) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <P d="M0 -28C-8 -28 -10 -16 -12 -8C-24 -2 -26 22 -12 28C-6 31 6 31 12 28C26 22 24 -2 12 -8C10 -16 8 -28 0 -28Z" fill={v('--grass-300')} />
    {line('M0 -28C0 -33 2 -36 4 -38', v('--wood-800'), 3)}
    <P d="M3 -33C9 -40 18 -38 19 -34C14 -29 7 -29 3 -33Z" fill={v('--leaf-500')} />
    {gloss(-12, 6, 4, 7, 10)}
  </g>
);

const ART: Record<PictureId, () => ReactNode> = {
  mere: () => <>{apple(34, 58, 1)}{apple(66, 56, 1.05)}</>,
  pere: () => <>{pear(36, 56, 1)}{pear(66, 54, 1.05)}</>,
  morcov: () => (
    <g transform="rotate(-35 50 50)">
      <P d="M50 92C44 80 36 52 36 36C36 26 42 22 50 22C58 22 64 26 64 36C64 52 56 80 50 92Z" fill={v('--carrot-500')} />
      {line('M40 44H47M53 56H60M42 66H48M52 76H56', v('--carrot-700'), 2.6)}
      <P d="M50 24C44 12 38 6 32 6C36 12 40 18 46 24ZM50 24C50 10 52 2 56 0C56 10 54 18 52 24ZM52 24C60 12 68 8 74 10C68 14 62 20 54 26Z" fill={v('--grass-500')} />
      {gloss(42, 38, 3, 9, 8)}
    </g>
  ),
  fluture: () => (
    <g>
      <P d="M48 46C36 18 10 14 12 34C14 50 30 54 48 50Z" fill={v('--violet-300')} />
      <P d="M52 46C64 18 90 14 88 34C86 50 70 54 52 50Z" fill={v('--violet-300')} />
      <P d="M48 52C34 54 20 66 28 78C36 88 46 72 48 56Z" fill={v('--sun-400')} />
      <P d="M52 52C66 54 80 66 72 78C64 88 54 72 52 56Z" fill={v('--sun-400')} />
      <circle cx="26" cy="32" r="5" fill={v('--sun-400')} /><circle cx="74" cy="32" r="5" fill={v('--sun-400')} />
      <circle cx="33" cy="72" r="3.6" fill={v('--apple-500')} /><circle cx="67" cy="72" r="3.6" fill={v('--apple-500')} />
      <P d={ellipse(50, 56, 5, 20)} fill={v('--night-700')} />
      {line('M48 38C44 28 40 24 36 22M52 38C56 28 60 24 64 22', v('--night-700'), 2.4)}
      <circle cx="36" cy="22" r="2.6" fill={v('--night-700')} /><circle cx="64" cy="22" r="2.6" fill={v('--night-700')} />
    </g>
  ),
  iepuras: () => (
    <g>
      <P d="M38 40C30 14 34 4 40 4C46 4 48 18 46 40ZM62 40C70 14 66 4 60 4C54 4 52 18 54 40Z" fill={v('--fur-100')} />
      <path d="M40 34C36 18 38 10 40 10C43 10 44 20 43 34ZM60 34C64 18 62 10 60 10C57 10 56 20 57 34Z" fill={v('--ear-pink')} />
      <P d={ellipse(50, 78, 24, 18)} fill={v('--fur-100')} />
      <P d={ellipse(50, 50, 22, 19)} fill={v('--fur-100')} />
      {eyes(42, 58, 48, 3.4)}
      <path d="M47 56H53L50 59Z" fill={v('--ear-pink')} />
      <circle cx="37" cy="56" r="3.6" fill={v('--blush')} opacity="0.6" /><circle cx="63" cy="56" r="3.6" fill={v('--blush')} opacity="0.6" />
      {line('M50 59C49 62 46 62 45 61M50 59C51 62 54 62 55 61', v('--ink-700'), 1.6)}
    </g>
  ),
  urs: () => (
    <g>
      <P d={circle(28, 26, 9)} fill={v('--bear-500')} /><P d={circle(72, 26, 9)} fill={v('--bear-500')} />
      <P d="M50 50C30 50 20 66 22 84C24 94 76 94 78 84C80 66 70 50 50 50Z" fill={v('--bear-700')} />
      <P d={ellipse(50, 40, 28, 24)} fill={v('--bear-500')} />
      <circle cx="28" cy="26" r="4" fill={v('--muzzle-200')} /><circle cx="72" cy="26" r="4" fill={v('--muzzle-200')} />
      <P d={ellipse(50, 50, 11, 8)} fill={v('--muzzle-200')} />
      {eyes(40, 60, 36, 3.2)}
      <ellipse cx="50" cy="46" rx="4" ry="3" fill={v('--ink-900')} />
      <P d={ellipse(34, 84, 9, 6)} fill={v('--bear-500')} /><P d={ellipse(66, 84, 9, 6)} fill={v('--bear-500')} />
    </g>
  ),
  ursulet: () => (
    <g>
      <P d={circle(34, 34, 8)} fill={v('--bear-500')} /><P d={circle(66, 34, 8)} fill={v('--bear-500')} />
      <P d={ellipse(50, 76, 20, 17)} fill={v('--bear-500')} />
      <P d={ellipse(50, 78, 11, 10)} fill={v('--muzzle-200')} />
      <P d={circle(50, 50, 21)} fill={v('--bear-500')} />
      <P d={ellipse(50, 58, 9, 7)} fill={v('--muzzle-200')} />
      {eyes(42, 58, 48, 3)}
      <ellipse cx="50" cy="55" rx="3.4" ry="2.6" fill={v('--ink-900')} />
      <P d="M50 68L36 61L36 75ZM50 68L64 61L64 75Z" fill={v('--apple-500')} />
      <P d={circle(50, 68, 3.6)} fill={v('--apple-700')} />
      <circle cx="37" cy="58" r="3" fill={v('--blush')} opacity="0.55" /><circle cx="63" cy="58" r="3" fill={v('--blush')} opacity="0.55" />
    </g>
  ),
  sac: () => (
    <g>
      <P d="M36 30C24 40 18 60 22 76C26 90 74 90 78 76C82 60 76 40 64 30Z" fill={v('--earth-300')} />
      <P d="M36 30C32 22 36 14 42 18C46 12 54 12 58 18C64 14 68 22 64 30Z" fill={v('--earth-300')} />
      <path d="M34 30C44 34 56 34 66 30" stroke={v('--apple-500')} strokeWidth="4.5" strokeLinecap="round" fill="none" />
      {line('M32 50C36 60 34 72 36 80M50 44V84M66 50C64 60 66 72 64 80', v('--earth-500'), 1.6)}
      {apple(46, 56, 0.34)}{apple(58, 62, 0.3)}
    </g>
  ),
  nor: () => (
    <g>
      <P d="M24 70C12 70 10 54 22 52C20 40 34 34 42 42C46 28 66 26 70 42C82 38 92 50 84 60C92 66 86 76 76 72Z" fill={v('--white')} />
      <path d="M24 70H76" stroke={v('--sky-200')} strokeWidth="6" strokeLinecap="round" />
      {gloss(40, 46, 8, 4, -16)}
    </g>
  ),
  copac: () => (
    <g>
      <P d="M44 92C46 80 46 64 44 54H56C54 64 54 80 56 92Z" fill={v('--wood-600')} />
      <P d="M50 10C70 10 84 24 82 40C88 50 80 64 66 62C60 68 40 68 34 62C20 64 12 50 18 40C16 24 30 10 50 10Z" fill={v('--grass-500')} />
      {[[36, 32], [62, 28], [50, 48], [70, 50], [28, 50]].map(([x, y]) => <P key={`${x}`} d={circle(x!, y!, 4.2)} fill={v('--apple-500')} />)}
      {gloss(36, 22, 9, 5, -24)}
    </g>
  ),
  casa: () => (
    <g>
      <P d={rrect(22, 46, 56, 42, 4)} fill={v('--cream-100')} />
      <P d="M14 50L50 18L86 50Z" fill={v('--apple-500')} />
      <P d={rrect(44, 62, 14, 26, 3)} fill={v('--wood-600')} />
      <P d={rrect(28, 56, 12, 12, 2)} fill={v('--sky-200')} />
      <P d={rrect(62, 56, 12, 12, 2)} fill={v('--sky-200')} />
      {line('M34 56V68M28 62H40M68 56V68M62 62H74', v('--wood-600'), 1.8)}
      <P d={rrect(64, 24, 8, 16, 1)} fill={v('--stone-500')} />
    </g>
  ),
  cub: () => (
    <g>
      <P d="M50 18L82 32L50 46L18 32Z" fill={v('--sun-400')} />
      <P d="M18 32L50 46V84L18 70Z" fill={v('--dir-up')} />
      <P d="M82 32L50 46V84L82 70Z" fill={v('--apple-500')} />
      <path d="M34 50L37 57L44 57L38 61L41 68L34 64L27 68L30 61L24 57L31 57Z" fill={v('--white')} opacity="0.9" />
      <circle cx="66" cy="60" r="7" fill={v('--white')} opacity="0.9" />
    </g>
  ),
  balanta: () => (
    <g>
      <P d={rrect(46, 30, 8, 52, 3)} fill={v('--wood-600')} />
      <P d={rrect(30, 80, 40, 10, 4)} fill={v('--wood-800')} />
      <P d={rrect(12, 28, 76, 7, 3)} fill={v('--wood-400')} />
      {line('M18 34L10 58M18 34L28 58M82 34L72 58M82 34L90 58', v('--stone-700'), 1.8)}
      <P d="M6 58H32C30 66 26 70 19 70C12 70 8 66 6 58Z" fill={v('--sun-400')} />
      <P d="M68 58H94C92 66 88 70 81 70C74 70 70 66 68 58Z" fill={v('--sun-400')} />
      <P d={circle(50, 30, 5)} fill={v('--sun-600')} />
      {apple(19, 52, 0.3)}
    </g>
  ),
  fantana: () => (
    <g>
      {line('M26 50V18M74 50V18', v('--wood-800'), 5)}
      <P d="M18 22L50 6L82 22L76 26L50 14L24 26Z" fill={v('--apple-700')} />
      {line('M26 32H74', v('--wood-600'), 4)}
      {line('M50 32V46', v('--stone-700'), 1.6)}
      <P d={rrect(44, 44, 12, 10, 2)} fill={v('--wood-400')} />
      <P d="M20 54H80V86C80 92 20 92 20 86Z" fill={v('--stone-300')} />
      <P d={ellipse(50, 54, 30, 7)} fill={v('--stone-500')} />
      <path d="M22 66H78M22 78H78M36 54V66M58 54V66M30 66V78M48 66V78M66 66V78M40 78V90M58 78V90" stroke={v('--stone-500')} strokeWidth="1.6" />
    </g>
  ),
  masa: () => (
    <g>
      <P d={rrect(22, 52, 7, 36, 2)} fill={v('--wood-600')} /><P d={rrect(71, 52, 7, 36, 2)} fill={v('--wood-600')} />
      <P d={rrect(12, 42, 76, 13, 4)} fill={v('--wood-400')} />
      <P d="M14 46H86L80 60C70 56 62 62 50 58C38 62 30 56 20 60Z" fill={v('--cream-100')} />
      {line('M24 52L28 56M40 50L44 56M58 52L62 56M74 50L78 54', v('--apple-500'), 2.4)}
      {apple(50, 30, 0.42)}
      {gloss(26, 44, 7, 2, 0)}
    </g>
  ),
  sapun: () => (
    <g>
      <P d={rrect(16, 46, 68, 34, 16)} fill={v('--violet-300')} />
      <P d={rrect(22, 46, 56, 18, 9)} fill={v('--violet-200')} />
      <path d={`${circle(70, 30, 9)}${circle(52, 20, 6)}${circle(80, 14, 4.5)}${circle(34, 34, 5)}`} fill={v('--sky-100')} opacity="0.75" stroke={v('--sky-400')} strokeWidth="1.6" />
      {gloss(66, 26, 3, 2)}{gloss(30, 52, 8, 3, 0)}
    </g>
  ),
  pisica: () => (
    <g>
      <path d="M70 80C88 78 92 62 84 52" stroke={v('--carrot-500')} strokeWidth="7" fill="none" strokeLinecap="round" />
      <P d={ellipse(50, 72, 22, 18)} fill={v('--carrot-500')} />
      <P d="M30 34L28 12L44 26ZM70 34L72 12L56 26Z" fill={v('--carrot-500')} />
      <path d="M32 28L31 18L39 25ZM68 28L69 18L61 25Z" fill={v('--ear-pink')} />
      <P d={ellipse(50, 42, 22, 19)} fill={v('--carrot-500')} />
      {line('M44 26L46 32M56 26L54 32M50 24V31', v('--carrot-700'), 2.4)}
      {eyes(42, 58, 40, 3.2)}
      <path d="M47 47H53L50 50Z" fill={v('--ear-pink')} />
      {line('M50 50C49 53 46 53 45 52M50 50C51 53 54 53 55 52', v('--ink-700'), 1.6)}
      {line('M24 44L38 46M24 50L38 49M76 44L62 46M76 50L62 49', v('--ink-700'), 1.2)}
      <P d={ellipse(42, 88, 7, 4)} fill={v('--cream-100')} /><P d={ellipse(58, 88, 7, 4)} fill={v('--cream-100')} />
    </g>
  ),
  catel: () => (
    <g>
      <P d={ellipse(50, 80, 20, 13)} fill={v('--fur-100')} />
      <P d={ellipse(50, 46, 24, 22)} fill={v('--fur-100')} />
      <P d="M28 30C14 32 12 52 20 62C26 60 30 48 32 36Z" fill={v('--bear-500')} />
      <P d="M72 30C86 32 88 52 80 62C74 60 70 48 68 36Z" fill={v('--bear-500')} />
      <P d={ellipse(60, 38, 8, 7)} fill={v('--bear-500')} />
      {eyes(42, 58, 42, 3.2)}
      <P d={ellipse(50, 56, 10, 7)} fill={v('--muzzle-200')} />
      <ellipse cx="50" cy="52" rx="4.4" ry="3.2" fill={v('--ink-900')} />
      <path d="M46 59C46 66 54 66 54 59Z" fill={v('--ear-pink')} />
      <path d="M32 68L50 74L68 68" stroke={v('--apple-500')} strokeWidth="4" fill="none" strokeLinecap="round" />
      <P d={circle(50, 76, 3.6)} fill={v('--sun-400')} />
    </g>
  ),
  lalea: () => (
    <g>
      {line('M50 92V44', v('--grass-500'), 5)}
      <P d="M50 84C36 80 26 66 28 50C40 56 48 70 50 84Z" fill={v('--grass-400')} />
      <P d="M50 76C62 70 72 58 72 44C60 50 52 62 50 76Z" fill={v('--grass-400')} />
      <P d="M30 18C30 36 38 48 50 48C62 48 70 36 70 18L60 28L50 12L40 28Z" fill={v('--apple-500')} />
      <path d="M40 28L50 12L60 28C58 38 42 38 40 28Z" fill={v('--apple-700')} opacity="0.5" />
      {gloss(38, 30, 3, 7, 10)}
    </g>
  ),
  leagan: () => (
    <g>
      {line('M20 92L34 10M80 92L66 10', v('--wood-600'), 6)}
      <P d={rrect(26, 6, 48, 8, 3)} fill={v('--wood-800')} />
      {line('M38 14V66M62 14V66', v('--stone-700'), 2)}
      <P d={rrect(30, 64, 40, 9, 3)} fill={v('--apple-500')} />
      <P d={ellipse(50, 94, 34, 3)} fill={v('--grass-500')} />
      {gloss(36, 66, 4, 1.6, 0)}
    </g>
  ),
  peste: () => (
    <g>
      <P d="M70 50L92 32L88 50L92 68Z" fill={v('--carrot-700')} />
      <P d="M44 30C40 22 48 18 58 30Z" fill={v('--carrot-700')} />
      <P d="M10 50C18 30 40 26 56 30C68 34 74 44 74 50C74 56 68 66 56 70C40 74 18 70 10 50Z" fill={v('--carrot-500')} />
      {line('M40 40C44 46 44 54 40 60M50 38C54 46 54 54 50 62', v('--carrot-700'), 2)}
      <circle cx="24" cy="46" r="4.2" fill={v('--white')} /><circle cx="24" cy="46" r="2.6" fill={v('--ink-900')} />
      {line('M12 54C16 56 20 56 22 54', v('--ink-700'), 1.8)}
      <path d={`${circle(82, 22, 3)}${circle(90, 12, 2)}`} fill={v('--sky-200')} />
      {gloss(30, 38, 8, 3, -14)}
    </g>
  ),
  telefon: () => (
    <g>
      <P d={rrect(30, 8, 40, 84, 9)} fill={v('--night-700')} />
      <P d={rrect(34, 16, 32, 62, 4)} fill={v('--sky-200')} />
      {[[38, 22, '--apple-500'], [52, 22, '--sun-400'], [38, 36, '--grass-400'], [52, 36, '--violet-300'], [38, 50, '--carrot-500'], [52, 50, '--water-400']].map(([x, y, c]) => (
        <path key={`${x}${y}`} d={rrect(x as number, y as number, 10, 10, 3)} fill={v(c as string)} />
      ))}
      <P d={circle(50, 85, 3.6)} fill={v('--stone-500')} />
      {gloss(40, 20, 3, 8, 20)}
    </g>
  ),
  pijama: () => (
    <g>
      <P d="M34 54H66L68 92H54L50 70L46 92H32Z" fill={v('--sky-200')} />
      <P d="M36 12L22 18L10 38L22 44L28 36V58H72V36L78 44L90 38L78 18L64 12C60 20 40 20 36 12Z" fill={v('--sky-200')} />
      {line('M50 20V58', v('--sky-400'), 1.8)}
      <path d={`${circle(50, 30, 2)}${circle(50, 42, 2)}`} fill={v('--violet-500')} />
      {[[36, 28], [64, 34], [40, 48], [62, 50], [40, 72], [60, 82]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y! - 4}L${x! + 1.2} ${y! - 1.2}L${x! + 4} ${y}L${x! + 1.2} ${y! + 1.2}L${x} ${y! + 4}L${x! - 1.2} ${y! + 1.2}L${x! - 4} ${y}L${x! - 1.2} ${y! - 1.2}Z`} fill={v('--sun-400')} />
      ))}
      <path d="M70 24A6 6 0 1 0 76 32A5 5 0 1 1 70 24Z" fill={v('--sun-400')} />
    </g>
  ),
  buburuza: () => (
    <g>
      {line('M42 26C38 16 32 12 28 12M58 26C62 16 68 12 72 12', v('--ink-900'), 2.4)}
      <P d={ellipse(50, 30, 15, 11)} fill={v('--night-700')} />
      <circle cx="44" cy="28" r="3" fill={v('--white')} /><circle cx="56" cy="28" r="3" fill={v('--white')} />
      <P d={ellipse(50, 60, 32, 30)} fill={v('--apple-500')} />
      {line('M50 32V90', v('--night-700'), 2.6)}
      <path d={`${circle(36, 50, 6)}${circle(64, 50, 6)}${circle(32, 70, 5)}${circle(68, 70, 5)}${circle(42, 82, 4)}${circle(58, 82, 4)}`} fill={v('--night-700')} />
      {gloss(34, 42, 8, 4)}
    </g>
  ),
  masinuta: () => (
    <g>
      <P d="M30 46L38 28H64L74 46Z" fill={v('--apple-500')} />
      <path d="M36 44L41 32H50V44ZM54 44V32H62L68 44Z" fill={v('--sky-200')} />
      <P d={rrect(10, 44, 80, 24, 9)} fill={v('--apple-500')} />
      <P d={rrect(82, 50, 8, 6, 2)} fill={v('--sun-400')} />
      <P d={circle(30, 70, 11)} fill={v('--night-700')} /><P d={circle(70, 70, 11)} fill={v('--night-700')} />
      <circle cx="30" cy="70" r="4.4" fill={v('--stone-300')} /><circle cx="70" cy="70" r="4.4" fill={v('--stone-300')} />
      {line('M48 50V64', v('--apple-700'), 2)}
      {gloss(24, 50, 8, 2.6, 0)}
    </g>
  ),
};

/** A word's picture as SVG content for a 0…100 box, with its own paint. */
export function Picture({ id }: { id: PictureId }) {
  const Art = ART[id];
  return <PaintScope>{Art ? <Art /> : null}</PaintScope>;
}
