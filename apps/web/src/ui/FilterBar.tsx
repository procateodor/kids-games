import { lazy, Suspense, useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { AgeBand, GradeId, SubjectId } from '@/engine-kit/types';
import type { LibraryFilters } from '@/platform/catalog/types';
import type { CompetencyOption } from '@/platform/catalog/competencies';
import { hasActiveFilter } from '@/platform/catalog/catalog';
import { FilterChip, Chip } from './Chip';
import { Button } from './Button';
import { LazySheet } from './lazy';
import { MascotHead } from './scenery/MascotHead';
import css from './FilterBar.module.css';

const CompetencyPicker = lazy(() => import('./CompetencyPicker'));

export interface FilterBarProps {
  value: LibraryFilters;
  onChange(next: LibraryFilters): void;
  available: { grades: GradeId[]; subjects: SubjectId[]; competencies: CompetencyOption[] };
}

const toggle = <T,>(list: T[], v: T, on: boolean) => (on ? [...list, v] : list.filter((x) => x !== v));
const NONE: LibraryFilters = { ages: [], grades: [], subjects: [], competency: null };

/**
 * Narrow the library (doc 04 §2) in one strip (D-102): the age as a choice of three (all, 3–6 with Țup, 7–10 with
 * Martinel), „Mai multe filtre (n)” opening a sheet with the class, the area and the competence, and every chosen
 * filter from the sheet as a removable chip. OR inside a group, AND across groups; changes apply at once. The strip
 * never grows taller than one row on a board (doc 04 §2), whatever the number of classes.
 */
export function FilterBar({ value, onChange, available }: FilterBarProps) {
  const { t } = useTranslation(['library', 'common', 'shell']);
  const [sheet, setSheet] = useState(false);
  const [picker, setPicker] = useState(false);
  const ageId = useId();
  const more = value.grades.length + value.subjects.length + (value.competency ? 1 : 0);
  const age: 'all' | AgeBand = value.ages.length === 1 ? value.ages[0]! : 'all';
  const chosen = available.competencies.find((c) => c.ref === value.competency);
  const ages: Array<['all' | AgeBand, string, ReactNode]> = [
    ['all', t('shell:filters.all'), <span key="h" className={css.pair}><MascotHead who="tup" size={26} /><MascotHead who="martinel" size={26} /></span>],
    ['3-6', t('common:age.3-6'), <MascotHead key="h" who="tup" size={32} />],
    ['7-10', t('common:age.7-10'), <MascotHead key="h" who="martinel" size={32} />],
  ];

  return (
    <div className={css.strip}>
      <div role="group" aria-labelledby={ageId} className={css.age}>
        <span id={ageId} className="visually-hidden">{t('filters.age')}</span>
        {ages.map(([a, label, glyph]) => (
          <button key={a} type="button" className={css.ageOption} aria-pressed={age === a}
            onClick={() => onChange({ ...value, ages: a === 'all' ? [] : [a] })}>
            <span className={css.glyph} aria-hidden="true">{glyph}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>
      <Button variant="quiet" icon="filter" className={css.more} aria-haspopup="dialog" onClick={() => setSheet(true)}>
        {more ? t('shell:filters.moreCount', { count: more }) : t('shell:filters.more')}
      </Button>
      {(more > 0 || hasActiveFilter(value)) && (
        <ul className={css.active} aria-label={t('shell:filters.active')}>
          {value.grades.map((g) => (
            <li key={g}><Chip tone="brand" onRemove={() => onChange({ ...value, grades: toggle(value.grades, g, false) })}
              removeLabel={t('filters.remove', { label: t(`common:grade.${g}`) })}>{t(`common:grade.${g}`)}</Chip></li>
          ))}
          {value.subjects.map((s) => (
            <li key={s}><Chip tone="brand" onRemove={() => onChange({ ...value, subjects: toggle(value.subjects, s, false) })}
              removeLabel={t('filters.remove', { label: t(`common:subject.${s}`) })}>{t(`common:subject.${s}`)}</Chip></li>
          ))}
          {chosen && (
            <li><Chip tone="brand" onRemove={() => onChange({ ...value, competency: null })} removeLabel={t('filters.remove', { label: chosen.code })}>{chosen.code}</Chip></li>
          )}
          <li><Button variant="quiet" size="sm" className={css.clear} onClick={() => onChange(NONE)}>{t('filters.clear')}</Button></li>
        </ul>
      )}
      <LazySheet open={sheet} onClose={() => setSheet(false)} title={t('filters.title')} side="auto"
        footer={<Button fullWidth onClick={() => setSheet(false)}>{t('shell:filters.show')}</Button>}>
        <div className={css.groups}>
          <Group label={t('filters.grade')}>
            {available.grades.map((g) => (
              <FilterChip key={g} selected={value.grades.includes(g)} onToggle={(on) => onChange({ ...value, grades: toggle(value.grades, g, on) })}>{t(`common:grade.${g}`)}</FilterChip>
            ))}
          </Group>
          <Group label={t('filters.subject')}>
            {available.subjects.map((s) => (
              <FilterChip key={s} selected={value.subjects.includes(s)} onToggle={(on) => onChange({ ...value, subjects: toggle(value.subjects, s, on) })}>{t(`common:subject.${s}`)}</FilterChip>
            ))}
          </Group>
          <Group label={t('filters.competency')}>
            {chosen ? (
              <Chip tone="brand" onRemove={() => onChange({ ...value, competency: null })} removeLabel={t('filters.remove', { label: chosen.code })}>{chosen.code}</Chip>
            ) : (
              <Button variant="quiet" icon="search" onClick={() => setPicker(true)}>{t('filters.chooseCompetency')}</Button>
            )}
          </Group>
          {more > 0 && <Button variant="quiet" size="sm" className={css.clearAll} onClick={() => onChange({ ...value, grades: [], subjects: [], competency: null })}>{t('filters.clear')}</Button>}
        </div>
      </LazySheet>
      {picker && (
        <Suspense fallback={null}>
          <CompetencyPicker options={available.competencies} onClose={() => setPicker(false)}
            onSelect={(ref) => { onChange({ ...value, competency: ref }); setPicker(false); }} />
        </Suspense>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className={css.group}>
      <span id={id} className={css.label}>{label}</span>
      <div className={css.chips}>{children}</div>
    </div>
  );
}
