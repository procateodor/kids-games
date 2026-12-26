import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { StarIcon } from '@poiana/ui';
import type { ReactNode } from 'react';
import type { Locale } from '@poiana/shared';
import { FaceMark } from '@/games/Face';
import { GAMES, gamePath, playLevelPath, type GameMeta, type GameModule } from '@/games/registry';
import { selectLevelRecord, type GamificationData } from '@/platform/gamification';
import { FROM_PAGE } from '@/screens/Play/left';
import { hubProgress, statusOf } from './progress';
import { GAMES_STRINGS } from './strings';

/** A game not tried yet for a child who has finished `game`: for the same ages if there is one, in the registry's order. */
export function anotherGame(data: GamificationData, game: GameMeta): GameMeta | undefined {
  const fresh = GAMES.filter((g) => g.id !== game.id && statusOf(hubProgress(data, g)) === 'new');
  return fresh.find((g) => g.facets.ages.join() === game.facets.ages.join()) ?? fresh.find((g) => g.facets.ages.some((a) => game.facets.ages.includes(a))) ?? fresh[0];
}

/**
 * What to do next in a game with every level done, one tap away: the first level with a star still to win (the page
 * counted the stars left and never said where, on a path of up to 96 levels), and a game not tried yet.
 */
export function NextUp({ game, module, data, locale }: { game: GameMeta; module: GameModule; data: GamificationData; locale: Locale }) {
  const s = GAMES_STRINGS[locale].game;
  const level = module.levels.find((l) => (selectLevelRecord(data, game.id, l.id)?.stars ?? 0) < 3);
  const other = anotherGame(data, game);
  if (!level && !other) return null;
  return (
    <section aria-label={s.whatNext} data-next-up="" className="slab-border grid grid-cols-[minmax(0,1fr)] divide-y-2 divide-border rounded-2xl bg-card px-4 max-[19rem]:px-3">
      {level && <Row to={playLevelPath(game.slug, level.id)} state={FROM_PAGE} icon={<StarIcon />} text={s.starAt(level.title[locale])} />}
      {other && <Row to={gamePath(other.slug)} icon={<FaceMark game={other} className="size-9" />} text={s.another(other.title[locale])} />}
    </section>
  );
}

function Row({ to, state, icon, text }: { to: string; state?: object; icon: ReactNode; text: string }) {
  return (
    <Link to={to} state={state} className="flex min-h-14 items-center gap-3 py-2 text-body font-extrabold text-heading no-underline hover:opacity-75">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center [&>svg]:size-full">{icon}</span>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{text}</span>
      <ChevronRight aria-hidden className="size-5 shrink-0 max-[19rem]:hidden" />
    </Link>
  );
}
