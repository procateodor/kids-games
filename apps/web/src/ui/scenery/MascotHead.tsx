/**
 * The friends' heads as small glyphs (D-102): for a toast, a filter segment or a heading, where the full soft-3D
 * character would be too dear. Drawn on a 48 × 48 box; decorative (aria-hidden). Palette colours inline.
 */
const v = (n: string) => `var(${n})`;

export type MascotHeadId = 'tup' | 'martinel' | 'ilinca';
const HEADS: readonly string[] = ['tup', 'martinel', 'ilinca'];
/** The head of a game's mascot (a `CharacterDef` id); Țup stands in for a mascot without a head glyph yet. */
export const mascotHeadOf = (mascot: string | undefined): MascotHeadId =>
  HEADS.includes(mascot ?? '') ? (mascot as MascotHeadId) : 'tup';
/** Whether the mascot has a head glyph (else a caller may draw the full character small instead). */
export const hasMascotHead = (mascot: string): mascot is MascotHeadId => HEADS.includes(mascot);

export function MascotHead({ who, size = 40, className }: { who: MascotHeadId; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      {who === 'ilinca' ? (
        <g>
          {/* Ilinca, the caterpillar: antennae with sun-yellow tips, a pink flower, glossy eyes, yellow cheeks */}
          <path d="M20 16 C 18.5 10 16 6 13 4 M28 16 C 29 10 31 6 34 3.5" fill="none" stroke={v('--grass-700')} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12.6" cy="3.8" r="3" fill={v('--sun-400')} /><circle cx="34.4" cy="3.4" r="3" fill={v('--sun-400')} />
          <circle cx="11.8" cy="3" r="1" fill={v('--white')} opacity="0.8" /><circle cx="33.6" cy="2.6" r="1" fill={v('--white')} opacity="0.8" />
          <circle cx="24" cy="29" r="16" fill={v('--grass-400')} />
          <path d="M9.5 33 C 12 41 18 45 24 45 C 30 45 36 41 38.5 33 C 35 40 30 42.5 24 42.5 C 18 42.5 13 40 9.5 33 Z" fill={v('--grass-500')} opacity="0.6" />
          <ellipse cx="18" cy="19.5" rx="5.6" ry="3" fill={v('--white')} opacity="0.45" transform="rotate(-24 18 19.5)" />
          <g transform="translate(15 16)">
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-2.4" rx="1.6" ry="2.4" fill={v('--ear-pink')} transform={`rotate(${a})`} />)}
            <circle r="1.4" fill={v('--sun-400')} />
          </g>
          <ellipse cx="13.5" cy="35" rx="3.6" ry="2.4" fill={v('--sun-400')} opacity="0.7" /><ellipse cx="34.5" cy="35" rx="3.6" ry="2.4" fill={v('--sun-400')} opacity="0.7" />
          <ellipse cx="19" cy="28.5" rx="3" ry="3.8" fill={v('--ink-900')} /><ellipse cx="29" cy="28.5" rx="3" ry="3.8" fill={v('--ink-900')} />
          <circle cx="18" cy="27" r="1.2" fill={v('--white')} /><circle cx="28" cy="27" r="1.2" fill={v('--white')} />
          <path d="M20.8 36 Q 24 39 27.2 36" fill="none" stroke={v('--ink-900')} strokeWidth="1.3" strokeLinecap="round" />
        </g>
      ) : who === 'tup' ? (
        <g>
          <path d="M15 22 C 10 12 11 2 15.5 1.5 C 20 1 21 12 20.5 21 Z" fill={v('--fur-100')} stroke={v('--fur-300')} strokeWidth="1.2" />
          <path d="M33 22 C 38 12 37 2 32.5 1.5 C 28 1 27 12 27.5 21 Z" fill={v('--fur-100')} stroke={v('--fur-300')} strokeWidth="1.2" />
          <path d="M16 18 C 13.5 11 14 5 15.8 4.6 C 17.6 4.3 18.4 11 18.2 18 Z M32 18 C 34.5 11 34 5 32.2 4.6 C 30.4 4.3 29.6 11 29.8 18 Z" fill={v('--ear-pink')} />
          <ellipse cx="24" cy="31" rx="15" ry="13.5" fill={v('--fur-100')} stroke={v('--fur-300')} strokeWidth="1.2" />
          <circle cx="18.5" cy="29" r="2.6" fill={v('--ink-900')} /><circle cx="29.5" cy="29" r="2.6" fill={v('--ink-900')} />
          <circle cx="19.3" cy="28.1" r="0.9" fill={v('--white')} /><circle cx="30.3" cy="28.1" r="0.9" fill={v('--white')} />
          <circle cx="14.5" cy="34" r="2.6" fill={v('--blush')} opacity="0.5" /><circle cx="33.5" cy="34" r="2.6" fill={v('--blush')} opacity="0.5" />
          <path d="M22.2 33.2 h3.6 l-1.8 2 z" fill={v('--ear-pink')} />
          <path d="M24 35.4 C 23.6 37.4 21.6 37.8 20.6 36.6 M24 35.4 C 24.4 37.4 26.4 37.8 27.4 36.6" fill="none" stroke={v('--ink-700')} strokeWidth="1.1" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="11.5" cy="15" r="7" fill={v('--bear-500')} /><circle cx="36.5" cy="15" r="7" fill={v('--bear-500')} />
          <circle cx="11.5" cy="15" r="3.6" fill={v('--muzzle-200')} /><circle cx="36.5" cy="15" r="3.6" fill={v('--muzzle-200')} />
          <ellipse cx="24" cy="28" rx="17" ry="15.5" fill={v('--bear-500')} />
          <path d="M9 30 C 10 40 17 43.5 24 43.5 C 31 43.5 38 40 39 30 C 36 38 31 40.5 24 40.5 C 17 40.5 12 38 9 30 Z" fill={v('--bear-700')} opacity="0.5" />
          <ellipse cx="24" cy="33.5" rx="7.6" ry="6" fill={v('--muzzle-200')} />
          <circle cx="17.5" cy="26" r="2.6" fill={v('--ink-900')} /><circle cx="30.5" cy="26" r="2.6" fill={v('--ink-900')} />
          <circle cx="18.3" cy="25.1" r="0.9" fill={v('--white')} /><circle cx="31.3" cy="25.1" r="0.9" fill={v('--white')} />
          <ellipse cx="24" cy="31.2" rx="2.6" ry="1.9" fill={v('--ink-900')} />
          <path d="M24 33 C 23.6 35.2 21.6 35.6 20.6 34.4 M24 33 C 24.4 35.2 26.4 35.6 27.4 34.4" fill="none" stroke={v('--ink-900')} strokeWidth="1.1" strokeLinecap="round" />
          <circle cx="13.5" cy="32" r="2.4" fill={v('--blush')} opacity="0.45" /><circle cx="34.5" cy="32" r="2.4" fill={v('--blush')} opacity="0.45" />
        </g>
      )}
    </svg>
  );
}
