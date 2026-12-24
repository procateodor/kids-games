import type { ReactNode } from 'react';
import type { RivalAnimal } from '@/platform/gamification';

/*
 * The league's animals as faces: they were a letter on a disc („V” for Vulpița Fulger), so a child who cannot read yet
 * met fourteen initials. Drawn in the cast's manner (characters/cast.tsx): flat shapes in two or three tones, dot eyes,
 * no outlines, on a soft disc. Each is a head with its own ears, nose and mark; a picture beside the name, so hidden
 * from screen readers.
 */

const INK = '#3C3C3C';
const PINK = '#FFA3B1';
/** A disc's soft grounds: a neighbour's face never needs its own colour behind it to be seen. */
const SKY = '#DDF4FF', LEAF = '#E5F9D3', SUN = '#FFF1C2', ROSE = '#FFE3E8', LILAC = '#EFE3FF';

const eyes = (y = 24, d = 6, r = 2.1, x = 24) => <g fill={INK}><circle cx={x - d} cy={y} r={r} /><circle cx={x + d} cy={y} r={r} /></g>;
const head = (fill: string, rx = 14, ry = 13, cy = 27) => <ellipse cx={24} cy={cy} rx={rx} ry={ry} fill={fill} />;
const nose = (y = 29, fill = INK, w = 2.6) => <ellipse cx={24} cy={y} rx={w} ry={w * 0.72} fill={fill} />;
const smile = (y = 32, w = 3.4, ink = INK) => <path d={`M${24 - w} ${y}q${w} ${w} ${w * 2} 0`} fill="none" stroke={ink} strokeWidth={1.7} strokeLinecap="round" />;
const cheeks = (y = 30, d = 10.5) => <g fill={PINK} opacity={0.75}><circle cx={24 - d} cy={y} r={2.2} /><circle cx={24 + d} cy={y} r={2.2} /></g>;
/** The same shape on both sides: drawn once on the left and once mirrored. */
const pair = (d: string, fill: string) => <g fill={fill}><path d={d} /><path d={d} transform="matrix(-1 0 0 1 48 0)" /></g>;
const round = (r: number, x: number, y: number, fill: string, inner?: string) => (
  <><circle cx={x} cy={y} r={r} fill={fill} /><circle cx={48 - x} cy={y} r={r} fill={fill} />
    {inner && <><circle cx={x} cy={y} r={r * 0.55} fill={inner} /><circle cx={48 - x} cy={y} r={r * 0.55} fill={inner} /></>}</>
);
const CAT_EAR = 'M10 23 12 9.5q.5-2 2.2-.7L24 17Z';

const FACES: Record<RivalAnimal, [ground: string, face: ReactNode]> = {
  fox: [SKY, <>{pair(CAT_EAR, '#E8730C')}{head('#FF9600')}<path d="M10.5 30q7-1 13.5 3 6.5-4 13.5-3-2.5 10-13.5 10t-13.5-10Z" fill="#FFF6EC" />{eyes(25)}{nose(33)}</>],
  snail: [LEAF, <><path d="M17 20 14 9M25 20l3-11" stroke="#E0A45E" strokeWidth={2.6} strokeLinecap="round" /><circle cx={14} cy={9} r={2.6} fill={INK} /><circle cx={28} cy={9} r={2.6} fill={INK} /><path d="M10 27c0-7 4-10 10-10s9 4 9 9v5h9q4 0 4 4t-4 4H17q-7 0-7-7Z" fill="#F2C48D" /><circle cx={32} cy={27} r={9.5} fill="#CE82FF" /><path d="M32 27q0-3.5 3-3.5 4 .5 3.5 5-1 5-6.5 5-7 0-7-7" fill="none" stroke="#9A4FD0" strokeWidth={2.2} strokeLinecap="round" /><path d="M14 29q2.5 2.5 5 0" fill="none" stroke={INK} strokeWidth={1.7} strokeLinecap="round" /></>],
  hedgehog: [SUN, <><path d="M24 7l4 4 5-2 1 6 6 1-2 5 5 4-5 4 2 5H8l2-5-5-4 5-4-2-5 6-1 1-6 5 2Z" fill="#8A5A34" /><ellipse cx={24} cy={30} rx={12} ry={10} fill="#F2D0A4" />{eyes(28, 5)}{nose(32.5)}{smile(35.5, 2.6)}{cheeks(33, 8.5)}</>],
  owl: [LILAC, <><path d="M10 11q6 1 14 5 8-4 14-5-1 6-1 12 0 17-13 17T11 23q0-6-1-12Z" fill="#9A6B43" /><circle cx={17.5} cy={23} r={6.5} fill="#FFF6EC" /><circle cx={30.5} cy={23} r={6.5} fill="#FFF6EC" />{eyes(23, 6, 3)}<path d="m24 25 3 4-3 4-3-4Z" fill="#FFC800" stroke="#FFC800" strokeWidth={1} strokeLinejoin="round" /></>],
  frog: [ROSE, <>{round(6, 14, 16, '#58CC02')}{head('#58CC02', 16, 12, 28)}<circle cx={14} cy={15.5} r={3.8} fill="#fff" /><circle cx={34} cy={15.5} r={3.8} fill="#fff" />{eyes(16, 10)}<path d="M14 29q10 9 20 0" fill="none" stroke="#2F7A00" strokeWidth={2} strokeLinecap="round" />{cheeks(28, 12)}</>],
  bear: [SKY, <>{round(5.5, 13, 15, '#8A5A34', '#C98F5F')}{head('#A9713F')}<ellipse cx={24} cy={32} rx={7} ry={5.5} fill="#EBC79C" /><path d="M15.5 24.5q2.5 2 5 0M27.5 24.5q2.5 2 5 0" fill="none" stroke={INK} strokeWidth={1.9} strokeLinecap="round" />{nose(30)}{smile(33, 2.4)}</>],
  squirrel: [LEAF, <><path d="M31 38c14 0 14-14 9-20-3-4-9-3-9 1 0 3 4 3 4 6 0 5-6 5-9 7Z" fill="#B4521C" />{pair('M12 20 11 8q0-2 2-.8L21 14Z', '#C8602A')}{head('#E07B39', 12.5, 12)}<ellipse cx={24} cy={33} rx={6} ry={4.8} fill="#FFE8D2" />{eyes(25, 5.5)}{nose(30.5, INK, 2.1)}<path d="M23 34h2.4v2.6H23Z" fill="#fff" /></>],
  rabbit: [SUN, <><g fill="#C9BBA8"><ellipse cx={17.5} cy={12} rx={4.2} ry={9.5} transform="rotate(-8 17.5 12)" /><ellipse cx={30.5} cy={12} rx={4.2} ry={9.5} transform="rotate(8 30.5 12)" /></g><g fill={PINK}><ellipse cx={17.5} cy={13} rx={1.8} ry={6} transform="rotate(-8 17.5 13)" /><ellipse cx={30.5} cy={13} rx={1.8} ry={6} transform="rotate(8 30.5 13)" /></g>{head('#E9DFD1', 13, 12, 29)}{eyes(27, 5.5)}{nose(31, '#F0708A', 2.1)}{smile(33.5, 2.6)}{cheeks(32, 9)}</>],
  penguin: [SKY, <>{head('#34495E', 14.5, 15, 25)}<path d="M24 20c2-4 11-4 11 5 0 8-5 13-11 13s-11-5-11-13c0-9 9-9 11-5Z" fill="#fff" />{eyes(25, 5.5)}<path d="m20 29 4-2 4 2-4 4Z" fill="#FF9600" stroke="#FF9600" strokeWidth={1} strokeLinejoin="round" />{cheeks(30, 8)}</>],
  turtle: [SUN, <><path d="M8 30c0-10 7-17 16-17s16 7 16 17Z" fill="#2E8B57" /><path d="m24 15 6 5-2 6h-8l-2-6Z" fill="#4CB87E" /><ellipse cx={24} cy={31} rx={11} ry={8.5} fill="#A5D86A" />{eyes(29.5, 5)}{smile(33, 3.2)}{cheeks(32.5, 8)}</>],
  goat: [LILAC, <><path d="M18 16q-1-8-7-8M30 16q1-8 7-8" fill="none" stroke="#B89B72" strokeWidth={3.4} strokeLinecap="round" />{pair('M13 22 4 21q0 6 8 6Z', '#D8D0C6')}<path d="M24 13c8 0 11 5 11 12s-5 13-11 13-11-6-11-13 3-12 11-12Z" fill="#F4EFE8" /><path d="M21 37h6l-3 6Z" fill="#CFC4B5" />{eyes(24, 5.5)}{nose(31, '#E58A98', 2.6)}{smile(34, 2.6)}</>],
  wolf: [ROSE, <>{pair(CAT_EAR, '#5F7383')}{head('#7D93A5')}<path d="M10.5 29q7-1 13.5 3 6.5-4 13.5-3-2.5 11-13.5 11t-13.5-11Z" fill="#EAF0F5" />{eyes(25)}{nose(31)}{smile(34.5, 4)}</>],
  duck: [SKY, <><path d="M22 14q0-5 4-6-1 3 2 5Z" fill="#E0A600" />{head('#FFD43B', 13.5, 13.5, 26)}<circle cx={18} cy={24} r={2.1} fill={INK} /><path d="M25 20h9q1 7-4.5 7T25 20Z" fill={INK} /><path d="M11 20.5 36 19" stroke={INK} strokeWidth={1.6} /><path d="M17 31q7-3.5 14 0-1.5 5-7 5t-7-5Z" fill="#FF9600" /></>],
  chameleon: [ROSE, <><path d="M12 22c2-10 12-14 22-8 6 4 6 20-6 23-12 2-18-6-16-15Z" fill="#2BD17E" /><path d="M22 11q8-2 14 6l-3 4Z" fill="#CE82FF" /><path d="M15 33q9 5 19-1" fill="none" stroke="#127A48" strokeWidth={2} strokeLinecap="round" /><circle cx={21} cy={23} r={6} fill="#FFC800" /><circle cx={21} cy={23} r={2.6} fill={INK} /><circle cx={32} cy={26} r={2} fill="#1CB0F6" /></>],
  mouse: [SUN, <>{round(7.5, 12.5, 16, '#9AA7B4', PINK)}{head('#B9C4CE', 12.5, 11.5, 28)}{eyes(26.5, 5)}{nose(31, '#F0708A', 2.4)}{smile(33.5, 2.4)}</>],
  dolphin: [LEAF, <><path d="M7 27C9 15 21 9 33 13c7 3 9 9 8 14-6-3-8-1-9 3-2 8-11 9-16 7 1-3 0-4-2-5-3 0-6-1-7-5Z" fill="#1899D6" /><path d="M7 27c5 2 15 1 21-3-1 9-8 14-14 13 0-3 0-4-2-5-2 0-4-2-5-5Z" fill="#D6F1FF" /><path d="M24 13q2-7 8-7-1 4 1 8Z" fill="#1277A8" /><circle cx={16} cy={21.5} r={2.2} fill={INK} /><path d="M9 26.5q5 1.5 9-.5" fill="none" stroke="#1277A8" strokeWidth={1.6} strokeLinecap="round" /></>],
  ladybug: [LEAF, <><path d="M18 14q-1-6-5-6M30 14q1-6 5-6" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" /><circle cx={24} cy={27} r={13.5} fill="#FF4B4B" /><path d="M11.5 22C13 15 18 12.5 24 12.5S35 15 36.5 22Z" fill={INK} /><circle cx={18.5} cy={18.5} r={2.6} fill="#fff" /><circle cx={29.5} cy={18.5} r={2.6} fill="#fff" />{eyes(18.7, 5.5, 1.3)}<path d="M24 22v18" stroke={INK} strokeWidth={1.8} /><g fill={INK}><circle cx={17.5} cy={28} r={2.5} /><circle cx={30.5} cy={28} r={2.5} /><circle cx={19.5} cy={35} r={2} /><circle cx={28.5} cy={35} r={2} /></g></>],
  lion: [SKY, <><g fill="#C8601A">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} cx={24} cy={12.5} r={6.2} transform={`rotate(${a} 24 25)`} />)}</g>{head('#FFC04D', 11.5, 11, 26)}<path d="M16.5 24.5q2 1.8 4.2 0M27.3 24.5q2 1.8 4.2 0" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />{nose(29)}{smile(32, 3)}</>],
  cat: [LILAC, <>{pair(CAT_EAR, '#F29A3F')}{pair('M13.5 19l.8-6L20 17Z', PINK)}{head('#FFB35C')}<path d="M24 14v5M19.5 15l1 4M28.5 15l-1 4" stroke="#D97A1E" strokeWidth={2} strokeLinecap="round" />{eyes(26)}{nose(30.5, '#F0708A', 2.1)}{smile(33, 2.8)}<path d="M8 29l5 .8M8 34l5-1M40 29l-5 .8M40 34l-5-1" stroke="#D97A1E" strokeWidth={1.3} strokeLinecap="round" /></>],
  badger: [LEAF, <>{round(4.5, 13.5, 16, '#4B5563', '#fff')}{head('#F4F4F4', 13, 13.5, 27)}<path d="M15 16q4-3 6-2l.5 14q-5 4-9 3-3-8 2.5-15ZM33 16q-4-3-6-2l-.5 14q5 4 9 3 3-8-2.5-15Z" fill="#4B5563" /><g fill="#fff"><circle cx={18} cy={25} r={2.3} /><circle cx={30} cy={25} r={2.3} /></g>{eyes(25, 6, 1.4)}{nose(33.5, INK, 3)}{smile(36, 2)}</>],
  parrot: [SUN, <><path d="M20 14q0-7 5-8-1 4 4 7Z" fill="#1CB0F6" />{head('#FF4B4B', 13.5, 14, 26)}<circle cx={17.5} cy={24} r={5} fill="#fff" /><circle cx={30.5} cy={24} r={5} fill="#fff" />{eyes(24, 6.5)}<path d="M19 28.5q5-3 10 0 0 7-5 9.5-5-2.5-5-9.5Z" fill="#FFC800" /><path d="M19.5 31.5q4.5 1.5 9 0" fill="none" stroke="#C78F00" strokeWidth={1.4} strokeLinecap="round" /></>],
  crocodile: [ROSE, <>{round(5, 16, 16, '#3E9B2F')}<path d="M12 18h24l3 13q0 8-15 8T9 31Z" fill="#5DBB46" /><circle cx={16} cy={16} r={3} fill="#fff" /><circle cx={32} cy={16} r={3} fill="#fff" />{eyes(16.5, 8, 1.7)}<circle cx={21} cy={26} r={1.3} fill="#2C6E21" /><circle cx={27} cy={26} r={1.3} fill="#2C6E21" /><path d="M12.5 31.5q11.5 5 23 0" fill="none" stroke="#2C6E21" strokeWidth={1.9} strokeLinecap="round" /><path d="m15 32.5 2 3.5 2-2.8M29 33.2l2 2.8 2-3.5" fill="#fff" /></>],
  bee: [SKY, <><g fill="#fff" opacity={0.95}><ellipse cx={11.5} cy={18} rx={7} ry={5} transform="rotate(28 11.5 18)" /><ellipse cx={36.5} cy={18} rx={7} ry={5} transform="rotate(-28 36.5 18)" /></g><path d="M20 15q0-6-4-7M28 15q0-6 4-7" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />{head('#FFC800', 12.5, 13)}<path d="M12.5 32.5h23q-1.5 3-3.5 4.5H16q-2-1.5-3.5-4.5Z" fill={INK} />{eyes(23, 5.5)}{smile(26.5, 3)}{cheeks(26.5, 9)}</>],
  otter: [LEAF, <>{round(3.6, 12.5, 18.5, '#7A5236')}{head('#9A6B47', 13.5, 13)}<ellipse cx={24} cy={32} rx={9} ry={6.5} fill="#F0DCC4" />{eyes(24.5)}{nose(29.5, INK, 3)}{smile(33, 3)}<path d="M8 31l5 .3M8.5 35.5l5-1.3M40 31l-5 .3M39.5 35.5l-5-1.3" stroke="#6B4730" strokeWidth={1.2} strokeLinecap="round" /></>],
};

export function AnimalFace({ animal, className }: { animal: RivalAnimal; className?: string }) {
  const [ground, face] = FACES[animal];
  return (
    <svg viewBox="0 0 48 48" aria-hidden data-animal={animal} className={className}>
      <circle cx={24} cy={24} r={24} fill={ground} />
      {face}
    </svg>
  );
}
