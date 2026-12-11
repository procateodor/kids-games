import { motion, type MotionValue } from 'motion/react';
import { StumpArt } from './art';
import css from './Scene.module.css';

/** Two stumps that hold the pans level on on-request levels; they sink 100 units on `bal/release` (doc 07 §5.1). */
export function Stumps({ y }: { y: MotionValue<number> }) {
  return (
    <>
      {([['left', 420], ['right', 1020]] as const).map(([side, x]) => (
        <motion.div key={side} className={css.stump} data-el={`stump:${side}`} style={{ left: x, top: 586, width: 160, height: 90, y }}>
          <StumpArt />
        </motion.div>
      ))}
    </>
  );
}
