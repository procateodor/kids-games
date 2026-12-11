import css from './ambient.module.css';

const SPOTS = [[120, 420], [380, 360], [640, 450], [1010, 380], [1260, 440], [1480, 360]];

/** Six fireflies at dusk: glow 0.2 ↔ 0.9 (≤ 0.42 Hz) while drifting ±20 units (8 s). */
export function Fireflies() {
  return (
    <>
      {SPOTS.map(([x, y], i) => (
        <circle key={i} className={`ambient ${css.firefly}`} cx={x} cy={y} r="6" fill="var(--sun-400)"
          style={{ animationDuration: `${2400 + (i % 4) * 400}ms, 8000ms`, animationDelay: `${-i * 700}ms, ${-i * 1300}ms` }} />
      ))}
    </>
  );
}
