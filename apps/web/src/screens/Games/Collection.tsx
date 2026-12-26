import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { FinishIcon, GoalBar, SparkleIcon, StarIcon, TrophyIcon, formatCount } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { GameIcon } from '@/games/icons';
import { SHELL_STRINGS } from '@/games/kit/strings';
import { PRIZE_GAMES, loadPrizes, type Prizes } from '@/games/prizes';
import { GAMES, gamePath } from '@/games/registry';
import type { GamificationData } from '@/platform/gamification';
import { Fact } from './Fact';
import { hubProgress } from './progress';
import { GAMES_STRINGS } from './strings';

/** A tile that leads to its game. */
const TILE = 'relative inline-flex min-h-14 items-center justify-center rounded-2xl border-2 border-b-4 border-border-strong bg-card transition-[background-color,translate] duration-150 ease-out hover:bg-muted active:translate-y-0.5 active:border-b-2';

/** Whether the collection is a tall one: looks and records, not only the numbers. */
export const isTall = (data: GamificationData): boolean => {
  const all = GAMES.map((game) => ({ id: game.id, ...hubProgress(data, game) }));
  return all.some((g) => g.best > 0) && all.some((g) => g.stars > 0 && PRIZE_GAMES.includes(g.id));
};

/**
 * What the child has gathered in all the games, in one place to be proud of (nothing new is kept: it is read from the
 * record): the stars, the levels and the looks won, each look leading to the game it is worn in; the look nearest to
 * being won; and the best endless scores.
 */
export function Collection({ data, locale }: { data: GamificationData; locale: Locale }) {
  const s = GAMES_STRINGS[locale].collection;
  const all = GAMES.map((game) => ({ game, title: game.title[locale], ...hubProgress(data, game) }));
  const sum = (of: 'stars' | 'done') => all.reduce((n, g) => n + g[of], 0);
  const started = all.filter((g) => g.stars > 0 && PRIZE_GAMES.includes(g.game.id));
  const wanted = started.map((g) => g.game.id).join();
  const [prizes, setPrizes] = useState<Readonly<Record<string, Prizes | undefined>>>({});
  useEffect(() => {
    let gone = false;
    const ids = wanted.split(',').filter(Boolean);
    void Promise.all(ids.map(loadPrizes)).then((list) => { if (!gone) setPrizes(Object.fromEntries(ids.map((id, i) => [id, list[i]]))); });
    return () => { gone = true; };
  }, [wanted]);

  const looks = started.flatMap((g) => (prizes[g.game.id]?.looks ?? []).filter((l) => l.stars > 0).map((look) => ({ ...g, look, art: prizes[g.game.id]!.swatch(look.id) })));
  const won = looks.filter((l) => l.look.stars <= l.stars);
  const next = looks.filter((l) => l.look.stars > l.stars).sort((a, b) => (a.look.stars - a.stars) - (b.look.stars - b.stars))[0];
  const records = all.filter((g) => g.best > 0).sort((a, b) => b.best - a.best);
  const left = next && SHELL_STRINGS[locale].newLook.left(next.look.stars - next.stars, next.look);
  const line = left && `${next.title}: ${left[0]!.toLocaleLowerCase(locale)}${left.slice(1)}`;
  return (
    <section id="colectia" aria-labelledby="collection-title" data-collection="" className="grid scroll-mt-4 grid-cols-[minmax(0,1fr)] content-start gap-3">
      <h2 id="collection-title" tabIndex={-1} className="text-h2 font-black text-heading outline-none">{s.title}</h2>
      <dl className="flex flex-wrap gap-3 max-[359px]:gap-2">
        <Fact icon={<StarIcon />} label={s.stars} value={String(sum('stars'))} />
        <Fact icon={<FinishIcon />} label={s.levels} value={String(sum('done'))} />
        {started.length > 0 && <Fact icon={<SparkleIcon />} label={s.prizes} value={String(won.length)} />}
      </dl>
      {sum('stars') === 0 && <p className="text-body font-bold text-foreground">{s.empty}</p>}
      {(won.length > 0 || next || records.length > 0) && (
        <div className="slab-border grid grid-cols-[minmax(0,1fr)] gap-5 rounded-2xl bg-card p-4 max-[19rem]:p-3 sm:p-5">
          {won.length > 0 && (
            <ul aria-label={s.prizes} className="flex flex-wrap gap-3">
              {won.map(({ game, title, look, art }) => (
                <li key={`${game.id}-${look.id}`}>
                  <Link to={gamePath(game.slug)} aria-label={`${look.name[locale]}, ${title}`} title={look.name[locale]} data-won={look.id} className={`${TILE} size-16`}>
                    <span aria-hidden className="grid [&>svg]:size-11">{art}</span>
                    <span aria-hidden className="absolute -right-1.5 -bottom-2 grid size-6 place-items-center rounded-lg bg-card shadow-[0_0_0_2px_var(--card)] [&>svg]:size-full"><GameIcon id={game.id} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {next && (
            <Link to={gamePath(next.game.slug)} data-next-prize={next.look.id} className="grid min-h-11 grid-cols-[minmax(0,1fr)] gap-1 rounded-2xl bg-muted p-3 transition-colors hover:bg-track">
              <span className="text-small leading-snug font-extrabold text-heading">{line}</span>
              <span aria-hidden><GoalBar size="sm" value={next.stars} max={next.look.stars} label={line!} end={<span className="relative -ml-1.5 grid size-8 place-items-center [&>svg]:size-8">{next.art}</span>} /></span>
            </Link>
          )}
          {records.length > 0 && (
            <div className="grid gap-2">
              <h3 className="flex items-center gap-2 text-body font-extrabold text-heading [&_svg]:size-6"><TrophyIcon aria-hidden />{s.records}</h3>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(6rem,100%),1fr))] gap-2">
                {records.map(({ game, title, best }) => (
                  <li key={game.id}>
                    <Link to={gamePath(game.slug)} aria-label={s.record(title, best)} title={title} data-record={game.id} className={`${TILE} w-full gap-2 px-3`}>
                      <span aria-hidden className="grid size-8 shrink-0 place-items-center [&>svg]:size-full"><GameIcon id={game.id} /></span>
                      <span className="text-body font-black tabular-nums text-heading">{formatCount(best, locale)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
