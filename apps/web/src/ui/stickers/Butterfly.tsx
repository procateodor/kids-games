/** Sticker motif `butterfly`: four wings, a body and two antennae. */
export const Butterfly = () => (
  <g>
    <ellipse cx="34" cy="38" rx="18" ry="16" fill="var(--violet-500)" />
    <ellipse cx="66" cy="38" rx="18" ry="16" fill="var(--violet-500)" />
    <ellipse cx="37" cy="64" rx="13" ry="12" fill="var(--sun-400)" />
    <ellipse cx="63" cy="64" rx="13" ry="12" fill="var(--sun-400)" />
    <circle cx="32" cy="38" r="5" fill="var(--white)" />
    <circle cx="68" cy="38" r="5" fill="var(--white)" />
    <rect x="46" y="28" width="8" height="48" rx="4" fill="var(--ink-700)" />
    <path d="M48 28 C 44 18, 40 16, 36 16 M52 28 C 56 18, 60 16, 64 16" stroke="var(--ink-700)" strokeWidth="3" strokeLinecap="round" fill="none" />
  </g>
);
