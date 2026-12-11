import css from './Scene.module.css';

/** A dashed place on the pan for a free item still missing (doc 07 §5.3). */
export function GhostSlot({ x, y, index }: { x: number; y: number; index: number }) {
  return <span className={css.ghost} data-ghost={index} aria-hidden="true" style={{ left: x, top: y, width: 96, height: 100 }} />;
}
