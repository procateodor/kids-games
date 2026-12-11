import { useTranslation } from 'react-i18next';
import type { CompetencyOption } from '@/platform/catalog/competencies';
import { rangeText } from '@/platform/catalog/competencies';
import { Chip } from './Chip';
import css from './CompetencyList.module.css';

/** Which official competences a band practises, with honest alignment labels (doc 12 §B.8). */
export function CompetencyList({ items }: { items: CompetencyOption[] }) {
  const { t } = useTranslation(['details', 'common']);
  return (
    <section className={css.section} aria-labelledby="competencies-h">
      <h2 id="competencies-h" className={css.heading}>{t('competencies')}</h2>
      <ul className={css.list}>
        {items.map((c) => (
          <li key={c.ref} className={css.row}>
            <div className={css.head}>
              <Chip tone="brand">{c.code}</Chip>
              <Chip tone={c.alignment === 'direct' ? 'success' : 'warning'}>{t(`common:alignment.${c.alignment}`)}</Chip>
            </div>
            {c.text ? <q lang="ro" className={css.text}>{c.text}</q> : <p className={css.pending}>{t('common:curriculum.textPending')}</p>}
            <p className={css.meta} lang="ro">{c.sourceTitle}</p>
            <p className={css.meta}>{t('levelsRange', { range: rangeText(c.levels) })}</p>
          </li>
        ))}
      </ul>
      <p className={css.note}>{t('common:curriculum.quoted')} {t('common:curriculum.disclaimer')}</p>
    </section>
  );
}
