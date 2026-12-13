/**
 * Art of the balance game (doc 07 §7), painted in SVG in the landing's hand (D-102): turned wood with grain, brass pans
 * and bolts, shaded apples. Every sprite fills its box; colours are the primitive palette, except the basket's, which
 * the scene dims at night (Scene.module.css) like the glade behind it.
 */

const v = (name: string) => `var(--${name})`;

/**
 * The scene's gradients, drawn once (Scene.tsx). Fixed ids: one balance plays at a time, and a second copy would be
 * identical.
 */
export function BalDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="nb-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('wood-400')} /><stop offset="1" stopColor={v('wood-600')} /></linearGradient>
        <linearGradient id="nb-woodV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={v('wood-600')} /><stop offset="0.4" stopColor={v('wood-400')} /><stop offset="1" stopColor={v('wood-600')} /></linearGradient>
        <linearGradient id="nb-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('sun-100')} /><stop offset="0.35" stopColor={v('sun-400')} /><stop offset="1" stopColor={v('sun-600')} /></linearGradient>
        <radialGradient id="nb-bolt" cx="0.38" cy="0.32"><stop offset="0" stopColor={v('sun-100')} /><stop offset="0.5" stopColor={v('sun-400')} /><stop offset="1" stopColor={v('sun-600')} /></radialGradient>
        <radialGradient id="nb-apple" cx="0.36" cy="0.3" r="0.75"><stop offset="0" stopColor="#ff7a6e" /><stop offset="0.55" stopColor={v('apple-500')} /><stop offset="1" stopColor={v('apple-700')} /></radialGradient>
        <linearGradient id="nb-table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('wood-400')} /><stop offset="0.6" stopColor={v('wood-600')} /><stop offset="1" stopColor={v('wood-800')} /></linearGradient>
      </defs>
    </svg>
  );
}

/** The beam: a turned wooden bar with grain and brass caps. */
export function BeamArt() {
  return (
    <svg viewBox="0 0 640 28" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <rect x="0" y="0" width="640" height="28" rx="14" fill={v('wood-800')} />
      <rect x="0" y="0" width="640" height="23" rx="11.5" fill="url(#nb-wood)" />
      <path d="M40 9 C160 6 260 12 380 8 S560 7 600 10 M60 16 C200 18 300 13 420 17 S560 15 610 16" stroke={v('wood-800')} strokeWidth="1.6" fill="none" opacity="0.35" />
      <rect x="14" y="3" width="612" height="5" rx="2.5" fill="#fff" opacity="0.32" />
      <circle cx="20" cy="14" r="18" fill="url(#nb-bolt)" stroke={v('sun-600')} strokeWidth="2" />
      <circle cx="620" cy="14" r="18" fill="url(#nb-bolt)" stroke={v('sun-600')} strokeWidth="2" />
      <circle cx="15" cy="9" r="5" fill="#fff" opacity="0.5" /><circle cx="615" cy="9" r="5" fill="#fff" opacity="0.5" />
    </svg>
  );
}

export function HubArt() {
  return (
    <svg viewBox="0 0 52 52" width="100%" height="100%" aria-hidden="true">
      <circle cx="26" cy="26" r="26" fill={v('sun-600')} />
      <circle cx="26" cy="25" r="23" fill="url(#nb-bolt)" />
      <circle cx="26" cy="26" r="9" fill={v('sun-600')} /><circle cx="24" cy="24" r="3" fill="#fff" opacity="0.6" />
      <ellipse cx="18" cy="14" rx="7" ry="4" fill="#fff" opacity="0.45" transform="rotate(-30 18 14)" />
    </svg>
  );
}

export function PostArt() {
  return (
    <svg viewBox="0 0 300 304" width="100%" height="100%" aria-hidden="true">
      <rect x="132" y="0" width="36" height="276" rx="12" fill="url(#nb-woodV)" />
      <path d="M144 20 C146 90 142 160 146 260 M156 40 C154 120 158 190 155 262" stroke={v('wood-800')} strokeWidth="1.6" fill="none" opacity="0.35" />
      <rect x="138" y="0" width="7" height="270" rx="3.5" fill="#fff" opacity="0.18" />
      <ellipse cx="150" cy="302" rx="160" ry="8" fill="rgba(36,31,71,0.18)" />
      <path d="M20 270 Q150 244 280 270 L284 294 Q150 306 16 294 Z" fill={v('wood-800')} />
      <path d="M22 270 Q150 246 278 270 L280 282 Q150 268 20 282 Z" fill={v('wood-600')} />
      <path d="M60 266 Q150 254 240 266" stroke="#fff" strokeWidth="4" fill="none" opacity="0.2" strokeLinecap="round" />
    </svg>
  );
}

/** A shallow brass dish, 420 × 40; its top edge is the surface items stand on. */
export function DishArt() {
  return (
    <svg viewBox="0 0 420 40" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <path d="M0 4 L420 4 L380 36 Q376 40 368 40 L52 40 Q44 40 40 36 Z" fill={v('sun-600')} />
      <path d="M8 8 L412 8 L376 32 Q372 35 364 35 L56 35 Q48 35 44 32 Z" fill="url(#nb-brass)" opacity="0.9" />
      <rect x="0" y="0" width="420" height="10" rx="5" fill={v('sun-400')} />
      <rect x="10" y="1.5" width="400" height="3" rx="1.5" fill="#fff" opacity="0.55" />
      <path d="M90 20 Q130 26 170 22" stroke="#fff" strokeWidth="3" fill="none" opacity="0.4" strokeLinecap="round" />
    </svg>
  );
}

/** The two hangers of one pan, from the beam end (0, −170) to the rim at ±190 (doc 07 §5.1). */
export function HangersArt() {
  return (
    <svg viewBox="0 0 400 176" width="400" height="176" overflow="visible" aria-hidden="true"
      style={{ position: 'absolute', left: -200, top: -172, maxWidth: 'none' }}>
      <line x1="200" y1="2" x2="10" y2="172" stroke={v('wood-800')} strokeWidth="4" strokeLinecap="round" strokeDasharray="1 7" />
      <line x1="200" y1="2" x2="390" y2="172" stroke={v('wood-800')} strokeWidth="4" strokeLinecap="round" strokeDasharray="1 7" />
      <line x1="200" y1="2" x2="10" y2="172" stroke={v('sun-600')} strokeWidth="2" strokeLinecap="round" />
      <line x1="200" y1="2" x2="390" y2="172" stroke={v('sun-600')} strokeWidth="2" strokeLinecap="round" />
      <circle cx="200" cy="4" r="6" fill="url(#nb-bolt)" />
    </svg>
  );
}

export function StumpArt() {
  return (
    <svg viewBox="0 0 160 90" width="100%" height="100%" aria-hidden="true">
      <path d="M8 14 L8 84 Q80 96 152 84 L152 14 Z" fill={v('earth-500')} />
      <path d="M8 14 L8 84 Q30 88 40 88 L40 16 Z" fill={v('earth-700')} opacity="0.35" />
      <path d="M44 24 L42 82 M86 26 L88 88 M122 24 L124 84" stroke={v('earth-700')} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="80" cy="14" rx="72" ry="14" fill={v('wood-400')} />
      <ellipse cx="80" cy="14" rx="46" ry="8" fill="none" stroke={v('wood-600')} strokeWidth="3" />
      <ellipse cx="80" cy="14" rx="20" ry="4" fill="none" stroke={v('wood-600')} strokeWidth="3" />
      <path d="M30 70 C34 62 40 60 46 62 C42 66 36 70 30 70 Z" fill={v('grass-500')} />
    </svg>
  );
}

/** The table: a plank as wide as the scenery (the stage and its bleed), with grain along its face. */
export function TableArt() {
  return (
    <svg viewBox="0 0 3800 32" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
      <rect x="0" y="0" width="3800" height="32" fill="url(#nb-table)" />
      <rect x="0" y="0" width="3800" height="5" fill="#fff" opacity="0.22" />
      <path d="M0 12 C600 9 1200 15 1900 11 S3200 14 3800 12 M0 20 C800 22 1500 18 2300 21 S3400 19 3800 20" stroke={v('wood-800')} strokeWidth="1.4" fill="none" opacity="0.4" />
      <rect x="0" y="27" width="3800" height="5" fill={v('wood-800')} />
    </svg>
  );
}

/**
 * A long, low wicker basket seen from the front (the tray). With `wells` (the ten-frame of bal-07, games design) it has
 * two frames of five places, one per apple, so a quantity reads at a glance and an empty place shows what is gone.
 */
export function BasketArt({ width, wells }: { width: number; wells?: Array<{ x: number; y: number; w: number; h: number }> }) {
  const h = 184;
  const frames = wells && wells.length === 10 ? [wells.slice(0, 5), wells.slice(5)] : [];
  return (
    <svg viewBox={`0 0 ${width} ${h}`} width="100%" height="100%" aria-hidden="true">
      <rect x="0" y="10" width={width} height={h - 10} rx="28" fill="var(--_basket)" />
      {Array.from({ length: Math.floor(width / 48) }, (_, i) => (
        <path key={i} d={`M${24 + i * 48} ${h - 40} q6 16 12 32`} stroke="var(--_weave)" strokeWidth="3" opacity="0.5" fill="none" />
      ))}
      <rect x="0" y={h - 46} width={width} height="10" rx="5" fill="var(--_rim)" opacity="0.7" />
      {frames.map((f, i) => {
        const x0 = f[0]!.x - 12;
        const x1 = f[4]!.x + f[4]!.w + 12;
        return (
          <g key={i}>
            <rect x={x0} y={f[0]!.y - 12} width={x1 - x0} height={f[0]!.h + 24} rx="22" fill="none" stroke="var(--_weave)" strokeWidth="4" opacity="0.55" />
            {f.map((c, j) => <rect key={j} x={c.x} y={c.y} width={c.w} height={c.h} rx="18" fill="var(--_well)" />)}
          </g>
        );
      })}
      <rect x="0" y="4" width={width} height="14" rx="7" fill="var(--_rim)" />
      <path d={`M0 11 H${width}`} stroke="var(--_weave)" strokeWidth="2" strokeDasharray="10 8" />
      <path d="M-6 40 Q-30 10 6 4" fill="none" stroke="var(--_rim)" strokeWidth="10" strokeLinecap="round" />
      <path d={`M${width + 6} 40 Q${width + 30} 10 ${width - 6} 4`} fill="none" stroke="var(--_rim)" strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}

export function AppleArt() {
  return (
    <svg viewBox="0 0 112 112" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <path d="M56 22 C30 8 6 30 10 60 C14 92 36 106 56 100 C76 106 98 92 102 60 C106 30 82 8 56 22 Z" fill="url(#nb-apple)" />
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
          {pips(value).map(([x, y], i) => <circle key={i} data-pip={i} cx={x} cy={y} r={value > 6 ? 7 : 9} fill={ink} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />)}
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
