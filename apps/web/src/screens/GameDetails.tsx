import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { bandOf, getGame, levelsOf, levelsOfBand, type GameDefinition } from '@/platform/catalog/catalog';
import { competencyOptions } from '@/platform/catalog/competencies';
import { useProgress } from '@/platform/progress/progressStore';
import { completedCount, suggestedNext } from '@/platform/progress/report';
import { useLocale } from '@/platform/i18n/useLocale';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { prepareLaunch } from '@/platform/launch';
import { useIsPlayable } from '@/platform/entitlements/access';
import { useSettings } from '@/platform/settings/settingsStore';
import { audio } from '@/platform/audio/AudioManager';
import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import { Page, Overline } from '@/ui/page/Page';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Chip } from '@/ui/Chip';
import { Icon } from '@/ui/icons/Icon';
import { CompetencyList } from '@/ui/CompetencyList';
import { Disclosure } from '@/ui/Disclosure';
import { LevelTable } from '@/ui/LevelTable';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { Hills } from '@/ui/scenery/Hills';
import { hasMascotHead, MascotHead } from '@/ui/scenery/MascotHead';
import glass from '@/ui/scenery/glass.module.css';
import type { AgeBand } from '@/engine-kit/types';
import { GameScene, edgeOf, hasScene, loadSceneMotion } from './Library/gameArt';
import { BandTabs } from './GameDetails/BandTabs';
import { LevelTrail } from './GameDetails/LevelTrail';
import { WorldDecor } from './GameDetails/WorldDecor';
import tile from './Welcome/GameTile.module.css';
import css from './GameDetails.module.css';

/**
 * What the game does, what it trains, and any level one tap away (doc 04 §3; D-102, app plan §2 Game details). The
 * `details` cap in the game's world holds the title, the sun button „Pornește nivelul N”, the age bands as a glass
 * control and a slab window on the game with its friend standing beside it (the play disc sits in the window's corner,
 * clear of every mascot). Under the cap the band's levels wind along a trail; below a hill divider the teacher's zone
 * („Pentru profesor”) holds the description, the competences, the classroom ideas and the level table, on paper.
 */
export function GameDetails() {
  const { gameId = '' } = useParams();
  const [params] = useSearchParams();
  const { t } = useTranslation(['details', 'common', 'shell']);
  const { p } = useLocale();
  const navigate = useNavigate();
  const progress = useProgress();
  const playable = useIsPlayable();
  const classroom = useSettings((s) => s.classroomMode);
  const game = getGame(gameId);
  useDocumentTitle(!game ? t('shell:seo.notFound') : game.seo ? p(game.seo.title) : t('shell:seo.game', { title: p(game.title) }));
  const all = game ? levelsOf(game.id) : [];
  const ageFilter = params.get('varsta')?.split(',') as AgeBand[] | undefined;
  const initialBand = useMemo(() => {
    if (!game) return 0;
    if (ageFilter?.length === 1) { const i = game.bands.findIndex((b) => b.ageBand === ageFilter[0]); if (i >= 0) return i; }
    const next = all.find((l) => l.id === suggestedNext(progress, all, game.id, { isPlayable: playable }));
    return next ? bandOf(game, next.order) : 0;
  }, [game]); // eslint-disable-line react-hooks/exhaustive-deps
  const [band, setBand] = useState(initialBand);
  useEffect(loadSceneMotion, []);

  if (!game) {
    return <ErrorPanel tone="lost" art={<CharacterRenderer character="martinel" size={160} mouth="oh" />} message={t('notFound')}
      actions={[{ label: t('common:back.games'), onAction: () => navigate('/jocuri/'), primary: true }]} />;
  }
  // In classroom mode a locked level is not shown at all; elsewhere it shows its gate (doc 18 §7, doc 22 §3).
  const bandLevels = levelsOfBand(game, band).filter((l) => !classroom || playable(l.id));
  const target = suggestedNext(progress, all, game.id, { ageBand: game.bands[band]!.ageBand, isPlayable: playable });
  const speakLocked = () => void audio.speak('shared.locked');
  const targetLevel = all.find((l) => l.id === target)!;
  const done = completedCount(progress, game.id);
  const launch = (levelId: string) => { prepareLaunch(); navigate(`/joaca/${game.id}/${levelId}`); };
  const head = (who: string) => (hasMascotHead(who) ? <MascotHead who={who} size={34} /> : undefined);

  return (
    <Page scene="details" className={css.page} title={p(game.title)} lead={<span className={css.lead}>{p(game.tagline)}</span>}
      overline={<Link to="/jocuri/" className={clsx(glass.glass, css.back)}><Icon name="back" size={20} />{t('back')}</Link>}
      actions={(
        <div className={css.go}>
          <Button variant="sun" size="lg" icon="play" onClick={() => launch(target)} data-testid="details-start">
            {t('startLevel', { order: targetLevel.order })}
          </Button>
          <div className={css.bands}>
            <BandTabs idPrefix="band" panelId="band-panel" label={t('bandsLabel')} value={band} onChange={setBand}
              tabs={game.bands.map((b, i) => ({
                label: p(b.label), glyph: head(b.ageBand === '3-6' ? 'tup' : 'martinel'),
                detail: `${t(`common:age.${b.ageBand}`)} · ${t('common:count.level', { count: levelsOfBand(game, i).length })}`,
              }))} />
          </div>
        </div>
      )}
      decor={<WorldDecor engine={game.engine} mascot={game.mascot} />}
      aside={<Hero game={game} classroom={classroom} onLaunch={() => launch(target)} />}>

      <div id="band-panel" role="tabpanel" aria-labelledby={`band-tab-${band}`} className={css.panel}>
        <LevelTrail label={p(game.bands[band]!.label)} classroom={classroom} onSelect={launch} onLockedSelect={speakLocked}
          levels={bandLevels.map((l) => {
            const lp = progress.levels[l.id];
            return {
              levelId: l.id, order: l.order, title: p(l.title), sticker: l.sticker,
              state: lp?.completions ? 'completed' : lp?.totals.attempts ? 'started' : 'new',
              suggested: l.id === target, locked: !playable(l.id),
            };
          })} />
      </div>

      <div className={css.teacher}>
        <div className={css.divider}>
          <Hills above="var(--surface-page)" below="var(--surface-page)" layers={['var(--surface-sunken)', 'var(--surface-raised)']} />
        </div>
        <Overline>{t('teacher')}</Overline>
        <div className={css.cards}>
          <Card as="section" aria-labelledby="about-h" className={css.card}>
            <h2 id="about-h" className={css.h2}>{t('about')}</h2>
            <p className={css.text}>{p(game.description)}</p>
            <div className={css.chips}>
              {game.bands.map((b) => <Chip key={b.ageBand}>{t(`common:age.${b.ageBand}`)}</Chip>)}
              {game.subjects.map((s) => <Chip key={s} tone="brand">{t(`common:subject.${s}`)}</Chip>)}
            </div>
            <p className={css.meta}>{done ? t('progress', { done, total: all.length }) : t('progressNone')}</p>
            <p className={css.meta}>{t('common:level.named', { order: targetLevel.order, title: p(targetLevel.title) })}</p>
          </Card>
          <Card className={css.card}><CompetencyList items={competencyOptions(bandLevels)} /></Card>
          <Card as="section" aria-labelledby="ideas-h" className={css.card}>
            <h2 id="ideas-h" className={css.h2}>{t('ideas')}</h2>
            <ol className={css.ideaList}>{game.classroomIdeas.map((i) => <li key={i.ro}>{p(i)}</li>)}</ol>
            <p className={css.text}>{t('ideasFixed')}</p>
          </Card>
        </div>
        <Disclosure summary={t('tableToggle')}>
          <LevelTable variant="pedagogy" rows={all.filter((l) => !classroom || playable(l.id))} isLocked={(id) => !playable(id)}
            onRowSelect={(id) => (playable(id) ? launch(id) : speakLocked())} />
        </Disclosure>
      </div>
    </Page>
  );
}

/**
 * The hero: a slab window on the game (the landing's diorama, its moving band) with the game's friend standing beside
 * it on the hill, never under the play disc, which sits in the window's lower right corner. The window is a large
 * tap target for children; keyboards and screen readers use „Pornește nivelul N”, so it is hidden from them.
 */
function Hero({ game, classroom, onLaunch }: { game: GameDefinition; classroom: boolean; onLaunch(): void }) {
  const scene = hasScene(game.engine);
  const face = { '--_face': `var(${game.cover.background})`, '--_edge': `var(${edgeOf(game.cover.background)})` } as CSSProperties;
  return (
    <div className={css.hero}>
      {scene && (
        <span className={css.friend} aria-hidden="true">
          <CharacterRenderer character={game.mascot as CharacterId} size={classroom ? 176 : 148} />
        </span>
      )}
      <button type="button" className={css.window} style={face} onClick={onLaunch} aria-hidden="true" tabIndex={-1}>
        <span className={css.scene}>
          <span className={tile.pattern} />
          {scene ? <span className={css.square}><GameScene engine={game.engine} /></span> : <span className={css.alone}><CharacterRenderer character={game.mascot as CharacterId} size={160} /></span>}
        </span>
        <span className={css.disc}><Icon name="play" size={34} /></span>
      </button>
    </div>
  );
}
