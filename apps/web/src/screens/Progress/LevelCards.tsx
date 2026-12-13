import { useTranslation } from 'react-i18next';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import type { LevelProgress } from '@/platform/progress/types';
import { useLocale } from '@/platform/i18n/useLocale';
import { Chip } from '@/ui/Chip';
import { shortDate } from '@/ui/LevelTable';
import css from '../Progress.module.css';

/**
 * The report table on a phone (D-102, app plan §2 Progress): one small card per level played, with the same counts as
 * the table's columns (the table needs more width than a phone has). A card opens the game, as a table row does.
 */
export function LevelCards({ rows, onOpen }: { rows: Array<{ level: LevelIndexEntry; progress: LevelProgress }>; onOpen(levelId: string): void }) {
  const { t, i18n } = useTranslation('teacher');
  const { p } = useLocale();
  return (
    <ul className={css.cards}>
      {rows.map(({ level: l, progress: lp }) => (
        <li key={l.id} className={css.levelCard} data-testid={`report-card-${l.id}`}>
          <div className={css.cardHead}>
            <button type="button" className={css.cardLink} onClick={() => onOpen(l.id)}>{l.order}. {p(l.title)}</button>
            {lp.completions > 0 ? <Chip tone="success">{t('state.done')}</Chip> : <Chip tone="retry">{t('state.started')}</Chip>}
          </div>
          <dl className={css.counts}>
            {([['completions', lp.completions], ['attempts', lp.totals.attempts], ['retries', lp.totals.retries], ['hints', lp.totals.hintsShown]] as const).map(([k, n]) => (
              <div key={k}><dt>{t(`table.${k}`)}</dt><dd>{n}</dd></div>
            ))}
            <div><dt>{t('table.last')}</dt><dd>{shortDate(lp.lastPlayedAt, i18n.language)}</dd></div>
          </dl>
        </li>
      ))}
    </ul>
  );
}
