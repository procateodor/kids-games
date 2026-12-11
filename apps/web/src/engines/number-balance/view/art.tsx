/**
 * Art of the balance game (doc 07 §7), drawn from primitives in SVG. Every sprite fills its box; colours are the
 * primitive palette, because scene art never changes with the colour theme (doc 03 §8).
 */

const v = (name: string) => `var(--${name})`;

export function BeamArt() {
  return (
    <svg viewBox="0 0 640 28" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <rect x="0" y="0" width="640" height="28" rx="14" fill={v('wood-600')} />
      <rect x="0" y="0" width="640" height="22" rx="11" fill={v('wood-400')} />
      <rect x="14" y="3" width="612" height="6" rx="3" fill="rgba(255,255,255,0.3)" />
      <circle cx="20" cy="14" r="18" fill={v('wood-600')} />
      <circle cx="620" cy="14" r="18" fill={v('wood-600')} />
    </svg>
  );
}

export function HubArt() {
  return (
    <svg viewBox="0 0 52 52" width="100%" height="100%" aria-hidden="true">
      <circle cx="26" cy="26" r="26" fill={v('sun-400')} />
      <circle cx="26" cy="26" r="10" fill={v('sun-600')} />
    </svg>
  );
}

export function PostArt() {
  return (
    <svg viewBox="0 0 300 304" width="100%" height="100%" aria-hidden="true">
      <rect x="132" y="0" width="36" height="276" rx="12" fill={v('wood-600')} />
      <rect x="138" y="0" width="8" height="270" rx="4" fill="rgba(255,255,255,0.18)" />
      <ellipse cx="150" cy="302" rx="160" ry="8" fill="rgba(36,31,71,0.16)" />
      <rect x="0" y="264" width="300" height="40" rx="20" fill={v('wood-800')} />
      <rect x="16" y="268" width="268" height="6" rx="3" fill="rgba(255,255,255,0.2)" />
    </svg>
  );
}

/** A shallow dish, 420 × 40; its top edge is the surface items stand on. */
export function DishArt() {
  return (
    <svg viewBox="0 0 420 40" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <path d="M0 4 L420 4 L380 36 Q376 40 368 40 L52 40 Q44 40 40 36 Z" fill={v('sun-600')} />
      <rect x="0" y="0" width="420" height="10" rx="5" fill={v('sun-400')} />
    </svg>
  );
}

/** The two hangers of one pan, from the beam end (0, −170) to the rim at ±190 (doc 07 §5.1). */
export function HangersArt() {
  return (
    <svg viewBox="0 0 400 176" width="400" height="176" overflow="visible" aria-hidden="true"
      style={{ position: 'absolute', left: -200, top: -172, maxWidth: 'none' }}>
      <line x1="200" y1="2" x2="10" y2="172" stroke={v('wood-800')} strokeWidth="4" strokeLinecap="round" />
      <line x1="200" y1="2" x2="390" y2="172" stroke={v('wood-800')} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function StumpArt() {
  return (
    <svg viewBox="0 0 160 90" width="100%" height="100%" aria-hidden="true">
      <path d="M8 14 L8 84 Q80 96 152 84 L152 14 Z" fill={v('earth-500')} />
      <path d="M44 24 L42 82 M86 26 L88 88 M122 24 L124 84" stroke={v('earth-700')} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="80" cy="14" rx="72" ry="14" fill={v('wood-400')} />
      <ellipse cx="80" cy="14" rx="46" ry="8" fill="none" stroke={v('wood-600')} strokeWidth="3" />
      <ellipse cx="80" cy="14" rx="20" ry="4" fill="none" stroke={v('wood-600')} strokeWidth="3" />
    </svg>
  );
}

export function TableArt() {
  return (
    <svg viewBox="0 0 1600 24" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
      <rect x="0" y="0" width="1600" height="24" fill={v('wood-600')} />
      <rect x="0" y="0" width="1600" height="16" fill={v('wood-400')} />
    </svg>
  );
}

/** A long, low wicker basket seen from the front (the tray). */
export function BasketArt({ width }: { width: number }) {
  const h = 184;
  return (
    <svg viewBox={`0 0 ${width} ${h}`} width="100%" height="100%" aria-hidden="true">
      <rect x="0" y="10" width={width} height={h - 10} rx="28" fill={v('cream-100')} />
      {Array.from({ length: Math.floor(width / 48) }, (_, i) => (
        <line key={i} x1={24 + i * 48} y1={h - 40} x2={36 + i * 48} y2={h - 8} stroke={v('earth-500')} strokeWidth="3" opacity="0.5" />
      ))}
      <rect x="0" y={h - 46} width={width} height="10" rx="5" fill={v('earth-300')} opacity="0.7" />
      <rect x="0" y="4" width={width} height="14" rx="7" fill={v('earth-300')} />
      <path d={`M0 11 H${width}`} stroke={v('earth-500')} strokeWidth="2" strokeDasharray="10 8" />
      <path d="M-6 40 Q-30 10 6 4" fill="none" stroke={v('earth-300')} strokeWidth="10" strokeLinecap="round" />
      <path d={`M${width + 6} 40 Q${width + 30} 10 ${width - 6} 4`} fill="none" stroke={v('earth-300')} strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}

export function AppleArt() {
  return (
    <svg viewBox="0 0 112 112" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <path d="M56 22 C30 8 6 30 10 60 C14 92 36 106 56 100 C76 106 98 92 102 60 C106 30 82 8 56 22 Z" fill={v('apple-500')} />
      <path d="M22 76 C30 96 46 102 56 100 C40 96 28 88 22 76 Z" fill={v('apple-700')} />
      <ellipse cx="34" cy="42" rx="10" ry="15" fill="#fff" opacity="0.35" transform="rotate(-24 34 42)" />
      <path d="M56 24 Q55 12 60 4" stroke={v('wood-800')} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M60 10 Q76 0 86 12 Q72 20 60 10 Z" fill={v('leaf-500')} />
    </svg>
  );
}

/** Dice pips for 1–6; two rows of five for 7–10 (doc 07 §7). Coordinates in a 100 × 100 box. */
function pips(n: number): Array<[number, number]> {
  const dice: Record<number, Array<[number, number]>> = {
    1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[25, 25], [50, 50], [75, 75]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]], 6: [[30, 22], [70, 22], [30, 50], [70, 50], [30, 78], [70, 78]],
  };
  if (n <= 6) return dice[n] ?? [];
  const top = Array.from({ length: 5 }, (_, i) => [10 + i * 20, 34] as [number, number]);
  const bottom = Array.from({ length: n - 5 }, (_, i) => [10 + i * 20, 66] as [number, number]);
  return [...top, ...bottom];
}

export function BlockArt({ value, locked, pipsOn, w, h }: { value: number; locked: boolean; pipsOn: boolean; w: number; h: number }) {
  const face = locked ? v('violet-500') : v('sun-400');
  const edge = locked ? v('violet-600') : v('sun-600');
  const ink = locked ? v('white') : v('ink-900');
  const showPips = pipsOn && value <= 10;
  const fs = Math.min(w * 0.56, 64);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" overflow="visible" aria-hidden="true">
      <rect x="0" y="0" width={w} height={h} rx="20" fill={edge} />
      <rect x="0" y="0" width={w} height={h - 8} rx="20" fill={face} />
      <rect x="12" y="6" width={w - 24} height="6" rx="3" fill="#fff" opacity="0.3" />
      {locked && <rect x="0" y={h - 18} width={w} height="10" fill={v('violet-700')} />}
      <text x={w / 2} y={showPips ? h * 0.36 : (h - 8) / 2} dominantBaseline="central" textAnchor="middle" fill={ink}
        style={{ font: `800 ${fs}px/1 var(--font-display)` }}>{value}</text>
      {showPips && (
        <g transform={`translate(${w * 0.2} ${h * 0.56}) scale(${(w * 0.6) / 100} ${(h * 0.3) / 100})`}>
          {pips(value).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={value > 6 ? 7 : 9} fill={ink} />)}
        </g>
      )}
    </svg>
  );
}

export function SackArt({ revealed, value }: { revealed: boolean; value: number }) {
  return (
    <svg viewBox="0 0 124 140" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <path d="M46 28 C18 46 6 82 10 110 C14 134 40 140 62 140 C84 140 110 134 114 110 C118 82 106 46 78 28 Z" fill={v('earth-300')} />
      <path d="M14 112 C20 132 44 138 62 138 C44 132 24 124 14 112 Z" fill={v('earth-500')} />
      <path d="M46 28 L38 6 Q62 14 86 6 L78 28 Z" fill={v('earth-300')} />
      <g data-part="rope"><path d="M40 28 Q62 36 84 28" stroke={v('wood-800')} strokeWidth="6" fill="none" strokeLinecap="round" /></g>
      <text x="62" y="88" dominantBaseline="central" textAnchor="middle" fill={revealed ? v('ink-900') : v('violet-600')}
        style={{ font: '800 64px/1 var(--font-display)' }}>{revealed ? value : '?'}</text>
    </svg>
  );
}

export function NestArt({ width }: { width: number }) {
  return (
    <svg viewBox={`0 0 ${width} 18`} width={width} height="18" aria-hidden="true">
      <rect x="0" y="0" width={width} height="18" rx="9" fill={v('earth-300')} />
      <path d={`M8 9 H${width - 8}`} stroke={v('earth-500')} strokeWidth="3" strokeDasharray="8 6" />
    </svg>
  );
}

/** A 48-unit icon of a beam on a post; the beam rotates towards the heavier side. */
export function ScaleGlyph({ tilt }: { tilt: number }) {
  return (
    <svg viewBox="0 0 48 48" width="48" height="48" overflow="visible" aria-hidden="true">
      <path d="M24 14 V40 M14 42 H34" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: '24px 14px', transition: 'transform 200ms var(--ease-out)' }}>
        <path d="M4 14 H44" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <path d="M4 14 L0 26 H10 Z M44 14 L38 26 H48 Z" fill="currentColor" />
      </g>
    </svg>
  );
}
