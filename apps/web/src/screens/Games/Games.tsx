import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, SearchX } from 'lucide-react';
import { TrophyIcon } from './QuestIcons';
import { Button, FinishIcon, GoalBar, SparkleIcon, StarIcon } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { GAMES, gamePath, type GameMeta } from '@/games/registry';
import { useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { GamesFrame } from './Frame';
import { GameFilterBar, NO_FILTERS, matches, useGameFilters, type Status } from './Filters';
import { GAMES_STRINGS } from './strings';
import { hubProgress, type GameProgress } from './progress';

/*
 * `/jocuri`, the games (D-128): every game as a card in the middle column, as Duolingo shows its sections (what is
 * inside, how far the child is, the way in, and the game's picture in the corner), then a place for the next games.
 * The league and the quests have pages of their own; the right-hand panel leads to them.
 */
export function Games() {
  const { t } = useTranslation('shell');
  useDocumentTitle(t('seo.games'));
  useLibraryPage();
  useGamificationSync();
  const locale = useSettings((s) => s.locale) as Locale;
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const data = useGamification((d) => d);
  const now = useNow(30_000);
  const s = GAMES_STRINGS[locale];
  const [filters, setFilters] = useGameFilters();
  // every game of the registry (games/registry.ts) with the child's progress in it, then those the filters keep
  const games = GAMES.map((game) => ({ game, progress: hubProgress(data, game) }))
    .filter(({ game, progress }) => matches({ ...game.facets, status: statusOf(progress) }, filters));

  return (
    <GamesFrame titleId="games-title" page="games" data={data} now={now} locale={locale} still={still}>
      <header className="grid gap-2">
        <h1 id="games-title" tabIndex={-1} className="text-display font-black text-heading outline-none">{s.title}</h1>
        <p className="max-w-prose text-body-lg text-muted-foreground">{s.hub.lead}</p>
      </header>
      <GameFilterBar locale={locale} value={filters} onChange={setFilters} results={games.length} />
      <ul aria-label={s.hub.gamesLabel} className="grid gap-4">
        {games.map(({ game, progress }) => <li key={game.id}><HubCard game={game} locale={locale} progress={progress} /></li>)}
        {games.length === 0 && (
          <li className="grid justify-items-center gap-3 rounded-2xl border-2 border-border bg-card p-8 text-center">
            <SearchX aria-hidden className="size-10 text-muted-foreground" />
            <h2 className="text-h3 font-black text-heading">{s.filters.none}</h2>
            <p className="max-w-sm text-small text-muted-foreground">{s.filters.noneLead}</p>
            <Button variant="secondary" size="sm" onClick={() => setFilters(NO_FILTERS)}>{s.filters.clear}</Button>
          </li>
        )}
        <li><SoonCard locale={locale} /></li>
      </ul>
    </GamesFrame>
  );
}

/** A game's progress for the filters: not started, started (a level or an endless run), every level done. */
const statusOf = (p: GameProgress): Status => (p.done >= p.total ? 'done' : p.done > 0 || p.best > 0 ? 'progress' : 'new');

/** A game of the registry as the hub's card: its icon, what is inside, how far the child is and the way in. */
function HubCard({ game, locale, progress: p }: { game: GameMeta; locale: Locale; progress: GameProgress }) {
  const s = GAMES_STRINGS[locale];
  const started = p.done > 0 || p.best > 0;
  return (
    <GameCard
      href={gamePath(game.slug)}
      title={game.title[locale]}
      art={<game.Icon />}
      progress={{ value: p.done, max: p.total, label: s.hub.levels(p.done, p.total) }}
      stats={[
        // how many levels it has: a tile like the stars and the record (it was a line over the name, with „Fără sfârșit”, D-157)
        { icon: <FinishIcon />, value: String(p.total), label: s.hub.levelCount(p.total) },
        { icon: <StarIcon />, value: `${p.stars}/${p.maxStars}`, label: s.hub.stars(p.stars, p.maxStars) },
        { icon: <TrophyIcon />, value: p.best.toLocaleString(locale === 'ro' ? 'ro-RO' : 'en-GB'), label: s.hub.best(p.best) },
      ]}
      cta={started ? s.hub.continue : s.hub.start}
    />
  );
}

interface GameCardProps {
  href: string;
  title: string;
  /** The game's icon (an app-style tile in itself). */
  art: ReactNode;
  progress: { value: number; max: number; label: string };
  /** Its numbers as tiles: a sign and the bare value shown, the whole sentence („17 din 72 stele”) read out. */
  stats: Array<{ icon: ReactNode; value: string; label: string }>;
  cta: string;
}

/**
 * One game as a tile in two rows (many fit on the page): its icon beside its name and the levels bar ending in the
 * finish; then how many levels it has, its stars and its record as flat tiles (a large sign and the bare number, as the counters
 * at the top of the page) with the way in at the end (a key named with the game, „Începe Șarpele”). The key keeps one
 * width whatever it says, so the rows above never move between „Începe” and „Continuă”; on a phone it takes the whole
 * row under the numbers.
 */
function GameCard({ href, title, art, progress, stats, cta }: GameCardProps) {
  return (
    <article className="slab-border grid gap-3 rounded-2xl bg-card p-4 sm:px-5">
      <div className="flex items-center gap-3 sm:gap-4">
        <span aria-hidden className="grid size-16 shrink-0 place-items-center sm:size-20 [&>svg]:size-full">{art}</span>
        <div className="grid min-w-0 flex-1 gap-1.5">
          <h2 className="truncate text-h3 font-black text-heading">{title}</h2>
          <GoalBar value={progress.value} max={progress.max} tone="green" label={progress.label} end={<FinishIcon fit className="h-9 w-8" />} />
        </div>
      </div>
      {/* the tiles and the key are one height and stand on one line (aligned by their tops: the key's foot is a margin) */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <ul className="flex flex-wrap gap-2">
          {stats.map((st) => (
            <li key={st.label} className="inline-flex h-12 items-center gap-2 rounded-xl bg-muted px-3 text-h3 font-black tabular-nums text-heading [&_svg]:size-7 [&_svg]:shrink-0">
              {st.icon}
              <span aria-hidden>{st.value}</span>
              <span className="sr-only">{st.label}</span>
            </li>
          ))}
        </ul>
        <Button asChild className="min-w-40 max-sm:w-full">
          <Link to={href} aria-label={`${cta} ${title}`}>{cta}<ArrowRight aria-hidden /></Link>
        </Button>
      </div>
    </article>
  );
}

/** Where the next games will appear: a slim dashed row. */
function SoonCard({ locale }: { locale: Locale }) {
  const s = GAMES_STRINGS[locale];
  return (
    <article className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-border-strong p-4 sm:p-5">
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-muted [&_svg]:size-7"><SparkleIcon /></span>
      <div className="grid gap-0.5">
        <h2 className="text-h3 font-black text-heading">{s.hub.soonTitle}</h2>
        <p className="text-small text-muted-foreground">{s.hub.soonLead}</p>
      </div>
    </article>
  );
}
