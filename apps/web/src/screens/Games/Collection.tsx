import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { TrophyIcon, cn, formatCount } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { FaceMark } from '@/games/Face';
import { PRIZE_GAMES, loadPrizes, type Prizes } from '@/games/prizes';
import { GAMES, gamePath } from '@/games/registry';
import type { GamificationData } from '@/platform/gamification';
import { hubProgress } from './progress';
import { GAMES_STRINGS } from './strings';

/** A tile that leads to its game. */
const TILE = 'relative inline-flex min-h-14 items-center justify-center rounded-2xl border-2 slab-key bg-card hover:bg-muted';

/** Whether the collection is a tall one: looks and records, not only the numbers. */
export const isTall = (data: GamificationData): boolean => {
  const all = GAMES.map((game) => ({ id: game.id, ...hubProgress(data, game) }));
  return all.some((g) => g.best > 0) && all.some((g) => g.stars > 0 && PRIZE_GAMES.includes(g.id));
};

/**
 * What the child has gathered in all the games, in one place to be proud of (nothing new is kept: it is read from the
 * record): the looks won, each leading to the game it is worn in, and the best endless scores. (The stars stand on the
 * card beside it and grow the meadow; how far each game has come is told by its medal: D-271.)
 */
export function Collection({ data, locale }: { data: GamificationData; locale: Locale }) {
  const s = GAMES_STRINGS[locale].collection;
  const all = GAMES.map((game) => ({ game, title: game.title[locale], ...hubProgress(data, game) }));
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
  const records = all.filter((g) => g.best > 0).sort((a, b) => b.best - a.best);
  if (!won.length && !records.length) return null;
  return (
    <section id="colectia" aria-labelledby="collection-title" data-collection="" className="grid scroll-mt-4 grid-cols-[minmax(0,1fr)] content-start gap-3">
      <h2 id="collection-title" tabIndex={-1} className="text-h2 font-black text-heading outline-none">{s.title}</h2>
      <div className="slab-border grid grid-cols-[minmax(0,1fr)] gap-5 rounded-2xl bg-card p-4 max-[19rem]:p-3 sm:p-5">
        {won.length > 0 && (
          <ul aria-label={s.prizes} className="grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-3">
            {won.map(({ game, title, look, art }) => (
              <li key={`${game.id}-${look.id}`}>
                <Link to={gamePath(game.slug)} aria-label={`${look.name[locale]}, ${title}`} title={look.name[locale]} data-won={look.id} className={`${TILE} h-16 w-full`}>
                  <span aria-hidden className="grid [&>svg]:size-11">{art}</span>
                  <span aria-hidden className="absolute -right-1.5 -bottom-2 grid size-6 place-items-center rounded-lg bg-card shadow-[0_0_0_2px_var(--card)]"><FaceMark game={game} className="size-5.5" /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {records.length > 0 && (
          <div className="grid gap-2">
            <h3 className="flex items-center gap-2 text-body font-extrabold text-heading [&_svg]:size-6"><TrophyIcon aria-hidden />{s.records}</h3>
            {/* (a score from a thousand up, „12,5 K”, lay on the edge of its tile) */}
            <ul className={cn('grid gap-2', records[0]!.best < 1000 ? 'grid-cols-[repeat(auto-fill,minmax(min(6rem,100%),1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(min(7.5rem,100%),1fr))]')}>
              {records.map(({ game, title, best }) => (
                <li key={game.id}>
                  <Link to={gamePath(game.slug)} aria-label={s.record(title, best)} title={title} data-record={game.id} className={`${TILE} w-full gap-2 px-3`}>
                    <FaceMark game={game} className="size-8" />
                    <span className="text-body font-black tabular-nums text-heading">{formatCount(best, locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
