import css from './ambient.module.css';

/** Tree clumps on both sides; canopies sway ±1.5° (5 s); in the orchard two apples swing ±4° on their stems. */
export function Trees({ apples }: { apples?: boolean }) {
  const clump = (xs: number[], side: string) => (
    <g className={`ambient ${css.canopy}`} data-canopy={side}>
      {xs.map((x, i) => (
        <g key={x} transform={`translate(${x} ${500 + (i % 2) * 20})`}>
          <rect x="-14" y="20" width="28" height="70" rx="10" fill="var(--wood-600)" />
          <circle cx="0" cy="0" r="62" fill="var(--grass-700)" />
          <circle cx="-16" cy="-14" r="28" fill="var(--grass-500)" />
        </g>
      ))}
    </g>
  );
  return (
    <>
      {clump([-260, -100, 60], 'left')}
      {clump([1540, 1700, 1860], 'right')}
      {apples && [[40, 520], [1560, 500]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className={`ambient ${css.apple}`} style={{ animationDelay: `${-i * 1400}ms` }}>
            <line x1="0" y1="0" x2="0" y2="10" stroke="var(--wood-800)" strokeWidth="3" />
            <circle cx="0" cy="22" r="13" fill="var(--apple-500)" />
          </g>
        </g>
      ))}
    </>
  );
}
