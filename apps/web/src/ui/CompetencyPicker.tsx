import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CompetencyOption } from '@/platform/catalog/competencies';
import { Modal } from './overlays/Modal';
import { TextField } from './forms/TextField';
import { Chip } from './Chip';
import { CompetencyText } from './CompetencyText';
import css from './CompetencyPicker.module.css';

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Rows grouped under their source document; the official wording verbatim (doc 04 §2). */
export default function CompetencyPicker({ options, onSelect, onClose }: { options: CompetencyOption[]; onSelect(ref: string): void; onClose(): void }) {
  const { t } = useTranslation(['library', 'common']);
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const n = norm(q.trim());
    const hit = options.filter((o) => !n || norm(`${o.code} ${o.ref} ${o.text ?? ''} ${o.gloss ?? ''}`).includes(n));
    const by = new Map<string, CompetencyOption[]>();
    hit.forEach((o) => by.set(o.sourceTitle, [...(by.get(o.sourceTitle) ?? []), o]));
    return [...by.entries()];
  }, [options, q]);
  return (
    <Modal open onClose={onClose} size="wide" title={t('filters.pickerTitle')}
      footer={<p className={css.note}>{t('common:curriculum.disclaimer')}</p>}>
      <TextField type="search" label={t('filters.search')} value={q} onChange={setQ} />
      {groups.map(([source, items]) => (
        <section key={source} className={css.group}>
          <h3 className={css.source} lang="ro">{source}</h3>
          <ul className={css.list}>
            {items.map((o) => (
              <li key={o.ref}>
                <button type="button" className={css.row} onClick={() => onSelect(o.ref)}>
                  <span className={css.head}>
                    <Chip tone="brand">{o.code}</Chip>
                    {o.alignment === 'proposed' && <Chip tone="warning">{t('common:alignment.proposed')}</Chip>}
                    <span className={css.count}>{t('common:count.level', { count: o.levelCount })}</span>
                  </span>
                  {o.text && <CompetencyText text={o.text} gloss={o.gloss ?? o.text} />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Modal>
  );
}
