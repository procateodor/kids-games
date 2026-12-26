import type { SVGProps } from 'react';
import { INK } from '../lily';
import type { Seat } from './seats';

/*
 * How two sit at a screen, seen from above: the tablet, and who sits where in their own colours. One of the two dims for
 * taking turns; the line through the middle is the screen parted between them.
 */
type Picture = SVGProps<SVGSVGElement>;

const Head = ({ x, y, side, faint }: { x: number; y: number; side: 'left' | 'right'; faint?: boolean }) => (
  <g opacity={faint ? 0.45 : 1}>
    <circle cx={x} cy={y} r="6.5" fill={INK[side].face} stroke={INK[side].edge} strokeWidth="1.5" />
  </g>
);
const Glass = ({ x, y, w, h, fill }: { x: number; y: number; w: number; h: number; fill: string }) => <rect x={x} y={y} width={w} height={h} rx="2" fill={fill} />;
const Tablet = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => <rect x={x} y={y} width={w} height={h} rx="4.5" className="fill-muted-foreground" />;

export const TurnsSign = (props: Picture) => (
  <svg aria-hidden viewBox="0 0 64 48" {...props}>
    <Tablet x={14} y={5} w={36} h={25} /><Glass x={17} y={8} w={30} h={19} fill={INK.left.light} />
    <Head x={24} y={39} side="left" /><Head x={43} y={39} side="right" faint />
  </svg>
);
export const SeatSign = ({ seat, ...props }: Picture & { seat: Seat }) => (seat === 'side' ? (
  <svg aria-hidden viewBox="0 0 64 48" {...props}>
    <Tablet x={11} y={5} w={42} h={25} /><Glass x={14} y={8} w={17} h={19} fill={INK.left.light} /><Glass x={33} y={8} w={17} h={19} fill={INK.right.light} />
    <Head x={22} y={39} side="left" /><Head x={42} y={39} side="right" />
  </svg>
) : (
  <svg aria-hidden viewBox="0 0 64 48" {...props}>
    <Tablet x={15} y={9} w={34} h={30} /><Glass x={18} y={12} w={28} h={11} fill={INK.right.light} /><Glass x={18} y={25} w={28} h={11} fill={INK.left.light} />
    <Head x={32} y={7} side="right" /><Head x={32} y={41} side="left" />
  </svg>
));

/** A friend beside the soft shape of another. */
export const GhostSign = (props: Picture) => (
  <svg aria-hidden viewBox="0 0 40 28" {...props}>
    <circle cx="26" cy="14" r="10" fill={INK.right.face} opacity=".3" /><circle cx="26" cy="14" r="10" fill="none" stroke={INK.right.edge} strokeWidth="1.8" strokeDasharray="3.5 3" />
    <circle cx="14" cy="14" r="10" fill={INK.left.face} stroke={INK.left.edge} strokeWidth="1.8" />
    <circle cx="10.500" cy="13" r="1.6" fill="#fff" /><circle cx="17.500" cy="13" r="1.6" fill="#fff" />
  </svg>
);
