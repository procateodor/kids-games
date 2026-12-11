import css from './ambient.module.css';

/** The sun: rays rotate once in 120 s; the disc breathes 1 ↔ 1.03 every 6 s. */
export function Sun({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`ambient ${css.rays}`}>
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={-6} y={-r - 46} width={12} height={30} rx={6} fill="var(--sun-400)" opacity="0.7" transform={`rotate(${i * 30})`} />
        ))}
      </g>
      <circle className={`ambient ${css.disc}`} r={r} fill="var(--sun-400)" />
    </g>
  );
}
