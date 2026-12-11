import { useEffect, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react';
import { SPRING, slowSpring } from '@/design/motion-tokens';
import { ARM, CLAMP, HANG, PIVOT } from './geometry';
import { BeamArt, HangersArt, HubArt, PostArt } from './art';
import css from './Scene.module.css';

const rad = (deg: number) => (deg * Math.PI) / 180;

export interface ScaleMotion {
  /** The angle the beam is heading for (degrees, positive = right pan down); director-driven. */
  target: MotionValue<number>;
  /** 1 while the stumps carry the pans, 0 while the scale is free; director-driven. */
  hold: MotionValue<number>;
  /** The spring that follows `target`. */
  angle: MotionValue<number>;
  /** What is drawn: the spring, clamped, times (1 − hold). */
  shown: MotionValue<number>;
  left: { x: MotionValue<number>; y: MotionValue<number> };
  right: { x: MotionValue<number>; y: MotionValue<number> };
  stumpY: MotionValue<number>;
}

/**
 * One angle drives beam, hangers and pans (doc 07 §5.1, doc 08 §5.5): two numbers, `target` and `hold`, and the
 * picture can never be impossible. Re-synced from state whenever the queue has drained.
 */
export function useScaleMotion(o: { rest: number; held: boolean; busy: boolean; reduced: boolean; speed: number }): ScaleMotion {
  const target = useMotionValue(o.rest);
  const hold = useMotionValue(o.held ? 1 : 0);
  const angle = useSpring(target, o.reduced ? SPRING.scaleReduced : slowSpring(SPRING.scale, o.speed));
  const shown = useTransform<number, number>([angle, hold], ([a = 0, h = 0]) => Math.max(-CLAMP, Math.min(CLAMP, a)) * (1 - h));
  const left = {
    x: useTransform(shown, (t) => PIVOT.x - ARM * Math.cos(rad(t))),
    y: useTransform(shown, (t) => PIVOT.y - ARM * Math.sin(rad(t)) + HANG),
  };
  const right = {
    x: useTransform(shown, (t) => PIVOT.x + ARM * Math.cos(rad(t))),
    y: useTransform(shown, (t) => PIVOT.y + ARM * Math.sin(rad(t)) + HANG),
  };
  const stumpY = useTransform(hold, (h) => (1 - h) * 100);
  useEffect(() => {
    if (o.busy) return;
    target.set(o.rest);
    hold.set(o.held ? 1 : 0);
  }, [o.busy, o.rest, o.held, target, hold]);
  return { target, hold, angle, shown, left, right, stumpY };
}

/** Post, base, beam and hub (static parts and the rotating beam). */
export function ScaleFrame({ m, describe }: { m: ScaleMotion; describe: string }) {
  return (
    <>
      <div className={css.post} style={{ left: 650, top: 376, width: 300, height: 304 }}><PostArt /></div>
      <div className={css.scaleImg} role="img" aria-label={describe} data-testid="scale" style={{ left: 480, top: 196, width: 640, height: 480 }} />
      <motion.div className={css.beam} data-el="beam" style={{ left: PIVOT.x - 320, top: PIVOT.y - 14, width: 640, height: 28, rotate: m.shown }}>
        <BeamArt />
      </motion.div>
      <div className={css.hub} data-el="hub" style={{ left: PIVOT.x - 26, top: PIVOT.y - 26, width: 52, height: 52 }}><HubArt /></div>
    </>
  );
}

/** A pan's hangers, drawn under the beam but moved by the same values as the pan. */
export function Hangers({ at }: { at: { x: MotionValue<number>; y: MotionValue<number> } }) {
  return <motion.div className={css.hangers} style={{ x: at.x, y: at.y }}><HangersArt /></motion.div>;
}

/** A pan's moving origin: the centre of its surface. Children are laid out relative to it (doc 07 §5.3). */
export function PanFrame({ at, z, children, side }: { at: { x: MotionValue<number>; y: MotionValue<number> }; z: number; side: 'left' | 'right'; children: ReactNode }) {
  return (
    <motion.div className={css.panFrame} data-el={`pan:${side}`} style={{ x: at.x, y: at.y, zIndex: z }}>
      {children}
    </motion.div>
  );
}
