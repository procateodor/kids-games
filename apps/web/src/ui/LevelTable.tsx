import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import { pedagogyOf } from '@/platform/catalog/pedagogy';
import type { LevelProgress } from '@/platform/progress/types';
import { getCompetency } from '@/platform/curriculum/registry';
import { useLocale } from '@/platform/i18n/useLocale';
import { Chip } from './Chip';
import { Icon } from './icons/Icon';
import css from './LevelTable.module.css';

export type LevelTableProps =
  | { variant: 'pedagogy'; rows: LevelIndexEntry[]; onRowSelect(levelId: string): void; isLocked?(levelId: string): boolean }
  | { variant: 'report'; rows: Array<{ level: LevelIndexEntry; progress: LevelProgress }>; highlighted?: string | null; onRowSelect(levelId: string): void };

/** A short date, „12 dec.”, in the interface language. */
export const shortDate = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ro-RO', { day: 'numeric', month: 'short' }).format(new Date(iso));

/**
 * The level table (doc 12 §B.10). `pedagogy` (details page): objective, new concept, difficulty, competences; a row
 * launches the level. `report` (progress page): one row per level with an attempt, counts only; a row opens the game.
 */
export function LevelTable(props: LevelTableProps) {
  return props.variant === 'pedagogy' ? <PedagogyTable {...props} /> : <ReportTable {...props} />;
}

function PedagogyTable({ rows, onRowSelect, isLocked }: Extract<LevelTableProps, { variant: 'pedagogy' }>) {
  const { t } = useTranslation('details');
  const { p } = useLocale();
  return (
    <div className={css.scroll}>
      <table className={css.table}>
        <thead>
          <tr>{(['nr', 'level', 'objective', 'newConcept', 'difficulty', 'competencies'] as const).map((k) => <th key={k} scope="col">{t(`table.${k}`)}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((l) => (
            <tr key={l.id}>
              <td className={css.num}>{l.order}</td>
              <th scope="row"><button type="button" className={css.link} onClick={() => onRowSelect(l.id)}
                aria-label={isLocked?.(l.id) ? t('node.locked', { order: l.order, title: p(l.title) }) : undefined}>
                {p(l.title)}{isLocked?.(l.id) && <> <Icon name="lock" size={16} /></>}</button></th>
              <td>{p(pedagogyOf(l.id).objective)}</td>
              <td>{p(pedagogyOf(l.id).newConcept)}</td>
              <td aria-label={t('node.difficulty', { n: l.difficulty })}><span className={css.dots}>{'●'.repeat(l.difficulty)}</span><span className={css.rest}>{'●'.repeat(5 - l.difficulty)}</span></td>
              <td><span className={css.chips}>{l.competencies.map((c) => <Chip key={c.ref} tone="brand">{getCompetency(c.ref)?.code ?? c.ref}</Chip>)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReportTable({ rows, highlighted, onRowSelect }: Extract<LevelTableProps, { variant: 'report' }>) {
  const { t, i18n } = useTranslation('teacher');
  const { p } = useLocale();
  return (
    <div className={css.scroll}>
      <table className={clsx(css.table, css.report)}>
        <thead>
          <tr>
            {(['nr', 'level', 'state'] as const).map((k) => <th key={k} scope="col">{t(`table.${k}`)}</th>)}
            {(['completions', 'attempts', 'retries', 'hints'] as const).map((k) => <th key={k} scope="col" className={css.num}>{t(`table.${k}`)}</th>)}
            <th scope="col">{t('table.last')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ level: l, progress: lp }) => (
            <tr key={l.id} id={`report-row-${l.id}`} data-testid={`report-row-${l.id}`} className={clsx(highlighted === l.id && css.highlight)}>
              <td className={css.num}>{l.order}</td>
              <th scope="row"><button type="button" className={css.link} onClick={() => onRowSelect(l.id)}>{p(l.title)}</button></th>
              <td>{lp.completions > 0 ? <Chip tone="success">{t('state.done')}</Chip> : <Chip tone="retry">{t('state.started')}</Chip>}</td>
              <td className={css.num}>{lp.completions}</td>
              <td className={css.num}>{lp.totals.attempts}</td>
              <td className={css.num}>{lp.totals.retries}</td>
              <td className={css.num}>{lp.totals.hintsShown}</td>
              <td>{shortDate(lp.lastPlayedAt, i18n.language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
