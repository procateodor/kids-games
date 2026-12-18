import { rowRects } from '@/engine-kit/input/slotPicker';
import type { JumpTask } from '../schema';

/*
 * The brook scene in stage units (1600 × 900). Everything the child touches is at y ≥ 380 (doc 05 §7): the stones at
 * y 516…628, the tray and the jump buttons on the near bank at y ≥ 744, „Sari!” at the bottom right like
 * „Cântărește”. The HUD and the instruction banner keep y < 200; the sky between is the backdrop's.
 */
export const WATER = { top: 452, bottom: 706 };
export const STONE = { w: 120, h: 112 };
export const ROW = { x: 252, y: 516, w: 1096 };
/** Where Țup stands on his bank and where the carrot waits on the far one (feet / base points). */
export const BANK = { x: 140, y: 600 };
export const GOAL = { x: 1468, y: 598 };
/** Where Țup stands to eat the carrot. */
export const BY_CARROT = { x: GOAL.x - 84, y: GOAL.y + 2 };
export const TUP_H = 196;
export const TUP_W = Math.round((TUP_H * 140) / 180);
export const TRAY = { y: 744, h: 128 };
export const TILE = { w: 120, h: 112 };
export const CHECK = { x: 1392, y: 744, w: 152, h: 128 } as const;
export const JUMP_BTN = { w: 184, h: 124 };
export const SHELF = { x: 1180, y: 208, w: 340, h: 76 } as const;

export type Rect = { x: number; y: number; w: number; h: number };

/** The stones of a row, centred between the banks; the gap shrinks as stones are added (8 stones: 16). */
export function stoneRects(n: number): Rect[] {
  const gap = Math.max(16, Math.min(56, (ROW.w - n * STONE.w) / Math.max(1, n - 1)));
  return rowRects(n, { x: ROW.x, y: ROW.y, w: ROW.w, h: STONE.h }, STONE, gap);
}

/** The tray's tiles keep their own places while others come and go (index = place in the level's tray). */
export function trayRects(n: number, onRequest: boolean): Rect[] {
  const right = onRequest ? CHECK.x - 40 : 1520;
  return rowRects(n, { x: 80, y: TRAY.y, w: right - 80, h: TRAY.h }, TILE, 40);
}

export const jumpRects = (n: number): Rect[] => rowRects(n, { x: 80, y: TRAY.y, w: 1440, h: TRAY.h }, JUMP_BTN, 56);

/** Where Țup's feet go on a stone: its back edge, so the number he says stays in sight. */
export const onStone = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + 30 });

/** Jump mode: the number line runs from Țup's bank (`from`) to the carrot's bank (`to`, just before the carrot); on a
 *  line that counts down (D-120) the numbers fall from left to right. */
const LINE_END = 1400;
export function lineX(task: JumpTask, v: number): number {
  return BANK.x + ((v - task.from) / (task.to - task.from || 1)) * (LINE_END - BANK.x);
}
/** A landing stone's size on the number line: smaller when the line is long. */
export const lineStone = (task: JumpTask) => Math.min(104, Math.max(56, ((LINE_END - BANK.x) / Math.max(1, Math.abs(task.to - task.from))) * 0.86));
/** Every number of the line, from Țup's bank to the far one. */
export const lineValues = (task: JumpTask): number[] => {
  const d = task.to < task.from ? -1 : 1;
  return Array.from({ length: Math.abs(task.to - task.from) + 1 }, (_, i) => task.from + d * i);
};
/** The sleepy frog's box (D-120), sitting on its stone of the line. */
export const FROG = { w: 108, h: 108 };
/** Fill mode: the plank under the tray's stones (D-120), its top a little below the stones' tops. */
export const PLANK = { y: 800, pad: 28 };
export const LINE_Y = 592;
