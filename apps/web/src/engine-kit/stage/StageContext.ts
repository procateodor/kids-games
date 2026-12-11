import { createContext, useContext } from 'react';
import type { FlipRegistry } from './play';

export interface StageApi {
  scale: number;
  /** Client pixels → stage units. */
  toStage(clientX: number, clientY: number): { x: number; y: number };
  /** Stage units → client pixels. */
  toClient(x: number, y: number): { x: number; y: number };
  flip: FlipRegistry;
  element(): HTMLElement | null;
}

export const StageContext = createContext<StageApi | null>(null);

export function useStage(): StageApi {
  const s = useContext(StageContext);
  if (!s) throw new Error('useStage outside <Stage>');
  return s;
}
export const STAGE_W = 1600;
export const STAGE_H = 900;
