import { useId } from 'react';
import { MOTIFS } from './stickers';
import { StickerFace } from './stickers/Face';
import { LO } from './stickers/paint';
import css from './Sticker.module.css';

export { StickerFace, backgroundVars, PALETTES } from './stickers/Face';

/**
 * A level's reward (doc 03 §10): a round die-cut sticker (white paper with its edge and a soft shadow, the motif on its
 * background, a laminated gloss; ui/stickers/Face.tsx). The id is `<motif>/<background>`; an unknown id draws a star
 * on sun, never an error. With `size="fill"` the sticker takes its container's width (album slots, level nodes); the
 * border stays 1/16 of it.
 *
 * `earned={false}` draws the place still waiting for it (album): a dashed line, the motif's faint silhouette and, with
 * `mark`, the level number. `interactive` (a sticker inside a button) lifts and peels a corner under a hovering
 * pointer and presses down on a press.
 */
export function Sticker({ id, size, label, earned = true, mark, interactive = false }:
  { id: string; size: number | 'fill'; label?: string; earned?: boolean; mark?: number | string; interactive?: boolean }) {
  const [motif = '', bg = ''] = id.split('/');
  const outer = size === 'fill' ? '100%' : size;
  const a11y = { role: label ? 'img' : undefined, 'aria-label': label, 'aria-hidden': label ? undefined : true };
  if (!earned) {
    const Motif = MOTIFS[motif];
    return (
      <span data-sticker-slot={id} className={css.slot} style={{ width: outer, height: outer }} {...a11y}>
        <svg viewBox="0 0 100 100" className={css.art} focusable="false">
          <circle cx="50" cy="50" r="47.5" className={css.slotDisc} />
          {Motif && <g className={css.ghost} transform="translate(17 13) scale(0.66)"><Motif /></g>}
          {mark !== undefined && <>
            <rect x="31" y="76" width="38" height="24" rx="12" className={css.markTab} />
            <text x="50" y="94" textAnchor="middle" className={css.markText}>{mark}</text>
          </>}
        </svg>
      </span>
    );
  }
  return (
    <span data-sticker={id} data-interactive={interactive || undefined} className={css.sticker} style={{ width: outer, height: outer }} {...a11y}>
      <svg viewBox="0 0 100 100" className={css.art} focusable="false"><StickerFace motif={motif} bg={bg} peel={interactive} /></svg>
    </span>
  );
}

/**
 * The same reward as a die-cut sticker (D-098, the landing's underground): only the motif's own shape, outlined by a
 * white cut edge with the paper's grey edge under it and a soft drop shadow, as if peeled off a sheet. Decorative; an
 * unknown motif draws a star.
 */
export function StickerCut({ id }: { id: string }) {
  const f = `cut${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const Motif = MOTIFS[id.split('/')[0] ?? ''];
  return (
    <svg data-sticker={id} viewBox="-12 -12 124 124" width="100%" height="100%" aria-hidden="true" focusable="false" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <filter id={f} x="-30%" y="-30%" width="160%" height="160%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="6" result="edge" />
          <feOffset in="edge" dy="1.6" result="lip" />
          <feFlood floodColor="var(--ink-300)" /><feComposite in2="lip" operator="in" result="lipFill" />
          <feFlood floodColor="var(--white)" /><feComposite in2="edge" operator="in" result="edgeFill" />
          <feGaussianBlur in="edge" stdDeviation="3.2" result="blur" /><feOffset in="blur" dy="5" result="drop" />
          <feFlood floodColor={LO} floodOpacity="0.3" /><feComposite in2="drop" operator="in" result="shadow" />
          <feMerge><feMergeNode in="shadow" /><feMergeNode in="lipFill" /><feMergeNode in="edgeFill" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g filter={`url(#${f})`}>
        {Motif ? <Motif /> : <path d="M50 8 L62 38 L94 40 L69 60 L77 92 L50 74 L23 92 L31 60 L6 40 L38 38 Z" fill="var(--sun-400)" />}
      </g>
    </svg>
  );
}
