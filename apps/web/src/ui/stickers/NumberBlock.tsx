/** Sticker motif `number-block`: a 3-block with its pips, as in the balance game. */
export const NumberBlock = () => (
  <g>
    <rect x="20" y="30" width="60" height="44" rx="10" fill="var(--sky-400)" />
    <rect x="20" y="66" width="60" height="8" rx="4" fill="var(--water-600)" />
    <circle cx="36" cy="48" r="6" fill="var(--white)" />
    <circle cx="50" cy="48" r="6" fill="var(--white)" />
    <circle cx="64" cy="48" r="6" fill="var(--white)" />
  </g>
);
