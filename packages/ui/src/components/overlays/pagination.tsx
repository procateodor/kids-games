import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';

/**
 * Pagination (D-125): numbered keys for long lists (a parent's history, a library of games). The current page is a blue
 * key with `aria-current`; the others are quiet keys; gaps fold into "…"; previous/next are icon keys that go flat at
 * the ends. `PaginationDots` is the small version for carousels and story pages.
 */
export interface PaginationProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  /** The current page, from 1. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Pages shown on each side of the current one (default 1). */
  siblings?: number;
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  /** `md` 44 px keys (default), `sm` 36 px for dense grown-up tables. */
  size?: 'sm' | 'md';
}

/** The page numbers to draw, with 'gap' where a run is folded. Pure, so it can be tested. */
export function paginationRange(page: number, pageCount: number, siblings = 1): Array<number | 'gap'> {
  const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
  const run = siblings * 2 + 3; // the pages on one side when a single gap is shown
  if (pageCount <= run + 2) return range(1, pageCount);
  const left = Math.max(page - siblings, 1);
  const right = Math.min(page + siblings, pageCount);
  const gapLeft = left > 3;
  const gapRight = right < pageCount - 2;
  if (!gapLeft) return [...range(1, run), 'gap', pageCount];
  if (!gapRight) return [1, 'gap', ...range(pageCount - run + 1, pageCount)];
  return [1, 'gap', ...range(left, right), 'gap', pageCount];
}

const key = 'pressable inline-flex shrink-0 items-center justify-center font-extrabold [&_svg]:stroke-[3]';

export function Pagination({ page, pageCount, onPageChange, siblings = 1, label = 'Pagini', previousLabel = 'Pagina anterioară', nextLabel = 'Pagina următoare', size = 'md', className, ...props }: PaginationProps) {
  const dims = size === 'md' ? 'size-11 rounded-xl text-body [&_svg]:size-5' : 'size-9 rounded-lg text-small [&_svg]:size-4';
  const items = paginationRange(page, pageCount, siblings);
  return (
    <nav aria-label={label} data-slot="pagination" className={cn('flex', className)} {...props}>
      <ul className="flex flex-wrap items-center gap-2">
        <li>
          <button type="button" aria-label={previousLabel} disabled={page <= 1} onClick={() => onPageChange(page - 1)}
            className={cn(key, dims, 'face-quiet border-2 border-(--neutral-edge)')}>
            <ChevronLeft aria-hidden />
          </button>
        </li>
        {items.map((it, i) => (
          <li key={it === 'gap' ? `gap-${i}` : it}>
            {it === 'gap'
              ? <span aria-hidden className={cn('grid place-items-center font-extrabold text-subtle', dims)}>…</span>
              : (
                <button type="button" aria-current={it === page ? 'page' : undefined} onClick={() => onPageChange(it)}
                  aria-label={`Pagina ${it}`}
                  className={cn(key, dims, it === page ? 'face-secondary' : 'face-quiet border-2 border-(--neutral-edge)')}>
                  {it}
                </button>
              )}
          </li>
        ))}
        <li>
          <button type="button" aria-label={nextLabel} disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}
            className={cn(key, dims, 'face-quiet border-2 border-(--neutral-edge)')}>
            <ChevronRight aria-hidden />
          </button>
        </li>
      </ul>
    </nav>
  );
}

export interface PaginationDotsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  count: number;
  /** The current index, from 0. */
  index: number;
  /** Clickable dots when given; otherwise the dots only show progress. */
  onSelect?: (index: number) => void;
  label?: string;
  itemLabel?: (index: number) => string;
}

/** Small dots for a carousel: the current one stretches into a pill. Each dot has a 44 px hit area when clickable. */
export function PaginationDots({ count, index, onSelect, label = 'Pagini', itemLabel = (i) => `Pagina ${i + 1}`, className, ...props }: PaginationDotsProps) {
  const dot = (i: number) => cn('block h-2.5 rounded-full transition-[width,background-color] duration-300 ease-spring', i === index ? 'w-7 bg-blue-500' : 'w-2.5 bg-track');
  if (!onSelect) {
    return (
      <div role="img" aria-label={`${itemLabel(index)} / ${count}`} data-slot="pagination-dots" className={cn('flex items-center gap-2', className)} {...props}>
        {Array.from({ length: count }, (_, i) => <span key={i} className={dot(i)} />)}
      </div>
    );
  }
  return (
    <div role="group" aria-label={label} data-slot="pagination-dots" className={cn('flex items-center', className)} {...props}>
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" aria-label={itemLabel(i)} aria-current={i === index ? 'true' : undefined} onClick={() => onSelect(i)}
          className="relative grid h-11 min-w-6 place-items-center rounded-full px-1 after:absolute after:inset-y-0 after:-inset-x-2.5">
          <span className={dot(i)} />
        </button>
      ))}
    </div>
  );
}
