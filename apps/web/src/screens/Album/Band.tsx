import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import { useLocale } from '@/platform/i18n/useLocale';
import { useInView } from '@/ui/scenery/motion';
import { Button } from '@/ui/Button';
import glass from '@/ui/scenery/glass.module.css';
import { Peg } from './Peg';
import css from '../Album.module.css';

export interface BandSlot { level: LevelIndexEntry; earned: boolean; fresh?: boolean; dropIndex: number | null }

/** The line between two pins: pulled down at each pin by the sticker's weight, slack in between (as on the landing). */
const SLACK = 'M0 1 Q0.36 1 0.5 4.2 Q0.64 1 1 1';
const PER_PAGE = 3;

/**
 * One game's page of the album (D-102): a classroom washing line across a violet band, the game's friend at its head.
 * Phones show three places at a time and swipe (the dots follow); tablets five per line, boards eight. One plate under
 * the line names the chosen place and plays it. The earned stickers sway together, only while the band is on screen.
 */
export function Band({ gameId, title, head, slots, open, reduced, onToggle, onPlay }: {
  gameId: string; title: string; head: ReactNode; slots: BandSlot[]; open: string | null; reduced: boolean;
  onToggle(levelId: string | null): void; onPlay(levelId: string): void;
}) {
  const { t } = useTranslation('album');
  const { p } = useLocale();
  const [ref, live] = useInView<HTMLElement>({ live: true, margin: '0px' });
  const scroller = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const frame = useRef(0);
  const pages = Math.ceil(slots.length / PER_PAGE);
  const plateId = `plate-host-${gameId}`;
  const chosen = slots.find((s) => s.level.id === open);
  const earnedCount = slots.filter((s) => s.earned).length;
  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = scroller.current;
      if (el && el.scrollWidth > el.clientWidth) setPage(Math.round((el.scrollLeft / (el.scrollWidth - el.clientWidth)) * (pages - 1)));
    });
  };
  // Escape closes this band's plate (only while one of its places is chosen), unless it was meant for an overlay on top
  // (the settings sheet, a dialog): that Escape closes the overlay only.
  const hasChosen = !!chosen;
  useEffect(() => {
    if (!hasChosen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      onToggle(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasChosen, onToggle]);

  return (
    <section ref={ref} className={css.band} data-live={live || undefined} data-on-scene="" aria-labelledby={`album-${gameId}`}
      data-testid={`album-${gameId}`} style={{ '--_line': 'var(--wood-400)' } as CSSProperties}>
      <h2 id={`album-${gameId}`}>
        <span className={css.head} aria-hidden="true">{head}</span>
        {title}
        <span className={css.count} aria-hidden="true">{earnedCount}/{slots.length}</span>
        <span className="visually-hidden">, {t('count', { done: earnedCount, total: slots.length })}</span>
      </h2>
      <div ref={scroller} className={css.scroller} onScroll={onScroll}>
        <ol className={css.line}>
          {slots.map(({ level: l, earned, fresh, dropIndex }) => (
            <li key={l.id}>
              <svg className={css.string} viewBox="0 0 1 5" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d={SLACK} fill="none" stroke="var(--_line)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              </svg>
              <Peg levelId={l.id} order={l.order} title={p(l.title)} sticker={l.sticker} earned={earned} fresh={!!fresh} dropIndex={dropIndex}
                open={open === l.id} reduced={reduced} plateId={plateId} onToggle={(id) => onToggle(open === id ? null : id)} />
            </li>
          ))}
        </ol>
      </div>
      <span className={css.dots} aria-hidden="true">
        {Array.from({ length: pages }, (_, i) => <span key={i} data-on={i === page || undefined} />)}
      </span>
      <div id={plateId} className={css.plateHost} aria-live="polite">
        {chosen && (
          <div key={chosen.level.id} className={`${glass.glass} ${glass.plate} ${css.plate}`} data-testid={`plate-${chosen.level.id}`}>
            <p>{chosen.earned ? t('plate', { order: chosen.level.order, title: p(chosen.level.title) }) : t('plateFree', { order: chosen.level.order })}</p>
            <Button size="md" variant={chosen.earned ? 'quiet' : 'sun'} icon={chosen.earned ? 'restart' : 'play'}
              onClick={() => onPlay(chosen.level.id)}>{chosen.earned ? t('again') : t('play')}</Button>
          </div>
        )}
      </div>
    </section>
  );
}
