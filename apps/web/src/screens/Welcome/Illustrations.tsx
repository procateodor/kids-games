import type { CSSProperties } from 'react';
import { MOTIFS } from '@/ui/stickers';
import { backgroundVars, StickerFace } from '@/ui/stickers/Face';

/*
 * The sticker band's art (D-098): one <symbol> per sticker motif and the rows built from them. The cards' explanatory
 * pictures are in Pictures.tsx.
 */
const v = (n: string) => `var(${n})`;
const st = (o: Record<string, string | number | undefined>) => o as CSSProperties;

/* ---------------- The sticker band: a classroom washing line; one symbol per motif, each sticker a <use> ---------------- */

/** A sticker's box in symbol units: the round sticker (0…100) with its wooden clothespin above it (from -16). */
const STICKER_BOX = '0 -16 100 120';
/** One slot of the line in symbol units (the sticker and the air beside it), and a strip's height. */
const PITCH = 122;
const STRIP_H = 132;

/**
 * Draws every sticker motif once as a <symbol>: the sticker of ui/stickers/Face.tsx, its background inherited (--_bg);
 * with `pin`, the wooden clothespin it hangs from (part of the symbol, so a pinned sticker costs no extra element).
 */
export function StickerSymbols({ prefix, pin = false }: { prefix: string; pin?: boolean }) {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {Object.keys(MOTIFS).map((name) => (
          <symbol key={name} id={`${prefix}-${name}`} viewBox={STICKER_BOX} overflow="visible">
            <StickerFace motif={name} bg={null} />
            {pin && (
              // document styles do not reach into a <use>'s copy, so the pin hides through an inherited variable (--_pin)
              <g style={st({ display: 'var(--_pin, inline)' })}>
                <rect x="45" y="-15" width="10" height="26" rx="2.6" fill={v('--wood-400')} />
                <path d="M50 -14 V10" stroke={v('--wood-600')} strokeWidth="1.3" />
                <rect x="43.4" y="-6" width="13.2" height="3.2" rx="1.6" fill={v('--stone-500')} />
              </g>
            )}
          </symbol>
        ))}
      </defs>
    </svg>
  );
}

const stickerVars = (id: string, extra: Record<string, string> = {}) => {
  const [motif = '', bg = ''] = id.split('/');
  return { href: motif in MOTIFS ? motif : 'carrot', style: st({ ...backgroundVars(bg), ...extra }) };
};

/** One sticker of the band, drawn from its motif's symbol. */
export function StickerUse({ id, prefix }: { id: string; prefix: string }) {
  const { href, style } = stickerVars(id);
  return (
    <svg viewBox={STICKER_BOX} overflow="visible" aria-hidden="true" focusable="false">
      <use href={`#${prefix}-${href}`} x="0" y="-16" width="100" height="120" style={style} />
    </svg>
  );
}

/**
 * One row of the band as a single SVG (for touch screens, where no sticker leans towards a pointer): the line, a
 * little slack between the pins, and one <use> per sticker hanging from its pin (tilted by --_tilt about the pin);
 * then the whole row once more, as one <use>, so the strip loops when it slides by half its width.
 */
export function StickerStrip({ ids, prefix, row, tilt, className }:
  { ids: readonly string[]; prefix: string; row: number; tilt: (i: number) => number; className?: string }) {
  const w = ids.length * PITCH;
  const pins = Array.from({ length: ids.length + 1 }, (_, i) => i * PITCH + 61);
  const line = `M${61 - PITCH} 17 ${pins.map((x) => `Q${x - PITCH / 2} 11 ${x} 17`).join(' ')}`;
  return (
    <svg className={className} viewBox={`0 0 ${2 * w} ${STRIP_H}`} style={st({ aspectRatio: `${2 * w} / ${STRIP_H}`, '--_n': ids.length })} aria-hidden="true" focusable="false">
      <g id={`${prefix}-row${row}`}>
        <path d={line} stroke="var(--_line)" strokeWidth="2.4" fill="none" />
        {ids.map((id, i) => {
          const { href, style } = stickerVars(id, { '--_tilt': `${tilt(i)}deg` });
          return <use key={i} href={`#${prefix}-${href}`} x={i * PITCH + 11} y="10" width="100" height="120" data-i={i} style={style} />;
        })}
      </g>
      <use href={`#${prefix}-row${row}`} x={w} />
    </svg>
  );
}

/** The line behind a row of HTML stickers (pointer screens): two copies of the row, a pin in the middle of each slot. */
export function StickerLine({ count, className }: { count: number; className?: string }) {
  const d = `M-0.5 3.4 ${Array.from({ length: count + 1 }, (_, i) => `Q${i} 0.4 ${i + 0.5} 3.4`).join(' ')}`;
  return (
    <svg className={className} viewBox={`0 0 ${count} 5`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={d} stroke="var(--_line)" strokeWidth="2.4" fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
