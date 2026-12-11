import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { useAnchor } from '../anchors/AnchorRegistry';
import { useStage } from '../stage/StageContext';
import { useDrag } from './useDrag';
import { useTap } from './useTap';
import css from './Draggable.module.css';

export interface DraggableProps {
  id: string;
  home: { x: number; y: number };
  width: number; height: number;
  disabled?: boolean;
  locked?: boolean;
  label: string;
  anchor?: string;
  flipId?: string;
  z?: number;
  onPick?(): void;
  onTap?(): void;
  onDrop(zoneId: string | null): boolean | void;
  /** A tap on a locked item (doc 07 §4.3): it never drags or selects. */
  onPoke?(): void;
  className?: string;
  /** The size class of doc 05 §7 (default `primary`); the hit area is the art grown by 12 on every side. */
  target?: 'primary' | 'object' | 'exception';
  children: ReactNode;
}

/** A sprite bound to `useDrag`, with every drag state drawn the same way (doc 12 §C.8). `home` is its top-left. */
export function Draggable(p: DraggableProps) {
  const drag = useDrag({ id: p.id, home: p.home, disabled: p.disabled || p.locked, onPick: p.onPick, onTap: p.onTap, onDrop: p.onDrop });
  const poke = useTap(() => p.onPoke?.(), { disabled: !p.locked || p.disabled });
  const anchor = useAnchor(p.anchor);
  const { flip } = useStage();
  const handlers = p.locked ? poke : drag.bind;
  return (
    <motion.button type="button" ref={(el: HTMLButtonElement | null) => { anchor(el); if (p.flipId) flip.register(p.flipId, el); }}
      className={p.className ? `${css.item} ${p.className}` : css.item} data-state={p.locked ? 'locked' : drag.state} data-testid={`item-${p.id}`} data-target={p.target ?? 'primary'} data-hit={12}
      aria-label={p.label} aria-pressed={p.locked ? undefined : drag.selected}
      style={{ left: p.home.x, top: p.home.y, width: p.width, height: p.height, x: drag.x, y: drag.y, zIndex: drag.state === 'dragging' ? 50 : p.z }}
      {...handlers}>
      {p.children}
    </motion.button>
  );
}
