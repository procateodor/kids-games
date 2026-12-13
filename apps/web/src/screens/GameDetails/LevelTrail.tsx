import { useEffect, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/ui/icons/Icon';
import { Sticker } from '@/ui/Sticker';
import { Callout } from '@/ui/Callout';
import { ChildHand } from '@/ui/scenery/ChildHand';
import { useInView } from '@/ui/scenery/motion';
import css from './LevelTrail.module.css';

export interface TrailLevel {
  levelId: string; order: number; title: string; state: 'new' | 'started' | 'completed';
  sticker?: string; suggested: boolean; locked: boolean;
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
 * A band's levels as a winding trail of slab stones (D-102, app plan §2 Game details; doc 04 §4.1): 72 px stones, 88 in
 * classroom mode, alternately high and low along an SVG trail. One row on a tablet and a board; on a phone, rows of
 * four that wind back and forth. A solved stone shows its sticker; the suggested one is the sun stone with a child's
 * hand tapping it (one loop, only on screen; still under reduced motion); a locked one shows a small closed gate, never
 * a price, and a tap shows its one sentence for 4 s (the caller speaks it, doc 10 §4.1). Arrow keys move along the
 * trail; Enter launches. The list keeps the level order for keyboards and screen readers whatever the layout.
 */
export function LevelTrail({ levels, label, classroom, onSelect, onLockedSelect }: {
  levels: TrailLevel[]; label: string; classroom: boolean; onSelect(levelId: string): void; onLockedSelect(levelId: string): void;
}) {
  const [ref, live] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  const n = classroom ? 88 : 72;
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
              <Stone level={l} onSelect={onSelect} onLockedSelect={onLockedSelect} onKeyDown={move} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Stone({ level: l, onSelect, onLockedSelect, onKeyDown }: {
  level: TrailLevel; onSelect(id: string): void; onLockedSelect(id: string): void; onKeyDown(e: KeyboardEvent<HTMLButtonElement>): void;
}) {
  const { t } = useTranslation('details');
  const [plate, setPlate] = useState(0);
  useEffect(() => {
    if (!plate) return;
    const id = setTimeout(() => setPlate(0), 4000);
    return () => clearTimeout(id);
  }, [plate]);
  const key = l.locked ? 'locked' : l.suggested ? 'suggested' : l.state;
  const done = l.state === 'completed';
  return (
    <>
      <span className={css.spot}>
        <button type="button" className={css.stone} data-state={l.locked ? 'locked' : l.suggested ? 'suggested' : l.state}
          data-testid={`level-node-${l.levelId}`} aria-label={t(`node.${key}`, { order: l.order, title: l.title })} onKeyDown={onKeyDown}
          onClick={() => { if (l.locked) { setPlate((k) => k + 1); onLockedSelect(l.levelId); } else onSelect(l.levelId); }}>
          {done && l.sticker && !l.suggested
            ? <span className={css.sticker}><Sticker id={l.sticker} size="fill" /></span>
            : <span className={css.numeral}>{l.order}</span>}
          {done && <span className={css.check}><Icon name="check" size={16} /></span>}
          {l.state === 'started' && !l.locked && <span className={css.dot} />}
          {l.locked && (
            <span key={plate} className={css.gate} data-nudge={plate > 0 || undefined} data-testid="lock-badge" aria-hidden="true">
              <Icon name="gate" size={18} />
            </span>
          )}
        </button>
        {l.suggested && !l.locked && (
          <span className={css.hand} aria-hidden="true">
            <svg viewBox="-24 -6 60 60" focusable="false"><ChildHand /></svg>
          </span>
        )}
        {l.locked && plate > 0 && <Callout as="span" className={css.plate} data-testid="locked-plate">{t('lockedPlate')}</Callout>}
      </span>
      <span className={css.title} aria-hidden="true">{l.title}</span>
    </>
  );
}
