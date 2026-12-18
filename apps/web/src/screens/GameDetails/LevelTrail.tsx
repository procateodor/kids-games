import type { CSSProperties, KeyboardEvent } from 'react';
import { LevelNode } from '@/ui/LevelNode';
import { Icon } from '@/ui/icons/Icon';
import { useInView } from '@/ui/scenery/motion';
import css from './LevelTrail.module.css';

export interface TrailLevel {
  levelId: string; order: number; title: string; state: 'new' | 'started' | 'completed';
  sticker?: string; suggested: boolean; locked: boolean;
  /** Its best stars (D-119), drawn under its title. */
  stars?: 0 | 1 | 2 | 3;
  /** In an area not reached yet (D-124): disabled. */
  closed?: boolean;
}

const TITLE = 40;   // px: the two-line title under a stone (LevelTrail.module.css .title)
const GAP = 16;     // px: between the rows of the phone layout
const PHONE_COLS = 4;
const PHONE_BULGE = 40; // viewBox units (the phone SVG is 400 wide, stretched to the trail's width)

/** Where each stone sits in the phone layout: rows of four that wind back and forth (row 2 runs right to left). */
const phoneCell = (i: number) => {
  const r = Math.floor(i / PHONE_COLS), k = i % PHONE_COLS;
  return { r, c: r % 2 === 0 ? k : PHONE_COLS - 1 - k };
};

/** A smooth trail through points: an S between neighbours on a row, a loop outwards where the trail turns a row. */
function trail(points: Array<[number, number]>, bulge: number): string {
  return points.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const [px, py] = points[i - 1]!;
    if (px === x) {
      const side = x > 200 ? bulge : -bulge;
      return `${d} C${px + side} ${py} ${x + side} ${y} ${x} ${y}`;
    }
    const mx = (px + x) / 2;
    return `${d} C${mx} ${py} ${mx} ${y} ${x} ${y}`;
  }, '');
}

/**
 * A band's levels as a winding trail of stones (D-102, app plan §2 Game details; doc 04 §4.1): each stone is a
 * `LevelNode size="md"` (72 px, 88 in classroom mode; `n` below must match it for the SVG's geometry), alternately
 * high and low along an SVG trail. One row on a tablet and a board; on a phone, rows of four that wind back and forth.
 * A solved stone shows its sticker; the suggested one is the sun stone with a child's hand tapping it (`cue="hand"`, one
 * loop, only on screen; still under reduced motion); a locked one shows the closed gate (LockBadge), never a price, and
 * a tap shows its one sentence for 4 s (the caller speaks it, doc 10 §4.1). Arrow keys move along the trail; Enter
 * launches. The list keeps the level order for keyboards and screen readers whatever the layout.
 */
export function LevelTrail({ levels, label, classroom, onSelect, onLockedSelect }: {
  levels: TrailLevel[]; label: string; classroom: boolean; onSelect(levelId: string): void; onLockedSelect(levelId: string): void;
}) {
  const [ref, live] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  const n = classroom ? 88 : 72; // LevelNode size="md"
  const count = levels.length;
  const rowH = n * 1.5 + 4 + TITLE;
  const rows = Math.ceil(count / PHONE_COLS);
  const phoneH = (rows - 1) * (rowH + GAP) + n / 2;
  const wide = trail(levels.map((_, i) => [i * 100 + 50, i % 2 ? 100 : 0]), 0);
  // The loop at a row's end reaches about ¾ of its bulge past the end stone's centre (350 of 400): 40 keeps it, with
  // its stroke, inside the trail's box on a 375 px phone instead of running to the card's edge.
  const phone = trail(levels.map((_, i) => { const { r, c } = phoneCell(i); return [c * 100 + 50, r * (rowH + GAP) + (i % 2 ? n / 2 : 0)]; }), PHONE_BULGE);

  const move = (e: KeyboardEvent<HTMLButtonElement>) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    const buttons = [...(e.currentTarget.closest('ol')?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    const i = buttons.indexOf(e.currentTarget);
    if (i < 0) return;
    e.preventDefault();
    buttons[Math.max(0, Math.min(buttons.length - 1, i + d))]?.focus();
  };

  return (
    <div ref={ref} className={css.trail} data-live={live || undefined}
      style={{ '--_n': `${n}px`, '--_cols': count, '--_row': `${rowH}px`, '--_gap': `${GAP}px`, '--_title': `${TITLE}px` } as CSSProperties}>
      <svg className={css.wide} viewBox={`0 0 ${Math.max(count, 1) * 100} 100`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={wide} className={css.track} vectorEffect="non-scaling-stroke" />
        <path d={wide} className={css.dots} vectorEffect="non-scaling-stroke" />
      </svg>
      <svg className={css.phone} viewBox={`0 0 400 ${phoneH}`} preserveAspectRatio="none" style={{ height: phoneH }} aria-hidden="true" focusable="false">
        <path d={phone} className={css.track} vectorEffect="non-scaling-stroke" />
        <path d={phone} className={css.dots} vectorEffect="non-scaling-stroke" />
      </svg>
      <ol className={css.list} aria-label={label}>
        {levels.map((l, i) => {
          const { r, c } = phoneCell(i);
          const style = { '--_wc': i + 1, '--_pr': r + 1, '--_pc': c + 1 } as CSSProperties;
          return (
            <li key={l.levelId} className={css.item} data-low={i % 2 ? '' : undefined} style={style}>
              <LevelNode levelId={l.levelId} order={l.order} title={l.title} state={l.state} sticker={l.sticker} suggested={l.suggested}
                locked={l.locked} closed={l.closed} size="md" cue="hand" onSelect={onSelect} onLockedSelect={onLockedSelect} onKeyDown={move} />
              <span className={css.title} aria-hidden="true">{l.title}</span>
              {l.state === 'completed' && (
                <span className={css.stars} aria-hidden="true" data-stars={l.stars ?? 1}>
                  {[1, 2, 3].map((k) => <Icon key={k} name={k <= (l.stars ?? 1) ? 'star-solid' : 'star'} size={14} />)}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
