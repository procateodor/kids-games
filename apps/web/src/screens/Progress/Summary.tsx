import { useTranslation } from 'react-i18next';
import type { ProgressSummary as Summary } from '@/platform/progress/report';
import type { IconName } from '@/ui/icons/Icon';
import { IconTile, type IconTileTone } from '@/ui/IconTile';
import { shortDate } from '@/ui/LevelTable';
import css from '../Progress.module.css';

/** „1 h 20 min” / „45 min”, from milliseconds (the replaced ui/ProgressSummary had its own). */
function duration(ms: number, t: (k: 'duration.hours' | 'duration.minutes', o: Record<string, number>) => string) {
  const total = Math.round(ms / 60_000);
  return total >= 60 ? t('duration.hours', { h: Math.floor(total / 60), m: total % 60 }) : t('duration.minutes', { m: total });
}

/** A summary tile in the landing's icon-tile style (D-098 „Pe scurt”): a tinted icon tile, the label, the value. */
function Tile({ testId, ...props }: { icon: IconName; tone: IconTileTone; label: string; value: string; sub?: string; testId: string }) {
  return <IconTile as="li" data-testid={testId} {...props} />;
}

/** The four tiles of the report (doc 04 §8.2): counts and sums, never a score. */
export function SummaryTiles({ summary }: { summary: Summary }) {
  const { t, i18n } = useTranslation(['teacher', 'common']);
  return (
    <ul className={css.tiles} aria-label={t('summary.label')}>
      <Tile testId="tile-games" icon="levels" tone="info" label={t('summary.games')} value={String(summary.gamesPlayed)} />
      <Tile testId="tile-levels" icon="sticker" tone="success" label={t('summary.levels')}
        value={t('summary.levelsValue', { done: summary.levelsCompleted, total: summary.levelsTotal })}
        sub={t('common:count.sticker', { count: summary.levelsCompleted })} />
      <Tile testId="tile-time" icon="update" tone="brand" label={t('summary.time')} value={duration(summary.durationMs, (k, o) => t(k, o))} />
      <Tile testId="tile-last" icon="check" tone="retry" label={t('summary.last')}
        value={summary.lastActivity ? shortDate(summary.lastActivity, i18n.language) : t('summary.none')} />
    </ul>
  );
}
