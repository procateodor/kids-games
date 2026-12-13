import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import { pedagogyOf } from '@/platform/catalog/pedagogy';
import type { LevelProgress } from '@/platform/progress/types';
import { getCompetency } from '@/platform/curriculum/registry';
import { useLocale } from '@/platform/i18n/useLocale';
import { Tag } from './Tag';
import { DataTable, type DataTableColumn } from './DataTable';
import { Icon } from './icons/Icon';
import css from './LevelTable.module.css';

export type LevelTableProps =
  | { variant: 'pedagogy'; rows: LevelIndexEntry[]; onRowSelect(levelId: string): void; isLocked?(levelId: string): boolean }
  | { variant: 'report'; rows: Array<{ level: LevelIndexEntry; progress: LevelProgress }>; highlighted?: string | null; onRowSelect(levelId: string): void };

/** A short date, „12 dec.”, in the interface language. */
export const shortDate = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ro-RO', { day: 'numeric', month: 'short' }).format(new Date(iso));

/**
 * The level table (doc 12 §B.10), drawn by ui/DataTable (one table look, D-105). `pedagogy` (details page): objective,
 * new concept, difficulty, competences; a row launches the level. `report` (progress page): one row per level with an
 * attempt, counts only; a row opens the game.
 */
export function LevelTable(props: LevelTableProps) {
  return props.variant === 'pedagogy' ? <PedagogyTable {...props} /> : <ReportTable {...props} />;
}

function PedagogyTable({ rows, onRowSelect, isLocked }: Extract<LevelTableProps, { variant: 'pedagogy' }>) {
  const { t } = useTranslation('details');
  const { p } = useLocale();
  const columns: DataTableColumn<LevelIndexEntry>[] = [
    { id: 'nr', header: t('table.nr'), numeric: true, cell: (l) => l.order },
    { id: 'level', header: t('table.level'), rowHeader: true, cell: (l) => (
      <button type="button" className={css.link} onClick={() => onRowSelect(l.id)}
        aria-label={isLocked?.(l.id) ? t('node.locked', { order: l.order, title: p(l.title) }) : undefined}>
        {p(l.title)}{isLocked?.(l.id) && <> <Icon name="lock" size={16} /></>}</button>
    ) },
    { id: 'objective', header: t('table.objective'), cell: (l) => p(pedagogyOf(l.id).objective) },
    { id: 'newConcept', header: t('table.newConcept'), cell: (l) => p(pedagogyOf(l.id).newConcept) },
    { id: 'difficulty', header: t('table.difficulty'), cell: (l) => (
      <span role="img" aria-label={t('node.difficulty', { n: l.difficulty })}>
        <span className={css.dots}>{'●'.repeat(l.difficulty)}</span><span className={css.rest}>{'●'.repeat(5 - l.difficulty)}</span>
      </span>
    ) },
    { id: 'competencies', header: t('table.competencies'), cell: (l) => (
      <span className={css.chips}>{l.competencies.map((c) => <Tag key={c.ref} tone="brand">{getCompetency(c.ref)?.code ?? c.ref}</Tag>)}</span>
    ) },
  ];
  return <DataTable label={t('table.label')} className={css.levels} verticalAlign="top" columns={columns} rows={rows} rowKey={(l) => l.id} />;
}

type ReportRow = Extract<LevelTableProps, { variant: 'report' }>['rows'][number];

function ReportTable({ rows, highlighted, onRowSelect }: Extract<LevelTableProps, { variant: 'report' }>) {
  const { t, i18n } = useTranslation('teacher');
  const { p } = useLocale();
  const columns: DataTableColumn<ReportRow>[] = [
    { id: 'nr', header: t('table.nr'), numeric: true, cell: ({ level: l }) => l.order },
    { id: 'level', header: t('table.level'), rowHeader: true, cell: ({ level: l }) => (
      <button type="button" className={css.link} onClick={() => onRowSelect(l.id)}>{p(l.title)}</button>
    ) },
    { id: 'state', header: t('table.state'), cell: ({ progress: lp }) => (
      lp.completions > 0 ? <Tag tone="success">{t('state.done')}</Tag> : <Tag tone="retry">{t('state.started')}</Tag>
    ) },
    { id: 'completions', header: t('table.completions'), numeric: true, cell: ({ progress: lp }) => lp.completions },
    { id: 'attempts', header: t('table.attempts'), numeric: true, cell: ({ progress: lp }) => lp.totals.attempts },
    { id: 'retries', header: t('table.retries'), numeric: true, cell: ({ progress: lp }) => lp.totals.retries },
    { id: 'hints', header: t('table.hints'), numeric: true, cell: ({ progress: lp }) => lp.totals.hintsShown },
    { id: 'last', header: t('table.last'), cell: ({ progress: lp }) => shortDate(lp.lastPlayedAt, i18n.language) },
  ];
  return (
    <DataTable label={t('table.label')} className={clsx(css.levels, css.report)} columns={columns} rows={rows} rowKey={({ level: l }) => l.id}
      rowProps={({ level: l }) => ({ id: `report-row-${l.id}`, 'data-testid': `report-row-${l.id}`, 'data-highlight': highlighted === l.id ? 'true' : undefined })} />
  );
}
