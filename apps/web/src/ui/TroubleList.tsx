import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import css from './TroubleList.module.css';

export interface TroubleItem { levelId: string; title: string; reasons: string[]; cue: string }

/** „A dat bătăi de cap” (doc 04 §8.2): the rule-based list of doc 10 §5.4 and the rule in words. No ranking. */
export function TroubleList({ items, onOpen }: { items: TroubleItem[]; onOpen(levelId: string): void }) {
  const { t } = useTranslation('teacher');
  return (
    <section className={css.section} aria-labelledby="trouble-h" data-testid="trouble-list">
      <h2 id="trouble-h" className={css.heading}>{t('trouble.title')}</h2>
      {items.length === 0
        ? <p className={css.empty}>{t('trouble.empty')}</p>
        : (
          <ul className={css.list}>
            {items.map((i) => (
              <li key={i.levelId} className={css.row} data-testid={`trouble-${i.levelId}`}>
                <div className={css.text}>
                  <strong className={css.title}>{i.title}</strong>
                  <span className={css.reasons}>{i.reasons.join(' · ')}</span>
                  <span className={css.cue}>{i.cue}</span>
                </div>
                <Button size="sm" variant="quiet" onClick={() => onOpen(i.levelId)}>{t('trouble.open')}</Button>
              </li>
            ))}
          </ul>
        )}
      <p className={css.rule}>{t('trouble.rule')}</p>
    </section>
  );
}
