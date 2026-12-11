import { Icon } from './icons/Icon';

/** Placeholder until Phase 10 draws the motifs (doc 03 §10): the `star` icon on `--sun-100`. */
export function Sticker({ id, size }: { id: string; size: number }) {
  return (
    <span data-sticker={id} style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: '50%',
      background: 'var(--sun-100)', color: 'var(--sun-600)', border: `${Math.max(4, size / 16)}px solid var(--white)`, boxShadow: '0 4px 0 rgba(36,31,71,0.1)' }}>
      <Icon name="star" size={size * 0.5} />
    </span>
  );
}
