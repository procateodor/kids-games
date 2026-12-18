import { useTranslation } from 'react-i18next';
import { Icon } from '@/ui/icons/Icon';
import { LevelTrail, type TrailLevel } from './LevelTrail';
import css from './AdventureMap.module.css';

export interface MapArea { index: number; label: string; levels: TrailLevel[] }

/**
 * The adventure map (D-120): an age group's areas (the game's bands, 5–6 levels each) one after the other, each a
 * meadow with its signpost (number and name), its stars and its chest, then its trail of stones. The area holding the
 * suggested level is „you are here”; areas still ahead are closed: their stones are disabled until the child gets there
 * (D-124), except in classroom mode, where the teacher may start any level; an area's chest opens once every level in it
 * is solved.
 */
export function AdventureMap({ areas, classroom, onSelect, onLockedSelect }: {
  areas: MapArea[]; classroom: boolean; onSelect(levelId: string): void; onLockedSelect(levelId: string): void;
}) {
  const { t } = useTranslation('details');
  const here = areas.findIndex((a) => a.levels.some((l) => l.suggested));
  return (
    <ol className={css.map} aria-label={t('map.mapLabel')}>
      {areas.map((a, i) => {
        const stars = a.levels.reduce((n, l) => n + (l.stars ?? 0), 0);
        const total = a.levels.length * 3;
        const solved = a.levels.length > 0 && a.levels.every((l) => l.state === 'completed');
        const state = i === here ? 'here' : solved ? 'done' : here >= 0 && i > here ? 'ahead' : 'open';
        const heading = t('map.area', { n: a.index + 1, label: a.label });
        return (
          <li key={a.index} className={css.area} data-state={state} data-testid={`area-${a.index}`}>
            <header className={css.sign}>
              <span className={css.post} aria-hidden="true">{a.index + 1}</span>
              <h2 className={css.name}>{heading}</h2>
              {state === 'here' && <span className={css.here}>{t('map.here')}</span>}
              <span className={css.stars}><Icon name="star-solid" size={18} /><span aria-hidden="true">{stars}/{total}</span><span className="visually-hidden">{t('map.areaStars', { stars, total })}</span></span>
              <span className={css.chest} data-open={solved || undefined} role="img" aria-label={solved ? t('map.chestOpen') : t('map.chestShut')}><Icon name="chest" size={26} /></span>
            </header>
            <LevelTrail label={heading} classroom={classroom} onSelect={onSelect} onLockedSelect={onLockedSelect}
              levels={state === 'ahead' && !classroom ? a.levels.map((l) => ({ ...l, closed: true })) : a.levels} />
          </li>
        );
      })}
    </ol>
  );
}
