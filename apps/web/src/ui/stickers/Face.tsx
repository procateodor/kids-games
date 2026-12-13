import type { CSSProperties } from 'react';
import css from '../Sticker.module.css';
import { MOTIFS } from './index';
import { HI, LINE, LO, Part, PaintScope, useDome } from './paint';

/*
 * The sticker itself, in a 0…100 box (doc 03 §10, redrawn): a soft drop shadow drawn as shapes, the white die-cut
 * paper with its edge showing underneath, the background (a dome of light, faint rays and an inset rim in its own
 * palette), the motif, and a laminated gloss. One drawing for every place a sticker appears: the album and the
 * celebration (ui/Sticker), the landing's washing line (<symbol>s) and its painted scenes.
 */

/** Each background's palette: the face colour and its deeper rim. */
export const PALETTES: Record<string, { base: string; deep: string }> = {
  sun: { base: 'var(--sun-100)', deep: 'var(--sun-400)' },
  violet: { base: 'var(--violet-100)', deep: 'var(--violet-300)' },
  mint: { base: 'var(--success-tint)', deep: 'var(--success-200)' },
};
const FALLBACK = 'sun';

/**
 * The background as inherited custom properties (--_bg, --_bg-deep), for a <use> of a sticker symbol drawn with
 * `bg={null}`: one symbol per motif serves all three backgrounds.
 */
export const backgroundVars = (bg: string | undefined): CSSProperties => {
  const p = PALETTES[bg ?? ''] ?? PALETTES[FALLBACK]!;
  return { '--_bg': p.base, '--_bg-deep': p.deep } as CSSProperties;
};

const R = 43.75; // the face's radius: the white border is 1/16 of the sticker's width, as before
const rays = Array.from({ length: 12 }, (_, i) => {
  const a = ((i * 30 - 90) * Math.PI) / 180;
  const b = a + (13 * Math.PI) / 180;
  const p = (t: number) => `${(50 + R * Math.cos(t)).toFixed(2)} ${(50 + R * Math.sin(t)).toFixed(2)}`;
  return `M50 50L${p(a)}A${R} ${R} 0 0 1 ${p(b)}Z`;
}).join('');
/** The gloss: a crescent along the face's upper left. */
const GLOSS = 'M11.85 39.78A39.5 39.5 0 0 1 60.22 11.85A47 47 0 0 0 11.85 39.78Z';
/** The peeling corner: the edge beyond a chord at 18°…72°, folded back over the face. */
export const PEEL = 'M97.55 65.45A50 50 0 0 0 65.45 97.55Z';

/** The reward for an unknown sticker id: a star, never an error. */
const Star = () => (
  <g>
    <Part d="M50 12 L61 37 L88 39.5 L67.5 57.5 L74 84 L50 70 L26 84 L32.5 57.5 L12 39.5 L39 37 Z" fill="var(--sun-400)" />
    <path d="M50 22 L57 39" stroke={HI} strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
  </g>
);

function Background({ base, deep }: { base: string; deep: string }) {
  const dome = useDome();
  return (
    <>
      <circle cx="50" cy="50" r={R} fill={base} />
      <path d={rays} fill={HI} opacity="0.36" />
      <circle cx="50" cy="50" r={R} fill={dome} />
      <circle cx="50" cy="50" r={R - 1.3} fill="none" stroke={deep} strokeWidth="2.6" opacity="0.3" />
      <circle cx="50" cy="50" r={R} fill="none" stroke={LO} strokeWidth="0.8" opacity="0.14" />
    </>
  );
}

/**
 * One sticker drawn at 0…100. `bg` is a background name; `null` takes it from --_bg / --_bg-deep (backgroundVars).
 * `peel` adds the folded corner, shown by the interactive HTML sticker's hover and press.
 */
export function StickerFace({ motif, bg, peel = false }: { motif: string; bg: string | null; peel?: boolean }) {
  const Motif = MOTIFS[motif] ?? Star;
  const pal = bg === null ? { base: 'var(--_bg)', deep: 'var(--_bg-deep)' } : PALETTES[MOTIFS[motif] ? bg : FALLBACK] ?? PALETTES[FALLBACK]!;
  return (
    <PaintScope framed>
      <g className={css.drop} fill={LO}>
        <ellipse cx="50" cy="56" rx="50.5" ry="49" opacity="0.06" />
        <ellipse cx="50" cy="54.5" rx="50" ry="49" opacity="0.08" />
        <circle cx="50" cy="52.4" r="49.6" opacity="0.12" />
      </g>
      <g className={css.body}>
        <circle cx="50" cy="51.2" r="50" fill="var(--stone-300)" />
        <circle cx="50" cy="50" r="50" fill="var(--white)" />
        <circle cx="50" cy="50" r="49.3" fill="none" stroke="var(--cream-100)" strokeWidth="1.2" />
        <Background {...pal} />
        <g transform="translate(6.25 6.25) scale(0.875)"><Motif /></g>
        <path d={GLOSS} fill={HI} opacity="0.5" />
        <circle cx="23" cy="27" r="2.3" fill={HI} opacity="0.9" />
        <circle cx="50" cy="50" r="49" fill="none" stroke={LINE} strokeWidth="2.6" />
        <circle cx="50" cy="50" r={R} fill="none" stroke={LINE} strokeWidth="1.8" />
      </g>
      {peel && (
        <g className={css.peel}>
          <path d="M97.55 65.45A50 50 0 0 1 65.45 97.55Z" fill={LO} opacity="0.12" />
          <path d={PEEL} fill={LO} opacity="0.18" transform="translate(-2.2 -2.2)" />
          <path d={PEEL} fill="var(--ink-100)" stroke={LINE} strokeWidth="1.6" />
          <path d="M94 69.5A50 50 0 0 0 69.5 94" stroke={HI} strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.9" />
        </g>
      )}
    </PaintScope>
  );
}
