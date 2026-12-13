// WCAG 2.x contrast for the pairs of doc 03 §4.2 and doc 20 §3.3, in every theme. Fails the token build.
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const TEXT = [
  ['text-primary', 'surface-page'], ['text-primary', 'surface-card'], ['text-primary', 'surface-raised'],
  ['text-secondary', 'surface-page'], ['text-secondary', 'surface-card'], ['text-secondary', 'surface-raised'],
  ['text-tertiary', 'surface-page'], ['text-tertiary', 'surface-card'], ['text-secondary', 'surface-sunken'],
  ['text-link', 'surface-page'], ['text-link', 'surface-card'],
  ['action-label', 'action-face'], ['accent-label', 'accent-face'], ['quiet-label', 'quiet-face'],
  ['danger-label', 'danger-face'], ['action-label', 'action-face-hover'], ['accent-label', 'accent-face-hover'],
  ['quiet-label', 'quiet-face-hover'], ['quiet-label', 'quiet-face-pressed'], ['danger-label', 'danger-face-hover'], ['selected-text', 'selected-bg'], ['plate-text', 'plate-bg'],
  ['status-success-text', 'status-success-bg'], ['status-retry-text', 'status-retry-bg'], ['status-error-text', 'status-error-bg'],
  ['status-warning-text', 'status-warning-bg'], ['status-info-text', 'status-info-bg'], ['text-primary', 'field-bg'],
  // D-102 foundations: the inverted toast, titles painted on the sky cap and the album band, the chosen glass tab.
  ['toast-text', 'toast-bg'], ['scene-text', 'scene-sky-1'], ['scene-text', 'surface-band-a'], ['pill-selected-text', 'pill-selected-bg'],
];
const GRAPHIC = [
  ['focus-ring', 'surface-page'], ['focus-ring', 'surface-card'], ['focus-ring', 'surface-raised'],
  ['field-border', 'field-bg'], ['action-face', 'surface-page'], ['action-face', 'surface-card'],
  ['dot-current', 'surface-raised'], ['progress-fill', 'surface-card'], ['selected-border', 'surface-page'],
  // the ring on scenery (D-102): it sits on the sky at the top of the cap, and its inner halo band keeps it apart from a pale glass or cloud
  ['focus-ring-scene', 'scene-sky-1'], ['focus-ring-scene', 'focus-halo-scene'], ['focus-ring', 'surface-page'],
];
const DIRS = ['dir-up', 'dir-down', 'dir-left', 'dir-right'];

/** Returns failure messages; prints the table when POIANA_CONTRAST_REPORT is set. */
export function checkContrast(themes, palette) {
  const failures = [];
  const report = process.env.POIANA_CONTRAST_REPORT;
  for (const [name, t] of Object.entries(themes)) {
    const textMin = name === 'contrast' ? 7 : 4.5;
    const graphicMin = name === 'contrast' ? 4.5 : 3;
    const check = (fg, bg, min, a, b) => {
      const r = ratio(fg, bg);
      if (report) console.log(`${name.padEnd(9)} ${a.padEnd(22)} on ${b.padEnd(18)} ${r.toFixed(2)}${r < min ? '  FAIL' : ''}`);
      if (r < min) failures.push(`${name}: ${a} on ${b} is ${r.toFixed(2)}, needs ${min}`);
    };
    for (const [a, b] of TEXT) check(t[a], t[b], textMin, a, b);
    for (const [a, b] of GRAPHIC) check(t[a], t[b], graphicMin, a, b);
    // Painted direction blocks keep 3:1 against the dock plate in every theme (doc 20 §3.3).
    for (const d of DIRS) check(palette[d], t['plate-bg'], 3, d, 'plate-bg');
    // White glyphs on the blocks: ≥ 3:1 (large graphics, SC 1.4.11).
    if (name === 'light') for (const d of DIRS) check('#FFFFFF', palette[d], 3, `white on ${d}`, d);
  }
  return failures;
}
