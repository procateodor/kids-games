import css from './ambient.module.css';

const XS = [40, 330, 610, 980, 1270, 1540];

/** Six tufts on the horizon sway ±3° about their base, 3,200 ms alternate, delays 0–2,400. */
export function GrassTufts({ fill }: { fill: string }) {
  return (
    <g fill={fill}>
      {XS.map((x, i) => (
        <g key={x} transform={`translate(${x} ${586 + (i % 3) * 6})`}>
          <path className={`ambient ${css.tuft}`} style={{ animationDelay: `${-(i * 480) % 2400}ms` }}
            d="M0 0 q-6 -22 -16 -30 q12 6 18 22 q2 -22 -2 -36 q10 16 8 36 q6 -14 18 -22 q-10 12 -12 30 z" />
        </g>
      ))}
    </g>
  );
}
