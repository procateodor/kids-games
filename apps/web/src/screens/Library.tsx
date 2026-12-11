import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { availableGrades, availableSubjects, filterGames, getGame, getLevel, hasActiveFilter, levelIndex, levelsOf, matchingLevels } from '@/platform/catalog/catalog';
import { competencyOptions } from '@/platform/catalog/competencies';
import { quickLaunchTarget } from '@/platform/catalog/quickLaunch';
import { useProgress } from '@/platform/progress/progressStore';
import { completedCount, suggestedNext } from '@/platform/progress/report';
import { useIsPlayable } from '@/platform/entitlements/access';
import { prepareLaunch } from '@/platform/launch';
import { FilterBar } from '@/ui/FilterBar';
import { ContinueCard, GameCard } from '@/ui/GameCard';
import { EmptyState } from '@/ui/EmptyState';
import { ClassroomPrompt } from '@/ui/ClassroomPrompt';
import { Button } from '@/ui/Button';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { useLibraryFilters } from './Library/useLibraryFilters';
import css from './Library.module.css';

/** Find and launch: everything needed to start a game is here, without scrolling on a board (doc 04 §2). */
export function Library() {
  const { t } = useTranslation(['library', 'common']);
  const navigate = useNavigate();
  const [filters, setFilters] = useLibraryFilters();
  const progress = useProgress();
  const playable = useIsPlayable();
  const shown = filterGames(filters);
  const active = hasActiveFilter(filters);
  const available = useMemo(() => ({ grades: availableGrades(), subjects: availableSubjects(), competencies: competencyOptions(levelIndex) }), []);
  const launch = (gameId: string, levelId: string) => { prepareLaunch(); navigate(`/joaca/${gameId}/${levelId}`); };

  const levelCount = active ? shown.reduce((n, g) => n + matchingLevels(g.id, filters).length, 0) : levelIndex.length;
  const last = progress.history[0];
  const lastGame = last ? getGame(last.gameId) : undefined;
  const continueTarget = lastGame && completedCount(progress, lastGame.id) < levelsOf(lastGame.id).length
    ? getLevel(suggestedNext(progress, levelIndex, lastGame.id, { isPlayable: playable })) : undefined;

  return (
    <div className={css.page}>
      <ClassroomPrompt />
      <div className={css.titleRow}>
        <h1 className={css.title}>{t('title')}</h1>
        <p className={css.count} aria-live="polite">
          {t('count', { games: t('common:count.game', { count: shown.length }), levels: t('common:count.level', { count: levelCount }) })}
        </p>
      </div>
      {lastGame && continueTarget && <ContinueCard game={lastGame} target={continueTarget} onLaunch={(id) => launch(lastGame.id, id)} />}
      <div className={css.layout}>
        <aside className={css.filters}><FilterBar value={filters} onChange={setFilters} available={available} /></aside>
        {shown.length === 0 ? (
          <EmptyState art={<CharacterRenderer character="martinel" size={160} />} text={t('empty')}
            action={<Button onClick={() => setFilters({ ages: [], grades: [], subjects: [], competency: null })}>{t('filters.clear')}</Button>} />
        ) : (
          <div className={css.grid}>
            {shown.map((g) => {
              const target = getLevel(quickLaunchTarget(progress, levelIndex, g.id, filters, playable))!;
              return (
                <GameCard key={g.id} game={g} target={target} onLaunch={(id) => launch(g.id, id)}
                  progress={active ? { matching: matchingLevels(g.id, filters).length } : { completed: completedCount(progress, g.id), total: levelsOf(g.id).length }} />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
