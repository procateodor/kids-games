import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AgeBand, GradeId, SubjectId } from '@/engine-kit/types';
import type { LibraryFilters } from '@/platform/catalog/types';
import type { CompetencyOption } from '@/platform/catalog/competencies';
import { hasActiveFilter } from '@/platform/catalog/catalog';
import { FilterChip, Chip } from './Chip';
import { Button } from './Button';
import { LazySheet } from './lazy';
import css from './FilterBar.module.css';

const CompetencyPicker = lazy(() => import('./CompetencyPicker'));

export interface FilterBarProps {
  value: LibraryFilters;
  onChange(next: LibraryFilters): void;
  available: { grades: GradeId[]; subjects: SubjectId[]; competencies: CompetencyOption[] };
}

const toggle = <T,>(list: T[], v: T, on: boolean) => (on ? [...list, v] : list.filter((x) => x !== v));

/** Narrow the library: OR inside a group, AND across groups; chips toggle instantly (doc 04 §2). */
export function FilterBar(props: FilterBarProps) {
  const { t } = useTranslation(['library', 'common']);
  const [sheet, setSheet] = useState(false);
  const active = [props.value.ages.length, props.value.grades.length, props.value.subjects.length, props.value.competency ? 1 : 0].reduce((a, b) => a + b, 0);
  return (
    <>
      <div className={css.inline}><Groups {...props} /></div>
      <div className={css.compact}>
        <Button variant="quiet" icon="filter" onClick={() => setSheet(true)}>{t('filters.title')}{active ? ` (${active})` : ''}</Button>
        <LazySheet open={sheet} onClose={() => setSheet(false)} title={t('filters.title')} side="bottom"><Groups {...props} /></LazySheet>
      </div>
    </>
  );
}

function Groups({ value, onChange, available }: FilterBarProps) {
  const { t } = useTranslation(['library', 'common']);
  const [picker, setPicker] = useState(false);
  const chosen = available.competencies.find((c) => c.ref === value.competency);
  return (
    <div className={css.groups}>
      <Group id="f-age" label={t('filters.age')}>
        {(['3-6', '7-10'] as AgeBand[]).map((a) => (
          <FilterChip key={a} selected={value.ages.includes(a)} onToggle={(on) => onChange({ ...value, ages: toggle(value.ages, a, on) })}>{t(`common:age.${a}`)}</FilterChip>
        ))}
      </Group>
      <Group id="f-grade" label={t('filters.grade')}>
        {available.grades.map((g) => (
          <FilterChip key={g} selected={value.grades.includes(g)} onToggle={(on) => onChange({ ...value, grades: toggle(value.grades, g, on) })}>{t(`common:grade.${g}`)}</FilterChip>
        ))}
      </Group>
      <Group id="f-subject" label={t('filters.subject')}>
        {available.subjects.map((s) => (
          <FilterChip key={s} selected={value.subjects.includes(s)} onToggle={(on) => onChange({ ...value, subjects: toggle(value.subjects, s, on) })}>{t(`common:subject.${s}`)}</FilterChip>
        ))}
      </Group>
      <Group id="f-competency" label={t('filters.competency')}>
        {chosen ? (
          <Chip tone="brand" onRemove={() => onChange({ ...value, competency: null })} removeLabel={t('filters.remove', { label: chosen.code })}>{chosen.code}</Chip>
        ) : (
          <Button variant="quiet" size="sm" icon="search" onClick={() => setPicker(true)}>{t('filters.chooseCompetency')}</Button>
        )}
      </Group>
      {hasActiveFilter(value) && (
        <Button variant="quiet" size="sm" onClick={() => onChange({ ages: [], grades: [], subjects: [], competency: null })}>{t('filters.clear')}</Button>
      )}
      {picker && (
        <Suspense fallback={null}>
          <CompetencyPicker options={available.competencies} onClose={() => setPicker(false)}
            onSelect={(ref) => { onChange({ ...value, competency: ref }); setPicker(false); }} />
        </Suspense>
      )}
    </div>
  );
}

function Group({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-labelledby={id} className={css.group}>
      <span id={id} className={css.label}>{label}</span>
      <div className={css.chips}>{children}</div>
    </div>
  );
}
