import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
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
import { Button, ButtonLink } from '@/ui/Button';
import { Tabs } from '@/ui/Tabs';
import { Card } from '@/ui/Card';
import { Tag } from '@/ui/Tag';
import { CompetencyList } from '@/ui/CompetencyList';
import { Disclosure } from '@/ui/Disclosure';
import { LevelTable } from '@/ui/LevelTable';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { Hills } from '@/ui/scenery/Hills';
import { hasMascotHead, MascotHead } from '@/ui/scenery/MascotHead';
import type { AgeBand } from '@/engine-kit/types';
import { GameScene, edgeOf, hasScene, loadSceneMotion } from './Library/gameArt';
import { AdventureMap } from './GameDetails/AdventureMap';
import { useProfileProgression } from '@/platform/progression/progressionStore';
import { levelStars } from '@/platform/progression/rules';
import { WorldDecor } from './GameDetails/WorldDecor';
import tile from '@/ui/SlabTile.module.css';
import { PlayDisc } from '@/ui/PlayDisc';
import css from './GameDetails.module.css';

/**
 * What the game does, what it trains, and any level one tap away (doc 04 §3; D-102, app plan §2 Game details). The
 * `details` cap in the game's world holds the title, the sun button „Pornește nivelul N”, the age bands as a glass
 * control and a slab window on the game with its friend standing beside it (the play disc sits in the window's corner,
 * clear of every mascot). Under the cap the age group's adventure map (D-120): its areas, each a trail of levels; below a hill divider the teacher's zone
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
  const stored = useProfileProgression(progress.profile.id).stars;
  // the age groups (tabs) and, in each, its areas: the game's bands (D-120)
  const groups = useMemo(() => {
    const out: Array<{ ageBand: AgeBand; bands: number[] }> = [];
    game?.bands.forEach((b, i) => { const g = out.find((x) => x.ageBand === b.ageBand); if (g) g.bands.push(i); else out.push({ ageBand: b.ageBand, bands: [i] }); });
    return out;
  }, [game]);
  // the tab it opens on: the age filter's group, else the group of the suggested level (once, as the page opens)
  const [group, setGroup] = useState(() => {
    if (!game) return 0;
    if (ageFilter?.length === 1) { const i = groups.findIndex((g) => g.ageBand === ageFilter[0]); if (i >= 0) return i; }
    const next = all.find((l) => l.id === suggestedNext(progress, all, game.id, { isPlayable: playable }));
    return next ? Math.max(0, groups.findIndex((g) => g.bands.includes(bandOf(game, next.order)))) : 0;
  });
  useEffect(loadSceneMotion, []);

  if (!game) {
    return <ErrorPanel tone="lost" art={<CharacterRenderer character="martinel" size={160} mouth="oh" />} message={t('notFound')}
      actions={[{ label: t('common:back.games'), onAction: () => navigate('/jocuri/'), primary: true }]} />;
  }
  // In classroom mode a locked level is not shown at all; elsewhere it shows its gate (doc 18 §7, doc 22 §3).
  const groupBands = groups[group]!.bands;
  const shownOf = (band: number) => levelsOfBand(game, band).filter((l) => !classroom || playable(l.id));
  const bandLevels = groupBands.flatMap(shownOf);
  const target = suggestedNext(progress, all, game.id, { ageBand: groups[group]!.ageBand, isPlayable: playable });
  const speakLocked = () => void audio.speak('shared.locked');
  const targetLevel = all.find((l) => l.id === target)!;
  const done = completedCount(progress, game.id);
  const launch = (levelId: string) => { prepareLaunch(); navigate(`/joaca/${game.id}/${levelId}`); };
  const head = (who: string) => (hasMascotHead(who) ? <MascotHead who={who} size={34} /> : undefined);

  return (
    <Page scene="details" className={css.page} title={p(game.title)} lead={<span className={css.lead}>{p(game.tagline)}</span>}
      overline={<ButtonLink to="/jocuri/" variant="glass" size="sm" icon="back" className={css.back}>{t('back')}</ButtonLink>}
      actions={(
        <div className={css.go}>
          <Button variant="sun" size="lg" icon="play" onClick={() => launch(target)} data-testid="details-start">
            {t('startLevel', { order: targetLevel.order })}
          </Button>
          <div className={css.bands}>
            <Tabs idPrefix="band" panelId="band-panel" label={t('bandsLabel')} value={group} onChange={setGroup} fill="phone"
              items={groups.map((g) => ({
                label: t(`common:age.${g.ageBand}`), glyph: head(g.ageBand === '3-6' ? 'tup' : 'martinel'),
                detail: t('map.groupDetail', {
                  levels: t('common:count.level', { count: g.bands.reduce((n, b) => n + levelsOfBand(game, b).length, 0) }),
                  areas: t('map.areas', { count: g.bands.length }),
                }),
              }))} />
          </div>
        </div>
      )}
      decor={<WorldDecor engine={game.engine} mascot={game.mascot} />}
      aside={<Hero game={game} classroom={classroom} onLaunch={() => launch(target)} />}>

      <div id="band-panel" role="tabpanel" aria-labelledby={`band-tab-${group}`} className={css.panel}>
        <AdventureMap classroom={classroom} onSelect={launch} onLockedSelect={speakLocked}
          areas={groupBands.map((band) => ({
            index: band, label: p(game.bands[band]!.label),
            levels: shownOf(band).map((l) => {
              const lp = progress.levels[l.id];
              return {
                levelId: l.id, order: l.order, title: p(l.title), sticker: l.sticker,
                state: lp?.completions ? 'completed' as const : lp?.totals.attempts ? 'started' as const : 'new' as const,
                suggested: l.id === target, locked: !playable(l.id),
                stars: levelStars(l.id, stored, progress.levels, progress.history),
              };
            }),
          })).filter((a) => a.levels.length > 0)} />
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
              {game.bands.map((b) => <Tag key={b.ageBand}>{t(`common:age.${b.ageBand}`)}</Tag>)}
              {game.subjects.map((s) => <Tag key={s} tone="brand">{t(`common:subject.${s}`)}</Tag>)}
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
 * The hero: a slab window on the game (the landing's diorama, its moving band; `Card material="slab"` in the game's
 * paint, interactive) with the game's friend standing beside it on the hill, never under the play disc, which sits in
 * the window's lower right corner. The whole window is a large tap target for children (a button laid over it, the
 * disc inside it); keyboards and screen readers use „Pornește nivelul N”, so it is hidden from them.
 */
function Hero({ game, classroom, onLaunch }: { game: GameDefinition; classroom: boolean; onLaunch(): void }) {
  const scene = hasScene(game.engine);
  return (
    <div className={css.hero}>
      {scene && (
        <span className={css.friend} aria-hidden="true">
          <CharacterRenderer character={game.mascot as CharacterId} size={classroom ? 176 : 148} />
        </span>
      )}
      <Card material="slab" face={game.cover.background} edge={edgeOf(game.cover.background)} interactive className={css.window}>
        <span className={css.scene}>
          <span className={tile.pattern} />
          {scene ? <span className={css.square}><GameScene engine={game.engine} /></span> : <span className={css.alone}><CharacterRenderer character={game.mascot as CharacterId} size={160} /></span>}
        </span>
        <button type="button" className={tile.cover} onClick={onLaunch} aria-hidden="true" tabIndex={-1}>
          <PlayDisc size="lg" className={css.disc} />
        </button>
      </Card>
    </div>
  );
}
