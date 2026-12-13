import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { AgeBand, GradeId, SubjectId } from '@/engine-kit/types';
import type { LibraryFilters } from '@/platform/catalog/types';
import type { CompetencyOption } from '@/platform/catalog/competencies';
import { hasActiveFilter } from '@/platform/catalog/catalog';
import { ChoiceGrid } from './ChoiceGrid';
import { Button } from './Button';
import { LazySheet } from './lazy';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';
import { MascotHead } from './scenery/MascotHead';
import css from './FilterBar.module.css';


export interface FilterBarProps {
  value: LibraryFilters;
  onChange(next: LibraryFilters): void;
  available: { grades: GradeId[]; subjects: SubjectId[]; competencies: CompetencyOption[] };
}

const NONE: LibraryFilters = { ages: [], grades: [], subjects: [], competency: null };

/**
 * Narrow the library (doc 04 §2) in one strip (D-102, D-105: paper): the age as a choice of three (all, 3–6 with Țup,
 * 7–10 with Martinel), „Mai multe filtre (n)” (a quiet Button, the same block as the age choices) opening a sheet with the class, the area and the
 * competence, and every chosen filter from the sheet as the solid violet chip with a remove button, as it looks
 * chosen in the sheet. OR inside a group, AND across groups; changes apply at once. The strip
 * never grows taller than one row on a board (doc 04 §2), whatever the number of classes.
 */
export function FilterBar({ value, onChange, available }: FilterBarProps) {
  const { t } = useTranslation(['library', 'common', 'shell']);
  const [sheet, setSheet] = useState(false);
  // every active filter counts on the badge, the age choice included (D-111: „3–6 ani” and „7–10 ani” are filters too)
  const more = value.ages.length + value.grades.length + value.subjects.length + (value.competency ? 1 : 0);
  const age: 'all' | AgeBand = value.ages.length === 1 ? value.ages[0]! : 'all';
  const glyph = (art: ReactNode) => <span className={css.glyph}>{art}</span>;
  const ages: SegmentOption<'all' | AgeBand>[] = [
    { value: 'all', label: t('shell:filters.all'), icon: glyph(<span className={css.pair}><MascotHead who="tup" size={26} /><MascotHead who="martinel" size={26} /></span>) },
    { value: '3-6', label: t('common:age.3-6'), icon: glyph(<MascotHead who="tup" size={32} />) },
    { value: '7-10', label: t('common:age.7-10'), icon: glyph(<MascotHead who="martinel" size={32} />) },
  ];

  return (
    <div className={css.strip}>
      <div className={css.age}>
        <SegmentedControl width="fit" fill="phone" label={t('filters.age')} value={age} options={ages} onChange={(a) => onChange({ ...value, ages: a === 'all' ? [] : [a] })} />
      </div>
      <Button variant="quiet" size="md" icon="filter" className={css.more} aria-haspopup="dialog" badge={more}
        aria-label={more ? t('shell:filters.moreCount', { count: more }) : undefined} onClick={() => setSheet(true)}>
        {t('shell:filters.more')}
      </Button>
      {/* the chosen filters are not listed here (D-112: many chips were noise); the badge says how many, Clear removes them */}
      {(more > 0 || hasActiveFilter(value)) && <ClearFilters onClear={() => onChange(NONE)} />}
      <LazySheet open={sheet} onClose={() => setSheet(false)} title={t('filters.title')} side="auto"
        footer={
          <div className={css.footer}>
            <Button fullWidth icon="check" onClick={() => setSheet(false)}>{t('shell:filters.show')}</Button>
            {more > 0 && <Button variant="quiet" fullWidth icon="close" onClick={() => onChange(NONE)}>{t('filters.clear')}</Button>}
          </div>
        }>
        <div className={css.groups}>
          <Group label={t('filters.grade')}>
            <ChoiceGrid multiple indicator={false} showLabel={false} minWidth="9.5rem" label={t('filters.grade')} value={value.grades}
              options={available.grades.map((g) => ({ value: g, label: t(`common:grade.${g}`) }))}
              onChange={(grades) => onChange({ ...value, grades })} />
          </Group>
          <Group label={t('filters.subject')}>
            <ChoiceGrid multiple indicator={false} showLabel={false} minWidth="13rem" label={t('filters.subject')} value={value.subjects}
              options={available.subjects.map((s) => ({ value: s, label: t(`common:subject.${s}`) }))}
              onChange={(subjects) => onChange({ ...value, subjects })} />
          </Group>
        </div>
      </LazySheet>
    </div>
  );
}

/** One group of the sheet (D-110): a plain heading over its options. */
function Group({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={css.group}>
      <h3 id={id} className={css.label}>{label}</h3>
      {children}
    </section>
  );
}

/**
 * „Șterge filtrele”: the quiet Button that clears the filters (the strip and the library's empty state; D-110: a real
 * button, the same block as „Mai multe filtre”).
 */
export function ClearFilters({ onClear, className }: { onClear(): void; className?: string }) {
  const { t } = useTranslation('library');
  return <Button variant="quiet" size="md" icon="close" className={className} onClick={onClear}>{t('filters.clear')}</Button>;
}
