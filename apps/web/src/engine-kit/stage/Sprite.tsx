import { forwardRef, useCallback, type ReactNode, type CSSProperties } from 'react';
import { motion, type MotionValue } from 'motion/react';
import { useStage } from './StageContext';
import { useAnchor } from '../anchors/AnchorRegistry';

export interface SpriteProps {
  x: number | MotionValue<number>; y: number | MotionValue<number>;
  width: number; height: number;
  origin?: 'top-left' | 'center' | 'bottom-center';
  z?: number; rotate?: number | MotionValue<number>; scale?: number | MotionValue<number>;
  anchor?: string;
  flipId?: string;
  className?: string;
  style?: CSSProperties;
  interactive?: boolean;
  children?: ReactNode;
  'data-testid'?: string;
}

/**
 * The one way to place art on the stage (doc 12 §C.2): positioned by layout (`left`/`top` in stage units), moved
 * by transforms. `x`, `y`, `scale` given as MotionValues belong to the director; flipped sprites leave them at rest.
 */
export const Sprite = forwardRef<HTMLDivElement, SpriteProps>(function Sprite(
  { x, y, width, height, origin = 'top-left', z, rotate, scale, anchor, flipId, className, style, interactive, children, ...rest }, ref,
) {
  const { flip } = useStage();
  const anchorRef = useAnchor(anchor);
  const set = useCallback((el: HTMLDivElement | null) => {
    if (typeof ref === 'function') ref(el); else if (ref) ref.current = el;
    anchorRef(el);
    if (flipId) flip.register(flipId, el);
  }, [ref, anchorRef, flipId, flip]);
  const dx = origin === 'center' ? -width / 2 : origin === 'bottom-center' ? -width / 2 : 0;
  const dy = origin === 'center' ? -height / 2 : origin === 'bottom-center' ? -height : 0;
  const isMV = (v: unknown): v is MotionValue<number> => typeof v === 'object' && v !== null;
  return (
    <motion.div ref={set} className={className} data-testid={rest['data-testid']}
      aria-hidden={interactive ? undefined : true}
      style={{
        position: 'absolute', width, height, zIndex: z,
        left: isMV(x) ? dx : x + dx, top: isMV(y) ? dy : y + dy,
        x: isMV(x) ? x : 0, y: isMV(y) ? y : 0,
        rotate, scale, pointerEvents: interactive ? undefined : 'none', ...style,
      }}>
      {children}
    </motion.div>
  );
});
