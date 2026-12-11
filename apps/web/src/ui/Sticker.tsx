import { useId } from 'react';
import { Icon } from './icons/Icon';
import { BACKGROUNDS, MOTIFS } from './stickers';

const SHADOW = '0 4px 0 rgba(36,31,71,0.1), 0 6px 16px rgba(36,31,71,0.12)';

/**
 * A level's reward (doc 03 §10): a round badge with a white die-cut border and a soft shadow, the motif drawn on its
 * background. The id is `<motif>/<background>`; an unknown id draws the `star` on `--sun-100`, never an error.
 * With `size="fill"` the badge takes its container's width (album slots, level nodes); the border stays 1/16 of it.
 */
export function Sticker({ id, size, label }: { id: string; size: number | 'fill'; label?: string }) {
  const [motif, bg] = id.split('/');
  const Motif = motif ? MOTIFS[motif] : undefined;
  const background = Motif ? (bg && BACKGROUNDS[bg]) ?? 'var(--sun-100)' : 'var(--sun-100)';
  const fill = size === 'fill';
  const outer = fill ? '100%' : size;
  return (
    <span data-sticker={id} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      style={{ display: 'block', width: outer, height: outer, aspectRatio: '1', borderRadius: '50%', flex: 'none', boxSizing: 'border-box',
        background: 'var(--white)', padding: '6.25%', boxShadow: SHADOW }}>
      <span style={{ display: 'grid', placeItems: 'center', width: '100%', height: '100%', borderRadius: '50%', background, color: 'var(--sun-600)', overflow: 'hidden' }}>
        {Motif
          ? <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ maxWidth: 'none', display: 'block' }}><Motif /></svg>
          : <Icon name="star" size={fill ? 48 : Math.round(size * 0.5)} />}
      </span>
    </span>
  );
}

/**
 * The same reward as a die-cut sticker (D-098, the landing's parade): only the motif's own shape, outlined by a white
 * cut edge with a frosted halo and a soft drop shadow, as if peeled off a sheet. Decorative; an unknown motif draws a star.
 */
export function StickerCut({ id }: { id: string }) {
  const f = `cut${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const Motif = MOTIFS[id.split('/')[0] ?? ''];
  return (
    <svg data-sticker={id} viewBox="-12 -12 124 124" width="100%" height="100%" aria-hidden="true" focusable="false" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <filter id={f} x="-30%" y="-30%" width="160%" height="160%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="9" result="halo" />
          <feFlood floodColor="var(--white)" floodOpacity="0.38" /><feComposite in2="halo" operator="in" result="haloFill" />
          <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="edge" />
          <feFlood floodColor="var(--white)" /><feComposite in2="edge" operator="in" result="edgeFill" />
          <feGaussianBlur in="halo" stdDeviation="3" result="blur" /><feOffset in="blur" dy="5" result="drop" />
          <feFlood floodColor="var(--ink-900)" floodOpacity="0.32" /><feComposite in2="drop" operator="in" result="shadow" />
          <feMerge><feMergeNode in="shadow" /><feMergeNode in="haloFill" /><feMergeNode in="edgeFill" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g filter={`url(#${f})`}>
        {Motif ? <Motif /> : <path d="M50 8 L62 38 L94 40 L69 60 L77 92 L50 74 L23 92 L31 60 L6 40 L38 38 Z" fill="var(--sun-400)" />}
      </g>
    </svg>
  );
}
