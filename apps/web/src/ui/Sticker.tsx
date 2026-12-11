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
