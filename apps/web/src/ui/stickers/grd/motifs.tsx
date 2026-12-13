import { circle, ellipse, Ground, HI, Part, painted, rrect } from '../paint';

/* The five motifs of „Grădina Ilincăi” (D-115), soft-3D like the other motifs (paint.tsx). */

/** `ladybug`: a round red ladybug with seven spots, on a leaf. */
export const Ladybug = painted(() => (
  <g>
    <Ground cy={86} rx={38} ry={4} />
    <Part d="M12 74 C 22 56, 52 52, 88 66 C 70 86, 34 90, 12 74 Z" fill="var(--leaf-500)" />
    <path d="M18 74 C 40 68, 62 66, 82 67" stroke="var(--grass-700)" strokeWidth="2.4" fill="none" opacity="0.5" />
    <Part d={circle(50, 36, 11)} fill="var(--ink-900)" />
    <Part d="M24 58 C 24 40, 36 30, 50 30 C 64 30, 76 40, 76 58 C 76 72, 64 78, 50 78 C 36 78, 24 72, 24 58 Z" fill="var(--apple-500)" />
    <path d="M50 30 V78" stroke="var(--ink-900)" strokeWidth="2.6" />
    <path d={`${circle(38, 46, 5)}${circle(62, 46, 5)}${circle(34, 62, 4.4)}${circle(66, 62, 4.4)}${circle(44, 70, 3.6)}${circle(56, 70, 3.6)}${circle(50, 38, 3.4)}`} fill="var(--ink-900)" />
    <path d={`${circle(46, 32, 2.2)}${circle(54, 32, 2.2)}`} fill="var(--white)" />
    <path d="M30 50 C 31 42, 36 37, 42 35" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.55" />
  </g>
));

/** `mushroom`: a red-capped mushroom with white dots, in the grass. */
export const Mushroom = painted(() => (
  <g>
    <Ground cy={86} rx={30} ry={4} />
    <Part d="M40 50 C 40 64, 38 76, 36 84 H64 C 62 76, 60 64, 60 50 Z" fill="var(--muzzle-200)" />
    <Part d="M12 52 C 12 30, 30 16, 50 16 C 70 16, 88 30, 88 52 C 76 58, 24 58, 12 52 Z" fill="var(--apple-500)" />
    <path d={`${ellipse(32, 38, 6, 5)}${ellipse(52, 28, 7, 5)}${ellipse(70, 42, 5, 4)}${ellipse(48, 46, 4, 3)}`} fill="var(--white)" />
    <path d="M30 84 C 32 76, 36 74, 38 84 M62 84 C 64 74, 70 76, 72 84" stroke="var(--grass-500)" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M20 44 C 22 32, 30 24, 40 21" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.5" />
  </g>
));

/** `sunflower`: a sunflower with a smiling face. */
export const Sunflower = painted(() => (
  <g>
    <Ground cy={90} rx={22} ry={3.5} />
    <path d="M50 58 V88" stroke="var(--grass-500)" strokeWidth="6" strokeLinecap="round" />
    <Part d="M50 78 C 40 70, 30 72, 26 80 C 36 84, 44 82, 50 78 Z" fill="var(--leaf-500)" />
    {Array.from({ length: 12 }, (_, i) => (
      <g key={i} transform={`rotate(${i * 30} 50 38)`}><Part d={ellipse(50, 15, 7, 12)} fill="var(--sun-400)" /></g>
    ))}
    <Part d={circle(50, 38, 15)} fill="var(--earth-500)" />
    <path d={`${circle(45, 35, 2.2)}${circle(55, 35, 2.2)}`} fill="var(--ink-900)" />
    <path d="M44 42 C 47 46, 53 46, 56 42" stroke="var(--ink-900)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
  </g>
));

/** `gift-box`: the garden's surprise box, with a bow and a question mark. */
export const GiftBox = painted(() => (
  <g>
    <Ground cy={88} rx={34} ry={4} />
    <Part d={rrect(18, 44, 64, 42, 7)} fill="var(--violet-500)" />
    <Part d={rrect(12, 32, 76, 16, 6)} fill="var(--violet-600)" />
    <path d={`${rrect(44, 32, 12, 54, 2)}`} fill="var(--sun-400)" />
    <Part d="M50 32 C 40 14, 24 18, 30 28 C 34 33, 44 33, 50 32 Z M50 32 C 60 14, 76 18, 70 28 C 66 33, 56 33, 50 32 Z" fill="var(--sun-400)" />
    <path d="M28 70 C 28 63, 36 62, 36 67 C 36 71, 31 71, 31 75 M31 80 V80.5" stroke="var(--white)" strokeWidth="3.4" strokeLinecap="round" fill="none" />
    <path d="M20 40 C 22 36, 26 35, 30 35" stroke={HI} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55" />
  </g>
));

/** `strawberry`: a ripe strawberry with seeds and a green crown. */
export const Strawberry = painted(() => (
  <g>
    <Ground cy={88} rx={26} ry={4} />
    <Part d="M50 86 C 30 76, 18 56, 22 42 C 26 30, 40 28, 50 32 C 60 28, 74 30, 78 42 C 82 56, 70 76, 50 86 Z" fill="var(--apple-500)" />
    <path d={`${ellipse(36, 48, 1.6, 2.6)}${ellipse(50, 46, 1.6, 2.6)}${ellipse(64, 48, 1.6, 2.6)}${ellipse(42, 60, 1.6, 2.6)}${ellipse(58, 60, 1.6, 2.6)}${ellipse(50, 72, 1.6, 2.6)}`} fill="var(--sun-100)" />
    <Part d="M50 34 C 42 22, 30 24, 30 30 C 36 32, 42 34, 50 34 Z M50 34 C 58 22, 70 24, 70 30 C 64 32, 58 34, 50 34 Z M46 34 L 50 18 L 54 34 Z" fill="var(--leaf-500)" />
    <path d="M28 46 C 29 40, 33 36, 38 35" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.55" />
  </g>
));
