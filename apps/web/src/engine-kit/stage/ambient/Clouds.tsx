import css from './ambient.module.css';

const CLOUD = 'M0 60 a40 40 0 0 1 70 -20 a50 50 0 0 1 90 10 a35 35 0 0 1 10 60 h-170 a30 30 0 0 1 0 -50z';

/** Two layers drifting across 2,400 units: near 90 s, far (70 %, 80 % opacity) 140 s; the difference is the parallax. */
export function Clouds({ dusk }: { dusk?: boolean }) {
  return (
    <g fill="var(--white)" opacity={dusk ? 0.6 : 0.9}>
      <g className={`ambient ${css.cloudsFar}`} opacity="0.8">
        <path d={CLOUD} transform="translate(980 120) scale(0.7)" />
        <path d={CLOUD} transform="translate(-200 210) scale(0.7)" />
      </g>
      <g className={`ambient ${css.cloudsNear}`}>
        <path d={CLOUD} transform="translate(120 180)" />
        <path d={CLOUD} transform="translate(1350 230) scale(0.8)" />
      </g>
    </g>
  );
}
