import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import slab from '@/engine-kit/art/slab.module.css';
import { SHELF } from './geometry';
import css from './Scene.module.css';

/** „4 + 6” from a solution key such as "|4,6" (the free values, sorted). */
export const keyLabel = (key: string) => key.split(/[|,]/).filter(Boolean).map(Number).sort((a, b) => a - b).join(' + ');

/**
 * One chip per solution to find, filled in the order found (doc 07 §5.1). A slab plate (D-120): an empty chip is a
 * dashed hollow in it, a found one a small green slab standing on it.
 */
export function FoundShelf({ of, found, label }: { of: number; found: string[]; label: string }) {
  const anchor = useAnchor('found');
  const w = of * 120 + (of - 1) * 12;
  const x0 = (SHELF.w - w) / 2;
  return (
    <div ref={anchor} className={`${css.shelf} ${slab.slab}`} role="img" aria-label={label} data-testid="found-shelf"
      style={{ left: SHELF.x, top: SHELF.y, width: SHELF.w, height: SHELF.h }}>
      {Array.from({ length: of }, (_, i) => {
        const key = found[i];
        return (
          <span key={i} className={key ? `${css.chip} ${slab.slab}` : css.chip} data-el={`chip:${i + 1}`} data-filled={key ? true : undefined} data-testid={`chip-${i + 1}`}
            style={{ left: x0 + i * 132, top: (SHELF.h - 48) / 2 - 3 }}>
            {key ? <span data-el={`chip-label:${i + 1}`}>{keyLabel(key)}</span> : null}
          </span>
        );
      })}
    </div>
  );
}
