/** Sticker motif `scale`: a level beam on a post with two pans. */
export const Scale = () => (
  <g>
    <rect x="46" y="34" width="8" height="44" rx="3" fill="var(--wood-600)" />
    <rect x="34" y="76" width="32" height="8" rx="4" fill="var(--wood-800)" />
    <rect x="14" y="30" width="72" height="8" rx="4" fill="var(--wood-400)" />
    <circle cx="50" cy="34" r="6" fill="var(--sun-400)" />
    <path d="M20 38 L 14 56 M20 38 L 30 56 M80 38 L 70 56 M80 38 L 86 56" stroke="var(--ink-500)" strokeWidth="2" />
    <path d="M10 56 H 34 C 32 64, 12 64, 10 56 Z M66 56 H 90 C 88 64, 68 64, 66 56 Z" fill="var(--stone-500)" />
  </g>
);
