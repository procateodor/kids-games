import css from './ambient.module.css';

/** Two butterflies on closed loops of about 300 × 160 units (18 s); wings flap 2.8 Hz. */
export function Butterflies() {
  return (
    <>
      {[{ x: 300, y: 300, c: 'var(--sun-400)', d: 0 }, { x: 1200, y: 260, c: 'var(--violet-300)', d: -9000 }].map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y})`}>
          <g className={`ambient ${css.butterfly}`} style={{ animationDelay: `${b.d}ms` }} data-butterfly>
            <g className={css.wings}>
              <ellipse cx="-9" cy="0" rx="10" ry="13" fill={b.c} />
              <ellipse cx="9" cy="0" rx="10" ry="13" fill={b.c} />
            </g>
            <rect x="-2" y="-10" width="4" height="20" rx="2" fill="var(--ink-700)" />
          </g>
        </g>
      ))}
    </>
  );
}
