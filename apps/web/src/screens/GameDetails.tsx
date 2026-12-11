import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { bandOf, getGame, levelsOf, levelsOfBand } from '@/platform/catalog/catalog';
import { competencyOptions } from '@/platform/catalog/competencies';
import { useProgress } from '@/platform/progress/progressStore';
import { completedCount, suggestedNext } from '@/platform/progress/report';
import { useLocale } from '@/platform/i18n/useLocale';
import { prepareLaunch } from '@/platform/launch';
import { useIsPlayable } from '@/platform/entitlements/access';
import { useSettings } from '@/platform/settings/settingsStore';
import { audio } from '@/platform/audio/AudioManager';
import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Tabs } from '@/ui/Tabs';
import { Icon } from '@/ui/icons/Icon';
import { LevelPath } from '@/ui/LevelPath';
import { CompetencyList } from '@/ui/CompetencyList';
import { Disclosure } from '@/ui/Disclosure';
import { LevelTable } from '@/ui/LevelTable';
import { ErrorPanel } from '@/ui/ErrorPanel';
import type { AgeBand } from '@/engine-kit/types';
import css from './GameDetails.module.css';

/** What the game does, what it trains, and any level one tap away (doc 04 §3). */
export function GameDetails() {
  const { gameId = '' } = useParams();
  const [params] = useSearchParams();
  const { t } = useTranslation(['details', 'common']);
  const { p } = useLocale();
  const navigate = useNavigate();
  const progress = useProgress();
  const playable = useIsPlayable();
  const classroom = useSettings((s) => s.classroomMode);
  const game = getGame(gameId);
  const all = game ? levelsOf(game.id) : [];
  const ageFilter = params.get('varsta')?.split(',') as AgeBand[] | undefined;
  const initialBand = useMemo(() => {
    if (!game) return 0;
    if (ageFilter?.length === 1) { const i = game.bands.findIndex((b) => b.ageBand === ageFilter[0]); if (i >= 0) return i; }
    const next = all.find((l) => l.id === suggestedNext(progress, all, game.id, { isPlayable: playable }));
    return next ? bandOf(game, next.order) : 0;
  }, [game]); // eslint-disable-line react-hooks/exhaustive-deps
  const [band, setBand] = useState(initialBand);

  if (!game) {
    return <ErrorPanel art={<CharacterRenderer character="martinel" size={160} mouth="oh" />} message={t('notFound')}
      actions={[{ label: t('common:back.games'), onAction: () => navigate('/jocuri'), primary: true }]} />;
  }
  // In classroom mode a locked level is not shown at all; elsewhere it shows its lock (doc 18 §7, doc 22 §3).
  const bandLevels = levelsOfBand(game, band).filter((l) => !classroom || playable(l.id));
  const target = suggestedNext(progress, all, game.id, { ageBand: game.bands[band]!.ageBand, isPlayable: playable });
  const speakLocked = () => void audio.speak('shared.locked');
  const targetLevel = all.find((l) => l.id === target)!;
  const done = completedCount(progress, game.id);
  const launch = (levelId: string) => { prepareLaunch(); navigate(`/joaca/${game.id}/${levelId}`); };

  return (
    <div className={css.page}>
      <Link to="/jocuri" className={css.back}><Icon name="back" size={22} />{t('back')}</Link>
      <section className={css.hero}>
        <button type="button" className={css.preview} style={{ background: `var(${game.cover.background})` }} onClick={() => launch(target)}
          aria-hidden="true" tabIndex={-1}>
          <CharacterRenderer character={game.mascot as CharacterId} size={220} idle />
          <span className={css.playBadge}><Icon name="play" size={36} /></span>
        </button>
        <div className={css.heroText}>
          <h1 className={css.title}>{p(game.title)}</h1>
          <p className={css.tagline}>{p(game.tagline)}</p>
          <p className={css.description}>{p(game.description)}</p>
          <div className={css.chips}>
            {game.bands.map((b) => <Chip key={b.ageBand}>{t(`common:age.${b.ageBand}`)}</Chip>)}
            {game.subjects.map((s) => <Chip key={s} tone="brand">{t(`common:subject.${s}`)}</Chip>)}
          </div>
          <Button size="lg" icon="play" className={css.start} onClick={() => launch(target)} data-testid="details-start">{t('start')}</Button>
          <p className={css.meta}>{t('common:level.named', { order: targetLevel.order, title: p(targetLevel.title) })}</p>
          <p className={css.meta}>{done ? t('progress', { done, total: all.length }) : t('progressNone')}</p>
        </div>
      </section>

      <div className={css.tabs}>
        <Tabs idPrefix="band" panelId="band-panel" label={t('bandsLabel')} value={band} onChange={setBand}
          tabs={game.bands.map((b, i) => ({ value: i, label: t('band', { label: p(b.label), ages: t(`common:age.${b.ageBand}`), levels: t('common:count.level', { count: levelsOfBand(game, i).length }) }) }))} />
      </div>
      <div id="band-panel" role="tabpanel" aria-labelledby={`band-tab-${band}`}>
        <LevelPath label={p(game.bands[band]!.label)} levels={bandLevels.map((l) => {
          const lp = progress.levels[l.id];
          return {
            levelId: l.id, order: l.order, title: p(l.title), sticker: l.sticker,
            state: lp?.completions ? 'completed' : lp?.totals.attempts ? 'started' : 'new',
            suggested: l.id === target, info: { newConcept: p(l.pedagogy.newConcept), difficulty: l.difficulty }, onSelect: launch,
            locked: !playable(l.id), onLockedSelect: speakLocked,
          };
        })} />
        <CompetencyList items={competencyOptions(bandLevels)} />
      </div>

      <section className={css.ideas} aria-labelledby="ideas-h">
        <h2 id="ideas-h" className={css.h2}>{t('ideas')}</h2>
        <ol className={css.ideaList}>{game.classroomIdeas.map((i) => <li key={i.ro}>{p(i)}</li>)}</ol>
        <p className={css.fixed}>{t('ideasFixed')}</p>
      </section>

      <Disclosure summary={t('tableToggle')}><LevelTable variant="pedagogy" rows={all.filter((l) => !classroom || playable(l.id))} isLocked={(id) => !playable(id)}
        onRowSelect={(id) => (playable(id) ? launch(id) : speakLocked())} /></Disclosure>
    </div>
  );
}
