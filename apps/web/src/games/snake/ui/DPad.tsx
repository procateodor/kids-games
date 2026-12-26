import type { PointerEvent } from 'react';
import { TouchPad, type PadDir } from '../../kit/TouchPad';
import type { Dir } from '../engine/types';
import type { SnakeStrings } from '../strings';

const TURN: Record<PadDir, Dir> = { up: 0, right: 1, down: 2, left: 3 };

/** Snake's on-screen arrows for touch screens: the kit's pad with all four keys (kit/TouchPad.tsx, D-147). */
export function DPad({ t, onTurn, onMiss, className }: { t: SnakeStrings; onTurn(d: Dir): void; onMiss?(e: PointerEvent): void; className?: string }) {
  return <TouchPad axes="both" labels={t.dpad} onPress={(d) => onTurn(TURN[d])} onMiss={onMiss} className={className} />;
}
