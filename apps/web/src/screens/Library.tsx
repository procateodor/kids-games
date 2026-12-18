import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { availableGrades, availableSubjects, filterGames, getGame, getLevel, hasActiveFilter, levelIndex, levelsOf, matchingLevels, type GameDefinition } from '@/platform/catalog/catalog';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import { competencyOptions } from '@/platform/catalog/competencies';
import { quickLaunchTarget } from '@/platform/catalog/quickLaunch';
import { useProgress } from '@/platform/progress/progressStore';
import { completedCount, suggestedNext } from '@/platform/progress/report';
import { useIsPlayable } from '@/platform/entitlements/access';
import { useLocale } from '@/platform/i18n/useLocale';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { prepareLaunch } from '@/platform/launch';
import { Page } from '@/ui/page/Page';
import { ClearFilters, FilterBar } from '@/ui/FilterBar';
import { EmptyState } from '@/ui/EmptyState';
import { ClassroomPrompt } from '@/ui/ClassroomPrompt';
import { PlayDiscButton } from '@/ui/PlayDisc';
import { hasMascotHead, MascotHead } from '@/ui/scenery/MascotHead';
import { Card } from '@/ui/Card';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { useLibraryFilters } from './Library/useLibraryFilters';
import { GameTile } from './Library/GameTile';
import { CapDecor } from './Library/CapDecor';
import { Collected, QuestBoard } from './Library/QuestBoard';
import { loadSceneMotion } from './Library/gameArt';
import css from './Library.module.css';
import { AnimatedNumber } from '@/ui/AnimatedNumber';

const GAMES = '⟦games⟧';
const LEVELS = '⟦levels⟧';
/** „6 jocuri · 86 de niveluri” with each number rolling to its new value as the filters change (D-117). The phrases stay
 *  the translations' own (Romanian plurals add „de” from 20); only the number inside each is drawn by AnimatedNumber. */
function countLine(line: string, games: [string, number], levels: [string, number]) {
  const withNumber = ([text, n]: [string, number]) => {
    const at = text.indexOf(String(n));
    return at < 0 ? text : <>{text.slice(0, at)}<AnimatedNumber value={n} />{text.slice(at + String(n).length)}</>;
  };
  return line.split(/(⟦games⟧|⟦levels⟧)/).map((part, i) => (part === GAMES ? <span key={i}>{withNumber(games)}</span> : part === LEVELS ? <span key={i}>{withNumber(levels)}</span> : part));
}

/**
 * Find and launch (doc 04 §2; D-102, app plan §2 Library): the `library` sky cap with the friends over the hedge, what
 * the child has collected and today's quests (D-119) and, after a first game, the „Continuă” glass plate; then the filter strip and the games as slab tiles. On a board in
 * classroom mode every play button is on the first screen.
 */
export function Library() {
  const { t } = useTranslation(['library', 'common', 'shell']);
  useDocumentTitle(t('shell:seo.games'));
  const navigate = useNavigate();
  const [filters, setFilters] = useLibraryFilters();
  const progress = useProgress();
  const playable = useIsPlayable();
  const shown = filterGames(filters);
  const active = hasActiveFilter(filters);
  const available = useMemo(() => ({ grades: availableGrades(), subjects: availableSubjects(), competencies: competencyOptions(levelIndex) }), []);
  const launch = (gameId: string, levelId: string) => { prepareLaunch(); navigate(`/joaca/${gameId}/${levelId}`); };
  useEffect(loadSceneMotion, []);

  const levelCount = active ? shown.reduce((n, g) => n + matchingLevels(g.id, filters).length, 0) : levelIndex.length;
  const last = progress.history[0];
  const lastGame = last ? getGame(last.gameId) : undefined;
  const continueTarget = lastGame && completedCount(progress, lastGame.id) < levelsOf(lastGame.id).length
    ? getLevel(suggestedNext(progress, levelIndex, lastGame.id, { isPlayable: playable })) : undefined;

  return (
    <Page scene="library" align="center" overline={t('overline')} title={t('title')} className={css.page}
      lead={<span aria-live="polite">{countLine(t('count', { games: GAMES, levels: LEVELS }), [t('common:count.game', { count: shown.length }), shown.length], [t('common:count.level', { count: levelCount }), levelCount])}</span>}
      actions={(
        // under the title (D-122): what the child has collected, then „Continuă”, so the cap's left is not empty
        <div className={css.capLeft}>
          <Collected />
          {lastGame && continueTarget && <ContinuePlate game={lastGame} target={continueTarget} onLaunch={(id) => launch(lastGame.id, id)} />}
        </div>
      )}
      decor={<CapDecor />}
      aside={<div className={css.capAside}><QuestBoard /></div>}>
      <ClassroomPrompt />
      <div className={css.browse}>
        <FilterBar value={filters} onChange={setFilters} available={available} />
        {shown.length === 0 ? (
          <EmptyState art={<CharacterRenderer character="martinel" size={150} mouth="oh" />} text={t('empty')}
            action={<ClearFilters onClear={() => setFilters({ ages: [], grades: [], subjects: [], competency: null })} />} />
        ) : (
          <div className={css.grid}>
            {shown.map((g, i) => (
              <GameTile key={g.id} game={g} index={i} levels={levelsOf(g.id).length} onLaunch={(id) => launch(g.id, id)}
                fresh={!levelsOf(g.id).some((l) => (progress.levels[l.id]?.totals.attempts ?? 0) > 0)}
                complete={completedCount(progress, g.id) === levelsOf(g.id).length}
                target={getLevel(quickLaunchTarget(progress, levelIndex, g.id, filters, playable))!}
                progress={active ? { matching: matchingLevels(g.id, filters).length } : { completed: completedCount(progress, g.id), total: levelsOf(g.id).length }} />
            ))}
          </div>
        )}
      </div>
    </Page>
  );
}

/** „Continuă”: the last game's next level, one tap from the cap (a glass plate on the sky, the large play disc as its button). */
function ContinuePlate({ game, target, onLaunch }: { game: GameDefinition; target: LevelIndexEntry; onLaunch(levelId: string): void }) {
  const { t } = useTranslation(['library', 'common']);
  const { p } = useLocale();
  const title = p(game.title);
  const head = hasMascotHead(game.mascot) ? game.mascot : undefined;
  return (
    <Card as="section" material="glass" className={css.continue} data-testid="continue-card" aria-labelledby="continue-h">
      {head && <MascotHead who={head} size={52} className={css.head} />}
      <div className={css.words}>
        <p className={css.eyebrow}>{t('continue.eyebrow')}</p>
        <h2 id="continue-h" className={css.continueTitle}>{title} · {t('common:level.short', { order: target.order })}</h2>
      </div>
      <PlayDiscButton size="lg" aria-label={t('continue.label', { title, order: target.order })} onClick={() => onLaunch(target.id)} />
    </Card>
  );
}
