import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { useInView } from 'motion/react';
import { cn } from '@poiana/ui';
import './meadow.css';
import { MOST_FLOWERS, SKY, phaseIn, type Feast, type Growth, type Phase, type Season, type Sky, type Thing, type ThingId } from './growth';

/*
 * The meadow, drawn in the app's flat way: a wide picture (800 × 190) whose middle 400 every screen shows whole, so all
 * that a child has earned stands there; a wider place sees more of its sides (past them only sky and land), a higher one
 * more sky. Loaded apart from the page.
 */

const W = 800;
const H = 190;
/** A place that stays the same each time: a small sequence of numbers from 0 to 1. */
const spread = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- colours ---------- */

const GROUND: Record<Season, Record<'far' | 'back' | 'front' | 'blade' | 'leaf' | 'leaf2', string>> = {
  spring: { far: '#b9e59a', back: '#8fd75b', front: '#6cc637', blade: '#4ea51f', leaf: '#f7b3d3', leaf2: '#ff8fc0' },
  summer: { far: '#a4dd86', back: '#7bcf46', front: '#58b92b', blade: '#3f961a', leaf: '#4fb22a', leaf2: '#3b941c' },
  autumn: { far: '#e6d59a', back: '#d3c65d', front: '#b5b23e', blade: '#8f8d25', leaf: '#f59a2f', leaf2: '#e0752a' },
  winter: { far: '#dcebf7', back: '#eef6fc', front: '#ffffff', blade: '#cfe2f1', leaf: '#ffffff', leaf2: '#d8e8f4' },
};
/** The light over the land by the hour: a thin colour laid on it, under the lamps and the fireflies. */
const SHADE: Record<Phase, [string, number]> = { dawn: ['#ffb27a', 0.1], day: ['#ffffff', 0], evening: ['#7a3f8f', 0.24], night: ['#0f1a52', 0.52] };

/* ---------- the things that come, each standing on (0, 0) ---------- */

const Flower = ({ hue, k = 1 }: { hue: string; k?: number }) => (
  <g transform={`scale(${k})`}>
    <path d="M0 0V-9" stroke="#3f961a" strokeWidth="1.8" strokeLinecap="round" />
    {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="0" cy="-3.3" r="2.6" fill={hue} transform={`translate(0 -11) rotate(${a})`} />)}
    <circle cx="0" cy="-11" r="2.1" fill="#ffd21a" />
  </g>
);

const Eye = ({ x, y, r = 1.1 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill="#1d1a22" />;

type Where = { x: number; y?: number };
const Duckling = ({ x, y = 0 }: Where) => (
  <g transform={`translate(${x} ${y})`}><path d="M-5-3c0-2 3-3 5-2 2 0 3 0 4-2 1 5-1 7-4 7-3 0-5-1-5-3z" fill="#ffe14a" /><circle cx="-3" cy="-7.500" r="3.200" fill="#ffe14a" /><circle cx="-4" cy="-8" r=".8" fill="#1d1a22" /><path d="M-6-7.500l-3 .8 3 .9z" fill="#ff8a1f" /></g>
);
const Bird = ({ x, y = 0, hue, way = 1 }: Where & { hue: string; way?: 1 | -1 }) => (
  <g transform={`translate(${x} ${y}) scale(${way} 1)`}><path d="M-5-5l-6-3 2 6z" fill={hue} /><ellipse cx="0" cy="-5" rx="6" ry="5" fill={hue} /><ellipse cx="1.500" cy="-3.500" rx="3.500" ry="2.800" fill="#fff" /><circle cx="3" cy="-6.500" r="1" fill="#1d1a22" /><path d="M5.500-6l3.500 1-3.500 1z" fill="#ffc800" /></g>
);
const PondDuck = () => (
  <g>
    <path d="M-17-10c0-5 5-6 9-5 3-1 6-1 8-4 1 9-3 13-9 13-5 0-8-1-8-4z" fill="#ffd21a" />
    <circle cx="-13" cy="-18" r="5.600" fill="#ffd21a" /><circle cx="-14.500" cy="-19" r="1.200" fill="#1d1a22" /><path d="M-18-18l-5 1.300 5 1.500z" fill="#ff8a1f" />
  </g>
);
/** The engine and the wagon behind it. */
const Engine = () => (
  <>
    <rect x="-22" y="-14" width="19" height="11" rx="2.500" fill="#4fb22a" /><circle cx="-12.500" cy="-15" r="4" fill="#c07f41" />
    <path d="M0-3v-19h13v8h12c3 0 4 3 4 6v5z" fill="#f0463f" /><rect x="3" y="-19" width="7" height="6" rx="1.500" fill="#cfeaff" /><path d="M20-14v-7h5v7z" fill="#5b6472" />
    <path d="M-3-6h3" stroke="#5b6472" strokeWidth="2" />
    {[-17, -8, 6, 15, 24].map((x) => <circle key={x} cx={x} cy="-2.500" r="3" fill="#39414d" />)}
  </>
);
const KiteSail = () => <><path d="M0-34L13-15 0 0-13-15z" fill="#ff5c8a" /><path d="M0-34L13-15H-13z" fill="#ff8fb0" /><path d="M0-34V0M-13-15H13" stroke="#fff" strokeWidth="1.400" /></>;

const ART: Record<ThingId, () => ReactNode> = {
  flowers: () => <><g transform="translate(-9 0)"><Flower hue="#ff5c5c" k={1.5} /></g><g transform="translate(1 1)"><Flower hue="#ffffff" k={1.8} /></g><g transform="translate(11 0)"><Flower hue="#b36bff" k={1.4} /></g></>,
  mushroom: () => (
    <>
      <path d="M-5 0c-1-6 0-10 0-10H5s1 4 0 10a5 2 0 0 1-10 0z" fill="#fff3df" />
      <path d="M-13-9C-13-19-6-24 0-24S13-19 13-9c0 2-26 2-26 0z" fill="#f0463f" />
      <circle cx="-6" cy="-14" r="2.4" fill="#fff" /><circle cx="2" cy="-19" r="2.6" fill="#fff" /><circle cx="7" cy="-12.500" r="2" fill="#fff" />
    </>
  ),
  birdhouse: () => (
    <>
      <path d="M0 0V-20" stroke="#8a5a33" strokeWidth="3.500" />
      <path d="M-10-20h20v-16L0-46l-10 10z" fill="#ffb84d" />
      <path d="M-14-34L0-48l14 14" fill="none" stroke="#d94f3d" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="0" cy="-30" r="4.600" fill="#6b3f1f" />
      <circle cx="0" cy="-29.500" r="3.200" fill="#3aa5f5" /><circle cx="1" cy="-30.400" r=".9" fill="#1d1a22" /><path d="M2.600-29.500l3 .9-3 .9z" fill="#ffb020" />
    </>
  ),
  pond: () => (
    <>
      <ellipse cx="0" cy="-6" rx="42" ry="11.500" fill="#4db8f2" />
      <ellipse cx="-6" cy="-8.500" rx="27" ry="5" fill="#86d3fa" />
      <ellipse cx="25" cy="-3" rx="7" ry="2.600" fill="#58b92b" /><circle cx="26" cy="-5" r="2.600" fill="#ff9fc4" />
      <PondDuck />
    </>
  ),
  kite: () => (
    <g>
      <path d="M0 0c-6 12 6 18-2 30s4 16-3 26" fill="none" stroke="#fff" strokeWidth="1.300" />
      <path d="M-4 12l-5-3v6zM-4 12l5-3v6zM-1 30l-5-3v6zM-1 30l5-3v6z" fill="#ffd21a" />
      <KiteSail />
    </g>
  ),
  bench: () => (
    <>
      <path d="M-18 0v-9M18 0v-9M-18-9v-13M18-9v-13" stroke="#7a4a26" strokeWidth="3.200" strokeLinecap="round" />
      <rect x="-23" y="-12" width="46" height="4.600" rx="2.300" fill="#c9833f" /><rect x="-23" y="-19" width="46" height="4.200" rx="2.100" fill="#dc9a55" /><rect x="-23" y="-25" width="46" height="4.200" rx="2.100" fill="#dc9a55" />
    </>
  ),
  hive: () => (
    <>
      <path d="M-10 0v-5M10 0v-5" stroke="#7a4a26" strokeWidth="3" /><rect x="-15" y="-7" width="30" height="4" rx="2" fill="#a8693a" />
      <rect x="-12" y="-14" width="24" height="8" rx="4" fill="#ffb71f" /><rect x="-11" y="-20.500" width="22" height="8" rx="4" fill="#ffcb45" /><rect x="-8.500" y="-27" width="17" height="8" rx="4" fill="#ffb71f" />
      <circle cx="0" cy="-10" r="2.800" fill="#6b3f1f" />
      {[0, 1].map((i) => (
        <g key={i}>
          <ellipse cx={i ? 15 : -16} cy={i ? -26 : -20} rx="3.400" ry="2.500" fill="#ffd21a" /><path d={i ? 'M15-28.500v5' : 'M-16-22.500v5'} stroke="#1d1a22" strokeWidth="1.300" /><ellipse cx={i ? 15 : -16} cy={i ? -29.500 : -23.500} rx="2" ry="1.700" fill="#fff" opacity=".9" />
        </g>
      ))}
    </>
  ),
  well: () => (
    <>
      <path d="M-13-12v-22M13-12v-22" stroke="#8a5a33" strokeWidth="3.200" /><path d="M-13-25H13" stroke="#8a5a33" strokeWidth="2.400" /><path d="M0-25v7" stroke="#fff" strokeWidth="1.200" />
      <path d="M-4-19h8l-1 7h-6z" fill="#8fa3b5" />
      <path d="M-20-32L0-46l20 14z" fill="#d94f3d" /><path d="M-20-32h40" stroke="#b23b2c" strokeWidth="2.400" strokeLinecap="round" />
      <path d="M-16-14h32v11a16 4 0 0 1-32 0z" fill="#b9c4ce" /><path d="M-16-9h32M-7-14v5M6-14v5M-1-9v9M-11-9v7M10-9v7" stroke="#94a3b0" strokeWidth="1.300" /><ellipse cx="0" cy="-14" rx="16" ry="3" fill="#d3dbe2" />
    </>
  ),
  windmill: () => (
    <>
      <path d="M-11 0l4-36H7L11 0z" fill="#fff6e8" /><path d="M-8.500-37C-8-44-4-46 0-46s8 2 8.500 9z" fill="#d94f3d" />
      <path d="M-3 0v-8a3 3 0 0 1 6 0v8z" fill="#8a5a33" /><circle cx="0" cy="-22" r="2.600" fill="#5aa9dc" />
      <g transform="translate(0 -38)"><g>
        {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0 0V-26" stroke="#8a5a33" strokeWidth="1.800" /><path d="M1-24h7v17H1z" fill="#ffd9a0" stroke="#c9833f" strokeWidth="1" /></g>)}
      </g><circle r="2.600" fill="#8a5a33" /></g>
    </>
  ),
  house: () => (
    <>
      <rect x="11" y="-45" width="6" height="14" fill="#b8573f" />
      <g fill="#fff"><circle cx="14" cy="-50" r="3" /><circle cx="17" cy="-56" r="4" /></g>
      <rect x="-21" y="-25" width="42" height="25" rx="2" fill="#fff1d6" /><path d="M-27-23L0-46l27 23z" fill="#e0603f" /><path d="M-27-23h54" stroke="#b8462c" strokeWidth="3" strokeLinecap="round" />
      <path d="M-5 0v-13a5 5 0 0 1 10 0V0z" fill="#3a8fd0" /><circle cx="2.500" cy="-6.500" r="1" fill="#ffd21a" />
      <rect x="-17" y="-17" width="8" height="8" rx="1.500" fill="#8fd3ff" /><rect x="9.500" y="-17" width="8" height="8" rx="1.500" fill="#8fd3ff" />
      <path d="M-13-17v8M-17-13h8M13.500-17v8M9.500-13h8" stroke="#fff" strokeWidth="1.200" />
    </>
  ),
  swing: () => (
    <>
      <path d="M-20 0l6-42M20 0l-6-42M-17-42h34" stroke="#c9833f" strokeWidth="3.400" strokeLinecap="round" fill="none" />
      <g><path d="M-6-42v28M6-42v28" stroke="#7a5a3a" strokeWidth="1.400" /><rect x="-9" y="-15" width="18" height="3.600" rx="1.800" fill="#ff5c5c" /></g>
    </>
  ),
  lights: () => <LightString bulbs />,
  balloon: () => (
    <g>
      <path d="M-7-9l2 8h10l2-8" fill="none" stroke="#8a5a33" strokeWidth="1.300" /><rect x="-5.500" y="-3" width="11" height="8" rx="2" fill="#c9833f" />
      <path d="M0-52c13 0 21 9 21 20C21-20 11-12 7-8H-7c-4-4-14-12-14-24 0-11 8-20 21-20z" fill="#ff5c5c" />
      <path d="M0-52c5 0 8.500 9 8.500 20C8.500-20 4.500-12 3-8h-6c-1.500-4-5.500-12-5.500-24 0-11 3.500-20 8.500-20z" fill="#ffd21a" /><path d="M-20-37C-10-31 10-31 20-37" fill="none" stroke="#fff" strokeWidth="2.400" />
    </g>
  ),
  apples: () => (
    <>
      <path d="M-4 0c2-8 1-14 0-20h8c-1 6-2 12 0 20z" fill="#8a5a33" />
      <circle cx="-12" cy="-27" r="12" fill="#3b941c" /><circle cx="12" cy="-27" r="12" fill="#3b941c" /><circle cx="0" cy="-37" r="15" fill="#4fb22a" />
      {[[-14, -25], [-5, -31], [6, -41], [13, -28], [2, -22], [-8, -43]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.200" fill="#f0463f" />)}
    </>
  ),
  tent: () => (
    <>
      <path d="M-24 0L0-32 24 0z" fill="#3aa5f5" /><path d="M-24 0L0-32l-8 32z" fill="#6cc0ff" /><path d="M-7 0L0-20 7 0z" fill="#1e5f96" />
      <path d="M0-32v-8" stroke="#8a5a33" strokeWidth="2" /><path d="M0-41l9 3.500-9 3.500z" fill="#ffd21a" />
    </>
  ),
  bridge: () => (
    <>
      <path d="M-30-2C-18-17 18-17 30-2l-3 5C16-9-16-9-27 3z" fill="#c9833f" /><path d="M-29-13C-17-27 17-27 29-13" fill="none" stroke="#dc9a55" strokeWidth="3" strokeLinecap="round" />
      <path d="M-28-3v-10M-15-10v-11M0-12v-11M15-10v-11M28-3v-10" stroke="#a8693a" strokeWidth="2.600" strokeLinecap="round" />
    </>
  ),
  train: () => (
    <>
      <rect x="-44" y="-14" width="19" height="11" rx="2.500" fill="#ffd21a" /><circle cx="-34.500" cy="-15" r="4" fill="#f0d9b8" />
      <path d="M-25-6h3" stroke="#5b6472" strokeWidth="2" /><circle cx="-39" cy="-2.500" r="3" fill="#39414d" /><circle cx="-30" cy="-2.500" r="3" fill="#39414d" />
      <Engine />
    </>
  ),
  treehouse: () => (
    <>
      <path d="M-6 0c3-12 3-24 2-34h8c-1 10-1 22 2 34z" fill="#8a5a33" /><circle cx="-16" cy="-46" r="14" fill="#3b941c" /><circle cx="16" cy="-46" r="14" fill="#3b941c" /><circle cx="0" cy="-58" r="17" fill="#4fb22a" />
      <rect x="-14" y="-29" width="28" height="3.600" rx="1.800" fill="#a8693a" /><rect x="-11" y="-46" width="22" height="18" rx="1.500" fill="#ffb84d" /><path d="M-15-45L0-57l15 12z" fill="#d94f3d" /><rect x="-4" y="-41" width="8" height="8" rx="1.500" fill="#8fd3ff" />
      <path d="M9-26L12 0M15-26l3 26M10-20h6M11-13h6M12-6h6" stroke="#dc9a55" strokeWidth="1.800" strokeLinecap="round" />
    </>
  ),
  carousel: () => (
    <>
      <ellipse cx="0" cy="-2" rx="27" ry="4.500" fill="#d94f8a" /><path d="M0-4v-34" stroke="#ffd21a" strokeWidth="4" />
      <g>{[[-17, '#fff'], [0, '#ffb84d'], [17, '#8fd3ff']].map(([x, c], i) => (
        <g key={x} transform={`translate(${x} ${i === 1 ? -10 : -13})`}><path d="M0-22V8" stroke="#ffd21a" strokeWidth="1.500" /><path d="M-7 0c0-5 5-5 8-5l3-5 4 3-2 3c0 4-2 5-3 5l1 5H1l-1-4h-3l-1 4h-3z" fill={c as string} /></g>
      ))}</g>
      <path d="M-29-36L0-54l29 18z" fill="#ff8fb0" /><path d="M-14.500-36L0-54l14.500 18z" fill="#fff" /><path d="M-29-36c0 6 9.700 6 9.700 0 0 6 9.700 6 9.700 0 0 6 9.700 6 9.700 0 0 6 9.600 6 9.600 0 0 6 9.600 6 9.600 0 0 6 9.700 6 9.700 0z" fill="#d94f8a" /><circle cx="0" cy="-55" r="2.600" fill="#ffd21a" />
    </>
  ),
  castle: () => (
    <>
      <path d="M-22 0v-26h44V0z" fill="#e6dcf5" /><path d="M-22-26v-5h6v5h5v-5h6v5h10v-5h6v5h5v-5h6v5z" fill="#e6dcf5" />
      <path d="M-30 0v-38h13V0zM17 0v-38h13V0z" fill="#cdbdea" /><path d="M-32-37l8.500-16L-15-37zM15-37l8.500-16L32-37z" fill="#8a5cd0" /><path d="M-23.500-53v-6l6 2-6 2.200M23.500-53v-6l6 2-6 2.200" fill="#ff5c8a" stroke="#8a5cd0" strokeWidth="1.200" />
      <path d="M-7 0v-11a7 7 0 0 1 14 0V0z" fill="#7a4a26" /><rect x="-26" y="-29" width="5" height="8" rx="2.500" fill="#6a4bb0" /><rect x="21" y="-29" width="5" height="8" rx="2.500" fill="#6a4bb0" />
    </>
  ),
  // who comes to live there: each beside, or on, something that already stands
  squirrel: () => (
    <>
      <path d="M3 0c9 1 14-5 13-12S7-23 5-16c-1 4 4 4 3 8" fill="#c4622a" /><path d="M-5-13l-1-6 4 3zM1-14l2-5 1 6z" fill="#c4622a" />
      <ellipse cx="0" cy="-6" rx="6" ry="6.500" fill="#e8863a" /><ellipse cx="-2" cy="-5" rx="3" ry="4.500" fill="#fff0d6" /><circle cx="-1" cy="-13" r="5.500" fill="#e8863a" />
      <Eye x={-3} y={-14} /><circle cx="-6.200" cy="-12" r="1" fill="#1d1a22" /><circle cx="-6" cy="-7" r="2.600" fill="#8a5a33" />
    </>
  ),
  hedgehog: () => (
    <>
      <path d="M-9-1c-3-9 3-15 10-15S13-9 12-1z" fill="#7a5a44" stroke="#7a5a44" strokeWidth="2" strokeDasharray="2.500 2" /><path d="M-9 0c-5 0-8-1-9-3 2-5 6-8 11-7 2 4 1 8-2 10z" fill="#f0d3a8" /><path d="M-9 0h20" stroke="#5b4232" strokeWidth="2" strokeLinecap="round" />
      <circle cx="-18" cy="-3.500" r="1.500" fill="#1d1a22" /><Eye x={-12} y={-6} /><circle cx="4" cy="-17" r="4" fill="#f0463f" /><path d="M4-21c0-2 1-3 3-3" stroke="#3b941c" strokeWidth="1.600" fill="none" strokeLinecap="round" />
    </>
  ),
  cat: () => (
    <>
      <path d="M6-2c6 1 8-4 5-8" stroke="#6b7280" strokeWidth="2.800" fill="none" strokeLinecap="round" /><path d="M-7 0c0-7 3-10 7-10s7 3 7 10z" fill="#8a93a3" /><ellipse cx="0" cy="-2.500" rx="3" ry="2.800" fill="#fff" />
      <path d="M-6-13l-1-7 5 3zM6-13l1-7-5 3z" fill="#8a93a3" /><circle cx="0" cy="-13" r="6" fill="#8a93a3" /><Eye x={-2.500} y={-13.500} /><Eye x={2.500} y={-13.500} /><path d="M-1-11.300h2l-1 1.200z" fill="#ff8fb0" />
    </>
  ),
  ducklings: () => <>{[-13, 0, 13].map((x) => <Duckling key={x} x={x} />)}</>,
  puppy: () => (
    <>
      <path d="M8-6c4-2 5-5 4-8" stroke="#c98a4b" strokeWidth="2.800" fill="none" strokeLinecap="round" /><path d="M-7 0v-7c0-3 3-4 8-4s8 2 8 5v6H5v-3h-7v3z" fill="#e3a868" /><circle cx="-7" cy="-13" r="6" fill="#e3a868" /><path d="M-11-17c-4 1-4 7-2 9 2 0 3-5 2-9zM-3-17c4 0 4 6 3 8-3 0-3-5-3-8z" fill="#9a5f2c" />
      <Eye x={-9} y={-13.500} /><Eye x={-4.500} y={-13.500} /><ellipse cx="-7" cy="-10.500" rx="1.600" ry="1.200" fill="#1d1a22" /><path d="M-11-7.500c2 1.500 6 1.500 8 0" stroke="#f0463f" strokeWidth="1.800" fill="none" />
    </>
  ),
  birds: () => <><Bird x={-7} hue="#3aa5f5" /><Bird x={7} hue="#ff8f3d" way={-1} /></>,
  owl: () => (
    <>
      <path d="M-7-15l-1-5 5 3zM7-15l1-5-5 3z" fill="#8a5a33" /><ellipse cx="0" cy="-9" rx="8" ry="9" fill="#a8693a" /><ellipse cx="0" cy="-5.500" rx="4.800" ry="5" fill="#f0d9b8" /><circle cx="-3.200" cy="-12" r="3.500" fill="#fff" /><circle cx="3.200" cy="-12" r="3.500" fill="#fff" /><Eye x={-3} y={-12} r={1.600} /><Eye x={3} y={-12} r={1.600} /><path d="M-1.300-10h2.600L0-7.500z" fill="#ffb020" />
    </>
  ),
  turtle: () => (
    <>
      <path d="M-7-1v2M6-1v2" stroke="#7fb24a" strokeWidth="4" strokeLinecap="round" /><circle cx="-13" cy="-7" r="4" fill="#8fc455" /><path d="M-11-5l5 2" stroke="#8fc455" strokeWidth="4" /><path d="M-10-1C-10-9-5-13 0-13S11-9 11-1z" fill="#2f8f4e" /><path d="M-4-1l-2-6 5-4 6 1 2 5-2 4" fill="none" stroke="#7ccf6a" strokeWidth="1.400" strokeLinejoin="round" /><path d="M-10-1h21" stroke="#c9833f" strokeWidth="2.400" strokeLinecap="round" /><Eye x={-14} y={-8} />
    </>
  ),
  fox: () => (
    <>
      <path d="M6 0c9 1 12-4 11-10-5 1-9 3-11 7z" fill="#f07a2b" /><path d="M17-10c-3 0-5 1-6 3l5 1z" fill="#fff" /><path d="M-6 0c0-6 2-9 6-9s7 3 7 9z" fill="#f07a2b" /><path d="M-7-14l-1-8 6 4zM7-14l1-8-6 4z" fill="#d45f17" /><path d="M-8-15c0-4 4-5 8-5s8 1 8 5c0 4-6 8-8 8s-8-4-8-8z" fill="#f07a2b" /><path d="M-8-14c4 0 6 2 8 7-3 0-8-4-8-7zM8-14c-4 0-6 2-8 7 3 0 8-4 8-7z" fill="#fff" /><Eye x={-3.500} y={-15} /><Eye x={3.500} y={-15} /><circle cx="0" cy="-8" r="1.300" fill="#1d1a22" />
    </>
  ),
  lamb: () => (
    <>
      <path d="M-5-1v2M6-1v2" stroke="#5b4a42" strokeWidth="2.600" strokeLinecap="round" /><g fill="#fff" stroke="#d8cfe0" strokeWidth=".8"><circle cx="-5" cy="-6" r="5" /><circle cx="7" cy="-6" r="5" /><circle cx="1" cy="-10" r="5.500" /><circle cx="1" cy="-4.500" r="5" /></g>
      <ellipse cx="-9" cy="-10" rx="4" ry="4.600" fill="#5b4a42" /><path d="M-5-12l4-1-2 3z" fill="#5b4a42" /><circle cx="-8" cy="-14" r="3.200" fill="#fff" /><circle cx="-10.500" cy="-10.500" r="1.100" fill="#fff" /><circle cx="-10.700" cy="-10.500" r=".6" fill="#1d1a22" />
    </>
  ),
  snail: () => (
    <>
      <path d="M-12-1c-2-4-1-6 1-8l4 5c5 1 10 1 15 4z" fill="#ffcf8a" /><path d="M-11-8l-3-5M-9-8l1-5" stroke="#ffcf8a" strokeWidth="1.500" strokeLinecap="round" /><Eye x={-14} y={-13} /><Eye x={-8} y={-13} /><circle cx="1" cy="-7.500" r="7" fill="#b36bff" /><path d="M1-7.500c0-2 3-2 3 .5S-2-3.500-2-7.500s6.500-5 7.500-.5" fill="none" stroke="#fff" strokeWidth="1.600" strokeLinecap="round" />
    </>
  ),
  rooster: () => (
    <>
      <path d="M-2 0v-4M2 0v-4" stroke="#ffb020" strokeWidth="1.500" /><path d="M5-7c4-1 5-6 3-10 5 1 7 7 4 11z" fill="#2f8f4e" /><path d="M5-7c2-2 2-6 0-9 5 0 6 6 4 10z" fill="#3aa5f5" /><path d="M-7-10c0 5 3 7 7 7s7-3 7-7l-8-1z" fill="#f59a2f" /><path d="M-8-15c0-4 6-5 6 0l2 6h-7z" fill="#ffd9a0" /><path d="M-8-18c0-3 2-3 2-1 1-3 3-2 2 1z" fill="#f0463f" /><path d="M-8-15l-3 1 3 1z" fill="#ffb020" /><path d="M-7.500-12.500c-1 2 1 3 1.500 1z" fill="#f0463f" /><Eye x={-5.500} y={-15.500} />
    </>
  ),
  stork: () => (
    <>
      <path d="M-10 0c0-4 20-4 20 0l-2 3H-8z" fill="#a8693a" /><path d="M-9-1l18 1M-7 2l14-3" stroke="#6b3f1f" strokeWidth="1" /><path d="M0-3v-7" stroke="#f0463f" strokeWidth="1.500" /><path d="M-6-14c4-3 9-2 14 1-2 5-10 6-14 2z" fill="#fff" /><path d="M2-13l8 3-6 1z" fill="#39414d" /><path d="M-5-13c-1-5 1-7-1-9" stroke="#fff" strokeWidth="2.600" fill="none" strokeLinecap="round" /><circle cx="-6" cy="-23" r="2.800" fill="#fff" /><path d="M-8-24l-9 3 9-.5z" fill="#f0463f" /><Eye x={-6.500} y={-23.500} r={0.7} />
    </>
  ),
  fish: () => (
    <>
      <ellipse cx="0" cy="-1" rx="9" ry="2.200" fill="none" stroke="#e8f7ff" strokeWidth="1.500" /><path d="M-9-7l-2-3M9-7l2-3" stroke="#e8f7ff" strokeWidth="1.800" strokeLinecap="round" />
      <g transform="translate(0 -13) rotate(-52)"><path d="M-6 0l-6-5v10z" fill="#ff8a1f" /><ellipse rx="8" ry="5" fill="#ffb020" /><path d="M-1-4.500c1 3 1 6 0 9" stroke="#fff" strokeWidth="1.800" fill="none" /><Eye x={4.500} y={-1} /></g>
    </>
  ),
  pony: () => (
    <>
      <path d="M9-13c5 1 5 8 3 11" stroke="#ff8fc0" strokeWidth="3.400" fill="none" strokeLinecap="round" /><path d="M-6 0v-8h3V0zM5 0v-8h3V0z" fill="#d9b48c" stroke="#d9b48c" strokeWidth="1" /><rect x="-8" y="-16" width="18" height="10" rx="5" fill="#f0cfa6" /><path d="M-8-9c-1-6-3-9-4-13l6-3 4 12z" fill="#f0cfa6" /><ellipse cx="-12" cy="-21.500" rx="5" ry="3.600" transform="rotate(24 -12 -21.500)" fill="#f0cfa6" /><path d="M-7-28l-1 5 4 1zM-6-24c5 1 6 7 5 12" fill="#ff8fc0" stroke="#ff8fc0" strokeWidth="2" strokeLinejoin="round" /><Eye x={-10.500} y={-23} />
    </>
  ),
  dragon: () => (
    <>
      <path d="M6-2c8 1 11-3 12-8l-5 1c-1 3-4 3-7 2z" fill="#3fae5a" /><path d="M4-11c4-9 9-10 14-10-2 3-1 4 0 7-3-1-5 0-6 3-2-1-5-1-8 0z" fill="#ffb84d" /><path d="M-7 0c0-7 2-11 7-11s8 4 8 11z" fill="#4cc46a" /><path d="M-4 0c0-5 1-7 4-7s4 3 4 7z" fill="#ffe9a8" />
      <path d="M-8-22l-1-5 4 3zM2-22l2-5 1 5z" fill="#ffb84d" /><rect x="-11" y="-24" width="17" height="13" rx="6.500" fill="#4cc46a" /><Eye x={-6.500} y={-18.500} r={1.300} /><Eye x={0.500} y={-18.500} r={1.300} /><path d="M-6-14.500c2 1.500 4 1.500 6 0" stroke="#1f7a3c" strokeWidth="1.300" fill="none" strokeLinecap="round" /><circle cx="-9" cy="-15.500" r="1.500" fill="#ff9fc4" /><circle cx="3.500" cy="-15.500" r="1.500" fill="#ff9fc4" />
    </>
  ),
};

function LightString({ bulbs, lit = false }: { bulbs?: boolean; lit?: boolean }) {
  const at = [[-62, 5.500], [-41, 12], [-20, 15.500], [0, 16.500], [20, 15.500], [41, 12], [62, 5.500]] as const;
  return (
    <>
      {bulbs && <path d="M-80 0Q0 34 80 0" fill="none" stroke="#7a5a3a" strokeWidth="1.600" />}
      {at.map(([x, y], i) => (
        <g key={x}>
          {lit && <circle cx={x} cy={y + 5} r="9" fill="#ffe27a" opacity=".35" />}
          <circle cx={x} cy={y + 5} r="4.200" fill={['#ff5c5c', '#ffd21a', '#3aa5f5', '#58cc02'][i % 4]} />
        </g>
      ))}
    </>
  );
}

/** Where each thing stands (`k` its size there) and whether behind the middle ground or before it; the box is its extent, for a tile of its own. */
const PLACE: Record<ThingId, { x: number; y: number; k: number; back?: true; box: readonly [number, number, number, number] }> = {
  castle: { x: 462, y: 103, k: 0.9, back: true, box: [-34, -62, 68, 64] },
  windmill: { x: 288, y: 106, k: 1.05, back: true, box: [-30, -68, 60, 70] },
  house: { x: 520, y: 118, k: 1.05, back: true, box: [-29, -62, 58, 64] },
  train: { x: 400, y: 121, k: 0.8, back: true, box: [-46, -28, 78, 32] },
  carousel: { x: 344, y: 124, k: 0.85, back: true, box: [-31, -59, 62, 62] },
  treehouse: { x: 584, y: 136, k: 1, box: [-32, -76, 64, 78] },
  apples: { x: 232, y: 134, k: 1.05, box: [-26, -54, 52, 56] },
  kite: { x: 332, y: 52, k: 0.95, back: true, box: [-16, -36, 32, 94] },
  balloon: { x: 500, y: 52, k: 0.9, back: true, box: [-23, -54, 46, 62] },
  lights: { x: 400, y: 58, k: 1, back: true, box: [-82, -3, 164, 32] },
  swing: { x: 552, y: 144, k: 0.9, box: [-23, -45, 46, 47] },
  birdhouse: { x: 256, y: 142, k: 0.95, box: [-18, -51, 36, 53] },
  well: { x: 470, y: 140, k: 0.9, box: [-22, -48, 44, 50] },
  hive: { x: 220, y: 162, k: 0.95, box: [-22, -34, 44, 36] },
  tent: { x: 300, y: 143, k: 0.9, box: [-26, -43, 52, 45] },
  bench: { x: 318, y: 160, k: 0.95, box: [-25, -28, 50, 30] },
  pond: { x: 510, y: 176, k: 1, box: [-44, -26, 88, 33] },
  bridge: { x: 548, y: 172, k: 0.8, box: [-33, -29, 66, 34] },
  mushroom: { x: 262, y: 176, k: 0.9, box: [-15, -26, 30, 28] },
  flowers: { x: 330, y: 184, k: 1, box: [-19, -28, 38, 31] },
  birds: { x: 346, y: 76, k: 0.9, back: true, box: [-19, -12, 38, 14] },
  cat: { x: 512, y: 78, k: 0.85, back: true, box: [-9, -21, 24, 23] },
  stork: { x: 536, y: 69, k: 0.9, back: true, box: [-19, -28, 31, 33] },
  dragon: { x: 462, y: 82, k: 0.9, back: true, box: [-13, -29, 33, 31] },
  squirrel: { x: 234, y: 82, k: 0.95, box: [-9, -21, 27, 23] },
  rooster: { x: 257, y: 98, k: 1, box: [-12, -22, 28, 23] },
  owl: { x: 543, y: 107, k: 0.9, box: [-10, -22, 20, 24] },
  fox: { x: 300, y: 145, k: 0.95, box: [-10, -24, 30, 26] },
  puppy: { x: 280, y: 160, k: 1, box: [-16, -21, 31, 23] },
  ducklings: { x: 522, y: 175, k: 0.9, box: [-23, -13, 42, 15] },
  fish: { x: 486, y: 178, k: 0.9, box: [-13, -25, 26, 27] },
  turtle: { x: 514, y: 137, k: 0.85, box: [-19, -15, 32, 19] },
  lamb: { x: 218, y: 186, k: 1, box: [-15, -19, 29, 22] },
  snail: { x: 252, y: 187, k: 0.9, box: [-17, -17, 28, 18] },
  hedgehog: { x: 292, y: 187, k: 0.9, box: [-21, -26, 36, 28] },
  pony: { x: 580, y: 184, k: 0.9, box: [-19, -30, 36, 32] },
};
/** Who lives there stands before the flowers. */
const LIVE: ReadonlySet<ThingId> = new Set(['fox', 'puppy', 'ducklings', 'fish', 'turtle', 'lamb', 'snail', 'hedgehog', 'pony']);
const ORDER = (Object.keys(PLACE) as ThingId[]);
/** What hangs or flies, with the sky behind it. */
const ALOFT: ReadonlySet<ThingId> = new Set(['kite', 'lights', 'balloon', 'birds', 'cat', 'stork', 'squirrel', 'rooster']);

/**
 * The things that are wide and low (or long and thin) in the meadow, grouped closer for a tile of their own: in one
 * square after another the birds were 7 px high and the lights a thread, beside a mushroom of 43 (D-268).
 */
const ALONE: Partial<Record<ThingId, { box: readonly [number, number, number, number]; art: () => ReactNode }>> = {
  birds: { box: [-16, -22, 32, 24], art: () => <><Bird x={-4.500} y={-10} hue="#3aa5f5" /><Bird x={4.500} y={1} hue="#ff8f3d" way={-1} /></> },
  ducklings: { box: [-16, -21, 30, 23], art: () => <><Duckling x={2} y={-8.500} /><Duckling x={-6} /><Duckling x={9} /></> },
  train: { box: [-24, -39, 55, 41], art: () => <><Engine /><g fill="#fff"><circle cx="21" cy="-26" r="3" /><circle cx="17" cy="-33" r="4.500" /></g></> },
  pond: { box: [-29, -26, 58, 36], art: () => (
    <>
      <ellipse cx="0" cy="-5" rx="27" ry="13" fill="#4db8f2" /><ellipse cx="-3" cy="-8.500" rx="19" ry="6" fill="#86d3fa" />
      <ellipse cx="14" cy="1.500" rx="6.500" ry="2.800" fill="#58b92b" /><circle cx="15" cy="-.8" r="2.800" fill="#ff9fc4" />
      <g transform="translate(9 0)"><PondDuck /></g>
    </>
  ) },
  kite: { box: [-22, -31, 44, 46], art: () => (
    <>
      <path d="M0 0c-9 1-4 9-11 9s-3 5-9 5" fill="none" stroke="#f59a2f" strokeWidth="1.800" strokeLinecap="round" />
      <path d="M-7 7l-5-3v6zM-7 7l5-3v6z" fill="#ffd21a" /><g transform="rotate(35)"><KiteSail /></g>
    </>
  ) },
  lights: { box: [-25, -15, 50, 28], art: () => (
    <>
      <path d="M-24-13Q0 17 24-13" fill="none" stroke="#7a5a3a" strokeWidth="1.800" strokeLinecap="round" />
      {([[-18, -3], [-9.500, 4], [0, 6.500], [9.500, 4], [18, -3]] as const).map(([x, y], i) => <circle key={x} cx={x} cy={y} r="4.400" fill={['#ff5c5c', '#ffd21a', '#3aa5f5', '#58cc02', '#ff5c5c'][i]} />)}
    </>
  ) },
};

/** One of the things alone, in a tile. */
export function ThingArt({ id, className }: { id: ThingId; className?: string }) {
  const { box: [x, y, w, h], art } = ALONE[id] ?? { box: PLACE[id].box, art: ART[id] };
  return <svg viewBox={`${x} ${y} ${w} ${h}`} className={className} focusable="false" aria-hidden>{art()}</svg>;
}

/* ---------- the land ---------- */

function Tree({ x, y, k, season }: { x: number; y: number; k: number; season: Season }) {
  const g = GROUND[season];
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-4 0c2-9 1-15 0-22h8c-1 7-2 13 0 22z" fill="#8a5a33" />
      <circle cx="-13" cy="-30" r="13" fill={g.leaf2} /><circle cx="13" cy="-30" r="13" fill={g.leaf2} /><circle cx="0" cy="-41" r="16" fill={g.leaf} />
    </g>
  );
}

function Fir({ x, y, k, snow, lit }: { x: number; y: number; k: number; snow?: boolean; lit?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x="-3" y="-7" width="6" height="8" fill="#8a5a33" />
      <path d="M-19-6L0-31 19-6zM-15-20L0-42l15 22zM-11-34L0-54l11 20z" fill="#2f8f4e" stroke="#2f8f4e" strokeWidth="3" strokeLinejoin="round" />
      {snow && <path d="M-7-42L0-54l7 12c-3 2-4-1-7 1s-4 0-7 1zM-19-7l7-8c2 3 4 0 6 2M19-7l-7-8c-2 3-4 0-6 2" fill="#fff" stroke="#fff" strokeWidth="2.400" strokeLinejoin="round" />}
      {lit && <>
        {[[-9, -12], [0, -16], [9, -11], [-6, -27], [6, -25], [0, -38]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="2.700" fill={['#ff5c5c', '#ffd21a', '#3aa5f5'][i % 3]} />)}
        <path d="M0-65l2.600 6 6.400.5-5 4.200 1.700 6.300L0-51.500l-5.700 3.500L-4-54.300l-5-4.200 6.400-.5z" fill="#ffd21a" />
      </>}
    </g>
  );
}

const Cloud = ({ x, y, k, o = 0.9 }: { x: number; y: number; k: number; o?: number }) => (
  <path d="M-24 0a9 9 0 0 1 2-18 13 13 0 0 1 24-4 10 10 0 0 1 17 6 8 8 0 0 1 3 16z" transform={`translate(${x} ${y}) scale(${k})`} fill="#fff" opacity={o} />
);

/** Two bunches of something, one on each side of the friend, for the calendar's own days. */
const FEAST: Record<Exclude<Feast, 'fir'>, ReactNode> = {
  // the red and white cord of the first of March, tied to the two trees
  martisor: [[584, 124], [232, 124]].map(([x, y]) => (
    <g key={x} data-toy="" transform={`translate(${x} ${y})`}><g className="m-toy">
      <path d="M0 0c-9-7-14-3-12 2s8 3 12-2c9-7 14-3 12 2s-8 3-12-2z" fill="none" stroke="#f0463f" strokeWidth="2.600" /><path d="M0 1l-6 13M0 1l6 13" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" />
      <circle cx="-6.500" cy="16" r="3.600" fill="#f0463f" /><circle cx="6.500" cy="16" r="3.600" fill="#fff" />
    </g></g>
  )),
  balloons: [[352, 150], [452, 152]].map(([x, y]) => (
    <g key={x} data-toy="" transform={`translate(${x} ${y})`}><g className="m-toy"><g>
      <path d="M0 0L-11-38M0 0L0-46M0 0l11-37" stroke="#8f8fbd" strokeWidth="1.200" />
      {[['#ff5c5c', -11, -45], ['#ffd21a', 0, -54], ['#3aa5f5', 11, -44]].map(([hue, cx, cy]) => <ellipse key={hue} cx={cx} cy={cy} rx="8" ry="9.500" fill={hue as string} />)}
    </g></g></g>
  )),
  pumpkins: [[356, 166, 1], [446, 164, 1.15], [466, 172, 0.8]].map(([x, y, k]) => (
    <g key={x} data-toy="" transform={`translate(${x} ${y}) scale(${k})`}><g className="m-toy">
      <ellipse cx="-6" cy="-7" rx="6.500" ry="8" fill="#e0702a" /><ellipse cx="6" cy="-7" rx="6.500" ry="8" fill="#e0702a" /><ellipse cy="-7.500" rx="6.500" ry="8.500" fill="#ff8f3d" />
      <path d="M0-15c0-4 2-5 4-6" stroke="#3f961a" strokeWidth="2.400" strokeLinecap="round" fill="none" />
    </g></g>
  )),
  flags: [[350, 160], [450, 160]].map(([x, y]) => (
    <g key={x} data-toy="" transform={`translate(${x} ${y})`}><g className="m-toy">
      <path d="M0 0V-34" stroke="#8a5a33" strokeWidth="2.400" strokeLinecap="round" /><rect x="1" y="-34" width="8" height="15" fill="#1f5fbf" /><rect x="9" y="-34" width="8" height="15" fill="#ffd21a" /><rect x="17" y="-34" width="8" height="15" rx="1" fill="#e23b3b" />
    </g></g>
  )),
};

const FLOWER_HUES = ['#ff5c5c', '#ffffff', '#b36bff', '#ffb020', '#ff8fc0', '#3aa5f5'];
/** The flowers' places: the first ones near the middle, then further out and forward; none on the friend or the pond. */
const BED = Array.from({ length: MOST_FLOWERS * 3 }, (_, i) => ({ x: 400 + (spread(i, 1) - 0.5) * Math.min(760, 330 + i * 9), y: 151 + spread(i, 2) * 35, k: 0.85 + spread(i, 3) * 0.5 }))
  .filter((f) => Math.abs(f.x - 400) > 46 && Math.abs(f.x - 330) > 20 && !(f.y < 166 && f.x > 296 && f.x < 342) && !(f.x > 458 && f.x < 585 && f.y > 156)).slice(0, MOST_FLOWERS).map((f, i) => ({ ...f, hue: FLOWER_HUES[i % FLOWER_HUES.length]! }));

/** What the season's own two days bring: behind the land a rainbow and the clouds, before it what falls. */
function Heaven({ sky }: { sky: Sky }) {
  const { season, weather, phase } = sky;
  return (
    <>
      {(season === 'spring' || season === 'summer') && weather === 'first' && phase !== 'night' && (
        <g fill="none" strokeWidth="6.500" opacity=".8">{['#ff6b6b', '#ffb020', '#ffe14a', '#6bd04a', '#4db8f2', '#a77bf0'].map((c, i) => <path key={c} d={`M${268 + i * 6} 128A${132 - i * 6} ${112 - i * 6} 0 0 1 ${532 - i * 6} 128`} stroke={c} />)}</g>
      )}
      {weather !== 'fair' && <g opacity={phase === 'night' ? 0.3 : 1}><Cloud x={300} y={48} k={1.1} /><Cloud x={466} y={36} k={0.8} /><Cloud x={120} y={40} k={1.3} /><Cloud x={690} y={46} k={1.2} /></g>}
    </>
  );
}
/**
 * Snow, petals or leaves: one sheet of them, twice as high as the picture and the same in both halves, that slides down over
 * it by half and begins again. The browser moves it as one piece; each flake with a movement of its own made a page of the
 * hub cost ten times as much to draw.
 */
function Falling({ sky: { season, weather } }: { sky: Sky }) {
  const [n, kind]: [number, (i: number) => ReactNode] = season === 'winter' && (weather === 'first' || weather === 'second') ? [30, (i) => <circle r={1.5 + spread(i, 8) * 1.7} fill="#fff" />]
    : season === 'spring' && weather === 'second' ? [18, () => <ellipse rx="3.200" ry="2" fill="#ff9fc4" />]
      : season === 'autumn' && weather !== 'clouds' ? [weather === 'fair' ? 6 : 18, (i) => <path d="M0-5c4 3 4 7 0 10-4-3-4-7 0-10z" fill={['#f59a2f', '#e0502a', '#e8c03a'][i % 3]} />]
        : [0, () => null];
  if (!n) return null;
  const half = (
    <svg viewBox={`${W / 4} 0 ${W / 2} ${H}`} preserveAspectRatio="xMidYMid slice" className="block h-1/2 w-full">
      {Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${W / 4 + (i + spread(i, 5)) * (W / 2 / n)} ${5 + spread(i, 7) * (H - 10)}) rotate(${spread(i, 6) * 180})`}>{kind(i)}</g>)}
    </svg>
  );
  return <div aria-hidden data-falling="" className="m-fall pointer-events-none absolute inset-x-0 bottom-0 h-[200%]">{half}{half}</div>;
}

const Star = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <path d="M0-10l2.900 6.200 6.800.8-5 4.600 1.300 6.700L0 5l-6 3.300 1.300-6.700-5-4.600 6.800-.8z" transform={`translate(${x} ${y}) scale(${r / 10})`} fill={fill} stroke={fill} strokeWidth="2" strokeLinejoin="round" />
);

const HOP: Keyframe[] = [{ transform: 'none' }, { transform: 'scale(1.14, 0.84)' }, { transform: 'translateY(-8px) scale(0.94, 1.1)' }, { transform: 'scale(1.06, 0.95)' }, { transform: 'none' }];
/** A press on one of the things makes it hop. Only for a finger or a mouse, and nothing depends on it, so nothing speaks of it. */
function toy(e: MouseEvent) {
  const thing = (e.target as Element).closest('[data-thing], [data-toy]')?.firstElementChild;
  if (typeof thing?.animate === 'function') thing.animate(HOP, { duration: 560, easing: 'ease-out' });
}

/**
 * The picture itself. `fresh` names what has come since the child last looked: it springs up. `ghost` draws the outline
 * of what comes next where it will stand, with the stars it still takes, so a child who cannot read sees it too.
 */
export function Meadow({ sky, growth, dark, still, fresh, ghost = true, className, children }: {
  sky: Sky; growth: Growth; dark: boolean; still: boolean; fresh?: ReadonlySet<ThingId>; ghost?: boolean; className?: string; children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box);
  const phase = phaseIn(sky, dark);
  const at = { ...sky, phase };
  const g = GROUND[sky.season];
  const [top, foot] = SKY[phase][sky.season];
  const [shade, amount] = SHADE[phase];
  const dusk = phase === 'evening' || phase === 'night';
  const has = new Set(growth.have.map((t) => t.id));
  const next = ghost ? growth.next : null;
  const stand = (back: boolean, live = false) => ORDER.filter((id) => has.has(id) && !!PLACE[id].back === back && LIVE.has(id) === live).map((id) => {
    const p = PLACE[id];
    return <g key={id} data-thing={id} transform={`translate(${p.x} ${p.y}) scale(${p.k})`}><g className={cn('m-toy', fresh?.has(id) && !still && 'm-come')}>{ART[id]()}</g></g>;
  });
  const snow = sky.season === 'winter';
  const id = `m-${phase}-${sky.season}`;
  return (
    <div ref={box} data-meadow={`${sky.season} ${phase}`} data-things={growth.have.length} className={cn('relative overflow-hidden', className)} style={{ background: foot, '--m-run': seen ? 'running' : 'paused' } as CSSProperties}>
      <svg viewBox={`${W / 4} 0 ${W / 2} ${H}`} preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full" focusable="false" aria-hidden onClick={still ? undefined : toy}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={top} /><stop offset=".72" stopColor={foot} /></linearGradient>
        </defs>
        <rect x={-W} y="-1200" width={W * 3} height="1200" fill={top} />
        <rect x={-W} width={W * 3} height={H} fill={`url(#${id})`} />
        {phase === 'night' && Array.from({ length: 34 }, (_, i) => <circle key={i} cx={spread(i, 11) * W} cy={spread(i, 12) * 92 - 4} r={0.9 + spread(i, 13) * 1.1} fill="#fff" />)}
        {phase !== 'night' && <g transform={`translate(${phase === 'day' ? 552 : 440} ${phase === 'day' ? 34 : 96})`}><circle r={phase === 'day' ? 26 : 34} fill="#fff3b0" opacity=".45" /><circle r={phase === 'day' ? 15 : 20} fill={phase === 'day' ? '#ffd21a' : '#ff9d5c'} /></g>}
        <Heaven sky={at} />
        {/* far hills, then the ground at the back with what stands on it, then the front */}
        <path d="M-800 104L0 112C90 84 170 90 260 104S430 80 520 96 700 78 800 104L1600 112V190H-800z" fill={g.far} />
        <path d="M-800 114L0 122C120 102 220 106 330 114S560 100 660 108 760 112 800 116L1600 108V190H-800z" fill={g.back} />
        {[40, 118, 176, 640, 706, 768].map((x, i) => (i % 2 ? <Fir key={x} x={x} y={122 + (i % 3) * 3} k={0.8} snow={snow} /> : <Tree key={x} x={x} y={124 + (i % 3) * 3} k={0.95} season={sky.season} />))}
        {stand(true)}
        <path d="M-800 134L0 142C130 128 260 130 400 136S660 126 800 140L1600 132V190H-800z" fill={g.front} />
        {sky.feast === 'fir' && <Fir x={452} y={146} k={1.15} snow lit />}
        {sky.feast && sky.feast !== 'fir' && FEAST[sky.feast]}
        {!has.has('treehouse') && <Tree x={584} y={138} k={1.25} season={sky.season} />}
        {!has.has('apples') && <Tree x={232} y={136} k={1.05} season={sky.season} />}
        {BED.map((f, i) => (i < 14 || snow ? null : <path key={i} d="M-3 0l-2-6M0 0v-8M3 0l2-6" transform={`translate(${f.x + 14} ${f.y})`} stroke={g.blade} strokeWidth="1.800" strokeLinecap="round" />))}
        {snow && sky.weather === 'second' && (
          <g data-toy="" transform="translate(362 150)"><g className="m-toy"><circle cy="-9" r="10" fill="#fff" stroke="#d3e4f1" strokeWidth="1.500" /><circle cy="-25" r="7.500" fill="#fff" stroke="#d3e4f1" strokeWidth="1.500" /><circle cx="-2.500" cy="-27" r="1.100" fill="#1d1a22" /><circle cx="2.500" cy="-27" r="1.100" fill="#1d1a22" /><path d="M0-24.500l7 1.500-7 1z" fill="#ff8a1f" /><path d="M-7-31.500h14M-4.500-32v-6h9v6z" fill="#39414d" stroke="#39414d" strokeWidth="1.600" /><path d="M-7-19.500c4 3 10 3 14 0" stroke="#f0463f" strokeWidth="2.800" strokeLinecap="round" fill="none" /></g></g>
        )}
        {stand(false)}
        {BED.slice(0, growth.flowers).map((f, i) => <g key={i} transform={`translate(${f.x} ${f.y})`}><Flower hue={f.hue} k={f.k} /></g>)}
        {stand(false, true)}
        <rect x={-W} y="-1200" width={W * 3} height={H + 1200} fill={shade} opacity={amount} style={{ mixBlendMode: 'multiply' }} />
        {/* what shines by itself lies over the shade */}
        {phase === 'night' && <g transform="translate(556 34)"><circle r="24" fill="#ffeeb0" opacity=".16" /><path d="M-8-14a16 16 0 1 0 13 25 13 13 0 1 1-13-25z" fill="#ffeeb0" /></g>}
        {dusk && (
          <g>
            {has.has('house') && <g transform={`translate(${PLACE.house.x} ${PLACE.house.y}) scale(${PLACE.house.k})`}><circle cx="0" cy="-12" r="26" fill="#ffd76a" opacity=".18" /><rect x="-17" y="-17" width="8" height="8" rx="1.500" fill="#ffe27a" /><rect x="9.500" y="-17" width="8" height="8" rx="1.500" fill="#ffe27a" /></g>}
            {has.has('treehouse') && <g transform={`translate(${PLACE.treehouse.x} ${PLACE.treehouse.y})`}><rect x="-4" y="-41" width="8" height="8" rx="1.500" fill="#ffe27a" /></g>}
            {has.has('castle') && <g transform={`translate(${PLACE.castle.x} ${PLACE.castle.y}) scale(${PLACE.castle.k})`} fill="#ffe27a"><rect x="-26" y="-29" width="5" height="8" rx="2.500" /><rect x="21" y="-29" width="5" height="8" rx="2.500" /></g>}
            {has.has('lights') && <g transform={`translate(${PLACE.lights.x} ${PLACE.lights.y})`}><LightString lit /></g>}
            {sky.feast === 'fir' && <Fir x={452} y={146} k={1.15} snow lit />}
            {!snow && phase === 'night' && Array.from({ length: 11 }, (_, i) => <circle key={i} cx={220 + spread(i, 21) * 360} cy={104 + spread(i, 22) * 62} r="2.200" fill="#f2ff8a" />)}
          </g>
        )}
        {next && <Ghost thing={next.thing} left={next.left} light={dusk && !(snow && phase === 'evening' && !ALOFT.has(next.thing.id))} />}
        {(phase === 'day' || phase === 'evening') && (sky.season === 'summer' || sky.season === 'spring') && ['#ff8a3d', '#b36bff', '#ffffff'].slice(0, sky.weather === 'second' ? 3 : 1).map((hue, i) => (
          <g key={hue} data-toy="" transform={`translate(${350 + i * 62} ${112 - (i % 2) * 22}) rotate(${i % 2 ? -14 : 12})`}><g className="m-toy"><ellipse cx="-3.600" rx="3.600" ry="4.600" fill={hue} /><ellipse cx="3.600" rx="3.600" ry="4.600" fill={hue} /><path d="M0-4v8" stroke="#1d1a22" strokeWidth="1.500" strokeLinecap="round" /></g></g>
        ))}
      </svg>
      {!still && <Falling sky={at} />}
      {children}
    </div>
  );
}

/** The shape of what comes next, pale on a dark ground and dark on a pale one, and over it a star with how many it still takes. */
function Ghost({ thing, left, light }: { thing: Thing; left: number; light: boolean }) {
  const p = PLACE[thing.id];
  const wide = String(left).length * 9 + 27;
  // (on the narrowest picture the drawing ends right beside the tree house: its sign stays whole, inside it)
  const x = Math.min(W * 0.75 - wide / 2 - 4, Math.max(W / 4 + wide / 2 + 4, p.x));
  return (
    <g data-ghost={thing.id}>
      <g transform={`translate(${p.x} ${p.y}) scale(${p.k})`} className={light ? 'm-ghost m-pale' : 'm-ghost'}>{ART[thing.id]()}</g>
      <g data-left="" transform={`translate(${x} ${Math.max(16, p.y + p.box[1] * p.k - 5)})`}>
        <path d="M-5 8h10L0 14z" transform={`translate(${Math.min(wide / 2 - 14, p.x - x)} 0)`} fill="#fff" /><rect x={-wide / 2} y="-11" width={wide} height="21" rx="10.500" fill="#fff" /><Star x={-wide / 2 + 12} y={0} r={7} fill="#ffc800" />
        <text x={wide / 2 - 7} y="5" textAnchor="end" fontSize="15" fontWeight="900" fill="#3c3c3c" fontFamily="inherit">{left}</text>
      </g>
    </g>
  );
}
