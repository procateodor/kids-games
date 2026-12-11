import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import type { ProgressSummary as Summary } from '@/platform/progress/report';
import { EASE } from '@/design/motion-tokens';
import { shortDate } from './LevelTable';
import css from './ProgressSummary.module.css';

/** „1 h 20 min” / „45 min”, from milliseconds. */
export function formatDuration(ms: number, t: (k: 'duration.hours' | 'duration.minutes', o: Record<string, number>) => string): string {
  const total = Math.round(ms / 60_000);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? t('duration.hours', { h, m }) : t('duration.minutes', { m });
}

export function StatTile({ value, label, sub, testId }: { value: string; label: string; sub?: string; testId?: string }) {
  return (
    <div className={css.tile} data-testid={testId}>
      <span className={css.label}>{label}</span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={value} className={css.value} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1, transition: { duration: 0.16, ease: EASE.out } }}
          exit={{ y: -10, opacity: 0, transition: { duration: 0.12, ease: EASE.in } }}>{value}</motion.span>
      </AnimatePresence>
      {sub && <span className={css.sub}>{sub}</span>}
    </div>
  );
}

/** The four tiles of the report (doc 04 §8.2): counts and sums, never a score. */
export function ProgressSummary({ summary }: { summary: Summary }) {
  const { t, i18n } = useTranslation(['teacher', 'common']);
  return (
    <section className={css.tiles} aria-label={t('summary.label')}>
      <StatTile testId="tile-games" label={t('summary.games')} value={String(summary.gamesPlayed)} />
      <StatTile testId="tile-levels" label={t('summary.levels')} value={t('summary.levelsValue', { done: summary.levelsCompleted, total: summary.levelsTotal })}
        sub={t('common:count.sticker', { count: summary.levelsCompleted })} />
      <StatTile testId="tile-time" label={t('summary.time')} value={formatDuration(summary.durationMs, (k, o) => t(k, o))} />
      <StatTile testId="tile-last" label={t('summary.last')} value={summary.lastActivity ? shortDate(summary.lastActivity, i18n.language) : t('summary.none')} />
    </section>
  );
}
