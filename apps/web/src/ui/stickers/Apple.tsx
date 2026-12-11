/** Sticker motif `apple`: the orchard apple with leaf, stem and highlight. */
export const Apple = () => (
  <g>
    <path d="M50 34 C 40 26, 20 28, 20 52 C 20 72, 34 86, 44 84 C 47 83, 53 83, 56 84 C 66 86, 80 72, 80 52 C 80 28, 60 26, 50 34 Z" fill="var(--apple-500)" />
    <path d="M28 52 C 28 70, 38 80, 46 80" stroke="var(--apple-700)" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />
    <ellipse cx="36" cy="44" rx="6" ry="9" fill="var(--white)" opacity="0.35" />
    <path d="M50 34 C 50 26, 52 20, 56 16" stroke="var(--wood-600)" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M54 24 C 62 14, 74 16, 76 20 C 70 28, 60 28, 54 24 Z" fill="var(--leaf-500)" />
  </g>
);
