import type { ReactNode } from 'react';
import { Apple, Carrot, Flower, type Svg } from './art';

/*
 * A little scene per game card (D-127), in a file of its own since D-189: the landing's first screen draws the toys of
 * art.tsx at once, while these are wanted only by the cards under it (Below.tsx, loaded after the first paint). Kept
 * with the toys they were part of the first download, and every new game made that download bigger.
 */

/* ---------- a little scene per game card (viewBox 300 × 176, the character stands in the middle) ---------- */

function Dots({ className }: Svg) {
  return (
    <g className={className}>
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={12 + (i % 10) * 31 + (Math.floor(i / 10) % 2) * 15} cy={14 + Math.floor(i / 10) * 26} r="2.4" />)}
    </g>
  );
}

/** Turns a toy about its own centre. */
const Tilt = ({ x, y, size, deg, children }: { x: number; y: number; size: number; deg: number; children: ReactNode }) => (
  <g transform={`rotate(${deg} ${x + size / 2} ${y + size / 2})`}>{children}</g>
);

/** One scene per game, by the key its registry entry names (`landing.scene`, games/registry.ts). */
const SCENES: Record<string, ReactNode> = {
  // Snake: the snake turning in rounded right angles on the right, heading for an apple; another apple waits on the left
  sarpele: (
    <>
      <Dots className="fill-green-300/60 dark:fill-night-600" />
      <path d="M274 152 H226 a12 12 0 0 1 -12 -12 V124 a12 12 0 0 1 12 -12 H246" fill="none" strokeWidth="15" strokeLinecap="round" className="stroke-green-300" />
      <g className="fill-green-500"><circle cx="262" cy="152" r="3" /><circle cx="240" cy="152" r="3" /><circle cx="217" cy="143" r="3" /><circle cx="222" cy="116" r="3" /></g>
      <circle cx="247" cy="112" r="10.5" className="fill-green-300" />
      <circle cx="250.4" cy="108" r="2.2" fill="#1C2A36" /><circle cx="250.4" cy="116" r="2.2" fill="#1C2A36" />
      <Tilt x={266} y={52} size={26} deg={12}><Apple x={266} y={52} size={26} /></Tilt>
      <Tilt x={26} y={116} size={34} deg={-10}><Apple x={26} y={116} size={34} /></Tilt>
    </>
  ),
  // the Highway: a stretch of road on the right with the lime car on it, a carrot ahead of it and another on the left
  autostrada: (
    <>
      <Dots className="fill-blue-300/50 dark:fill-night-600" />
      <path d="M204 114h96v52h-96a8 8 0 0 1-8-8v-36a8 8 0 0 1 8-8z" className="fill-[#dbdbdb] dark:fill-night-600" />
      <path d="M262 140h14M288 140h12" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-white dark:stroke-night-400" />
      <g transform="translate(-62 -48) scale(1.25) rotate(-8 236 150)">
        <path d="M222 141.600h7v2.600h-7zM241 141.600h7v2.600h-7zM222 157.800h7v2.600h-7zM241 157.800h7v2.600h-7z" fill="#0C171C" />
        <rect x="216" y="143" width="38" height="16" rx="5.600" className="fill-green-300" />
        <rect x="225" y="145.400" width="18" height="11.200" rx="3.200" fill="#14303F" />
        <rect x="228.600" y="147" width="9" height="8" rx="2.200" className="fill-green-100" />
        <ellipse cx="225" cy="147.600" rx="8" ry="2.200" transform="rotate(15 225 147.600)" fill="#F0D9B8" />
        <ellipse cx="225" cy="154.400" rx="8" ry="2.200" transform="rotate(-15 225 154.400)" fill="#F0D9B8" />
        <circle cx="233.400" cy="151" r="3.600" fill="#F0D9B8" />
      </g>
      <Tilt x={268} y={62} size={26} deg={-30}><Carrot x={268} y={62} size={26} /></Tilt>
      <Tilt x={22} y={112} size={34} deg={-18}><Carrot x={22} y={112} size={34} /></Tilt>
    </>
  ),
  // the Rocket: the lime rocket climbing on the right with both thrusters lit, fireflies ahead of it and one on the left
  racheta: (
    <>
      <Dots className="fill-purple-200/70 dark:fill-night-600" />
      <g transform="translate(246 112) rotate(28) scale(1.9)">
        <path d="M-12.900 12c-.9 5 .9 10.500 3 14 2.100-3.500 3.900-9 3-14zM6.900 12c-.9 5 .9 10.500 3 14 2.100-3.500 3.900-9 3-14z" className="fill-orange-500" />
        <path d="M-11.500 12c-.5 3 .5 6 1.600 8 1.100-2 2.100-5 1.600-8zM8.300 12c-.5 3 .5 6 1.600 8 1.100-2 2.100-5 1.600-8z" className="fill-gold-200" />
        <ellipse cx="-3.400" cy="-18.500" rx="2.500" ry="7.500" transform="rotate(-14 -3.400 -18.500)" fill="#F0D9B8" />
        <ellipse cx="3.400" cy="-18.500" rx="2.500" ry="7.500" transform="rotate(14 3.400 -18.500)" fill="#F0D9B8" />
        <path d="M-12.600 9h5.400v4h-5.400zM7.200 9h5.400v4H7.200z" fill="#0C171C" />
        <rect x="-13.800" y=".600" width="7.800" height="10.200" rx="3" className="fill-green-700 dark:fill-green-500" />
        <rect x="6" y=".600" width="7.800" height="10.200" rx="3" className="fill-green-700 dark:fill-green-500" />
        <path d="M-8.100 9V-4.200C-8.100-12-3.600-16.200 0-16.200S8.100-12 8.100-4.200V9c0 2.400-1.200 3.600-3.600 3.600h-9c-2.400 0-3.600-1.200-3.600-3.600z" className="fill-green-300" />
        <circle cx="0" cy="-3" r="4.900" fill="#14303F" />
        <circle cx="0" cy="-2.100" r="3.100" fill="#F0D9B8" />
      </g>
      {[[262, 44, 8], [38, 126, 12], [96, 38, 6]].map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r! * 2} className="fill-gold-200 dark:fill-gold-500/25" />
          <circle cx={x} cy={y} r={r} className="fill-gold-500" />
        </g>
      ))}
    </>
  ),
  // the Hills: the lime car climbing a green hillside on the right with an acorn ahead of it, and another acorn on the left
  dealuri: (
    <>
      <Dots className="fill-orange-300/40 dark:fill-night-600" />
      <path d="M176 176c40-10 84-36 124-72v72z" className="fill-green-500 dark:fill-green-700" />
      <g transform="translate(244 124) rotate(-33) scale(2.1)">
        <ellipse cx="-3.400" cy="-9.300" rx="1.300" ry="3.900" transform="rotate(-34 -3.400 -9.300)" fill="#F0D9B8" />
        <ellipse cx="-.800" cy="-9.900" rx="1.300" ry="3.900" transform="rotate(-12 -.800 -9.900)" fill="#F0D9B8" />
        <path d="M-9.300 2V-.600l3.100-.600 1.600-4.500h6.500l3.500 4.500 3.900 1V2z" strokeWidth="2.600" strokeLinejoin="round" className="fill-green-300 stroke-green-300" />
        <path d="M-4.300-2.300l.9-2.600h4.400l2 2.600z" fill="#14303F" stroke="#14303F" strokeWidth=".900" strokeLinejoin="round" />
        <circle cx="-.500" cy="-3.300" r="1.550" fill="#F0D9B8" />
        <circle cx="-6.800" cy="4.800" r="4.100" fill="#0C171C" />
        <circle cx="6.800" cy="4.800" r="4.100" fill="#0C171C" />
        <circle cx="-6.800" cy="4.800" r="1.900" fill="#E9E9E9" />
        <circle cx="6.800" cy="4.800" r="1.900" fill="#E9E9E9" />
      </g>
      {[[268, 46, 2.3, 16], [40, 128, 3, -14]].map(([x, y, k, deg]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${deg}) scale(${k})`}>
          <path d="M-3.200-.800C-3.200 2.900-1 4.900 0 5.300 1 4.900 3.200 2.900 3.200-.800z" className="fill-orange-500" />
          <path d="M-4.100-.400C-4.100-3.900-1.800-4.900 0-4.900s4.100 1 4.100 4.500c0 .5-.3.700-.8.700h-6.600c-.5 0-.8-.2-.8-.7z" className="fill-orange-700" />
          <rect x="-.500" y="-6.300" width="1" height="2" rx=".400" className="fill-orange-700" />
        </g>
      ))}
    </>
  ),
  // the Jet Car: the lime car from above on the right, Martinel at the wheel, leaning with both thrusters lit, a strawberry ahead of it and one on the left
  bolidul: (
    <>
      <Dots className="fill-red-500/20 dark:fill-night-600" />
      <g transform="translate(246 116) rotate(26) scale(2.1)">
        <path d="M-8.600 9.500c-.9 4 .4 8 2.100 10.500 1.700-2.500 3-6.500 2.100-10.500zM4.400 9.500c-.9 4 .4 8 2.100 10.500 1.700-2.500 3-6.500 2.100-10.500z" className="fill-orange-500" />
        <path d="M-7.500 9.500c-.5 2.400.2 4.600 1 6.100.8-1.500 1.500-3.700 1-6.100zM5.500 9.500c-.5 2.400.2 4.600 1 6.100.8-1.500 1.500-3.700 1-6.100z" className="fill-gold-200" />
        <path d="M-8.400 8.200h3.800v2.600h-3.800zM4.600 8.200h3.800v2.600H4.600z" fill="#0C171C" />
        <rect x="-9.600" y=".600" width="6" height="9" rx="2.400" className="fill-green-700 dark:fill-green-500" />
        <rect x="3.600" y=".600" width="6" height="9" rx="2.400" className="fill-green-700 dark:fill-green-500" />
        <rect x="-6.200" y="-12.500" width="12.400" height="22.500" rx="4.800" className="fill-green-300" />
        <rect x="-4.600" y="-6.800" width="9.200" height="11.600" rx="2.600" fill="#14303F" />
        <circle cx="-2.500" cy="-.800" r="1.500" fill="#AA572A" />
        <circle cx="2.500" cy="-.800" r="1.500" fill="#AA572A" />
        <circle cx="0" cy="-2.200" r="2.900" fill="#C07F41" />
        <ellipse cx="0" cy="-3.900" rx="1.400" ry="1.150" fill="#E5AE7C" />
      </g>
        <g key="266-44" transform="translate(266 44) rotate(14) scale(2.4)">
          <path d="M0 6.2C-3 4.400-5.800 1-5.100-2.200-4.500-4.800-1.300-5 0-3.400 1.300-5 4.500-4.800 5.100-2.200 5.800 1 3 4.400 0 6.200Z" className="fill-red-500" />
          <ellipse cx="-2.200" cy="-.400" rx=".500" ry=".750" className="fill-gold-200" />
          <ellipse cx="2.200" cy="-.400" rx=".500" ry=".750" className="fill-gold-200" />
          <ellipse cx="0" cy="2.200" rx=".500" ry=".750" className="fill-gold-200" />
          <path d="M-4.200-3.700c1.500-1.500 3-1.500 4.200-.300 1.200-1.200 2.700-1.200 4.200.300-1.500.900-2.900.900-4.200.200-1.300.700-2.700.700-4.200-.200Z" className="fill-green-500" />
        </g>
        <g key="40-128" transform="translate(40 128) rotate(-12) scale(3)">
          <path d="M0 6.2C-3 4.400-5.800 1-5.100-2.200-4.500-4.800-1.300-5 0-3.400 1.300-5 4.500-4.800 5.100-2.200 5.800 1 3 4.400 0 6.200Z" className="fill-red-500" />
          <ellipse cx="-2.200" cy="-.400" rx=".500" ry=".750" className="fill-gold-200" />
          <ellipse cx="2.200" cy="-.400" rx=".500" ry=".750" className="fill-gold-200" />
          <ellipse cx="0" cy="2.200" rx=".500" ry=".750" className="fill-gold-200" />
          <path d="M-4.200-3.700c1.500-1.500 3-1.500 4.200-.300 1.200-1.200 2.700-1.200 4.200.300-1.500.900-2.900.900-4.200.200-1.300.700-2.700.700-4.200-.200Z" className="fill-green-500" />
        </g>
    </>
  ),
  // the Little Cloud: a tree on the right with its bough above it and the way between them, and raindrops in the sky
  norisor: (
    <>
      <Dots className="fill-blue-300/40 dark:fill-night-600" />
      <rect x="252" y="0" width="9" height="34" rx="3" className="fill-orange-700" />
      <circle cx="256" cy="40" r="17" className="fill-green-500 dark:fill-green-700" />
      <rect x="251" y="128" width="10" height="52" rx="3" className="fill-orange-700" />
      <circle cx="256" cy="124" r="21" className="fill-green-500 dark:fill-green-700" />
      <circle cx="249" cy="116" r="8" className="fill-green-300 dark:fill-green-500" />
      <g transform="translate(214 84) rotate(10) scale(2.2)">
        <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" className="fill-blue-500" />
        <ellipse cx="-1.700" cy="1.700" rx=".850" ry="1.500" transform="rotate(22 -1.700 1.700)" className="fill-blue-100 dark:fill-blue-300" />
      </g>
      <g transform="translate(42 120) rotate(-12) scale(2.8)">
        <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" className="fill-blue-500" />
        <ellipse cx="-1.700" cy="1.700" rx=".850" ry="1.500" transform="rotate(22 -1.700 1.700)" className="fill-blue-100 dark:fill-blue-300" />
      </g>
      <g transform="translate(92 40) rotate(8) scale(1.8)">
        <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" className="fill-blue-500" />
        <ellipse cx="-1.700" cy="1.700" rx=".850" ry="1.500" transform="rotate(22 -1.700 1.700)" className="fill-blue-100 dark:fill-blue-300" />
      </g>
    </>
  ),
  // Pairs (D-163): on the right a card face down with the flower every back wears and one turned up with a carrot, in a
  // found pair's gold; on the left its partner, the same carrot
  perechile: (
    <>
      <Dots className="fill-pink-500/20 dark:fill-night-600" />
      <g transform="translate(230 118) rotate(-10)">
        <rect x="-21" y="-25" width="42" height="54" rx="9" className="fill-green-700" />
        <rect x="-21" y="-29" width="42" height="54" rx="9" className="fill-green-500" />
        <g className="fill-green-300"><circle cx="0" cy="-11" r="6.500" /><circle cx="8" cy="-2" r="6.500" /><circle cx="0" cy="7" r="6.500" /><circle cx="-8" cy="-2" r="6.500" /></g>
        <circle cx="0" cy="-2" r="5" className="fill-green-100" />
      </g>
      {[[264, 66, 12, 0.92], [44, 112, -12, 1.15]].map(([x, y, deg, k]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${deg}) scale(${k})`}>
          <rect x="-21" y="-25" width="42" height="54" rx="9" className="fill-gold-600" />
          <rect x="-21" y="-29" width="42" height="54" rx="9" className="fill-gold-500" />
          <rect x="-16.500" y="-24.500" width="33" height="45" rx="6" className="fill-white dark:fill-night-700" />
          <g transform="rotate(28)">
            <ellipse cx="-3.500" cy="-14" rx="2.400" ry="5.500" transform="rotate(-28 -3.500 -14)" className="fill-green-500" />
            <ellipse cx="3.500" cy="-14" rx="2.400" ry="5.500" transform="rotate(28 3.500 -14)" className="fill-green-500" />
            <path d="M-8-7C-8-12 8-12 8-7C8 1 2.500 11 0 16C-2.500 11-8 1-8-7Z" className="fill-orange-500" />
          </g>
        </g>
      ))}
    </>
  ),
  // the Dash (D-165): the path running away behind the host, a log to jump on the left, a low bough in leaf on the
  // right to slide under, and carrots
  goana: (
    <>
      <Dots className="fill-green-500/20 dark:fill-night-600" />
      <path d="M139 98h22l46 78H93z" className="fill-orange-300/45 dark:fill-night-700" />
      <g transform="translate(50 142) rotate(-6)">
        <rect x="-36" y="-12" width="62" height="24" rx="12" className="fill-orange-700" />
        <circle cx="26" cy="0" r="12" className="fill-orange-500" />
        <circle cx="26" cy="0" r="5.500" className="fill-orange-300" />
      </g>
      <rect x="262" y="40" width="9" height="136" rx="3" className="fill-orange-700" />
      <rect x="212" y="42" width="58" height="8" rx="4" className="fill-orange-700" />
      <circle cx="222" cy="55" r="12" className="fill-green-500 dark:fill-green-700" />
      <circle cx="245" cy="57" r="14" className="fill-green-500 dark:fill-green-700" />
      <circle cx="235" cy="49" r="7" className="fill-green-300 dark:fill-green-500" />
      {[[246, 124, 1.9, -24], [84, 52, 1.5, 18]].map(([x, y, k, deg]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${deg}) scale(${k})`}>
          <path d="M-3-7.400c.3-2.400 1-3.600 1.600-3.600.5 0 1 .8 1.400 2 .4-1.200.9-2 1.400-2 .6 0 1.300 1.200 1.600 3.600z" className="fill-green-500" />
          <path d="M-4.300-6c2.800-1.700 5.800-1.700 8.600 0C3.600.2 2 5.200.8 8.600c-.3.900-1.300.900-1.600 0C-2 5.200-3.600.2-4.300-6z" className="fill-orange-500" />
        </g>
      ))}
    </>
  ),
  // Patches (D-164): on the right a corner of Ilinca's plot, its top bed full and in bloom; a patch of seedlings on its
  // way to it above, and another on the left
  peticele: (
    <>
      <Dots className="fill-orange-300/40 dark:fill-night-600" />
      <rect x="206" y="98" width="100" height="86" rx="14" className="fill-orange-600/60 dark:fill-night-900" />
      <rect x="206" y="94" width="100" height="86" rx="14" className="fill-orange-300/70 dark:fill-night-700" />
      {[[0, 0, 'green'], [1, 0, 'green'], [2, 0, 'green'], [0, 1, 'blue'], [2, 1, 'pink'], [0, 2, 'blue'], [1, 2, 'blue']].map(([cx, cy, tone]) => (
        <g key={`${cx}-${cy}`} transform={`translate(${214 + Number(cx) * 28} ${102 + Number(cy) * 28})`}>
          <rect width="25" height="25" rx="6" className={tone === 'green' ? 'fill-green-700' : tone === 'blue' ? 'fill-blue-700' : 'fill-pink-600'} />
          <rect width="25" height="20" rx="6" className={tone === 'green' ? 'fill-green-500' : tone === 'blue' ? 'fill-blue-500' : 'fill-pink-500'} />
        </g>
      ))}
      <rect x="242" y="130" width="25" height="25" rx="6" className="fill-orange-600/30 dark:fill-night-800" />
      <Flower x={254.500} y={110} r={5} petal="fill-white" />
      <g transform="translate(262 46) rotate(-12)">
        {[[0, 0], [22, 0]].map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <rect width="20" height="20" rx="5" className="fill-orange-700" />
            <rect width="20" height="16" rx="5" className="fill-orange-500" />
          </g>
        ))}
      </g>
      <g transform="translate(22 104) rotate(10)">
        {[[0, 0], [0, 25], [25, 25]].map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <rect width="23" height="23" rx="6" className="fill-purple-700" />
            <rect width="23" height="18.500" rx="6" className="fill-purple-500" />
          </g>
        ))}
      </g>
    </>
  ),
  // the Baskets (D-166): on the right a straw basket with a carrot, a strawberry and a raindrop standing up out of it;
  // on the left a water lily on its pad, Oac's favourite, waiting for its basket
  cosurile: (
    <>
      <Dots className="fill-purple-300/40 dark:fill-night-600" />
      <g transform="translate(232 70) rotate(-16)">
        <path d="M0 0c4-8 9-12 15-13M0 0c0-8 2-12 6-15" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-green-500" />
        <path d="M0 52C-6 40-14 24-12 14-11 6-6 2 0 2S11 6 12 14C14 24 6 40 0 52Z" className="fill-orange-500" />
      </g>
      <g transform="translate(258 78) scale(1.6)">
        <path d="M0 15C-7 11-12 4-11-3-10-8-5-9 0-6 5-9 10-8 11-3 12 4 7 11 0 15Z" className="fill-red-500" />
        <path d="M-7-7c3-3 5-3 7-1 2-2 4-2 7 1-3 1-5 1-7 0-2 1-4 1-7 0Z" className="fill-green-500" />
      </g>
      <g transform="translate(284 92) rotate(14) scale(2.3)">
        <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" className="fill-blue-500" />
      </g>
      <path d="M210 114h96l-8 52a10 10 0 0 1-10 8h-60a10 10 0 0 1-10-8z" className="fill-orange-600/60 dark:fill-night-900" />
      <path d="M210 110h96l-8 52a10 10 0 0 1-10 8h-60a10 10 0 0 1-10-8z" className="fill-orange-300 dark:fill-night-700" />
      <rect x="216" y="128" width="84" height="6" rx="3" className="fill-orange-500/50 dark:fill-night-600" />
      <rect x="220" y="146" width="76" height="6" rx="3" className="fill-orange-500/50 dark:fill-night-600" />
      <rect x="204" y="106" width="108" height="12" rx="6" className="fill-orange-500 dark:fill-orange-700" />
      <g transform="translate(46 132) scale(1.15)">
        <ellipse cx="0" cy="14" rx="30" ry="9" className="fill-green-500 dark:fill-green-700" />
        <path d="M-26-4C-12-4-2 4 0 13-14 15-24 7-26-4ZM26-4C12-4 2 4 0 13 14 15 24 7 26-4Z" className="fill-purple-600" />
        <path d="M-15-17C-4-13 2 0 0 13-11 9-17-4-15-17ZM15-17C4-13-2 0 0 13 11 9 17-4 15-17Z" className="fill-purple-500" />
        <path d="M0-24C8-12 8 4 0 13-8 4-8-12 0-24Z" className="fill-purple-200" />
      </g>
    </>
  ),
  // the Wall (D-184): on the right three rows of toy blocks with one knocked out; on the left the plank with
  // the ball on its way up
  zidul: (
    <>
      <Dots className="fill-blue-300/40 dark:fill-night-600" />
      {[[204, 34, 'fill-red-500', 'fill-red-700'], [240, 34, 'fill-gold-500', 'fill-gold-600'], [276, 34, 'fill-blue-500', 'fill-blue-700'], [204, 56, 'fill-green-500', 'fill-green-700'], [276, 56, 'fill-purple-500', 'fill-purple-700'], [222, 78, 'fill-orange-500', 'fill-orange-700'], [258, 78, 'fill-red-500', 'fill-red-700']].map(([x, y, face, edge]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={(y as number) + 4} width="32" height="16" rx="5" className={edge as string} />
          <rect x={x} y={y} width="32" height="16" rx="5" className={face as string} />
        </g>
      ))}
      <path d="M52 132 86 84" fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray="0.1 11" className="stroke-blue-300 dark:stroke-night-600" />
      <circle cx="92" cy="76" r="9" className="fill-white dark:fill-night-100" />
      <rect x="14" y="146" width="74" height="14" rx="7" className="fill-orange-700" />
      <rect x="14" y="141" width="74" height="14" rx="7" className="fill-orange-500" />
    </>
  ),
  // the Moles (D-186): on the left a mole looking out of its burrow and an empty burrow behind it; on the right the
  // garden's fence and three carrots in the soil
  cartitele: (
    <>
      <Dots className="fill-orange-300/40 dark:fill-night-600" />
      <ellipse cx="56" cy="133" rx="41" ry="14.5" className="fill-bronze-600" />
      <ellipse cx="56" cy="128" rx="41" ry="14.5" className="fill-bronze-500" />
      <ellipse cx="56" cy="125" rx="28.5" ry="9.5" className="fill-night-900" />
      <path d="M35 125 V99 a21 21 0 0 1 42 0 V125 Q56 137 35 125Z" className="fill-gold-800" />
      <ellipse cx="56" cy="109" rx="11" ry="8" className="fill-fur-300" />
      <rect x="51.6" y="109" width="8.8" height="7.6" rx="1.6" className="fill-white" />
      <ellipse cx="56" cy="106" rx="5.2" ry="3.8" className="fill-pink-500" />
      <circle cx="47" cy="97" r="2.8" className="fill-night-900" />
      <circle cx="65" cy="97" r="2.8" className="fill-night-900" />
      <path d="M15 128 a41 14.5 0 0 0 82 0 h-12.5 a28.5 9.5 0 0 1 -57 0Z" className="fill-bronze-500" />
      <ellipse cx="36" cy="127" rx="6" ry="3.8" className="fill-red-200" />
      <ellipse cx="76" cy="127" rx="6" ry="3.8" className="fill-red-200" />
      <rect x="204" y="38" width="92" height="5" rx="2.5" className="fill-fur-500 dark:fill-night-400" />
      <rect x="204" y="58" width="92" height="5" rx="2.5" className="fill-fur-500 dark:fill-night-400" />
      {[210, 229, 248, 267, 286].map((x) => (
        <rect key={x} x={x - 6} y="24" width="12" height="50" rx="6" className="fill-fur-100 dark:fill-night-100" />
      ))}
      {[222, 250, 278].map((x) => (
        <g key={x}>
          <path d={`M${x} 131 C${x - 9} 124 ${x - 13} 116 ${x - 12} 109 C${x - 5} 113 ${x - 1} 121 ${x} 131Z M${x} 131 C${x + 9} 124 ${x + 13} 116 ${x + 12} 109 C${x + 5} 113 ${x + 1} 121 ${x} 131Z`} className="fill-green-700" />
          <path d={`M${x} 132 C${x - 5} 122 ${x - 4} 111 ${x} 104 C${x + 4} 111 ${x + 5} 122 ${x} 132Z`} className="fill-green-500" />
          <rect x={x - 9} y="132" width="18" height="17" rx="8" className="fill-orange-700" />
          <rect x={x - 9} y="129" width="18" height="17" rx="8" className="fill-orange-500" />
          <ellipse cx={x} cy="148" rx="14" ry="4.6" className="fill-bronze-600" />
        </g>
      ))}
    </>
  ),
  // the Harvest (D-185): on the right a tree's crown with apples in it, one on its way down into the wicker
  // basket under it; on the left two apples on the grass
  culesul: (
    <>
      <Dots className="fill-green-300/50 dark:fill-night-600" />
      <g className="fill-green-700"><circle cx="226" cy="18" r="26" /><circle cx="262" cy="12" r="32" /><circle cx="296" cy="26" r="26" /></g>
      <g className="fill-green-500"><circle cx="226" cy="13" r="26" /><circle cx="262" cy="7" r="32" /><circle cx="296" cy="21" r="26" /></g>
      <Apple x={214} y={16} size={20} />
      <Apple x={270} y={22} size={20} />
      <path d="M250 62v22" fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.1 9" className="stroke-green-300 dark:stroke-night-600" />
      <Tilt x={238} y={90} size={24} deg={14}><Apple x={238} y={90} size={24} /></Tilt>
      <circle cx="236" cy="134" r="9" className="fill-gold-500" />
      <circle cx="262" cy="135" r="8" className="fill-red-500" />
      <path d="M212 138h76l-8 22a6 6 0 0 1-5.6 4h-48.8a6 6 0 0 1-5.6-4z" className="fill-orange-700" />
      <path d="M212 134h76l-8 22a6 6 0 0 1-5.6 4h-48.8a6 6 0 0 1-5.6-4z" className="fill-orange-500" />
      <path d="M219 146h62" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-orange-700" />
      <rect x="207" y="131" width="86" height="10" rx="5" className="fill-gold-600" />
      <rect x="207" y="128" width="86" height="10" rx="5" className="fill-gold-500" />
      <Tilt x={22} y={112} size={34} deg={-12}><Apple x={22} y={112} size={34} /></Tilt>
      <Tilt x={62} y={136} size={22} deg={16}><Apple x={62} y={136} size={22} /></Tilt>
    </>
  ),
  // the Orchard (D-188): on the left a crate of nine wells with three green apples lined up across its middle; on
  // the right an apple tree
  livada: (
    <>
      <Dots className="fill-green-300/50 dark:fill-night-600" />
      <rect x="12" y="62" width="90" height="90" rx="15" className="fill-orange-700" />
      <rect x="12" y="55" width="90" height="90" rx="15" className="fill-orange-500" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <rect key={i} x={19 + (i % 3) * 26} y={62 + Math.floor(i / 3) * 26} width="24" height="24" rx="7" className="fill-white/75 dark:fill-night-900/40" />
      ))}
      {[[0, 'fill-blue-500'], [1, 'fill-red-500'], [2, 'fill-gold-500'], [3, 'fill-green-500'], [4, 'fill-green-500'], [5, 'fill-green-500'], [6, 'fill-purple-500'], [7, 'fill-blue-500'], [8, 'fill-red-500']].map(([i, fill]) => (
        <circle key={i as number} cx={31 + ((i as number) % 3) * 26} cy={74 + Math.floor((i as number) / 3) * 26} r="8.5" className={fill as string} />
      ))}
      <rect x="246" y="78" width="14" height="66" rx="6" className="fill-bronze-600" />
      <circle cx="253" cy="58" r="38" className="fill-green-700" />
      <circle cx="240" cy="48" r="26" className="fill-green-500" />
      <circle cx="270" cy="66" r="18" className="fill-green-500" />
      <circle cx="232" cy="62" r="7" className="fill-red-500" />
      <circle cx="262" cy="38" r="7" className="fill-red-500" />
      <circle cx="276" cy="72" r="7" className="fill-red-500" />
      <ellipse cx="253" cy="146" rx="34" ry="7" className="fill-green-500/50 dark:fill-night-600" />
    </>
  ),
  // the Tower (D-190): on the right four planks stacked, each narrower than the one under it, and a green one
  // coming down with a star over it; on the left a log and a spare plank on the ground
  turnul: (
    <>
      <Dots className="fill-orange-300/40 dark:fill-night-600" />
      {[[200, 142, 88], [207, 122, 74], [214, 102, 62], [220, 82, 52]].map(([x, y, w]) => (
        <g key={y}>
          <rect x={x} y={(y as number) + 5} width={w} height="14" rx="4.5" className="fill-orange-700" />
          <rect x={x} y={y} width={w} height="14" rx="4.5" className="fill-orange-500" />
        </g>
      ))}
      <rect x="236" y="45" width="52" height="14" rx="4.5" className="fill-green-700" />
      <rect x="236" y="40" width="52" height="14" rx="4.5" className="fill-green-500" />
      <path d="m262 16 3.600 7.200 8 1.200-5.800 5.600 1.400 8-7.200-3.800-7.200 3.800 1.400-8-5.800-5.600 8-1.200z" className="fill-gold-500" />
      <rect x="12" y="149" width="82" height="14" rx="7" className="fill-orange-700" />
      <rect x="12" y="144" width="82" height="14" rx="7" className="fill-orange-500" />
      <circle cx="20" cy="151" r="4.200" className="fill-gold-200" />
      <circle cx="86" cy="151" r="4.200" className="fill-gold-200" />
      <rect x="26" y="129" width="56" height="14" rx="4.500" className="fill-gold-600" />
      <rect x="26" y="124" width="56" height="14" rx="4.500" className="fill-gold-500" />
    </>
  ),
  // Bubbles (D-187): on the right a bunch of soap bubbles; on the left a lily pad with the next bubble and
  // the dotted way it will go
  bulele: (
    <>
      <Dots className="fill-blue-300/40 dark:fill-night-600" />
      {[[212, 30, 'fill-red-500', 'fill-red-700'], [244, 30, 'fill-gold-500', 'fill-gold-600'], [276, 30, 'fill-blue-500', 'fill-blue-700'], [228, 58, 'fill-purple-500', 'fill-purple-700'], [260, 58, 'fill-green-500', 'fill-green-700'], [244, 86, 'fill-orange-500', 'fill-orange-700']].map(([x, y, face, edge]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={(y as number) + 4} r="15" className={edge as string} />
          <circle cx={x} cy={y} r="15" className={face as string} />
          <circle cx={x} cy={y} r="5" className="fill-white/90" />
        </g>
      ))}
      <path d="M62 112 96 62" fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray="0.1 11" className="stroke-blue-300 dark:stroke-night-600" />
      <circle cx="52" cy="130" r="15" className="fill-green-700" />
      <circle cx="52" cy="126" r="15" className="fill-green-500" />
      <circle cx="52" cy="126" r="5" className="fill-white/90" />
      <ellipse cx="52" cy="156" rx="40" ry="10" className="fill-green-700" />
      <ellipse cx="52" cy="152" rx="40" ry="10" className="fill-green-500" />
    </>
  ),
  // Bath Time (D-191): on the left a wooden tub heaped with foam and soap bubbles rising from it; on the right the
  // sponge and a towel on its rail
  baia: (
    <>
      <Dots className="fill-blue-300/40 dark:fill-night-600" />
      <g fill="none" className="stroke-blue-300 dark:stroke-night-400">
        <circle cx="30" cy="44" r="10" strokeWidth="3.6" />
        <circle cx="66" cy="24" r="6" strokeWidth="3.2" />
        <circle cx="80" cy="62" r="7.5" strokeWidth="3.2" />
      </g>
      <g className="fill-blue-300 dark:fill-night-400">
        <circle cx="28" cy="110" r="16" />
        <circle cx="53" cy="101" r="20" />
        <circle cx="78" cy="110" r="16" />
      </g>
      <g className="fill-white dark:fill-night-100">
        <circle cx="28" cy="107" r="13.5" />
        <circle cx="53" cy="98" r="17.5" />
        <circle cx="78" cy="107" r="13.5" />
        <rect x="20" y="104" width="66" height="14" />
      </g>
      <path d="M9 124 H97 L90 160 a8 8 0 0 1 -8 6 H24 a8 8 0 0 1 -8 -6Z" className="fill-bronze-600" />
      <path d="M9 119 H97 L90 155 a8 8 0 0 1 -8 6 H24 a8 8 0 0 1 -8 -6Z" className="fill-bronze-500" />
      <path d="M12.5 137 H93.5 L92 145 H14Z" className="fill-gold-500" />
      <rect x="5" y="114" width="96" height="12" rx="6" className="fill-bronze-600" />
      <g transform="rotate(12 250 46)">
        <rect x="223" y="33" width="54" height="34" rx="11" className="fill-gold-600" />
        <rect x="223" y="28" width="54" height="34" rx="11" className="fill-gold-500" />
        <g className="fill-gold-600">
          <circle cx="238" cy="41" r="4.6" />
          <circle cx="256" cy="50" r="3.6" />
          <circle cx="265" cy="38" r="3" />
        </g>
      </g>
      <path d="M222 103 h56 v50 a7 7 0 0 1 -7 7 h-42 a7 7 0 0 1 -7 -7Z" className="fill-pink-600" />
      <path d="M222 99 h56 v50 a7 7 0 0 1 -7 7 h-42 a7 7 0 0 1 -7 -7Z" className="fill-pink-500" />
      <rect x="222" y="124" width="56" height="6" className="fill-white/90" />
      <rect x="222" y="136" width="56" height="6" className="fill-white/90" />
      <rect x="210" y="94" width="80" height="8" rx="4" className="fill-fur-500 dark:fill-night-400" />
    </>
  ),
  // The Pantry (D-192): on the left a shelf with a ball and a block over a glass jar whose label asks for red;
  // on the right a star and a ball over a wicker basket whose label asks for stars
  camara: (
    <>
      <Dots className="fill-orange-300/40 dark:fill-night-600" />
      <rect x="6" y="60" width="96" height="8" rx="4" className="fill-bronze-600" />
      <circle cx="30" cy="44" r="14" className="fill-red-700" />
      <circle cx="30" cy="41" r="14" className="fill-red-500" />
      <rect x="58" y="20" width="30" height="34" rx="6" className="fill-blue-700" />
      <rect x="58" y="16" width="30" height="34" rx="6" className="fill-blue-500" />
      <g className="fill-blue-300 dark:fill-night-400">
        <rect x="63" y="24" width="20" height="4" rx="2" />
        <rect x="63" y="32" width="20" height="4" rx="2" />
        <rect x="63" y="40" width="20" height="4" rx="2" />
      </g>
      <rect x="20" y="98" width="68" height="66" rx="18" className="fill-blue-500" />
      <rect x="20" y="94" width="68" height="66" rx="18" className="fill-blue-300 dark:fill-night-400" />
      <rect x="26" y="84" width="56" height="14" rx="7" className="fill-red-700" />
      <rect x="26" y="80" width="56" height="14" rx="7" className="fill-red-500" />
      <rect x="33" y="108" width="42" height="36" rx="8" className="fill-white dark:fill-night-100" />
      <circle cx="54" cy="126" r="11" className="fill-red-500" />
      <rect x="198" y="60" width="96" height="8" rx="4" className="fill-bronze-600" />
      <path d="M226 14 l7.6 15.6 17.2 2.4 -12.4 12 3 17 -15.4 -8.2 -15.4 8.2 3 -17 -12.4 -12 17.2 -2.4Z" className="fill-gold-600" transform="translate(0 -1)" />
      <path d="M226 10 l7.6 15.6 17.2 2.4 -12.4 12 3 17 -15.4 -8.2 -15.4 8.2 3 -17 -12.4 -12 17.2 -2.4Z" className="fill-gold-500" transform="translate(0 -3)" />
      <circle cx="272" cy="46" r="12" className="fill-green-700" />
      <circle cx="272" cy="43" r="12" className="fill-green-500" />
      <path d="M206 100 H286 L278 158 a8 8 0 0 1 -8 6 H222 a8 8 0 0 1 -8 -6Z" className="fill-bronze-600" />
      <path d="M206 96 H286 L278 154 a8 8 0 0 1 -8 6 H222 a8 8 0 0 1 -8 -6Z" className="fill-bronze-500" />
      <rect x="200" y="86" width="92" height="14" rx="7" className="fill-bronze-600" />
      <rect x="225" y="110" width="42" height="36" rx="8" className="fill-white dark:fill-night-100" />
      <path d="M246 115 l3.9 8 8.8 1.2 -6.4 6.2 1.6 8.8 -7.9 -4.2 -7.9 4.2 1.6 -8.8 -6.4 -6.2 8.8 -1.2Z" className="fill-gold-500" />
    </>
  ),
  // Bright Sparks (D-196): on the left a question card, a little tilted, with a spark above it; on the right three
  // answer bars, the middle one green with its tick
  istetii: (
    <>
      <Dots className="fill-purple-300/40 dark:fill-night-600" />
      <g transform="rotate(-8 54 92)">
        <rect x="18" y="50" width="72" height="94" rx="12" className="fill-blue-600 dark:fill-night-500" />
        <rect x="18" y="44" width="72" height="94" rx="12" className="fill-blue-500 dark:fill-night-400" />
        <rect x="25" y="51" width="58" height="80" rx="7" className="fill-white dark:fill-night-100" />
        <path d="M43 80 a11 11 0 1 1 17 9.5 q-6 4 -6 11" fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-blue-500 dark:stroke-night-500" />
        <circle cx="54" cy="116" r="5" className="fill-blue-500 dark:fill-night-500" />
      </g>
      <path d="M30 14 l3.6 8.4 8.4 3.6 -8.4 3.6 -3.6 8.4 -3.6 -8.4 -8.4 -3.6 8.4 -3.6Z" className="fill-gold-500" />
      <g>
        <rect x="210" y="40" width="80" height="26" rx="9" className="fill-purple-300 dark:fill-night-500" />
        <rect x="210" y="36" width="80" height="26" rx="9" className="fill-white dark:fill-night-100" />
        <circle cx="225" cy="49" r="6" className="fill-purple-300 dark:fill-night-400" />
        <rect x="237" y="45" width="40" height="8" rx="4" className="fill-purple-300/70 dark:fill-night-400" />
        <rect x="210" y="76" width="80" height="26" rx="9" className="fill-green-700" />
        <rect x="210" y="72" width="80" height="26" rx="9" className="fill-green-500" />
        <path d="M219 85 l5 5 9 -10" fill="none" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="241" y="81" width="36" height="8" rx="4" className="fill-white/90" />
        <rect x="210" y="112" width="80" height="26" rx="9" className="fill-purple-300 dark:fill-night-500" />
        <rect x="210" y="108" width="80" height="26" rx="9" className="fill-white dark:fill-night-100" />
        <circle cx="225" cy="121" r="6" className="fill-purple-300 dark:fill-night-400" />
        <rect x="237" y="117" width="28" height="8" rx="4" className="fill-purple-300/70 dark:fill-night-400" />
      </g>
      <path d="M276 144 l2.8 6.6 6.6 2.8 -6.6 2.8 -2.8 6.6 -2.8 -6.6 -6.6 -2.8 6.6 -2.8Z" className="fill-gold-500" />
      <circle cx="252" cy="20" r="4" className="fill-gold-500" />
    </>
  ),
  // Sky Guardians (D-200): on the right two sulky clouds and one already cheered up, a hailstone under them; on the left
  // the little rocket with its sunbeams on their way up
  paznicii: (
    <>
      <Dots className="fill-blue-300/40 dark:fill-night-600" />
      {[[218, 46, 1], [268, 84, 0.8]].map(([x, y, k]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${k})`}>
          <path d="M-26 20a14 14 0 0 1 4-27 20 20 0 0 1 38-4 15 15 0 0 1 8 31Z" className="fill-night-600 dark:fill-night-950" transform="translate(0 5)" />
          <path d="M-26 20a14 14 0 0 1 4-27 20 20 0 0 1 38-4 15 15 0 0 1 8 31Z" className="fill-night-200 dark:fill-night-400" />
          <circle cx="-8" cy="2" r="3.4" className="fill-night-900" />
          <circle cx="8" cy="2" r="3.4" className="fill-night-900" />
          <path d="M-14-5-4-1M14-5 4-1M-6 13q6-5 12 0" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-night-900" />
        </g>
      ))}
      <g transform="translate(262 30) scale(0.62)">
        <path d="M-26 20a14 14 0 0 1 4-27 20 20 0 0 1 38-4 15 15 0 0 1 8 31Z" className="fill-blue-300 dark:fill-night-600" transform="translate(0 5)" />
        <path d="M-26 20a14 14 0 0 1 4-27 20 20 0 0 1 38-4 15 15 0 0 1 8 31Z" className="fill-white dark:fill-night-100" />
        <path d="M-12 2q4-5 8 0M4 2q4-5 8 0" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-night-900" />
        <path d="M-6 8a6 6 0 0 0 12 0Z" className="fill-night-900" />
      </g>
      <circle cx="226" cy="98" r="8" className="fill-night-900/70" />
      <circle cx="226" cy="98" r="6" className="fill-blue-300" />
      {[56, 80, 104].map((y) => <rect key={y} x="49" y={y} width="7" height="16" rx="3.5" className="fill-gold-500" />)}
      <path d="M34 150 22 164 38 160ZM71 150l12 14-16-4Z" className="fill-orange-500" />
      <path d="M52.5 168 45 160h15Z" className="fill-orange-500" />
      <path d="M38 162V144c0-10 7-18 14.5-23C60 126 67 134 67 144v18Z" className="fill-gold-600" />
      <path d="M38 158V144c0-10 7-18 14.5-23C60 126 67 134 67 144v14Z" className="fill-gold-500" />
      <circle cx="52.5" cy="143" r="8" className="fill-orange-500" />
      <circle cx="52.5" cy="143" r="5.5" className="fill-blue-300" />
    </>
  ),
  // The Tournament (D-199): a log over the pond with two small contestants face to face, their soft noodles crossed;
  // ripples under them and a lily pad on the water
  turnirul: (
    <>
      <Dots className="fill-green-300/40 dark:fill-night-600" />
      <rect x="0" y="132" width="300" height="44" className="fill-blue-100 dark:fill-night-700" />
      <path d="M24 152h34M92 164h28M196 158h40M252 146h26" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-blue-300 dark:stroke-night-600" />
      <ellipse cx="250" cy="162" rx="18" ry="6" className="fill-green-500" />
      <circle cx="256" cy="158" r="5" className="fill-pink-500" />
      <rect x="150" y="120" width="140" height="20" rx="10" className="fill-orange-700 dark:fill-night-950" />
      <rect x="150" y="114" width="140" height="20" rx="10" className="fill-orange-600" />
      <ellipse cx="160" cy="124" rx="5" ry="8" className="fill-orange-300" />
      <path d="M187 62l7 16-14 2ZM213 62l-7 16 14 2Z" className="fill-orange-600" />
      <ellipse cx="200" cy="100" rx="16" ry="15" className="fill-orange-500" />
      <circle cx="200" cy="80" r="15" className="fill-orange-500" />
      <ellipse cx="203" cy="102" rx="9" ry="10" className="fill-orange-50" />
      <circle cx="196" cy="79" r="2.6" className="fill-night-900" />
      <circle cx="207" cy="79" r="2.6" className="fill-night-900" />
      <circle cx="243" cy="70" r="6.5" className="fill-green-500" />
      <circle cx="259" cy="70" r="6.5" className="fill-green-500" />
      <ellipse cx="251" cy="100" rx="16" ry="15" className="fill-green-500" />
      <ellipse cx="251" cy="82" rx="16" ry="13" className="fill-green-500" />
      <ellipse cx="248" cy="102" rx="9" ry="10" className="fill-green-100" />
      <circle cx="243" cy="70" r="2.6" className="fill-night-900" />
      <circle cx="259" cy="70" r="2.6" className="fill-night-900" />
      <path d="M210 104 238 56" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-red-500" />
      <path d="M241 104 213 56" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-purple-500" />
    </>
  ),
  // Splash Trail (D-198): on the right two Mudlings and a clean, smiling drop that one of them has become; on the left
  // the garden sprayer with its drops on their way
  stropii: (
    <>
      <Dots className="fill-blue-300/40 dark:fill-night-600" />
      {[[214, 112, 1], [262, 62, 0.8]].map(([x, y, k]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${k})`}>
          <path d="M-22 14c-6-2-7-10-2-14 1-12 10-20 24-20s23 8 24 20c5 4 4 12-2 14Z" className="fill-orange-700/70 dark:fill-night-950" transform="translate(0 4)" />
          <path d="M-22 14c-6-2-7-10-2-14 1-12 10-20 24-20s23 8 24 20c5 4 4 12-2 14Z" className="fill-orange-500 dark:fill-orange-700" />
          <circle cx="-8" cy="-4" r="5" className="fill-white" />
          <circle cx="8" cy="-4" r="5" className="fill-white" />
          <circle cx="-7" cy="-3" r="2.4" className="fill-night-900" />
          <circle cx="9" cy="-3" r="2.4" className="fill-night-900" />
          <path d="M-5 7q5 4 10 0" fill="none" strokeWidth="2.4" strokeLinecap="round" className="stroke-night-900" />
        </g>
      ))}
      <g transform="translate(266 126) scale(0.8)">
        <path d="M0-24C10-10 18-2 18 8a18 18 0 0 1-36 0c0-10 8-18 18-32Z" className="fill-blue-500 dark:fill-blue-700" transform="translate(0 4)" />
        <path d="M0-24C10-10 18-2 18 8a18 18 0 0 1-36 0c0-10 8-18 18-32Z" className="fill-blue-300" />
        <path d="M-10 5q4-5 8 0M2 5q4-5 8 0" fill="none" strokeWidth="2.4" strokeLinecap="round" className="stroke-night-900" />
        <path d="M-5 11a5 5 0 0 0 10 0Z" className="fill-night-900" />
      </g>
      <path d="m252 26 2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z" className="fill-gold-500" />
      {[[112, 110, 5], [136, 104, 6], [160, 104, 5], [184, 108, 4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} className="fill-blue-300 dark:fill-blue-500" />)}
      <g transform="translate(60 124) rotate(-12)">
        <rect x="-34" y="-6" width="62" height="18" rx="5" className="fill-gold-600" />
        <rect x="-34" y="-10" width="62" height="18" rx="5" className="fill-gold-500" />
        <rect x="24" y="-15" width="14" height="28" rx="4" className="fill-orange-500" />
        <rect x="-30" y="6" width="14" height="26" rx="5" className="fill-gold-600" />
      </g>
    </>
  ),
  // Heroes of the Meadow (D-197): on the left three round heroes on their grid, a gold spark over the first; on the right
  // two sulky Grumps and one already cheered up
  eroii: (
    <>
      <Dots className="fill-green-300/40 dark:fill-night-600" />
      <rect x="0" y="136" width="300" height="40" className="fill-green-300/50 dark:fill-night-700" />
      {[[40, 118, 'fill-orange-500', 'fill-orange-700'], [86, 96, 'fill-blue-500', 'fill-blue-700'], [86, 142, 'fill-purple-500', 'fill-purple-700']].map(([x, y, face, edge]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <ellipse cx="0" cy="22" rx="18" ry="5" className="fill-night-900/15" />
          <rect x="-16" y="-18" width="32" height="40" rx="16" className={edge as string} />
          <rect x="-16" y="-18" width="32" height="36" rx="16" className={face as string} />
          <circle cx="-6" cy="-4" r="2.8" className="fill-night-900" />
          <circle cx="6" cy="-4" r="2.8" className="fill-night-900" />
          <path d="M-5 4q5 5 10 0" fill="none" strokeWidth="2.4" strokeLinecap="round" className="stroke-night-900" />
        </g>
      ))}
      <path d="m40 62 4.4 9.4 10.2 1.3-7.5 7 1.9 10.2L40 85l-9 4.9 1.9-10.2-7.5-7 10.2-1.3Z" className="fill-gold-500" />
      {[[218, 104, 1], [262, 138, 0.8]].map(([x, y, k]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${k})`}>
          <path d="M-26 20a14 14 0 0 1 4-27 20 20 0 0 1 38-4 15 15 0 0 1 8 31Z" className="fill-night-600 dark:fill-night-950" transform="translate(0 5)" />
          <path d="M-26 20a14 14 0 0 1 4-27 20 20 0 0 1 38-4 15 15 0 0 1 8 31Z" className="fill-night-200 dark:fill-night-400" />
          <circle cx="-8" cy="2" r="3.4" className="fill-night-900" />
          <circle cx="8" cy="2" r="3.4" className="fill-night-900" />
          <path d="M-14-5-4-1M14-5 4-1M-6 13q6-5 12 0" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-night-900" />
        </g>
      ))}
      <g transform="translate(256 52) scale(0.66)">
        <path d="M-26 20a14 14 0 0 1 4-27 20 20 0 0 1 38-4 15 15 0 0 1 8 31Z" className="fill-gold-500/70 dark:fill-night-600" transform="translate(0 5)" />
        <path d="M-26 20a14 14 0 0 1 4-27 20 20 0 0 1 38-4 15 15 0 0 1 8 31Z" className="fill-white dark:fill-night-100" />
        <path d="M-12 2q4-5 8 0M4 2q4-5 8 0" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-night-900" />
        <path d="M-6 8a6 6 0 0 0 12 0Z" className="fill-night-900" />
      </g>
    </>
  ),
  // How Many? (D-202): on the left a blue number card with three dots, as on a die; on the right three apples to count
  'catesunt': (
    <>
      <Dots className="fill-green-300/40 dark:fill-night-600" />
      <rect x="48" y="81" width="56" height="70" rx="14" className="fill-blue-700" />
      <rect x="48" y="76" width="56" height="70" rx="14" className="fill-blue-500" />
      <g className="fill-white">
        <circle cx="63" cy="93" r="6.5" />
        <circle cx="76" cy="111" r="6.5" />
        <circle cx="89" cy="129" r="6.5" />
      </g>
      <circle cx="250" cy="66" r="19" className="fill-red-700" />
      <circle cx="250" cy="62" r="19" className="fill-red-500" />
      <rect x="248" y="35" width="4" height="11" rx="2" className="fill-bronze-600" />
      <ellipse cx="259" cy="40" rx="8" ry="4.5" className="fill-green-500" transform="rotate(-24 259 40)" />
      <circle cx="226" cy="122" r="19" className="fill-red-700" />
      <circle cx="226" cy="118" r="19" className="fill-red-500" />
      <rect x="224" y="91" width="4" height="11" rx="2" className="fill-bronze-600" />
      <ellipse cx="235" cy="96" rx="8" ry="4.5" className="fill-green-500" transform="rotate(-24 235 96)" />
      <circle cx="272" cy="122" r="19" className="fill-red-700" />
      <circle cx="272" cy="118" r="19" className="fill-red-500" />
      <rect x="270" y="91" width="4" height="11" rx="2" className="fill-bronze-600" />
      <ellipse cx="281" cy="96" rx="8" ry="4.5" className="fill-green-500" transform="rotate(-24 281 96)" />
    </>
  ),
  // Bits and Pieces (D-203): on the left, under the game's icon, a little house of two pieces (a red triangle on a blue square); on the right a dashed round outline, the yellow circle that fits it and a green triangle
  bucatele: (
    <>
      <Dots className="fill-pink-500/20 dark:fill-night-600" />
      <path d="M52 84 92 112H12Z" className="fill-red-700" transform="translate(0 4)" />
      <path d="M52 84 92 112H12Z" className="fill-red-500" />
      <rect x="22" y="118" width="60" height="46" rx="4" className="fill-blue-700" />
      <rect x="22" y="114" width="60" height="46" rx="4" className="fill-blue-500" />
      <circle cx="262" cy="42" r="22" className="fill-white/60 stroke-gold-600 dark:fill-night-600" strokeWidth="4" strokeDasharray="9 7" strokeLinecap="round" />
      <circle cx="232" cy="126" r="22" className="fill-gold-600" />
      <circle cx="232" cy="122" r="22" className="fill-gold-500" />
      <path d="M276 100 298 140H254Z" className="fill-green-700" transform="translate(0 4)" />
      <path d="M276 100 298 140H254Z" className="fill-green-500" />
    </>
  ),
  // Snap!: on the left a breadstick just snapped in two, gold rays over the break and crumbs under it; on the right a tablet of chocolate with a piece broken off
  trosc: (
    <>
      <Dots className="fill-gold-500/30 dark:fill-night-600" />
      <g transform="translate(10 42) scale(.86)">
        <path d="M52 50v14M31 57l7 12M73 57l-7 12" fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-gold-500" />
        {[1, -1].map((k) => (
          <g key={k} transform={`translate(${52 - 24 * k} 101) scale(${k} 1) rotate(-32)`}>
            <path d="M10-10h12l6 5-5 6 6 5-5 6H10z" className="fill-gold-200" />
            <path d="M-18-12H16l5 5-5 6 6 6-5 7H-18a12 12 0 0 1 0-24z" className="fill-bronze-600" transform="translate(0 5)" />
            <path d="M-18-12H16l5 5-5 6 6 6-5 7H-18a12 12 0 0 1 0-24z" className="fill-orange-300" />
            <path d="M-17-6H6" fill="none" strokeWidth="4.5" strokeLinecap="round" className="stroke-orange-50" />
          </g>
        ))}
        <circle cx="52" cy="122" r="5" className="fill-orange-300" />
        <circle cx="42" cy="138" r="3.5" className="fill-bronze-600" />
        <circle cx="27" cy="134" r="4" className="fill-orange-300" />
      </g>
      <g transform="rotate(10 252 104)">
        <path d="M222 66h54l6 6v28l-7 5 6 6v26H222z" className="fill-[#5f3418]" transform="translate(0 6)" />
        <path d="M222 66h54l6 6v28l-7 5 6 6v26H222z" className="fill-[#8a5230]" />
        <path d="M228 72h19v17h-19zM254 72h19v17h-19zM228 96h19v17h-19zM254 96h16v17h-16zM228 119h19v12h-19zM254 119h20v12h-20z" className="fill-[#a66a45]" />
      </g>
    </>
  ),
  // Pebble Words (D-222): on the left three pebbles with letters and the line drawn through them; on the right a sun on its card, with the places of its word under it, the first one filled (S begins the word in both languages)
  cuvintel: (
    <>
      <Dots className="fill-green-300/40 dark:fill-night-600" />
      <path d="M36 146 78 116 38 86" fill="none" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" className="stroke-orange-500" />
      {([[36, 146, 22, 'fill-blue-500', 'fill-blue-700'], [78, 116, 20, 'fill-gold-500', 'fill-gold-600'], [38, 86, 17, 'fill-green-500', 'fill-green-700']] as const).map(([x, y, r, face, edge]) => (
        <g key={y}><ellipse cx={x} cy={y + 5} rx={r} ry={r - 2} className={edge} /><ellipse cx={x} cy={y} rx={r} ry={r - 2} className={face} /></g>
      ))}
      <path d="M26 157 36 134 46 157M30 149.500H42" fill="none" stroke="#fff" strokeWidth="5.500" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(-2 10)" d="M73.500 96V116H81.500Q88 115.600 88 110.300T81.500 105.500H73.500M80.500 105.500Q86 105.200 86 100.700T80.500 96H73.500" fill="none" stroke="#4A3426" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44.500 80A8 8 0 1 0 44.500 92" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <rect x="225" y="35" width="54" height="54" rx="12" className="fill-bronze-600" />
      <rect x="225" y="30" width="54" height="54" rx="12" className="fill-white dark:fill-night-100" />
      <path d="M252 37v6M252 71v6M232 57h6M266 57h6M238 43l4 4M262 67l4 4M266 43l-4 4M242 67l-4 4" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-orange-500" />
      <circle cx="252" cy="57" r="10.500" className="fill-gold-500" />
      {[206, 236, 266].map((x) => <rect key={x} x={x} y="113" width="26" height="28" rx="8" className="fill-white dark:fill-night-600" />)}
      <ellipse cx="219" cy="129.500" rx="11.500" ry="11.500" className="fill-blue-700" />
      <ellipse cx="219" cy="126.500" rx="11.500" ry="11.500" className="fill-blue-500" />
      <path transform="translate(.5)" d="M223 121.500Q219 118.500 215.600 120.600C212 123 215 125.800 218.500 126.500S225 130 221.600 132.600Q218 134.600 214 131.500" fill="none" stroke="#fff" strokeWidth="3.400" strokeLinecap="round" />
    </>
  ),
};

/** The scenes there are, for the registry's test: every game's `landing.scene` must be one of them. */
export const SCENE_IDS: readonly string[] = Object.keys(SCENES);

/** A game card's backdrop: its toys around the middle, where the host stands. */
export function GameScene({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 300 176" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full" focusable="false">
      {SCENES[id] ?? null}
    </svg>
  );
}
