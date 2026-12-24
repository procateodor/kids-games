import { type ReactNode } from 'react';
import type { LookId } from './looks';

const cloth = (face: string, art: ReactNode, edge: string) => <><path d="M5 9h26l3 17.5a3 3 0 0 1-3 3.5H5a3 3 0 0 1-3-3.5z" fill={face} />{art}<path d="M2 26l-.1.9A3 3 0 0 0 5 30h26a3 3 0 0 0 3.1-3.1L34 26z" fill={edge} /></>;
const at = [[10, 15], [18, 21], [26, 15]] as const;
/** The four cloths as small pictures, for the start panel's keys and the child's collection: squares, poppies, a wooden tray, suns on gold. */
export const SWATCH: Record<LookId, ReactNode> = {
  check: cloth('#FFFFFF', <><path d="M9.4 9h4.4l-1 17H7.2zM22.2 9h4.4l2.2 17h-5.6z" fill="#FF8A8F" /><path d="M4.4 12.5h27.2l.7 4.2H3.7zM2.9 21.4h30.2l.8 4.6H2.1z" fill="#FF4B4B" opacity=".55" /></>, '#D83A3E'),
  flowers: cloth('#CFF0A8', <>{at.map(([x, y]) => <g key={x}><path d="M0-3.4a2 2 0 0 1 1.8 2.8A2 2 0 0 1 1 2.6 2 2 0 0 1-2 2 2 2 0 0 1-2.6-1.4 2 2 0 0 1 0-3.4z" transform={`translate(${x} ${y}) scale(1.35)`} fill="#FF4B5C" /><circle cx={x} cy={y} r="1.5" fill="#5B2130" /></g>)}<circle cx="18" cy="13" r="1.7" fill="#FFFFFF" /><circle cx="9" cy="22" r="1.7" fill="#FFFFFF" /><circle cx="27" cy="22" r="1.7" fill="#FFFFFF" /></>, '#58A700'),
  tray: <><path d="M4 13a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4l2 13a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" fill="#B07636" /><path d="M7 13.5A2 2 0 0 1 9 12h18a2 2 0 0 1 2 1.5L30.6 24a2 2 0 0 1-2 2H7.4a2 2 0 0 1-2-2z" fill="#EDBF83" /><path d="M6 17.6h24M5.6 21.6h24.8" stroke="#C48A48" strokeWidth="1.3" /><path d="M14 9V7.4A1.4 1.4 0 0 1 15.4 6h5.2A1.4 1.4 0 0 1 22 7.4V9" fill="none" stroke="#B07636" strokeWidth="2.2" /></>,
  suns: cloth('#FFC93A', <>{at.map(([x, y]) => <g key={x}><path d="M0-4.400 1.200-1.800 4-2 2.200 0 4 2 1.200 1.800 0 4.400-1.200 1.800-4 2-2.200 0-4-2-1.200-1.800z" transform={`translate(${x} ${y})`} fill="#FFF3C4" /><circle cx={x} cy={y} r="1.6" fill="#FF9600" /></g>)}</>, '#D99400'),
};
export const Swatch = ({ id }: { id: LookId }) => <svg viewBox="0 0 36 36" aria-hidden>{SWATCH[id]}</svg>;
