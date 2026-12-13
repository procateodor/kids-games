import { useId } from 'react';
import type { Locale } from '@poiana/shared';

/**
 * A language's flag as a small round badge (D-114), drawn here (no outside asset) in the palette's closest colours:
 * Romania's blue, yellow and red bands; for English, the Union flag's crosses. Decorative: the option's words name the
 * language. `size` in px (the ChoiceGrid slot is 32).
 */
export function Flag({ code, size = 32 }: { code: Locale; size?: number }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <defs><clipPath id={id}><circle cx="16" cy="16" r="16" /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        {code === 'ro' ? (
          <>
            <rect width="11" height="32" fill="var(--info-ink)" />
            <rect x="11" width="10" height="32" fill="var(--sun-400)" />
            <rect x="21" width="11" height="32" fill="var(--error-500)" />
          </>
        ) : (
          <>
            <rect width="32" height="32" fill="var(--info-ink)" />
            <path d="M0 0 L32 32 M32 0 L0 32" stroke="var(--white)" strokeWidth="7" />
            <path d="M0 0 L32 32 M32 0 L0 32" stroke="var(--error-500)" strokeWidth="2.5" />
            <path d="M16 0 V32 M0 16 H32" stroke="var(--white)" strokeWidth="9" />
            <path d="M16 0 V32 M0 16 H32" stroke="var(--error-500)" strokeWidth="5" />
          </>
        )}
      </g>
      <circle cx="16" cy="16" r="15.5" fill="none" stroke="var(--ink-900)" strokeOpacity="0.12" />
    </svg>
  );
}
