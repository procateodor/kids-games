import { ellipse, Part, painted } from './paint';

const TOES = [[25, 44, -24], [40, 30, -8], [60, 30, 8], [75, 44, 24]] as const;

/** Sticker motif `bear-paw`: Martinel's paw, soft as a plush toy: four round toes and a wide palm, pink pads. */
export const BearPaw = painted(() => (
  <g>
    {TOES.map(([x, y, r]) => (
      <g key={x} transform={`rotate(${r} ${x} ${y})`}>
        <Part d={ellipse(x, y, 10, 11.5)} fill="var(--bear-500)" />
        <Part d={ellipse(x, y + 1.5, 5.6, 6.4)} fill="var(--ear-pink)" line={false} />
      </g>
    ))}
    <Part d="M50 46 C 66 46, 80 59, 80 71 C 80 82, 70 87, 61 85 C 56 84, 44 84, 39 85 C 30 87, 20 82, 20 71 C 20 59, 34 46, 50 46 Z" fill="var(--bear-500)" />
    <Part d="M50 57 C 60 57, 68 65, 68 71 C 68 77, 62 79, 57 78 C 54 77.4, 46 77.4, 43 78 C 38 79, 32 77, 32 71 C 32 65, 40 57, 50 57 Z" fill="var(--ear-pink)" line={false} />
    <path d={`${ellipse(41, 63.5, 2.6, 1.8)}${ellipse(23, 40.5, 1.6, 2.2)}${ellipse(38.5, 26.5, 1.6, 2.2)}${ellipse(58.5, 26.5, 1.6, 2.2)}`} fill="var(--white)" opacity="0.7" />
  </g>
));
