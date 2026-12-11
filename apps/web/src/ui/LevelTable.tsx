import { useTranslation } from 'react-i18next';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import { getCompetency } from '@/platform/curriculum/registry';
import { useLocale } from '@/platform/i18n/useLocale';
import { Chip } from './Chip';
import css from './LevelTable.module.css';

/** Pedagogy variant (details page): a row tap launches the level (doc 04 §3). The report variant comes in Phase 10. */
export function LevelTable({ rows, onRowSelect }: { rows: LevelIndexEntry[]; onRowSelect(levelId: string): void }) {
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
              <th scope="row"><button type="button" className={css.link} onClick={() => onRowSelect(l.id)}>{p(l.title)}</button></th>
              <td>{p(l.pedagogy.objective)}</td>
              <td>{p(l.pedagogy.newConcept)}</td>
              <td aria-label={t('node.difficulty', { n: l.difficulty })}><span className={css.dots}>{'●'.repeat(l.difficulty)}</span><span className={css.rest}>{'●'.repeat(5 - l.difficulty)}</span></td>
              <td><span className={css.chips}>{l.competencies.map((c) => <Chip key={c.ref} tone="brand">{getCompetency(c.ref)?.code ?? c.ref}</Chip>)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
