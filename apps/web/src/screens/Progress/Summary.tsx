import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProgressSummary as Summary } from '@/platform/progress/report';
import { Icon, type IconName } from '@/ui/icons/Icon';
import { shortDate } from '@/ui/LevelTable';
import css from '../Progress.module.css';

/** „1 h 20 min” / „45 min”, from milliseconds (the replaced ui/ProgressSummary had its own). */
function duration(ms: number, t: (k: 'duration.hours' | 'duration.minutes', o: Record<string, number>) => string) {
  const total = Math.round(ms / 60_000);
  return total >= 60 ? t('duration.hours', { h: Math.floor(total / 60), m: total % 60 }) : t('duration.minutes', { m: total });
}

/** Semantic tint and ink pairs of the icon tiles. */
const TINT: Record<string, string> = { info: 'status-info-bg', success: 'status-success-bg', brand: 'selected-bg', retry: 'status-retry-bg' };
const INK: Record<string, string> = { info: 'status-info-text', success: 'status-success-text', brand: 'selected-text', retry: 'status-retry-text' };

/** A summary tile in the landing's icon-tile style (D-098 „Pe scurt”): a tinted icon tile, the label, the value. */
function Tile({ icon, tone, label, value, sub, testId }: { icon: IconName; tone: string; label: string; value: string; sub?: string; testId: string }) {
  return (
    <li className={css.tile} data-testid={testId} style={{ '--_tint': `var(--${TINT[tone]})`, '--_ink': `var(--${INK[tone]})` } as CSSProperties}>
      <span className={css.tileIcon} aria-hidden="true"><Icon name={icon} size={26} /></span>
      <span className={css.tileLabel}>{label}</span>
      <span className={css.tileValue}>{value}</span>
      {sub && <span className={css.tileSub}>{sub}</span>}
    </li>
  );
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
