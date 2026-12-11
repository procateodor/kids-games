import { Trans, useTranslation } from 'react-i18next';
import type { CompetencyCoverage as Coverage } from '@/platform/progress/report';
import { getCompetency, sources } from '@/platform/curriculum/registry';
import { Chip } from './Chip';
import { ProgressBar } from './Progress';
import { Disclosure } from './Disclosure';
import css from './CompetencyCoverage.module.css';

/**
 * „Competențe exersate” (doc 04 §8.2): one row per competence with the official wording from the registry (never
 * edited here), its source and grade, the alignment badge and „4 din 8 niveluri terminate”. Competences with no
 * completed level are folded under „Încă neexersate”.
 */
export function CompetencyCoverage({ items }: { items: Coverage[] }) {
  const { t } = useTranslation(['teacher', 'common']);
  const practised = items.filter((c) => c.levelsCompleted > 0);
  const rest = items.filter((c) => c.levelsCompleted === 0);
  return (
    <section className={css.section} aria-labelledby="coverage-h">
      <h2 id="coverage-h" className={css.heading}>{t('coverage.title')}</h2>
      <p className={css.note}>{t('coverage.note')}</p>
      {practised.length > 0 && <ul className={css.list}>{practised.map((c) => <Row key={c.ref} c={c} />)}</ul>}
      {rest.length > 0 && (
        <Disclosure summary={t('coverage.unpractised', { n: rest.length })}>
          <ul className={css.list}>{rest.map((c) => <Row key={c.ref} c={c} />)}</ul>
        </Disclosure>
      )}
    </section>
  );
}

function Row({ c }: { c: Coverage }) {
  const { t } = useTranslation(['teacher', 'common']);
  const reg = getCompetency(c.ref);
  const source = sources.find((s) => s.id === reg?.source)?.title ?? '';
  const grades = (reg?.grades ?? []).map((g) => t(`common:grade.${g}` as 'common:grade.clasa-1')).join(', ');
  const value = t('coverage.value', { done: c.levelsCompleted, levels: t('common:count.level', { count: c.levelsAvailable }) });
  return (
    <li className={css.row} data-testid={`coverage-${c.ref}`}>
      <div className={css.head}>
        <Chip tone="brand">{reg?.code ?? c.ref}</Chip>
        <Chip tone={c.alignment === 'direct' ? 'success' : 'warning'}>{t(`common:alignment.${c.alignment}`)}</Chip>
      </div>
      {reg?.text ? <q lang="ro" className={css.text}>{reg.text}</q> : <p className={css.pending}>{t('common:curriculum.textPending')}</p>}
      <p className={css.meta}><Trans t={t} i18nKey="coverage.grade" values={{ source, grades }} components={{ src: <span lang="ro" /> }} /></p>
      <div className={css.bar}>
        <ProgressBar value={c.levelsCompleted} max={c.levelsAvailable} label={value} segments />
        <span className={css.value}>{value}</span>
      </div>
    </li>
  );
}
