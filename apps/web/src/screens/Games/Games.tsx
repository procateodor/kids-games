import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, SearchX } from 'lucide-react';
import { TrophyIcon } from './QuestIcons';
import { Button, FinishIcon, GoalBar, SparkleIcon, StarIcon } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { SNAKE_TITLE } from '@/games/snake';
import { useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { GamesFrame } from './Frame';
import { GameFilterBar, NO_FILTERS, matches, useGameFilters, type GameMeta, type Status } from './Filters';
import { SnakeIcon } from './SnakeIcon';
import { GAMES_STRINGS } from './strings';
import { SNAKE_PATH, snakeProgress, type SnakeProgress } from './snake';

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
  const snake = snakeProgress(data);
  const games = GAMES.filter((g) => matches({ ...g.meta, status: statusOf(snake) }, filters));

  return (
    <GamesFrame titleId="games-title" page="games" data={data} now={now} locale={locale} still={still}>
      <header className="grid gap-2">
        <h1 id="games-title" tabIndex={-1} className="text-display font-black text-heading outline-none">{s.title}</h1>
        <p className="max-w-prose text-body-lg text-muted-foreground">{s.hub.lead}</p>
      </header>
      <GameFilterBar locale={locale} value={filters} onChange={setFilters} results={games.length} />
      <ul aria-label={s.hub.gamesLabel} className="grid gap-4">
        {games.map((g) => <li key={g.id}>{g.id === 'snake' && <SnakeCard locale={locale} progress={snake} />}</li>)}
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

/** Every game the hub lists, with what its filters need to know (its progress comes from the child's own record). */
const GAMES: Array<{ id: 'snake'; meta: Omit<GameMeta, 'status'> }> = [
  { id: 'snake', meta: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] } },
];

/** A game's progress for the filters: not started, started (a level or an endless run), every level done. */
const statusOf = (p: SnakeProgress): Status => (p.done >= p.total ? 'done' : p.done > 0 || p.best > 0 ? 'progress' : 'new');

function SnakeCard({ locale, progress: p }: { locale: Locale; progress: SnakeProgress }) {
  const s = GAMES_STRINGS[locale];
  const started = p.done > 0 || p.best > 0;
  return (
    <GameCard
      href={SNAKE_PATH}
      title={SNAKE_TITLE[locale]}
      art={<SnakeIcon className="size-20" />}
      tag={s.hub.snakeTag}
      progress={{ value: p.done, max: p.total, label: s.hub.levels(p.done, p.total) }}
      facts={[
        { icon: <StarIcon />, text: s.hub.stars(p.stars, p.maxStars) },
        { icon: <TrophyIcon />, text: s.hub.best(p.best) },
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
  /** A short line over the name: what is inside. */
  tag: string;
  progress: { value: number; max: number; label: string };
  facts: Array<{ icon: ReactNode; text: string }>;
  cta: string;
}

/**
 * One game as a compact tile (many fit on the page): its icon on a soft tile of its colour, what is inside, the name,
 * the levels bar ending in the finish, its stars and record, and the way in (a key named with the game, „Începe
 * Șarpele”), beside them from a small tablet up, under them on a phone.
 */
function GameCard({ href, title, art, tag, progress, facts, cta }: GameCardProps) {
  return (
    <article className="slab-border flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-card p-4">
      <span aria-hidden className="grid size-20 shrink-0 place-items-center">{art}</span>
      <div className="grid min-w-0 flex-1 basis-48 gap-1.5">
        <p className="text-caption font-extrabold uppercase tracking-[0.08em] text-success-text">{tag}</p>
        <h2 className="text-h3 font-black text-heading">{title}</h2>
        <GoalBar value={progress.value} max={progress.max} tone="green" label={progress.label} end={<FinishIcon fit className="h-9 w-8" />} />
        <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-small font-extrabold text-muted-foreground">
          {facts.map((f) => (
            <li key={f.text} className="inline-flex items-center gap-1 [&_svg]:size-4">{f.icon}{f.text}</li>
          ))}
        </ul>
      </div>
      <Button asChild className="max-sm:w-full">
        <Link to={href} aria-label={`${cta} ${title}`}>{cta}<ArrowRight aria-hidden /></Link>
      </Button>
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
