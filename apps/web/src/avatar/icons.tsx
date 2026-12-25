import { memo, type CSSProperties, type ReactNode } from 'react';
import { INK, b, both, e, l, o, p } from './catalog/draw';
import type { DrawerId } from './types';

/* The signs of the drawers, on a 48 x 48 box: one shape each that is told apart at a glance, in the cast's three flat tones. */

export type SignId = DrawerId | 'sets' | 'stance' | 'name';

const face = (c: string, extra?: ReactNode) => <>{o(24, 24, 19, c)}{extra}</>;
const SIGNS: Record<SignId, ReactNode> = {
  kind: <>{p('M9 22 7 5q0-3 3-1.500L22 13ZM39 22 41 5q0-3-3-1.500L26 13Z', '#cc6a1a')}{b(6, 11, 36, 32, 15, '#f7913a')}{both(e(17, 26, 2.400, 3, INK), 24)}{e(24, 31, 3, 2.200, INK)}</>,
  marks: face('#ffe0ca', <>{both(<>{o(11.500, 25, 1.900, '#e3a475')}{o(17, 27.500, 1.900, '#e3a475')}{o(12, 31, 1.900, '#e3a475')}</>, 24)}{p('M24 17c-3.500-2.500-6-4.500-6-7.400 0-2 1.500-3.300 3-3.300 1.400 0 2.500.700 3 2 .500-1.300 1.600-2 3-2 1.500 0 3 1.300 3 3.300 0 2.900-2.500 4.900-6 7.400Z', '#ff5c7c')}</>),
  eyes: <>{both(<>{e(13.500, 24, 9.500, 12, '#c9d6e2')}{e(13.500, 23, 9.500, 11, '#ffffff')}{o(15, 24, 5.500, INK)}</>, 24)}</>,
  mouth: <>{p('M5 17q19 8 38 0 4-1 3.500 3C45 33 36 41 24 41S3 33 1.500 20Q1 16 5 17Z', '#d43a5c')}{p('M8 20.500q16 5.500 32 0l-1.500 6q-14.500 4-29 0Z', '#ffffff')}{e(24, 36, 9, 4.500, '#ff8fa8')}</>,
  hair: <>{p('M8 44C2 20 10 4 25 4s22 14 15 40h-7c3-9 3-15 1-22-8 1-14-1-18-5-3 5-5 12-1 27Z', '#85532f')}{p('M16 17c4 4 10 6 18 5-2-6-6-8-10-8s-6 1-8 3Z', '#5f381d')}{l('M12 24q0-9 7-13', '#ab744a', 2.600)}</>,
  hat: <>{p('M11 32C9 12 16 6 24 6s15 6 13 26Z', '#ff5c5c')}{p('M11 32C10.600 27 10.800 23 11.400 20q12.600 4 25.200 0c.600 3 .800 7 .400 12Z', '#d43a3a')}{e(24, 34, 22, 6, '#d43a3a')}{e(24, 32, 22, 6, '#ff5c5c')}{p('M11.200 31q-.300-4 .100-8 12.700 4 25.400 0 .400 4 .100 8-12.800 4-25.600 0Z', '#ffd23f')}</>,
  glasses: <>{both(<><circle cx={12.500} cy={26} r={8.500} fill="#d3f0ff" stroke="#4464ad" strokeWidth={4} />{l('M4 24l-1-6', '#4464ad', 4)}</>, 24)}{l('M21 25q3-3 6 0', '#4464ad', 4)}</>,
  clothes: <>{p('M16 5h16l12 8q2 1.500 1 3.500l-4 7q-1 2-3 1l-2-1v17q0 2.500-2.500 2.500h-19Q12 43 12 40.500v-17l-2 1q-2 1-3-1l-4-7q-1-2 1-3.500Z', '#2fabef')}{p('M16 5h16q-1.500 7-8 7t-8-7Z', '#177fbe')}{p('M12 32h24v5H12Z', '#d3f0ff')}</>,
  back: <>{l('M16 12q0-8 8-8t8 8', '#7e52ba', 4)}{b(7, 9, 34, 35, 11, '#a97be3')}{b(12, 26, 24, 14, 5, '#7e52ba')}{b(20, 23, 8, 7, 2.500, '#ffd23f')}{l('M14 17h20', '#eaddfc', 3)}</>,
  hand: <>{l('M24 45V22', '#479c1c', 4)}{p('M24 38q-12 1-13-9 12-1 13 9Z', '#6ccb3c')}{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={24} cy={6.500} r={6} fill="#ff80ba" transform={`rotate(${a} 24 15)`} />)}{o(24, 15, 5, '#ffd23f')}</>,
  pal: <>{p('M8 30C8 14 15 6 24 6s16 8 16 24-6 14-16 14S8 46 8 30Z', '#ffd23f')}{e(10, 30, 5, 8, '#dfa50c', 14)}{e(38, 30, 5, 8, '#dfa50c', -14)}{both(o(18, 21, 2.200, INK), 24)}{p('M20 25h8l-4 5Z', '#ff8a1f')}{l('M19 44v2M29 44v2', '#e07800', 3)}</>,
  scene: <>{b(3, 6, 42, 36, 8, '#8fd6ff')}{o(34, 16, 5, '#ffd23f')}{p('M3 32 15 19q2-2 4 0l9 11 5-5q2-1.500 4 0l8 8v2q0 7-8 7H11q-8 0-8-7Z', '#479c1c')}{p('M3 34q20-6 42 1 0 7-8 7H11q-8 0-8-8Z', '#6ccb3c')}</>,
  sets: <>{l('M24 12V9q0-4 4-4t4 3.500', '#8d9bab', 3.400)}{p('M24 11 44 24q2 2-1 3H5q-3-1-1-3Z', '#8d9bab')}{p('M14 24h20l5 18q0 2-2 2H11q-2 0-2-2Z', '#ff80ba')}{p('M20 24h8l1 20H19Z', '#ffdfee')}</>,
  stance: <>{o(24, 11, 8, '#ff9d33')}{l('M24 24 9 13M24 24l15-11', '#ff9d33', 7)}{p('M17 22h14l2 14H15Z', '#ff9d33')}{l('M19 36v7M29 36v7', '#d97715', 7)}</>,
  name: <>{b(3, 12, 42, 26, 7, '#2fc5bf')}{b(3, 12, 42, 8, 4, '#179590')}{b(9, 23, 30, 11, 3, '#ffffff')}{l('M14 28.500q3-4 6 0t6 0 6 0', '#179590', 2.600)}{o(24, 9, 4, '#179590')}</>,
};

export const DrawerIcon = memo(function DrawerIcon({ id, size = 40, className, style }: { id: SignId; size?: number; className?: string; style?: CSSProperties }) {
  return <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden focusable="false" data-slot="character" className={className} style={style}>{SIGNS[id]}</svg>;
});
