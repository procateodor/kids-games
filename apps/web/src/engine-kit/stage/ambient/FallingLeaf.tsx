import css from './ambient.module.css';

/** One leaf falls 220 units in 4 s, then rests 5 s (forest edge). */
export function FallingLeaf() {
  return (
    <g transform="translate(140 420)">
      <path className={`ambient ${css.leaf}`} d="M0 0 q12 -10 24 0 q-12 10 -24 0z" fill="var(--leaf-500)" />
    </g>
  );
}
