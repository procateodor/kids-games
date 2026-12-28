import { useMemo } from 'react';
import { Link } from 'react-router';
import { BookHeart, X } from 'lucide-react';
import { Button, Character, GoalBar, LeagueEmblem, StarIcon, type CharacterId } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { fitLook } from '@/avatar/dress';
import { nameFor, nameText } from '@/avatar/names';
import { useAvatar } from '@/avatar/store';
import type { DrawerId } from '@/avatar/types';
import { nextPiece, pieceKey, starsInAll, wayTo } from '@/avatar/unlock';
import type { Closet } from '@/avatar/useCloset';
import { FaceMark } from '@/games/Face';
import { GAMES_PATH, LEAGUE_PATH, QUESTS_PATH, gamePath } from '@/games/paths';
import { GAMES } from '@/games/registry';
import { gamificationStrings, selectLeague, type GamificationData } from '@/platform/gamification';
import { MedalArt } from '@/medals/MedalArt';
import { byWorth } from '@/medals/steps';
import { useMedals } from '@/medals/store';
import { nameOf } from '@/medals/words';
import { NAMES } from '@/screens/Family/words';
import { WishWay } from './Keys';
import { PROFILE_STRINGS } from './strings';

/** How many medals stand on the card: those the child wears, else the most precious ones. */
const BEST = 3;

/**
 * The child's card, to be proud of: the character in its stance and its place, its name, the stars and the league, the
 * medals worn.
 */
export function ProfileCard({ closet, data, now, locale, friend = null }: { closet: Closet | null; data: GamificationData; now: number; locale: Locale; /** Who stands in for a child without a character. */ friend?: CharacterId | null }) {
  const s = PROFILE_STRINGS[locale];
  const g = gamificationStrings[locale];
  const { look: kept, name: given } = useAvatar();
  const w = closet?.WARDROBE;
  const look = useMemo(() => (w ? fitLook(kept, w) : null), [w, kept]);
  const stars = starsInAll(data);
  const league = selectLeague(data, now);
  const { all, worn } = useMedals(data);
  const best = worn.length ? worn : all.filter((m) => m.made).sort(byWorth).slice(0, BEST);
  return (
    <section aria-labelledby="card-title" data-card="" className="grid grid-cols-[minmax(0,1fr)] content-start gap-3">
      <h2 id="card-title" className="text-h2 font-black text-heading">{s.card.title}</h2>
      <div className="slab-border grid grid-cols-[minmax(0,1fr)] gap-4 rounded-3xl bg-card p-3 sm:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] sm:p-4">
        <div className="relative isolate aspect-[6/5] overflow-hidden rounded-2xl bg-info-soft">
          {closet && look && (
            <>
              <div aria-hidden className="absolute inset-0 -z-10"><closet.Scene look={look} /></div>
              {friend ? <Character who={friend} motion={false} className="absolute inset-x-0 bottom-0 mx-auto h-[92%] w-auto" /> : <closet.Avatar look={look} className="absolute inset-x-0 bottom-0 mx-auto h-[92%] w-auto" />}
            </>
          )}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] content-center gap-3 px-1 pb-1">
          <p className="text-h2 leading-tight font-black text-balance text-heading">{friend ? NAMES[friend] : nameText(given ?? nameFor(look?.pieces.kind ?? 'fox'), locale)}</p>
          {stars > 0 ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-body font-extrabold text-heading [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_svg]:size-7 [&_svg]:shrink-0">
              <li><StarIcon aria-hidden />{s.card.stars(stars)}</li>
              {league.playerXp > 0 && <li><LeagueEmblem tier={league.tierId} size={28} aria-hidden /><Link to={LEAGUE_PATH} className="tap -my-2 inline-block rounded-lg py-2.5 underline-offset-4 hover:underline">{g.leagueName(league.tierId)}</Link></li>}
            </ul>
          ) : <p className="text-body font-bold text-foreground">{s.card.empty}</p>}
        </div>
        {/* (in a row of their own: beside the picture three stood as two and one) */}
        {best.length > 0 && (
          <ul aria-label={s.card.best} className="grid grid-cols-[repeat(auto-fit,minmax(min(5.5rem,100%),1fr))] gap-x-2 gap-y-3 sm:col-span-2">
            {best.map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)] content-start justify-items-center gap-1 text-center">
                <MedalArt id={a.id} made={a.made} size={64} />
                <span className="text-caption leading-tight font-extrabold text-balance text-foreground">{nameOf(a, locale)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/** The long wish the child chose to save for, and how far along it is. A press shows it on the character again. Gone once it is theirs. */
export function MyWish({ closet, data, locale, onShow }: { closet: Closet | null; data: GamificationData; locale: Locale; onShow(key: string): void }) {
  const s = PROFILE_STRINGS[locale];
  const { look: kept, won, wish, saveFor } = useAvatar();
  if (!closet || !wish || won.includes(wish)) return null;
  const [drawer, id] = wish.split('/') as [DrawerId, string];
  const piece = closet.WARDROBE.drawers[drawer]?.find((p) => p.id === id);
  if (!piece?.need) return null;
  const way = wayTo(piece.need, data);
  const name = piece.name[locale];
  return (
    <section aria-labelledby="wish-title" data-wish={id} className="grid grid-cols-[minmax(0,1fr)] content-start gap-3">
      <h2 id="wish-title" className="text-h2 font-black text-heading">{s.wish.mine}</h2>
      <div className="flex items-center gap-1 rounded-2xl bg-card slab-border">
        <button type="button" aria-label={`${name}. ${s.have(way)}`} onClick={() => onShow(pieceKey(drawer, id))} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl p-3 text-left tap hover:bg-muted max-[19rem]:flex-wrap">
          <span aria-hidden className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted"><closet.PieceArt drawer={drawer} id={id} look={fitLook(kept, closet.WARDROBE)} size={drawer === 'scene' ? 64 : 56} /></span>
          <WishWay name={name} {...way} locale={locale} s={s} />
        </button>
        <Button variant="ghost" size="icon" aria-label={s.wish.drop} title={s.wish.drop} data-drop="" onClick={() => saveFor(null)}><X aria-hidden /></Button>
      </div>
    </section>
  );
}

/** The thing for the character that is nearest to being won, with the way to it. */
export function NextPiece({ closet, data, locale }: { closet: Closet | null; data: GamificationData; locale: Locale }) {
  const s = PROFILE_STRINGS[locale];
  const { look: kept, won } = useAvatar();
  const w = closet?.WARDROBE;
  const look = useMemo(() => (w ? fitLook(kept, w) : null), [w, kept]);
  const next = useMemo(() => (w ? nextPiece(w, data, won) : null), [w, data, won]);
  if (!closet || !look || !next) return null;
  const game = GAMES.find((x) => x.id === next.way.game);
  const title = game?.title[locale] ?? '';
  return (
    <section aria-labelledby="next-piece-title" className="grid grid-cols-[minmax(0,1fr)] content-start gap-3">
      <h2 id="next-piece-title" className="text-h2 font-black text-heading">{s.card.next}</h2>
      <Link to={next.way.pages ? `${QUESTS_PATH}#album` : game ? gamePath(game.slug) : GAMES_PATH} data-next-piece={next.piece.id} className="slab-border flex items-center gap-3 rounded-2xl bg-card p-3 tap hover:bg-muted max-[19rem]:flex-wrap">
        <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-xl bg-muted"><closet.PieceArt drawer={next.drawer} id={next.piece.id} look={look} size={54} /></span>
        <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-1 [overflow-wrap:anywhere] max-[19rem]:basis-full">
          <span className="text-body leading-tight font-black text-heading">{next.piece.name[locale]}</span>
          <span className="flex items-center gap-1.5 text-small leading-snug font-bold text-foreground [&_svg]:size-5 [&_svg]:shrink-0">{game && <FaceMark game={game} className="size-6" />}{s.left(next.way, title)}</span>
          <span aria-hidden><GoalBar size="sm" value={next.way.have} max={next.way.of} label="" end={next.way.pages ? <BookHeart className="relative -ml-1 size-6 text-purple-500" /> : <StarIcon className="relative -ml-1 size-6" />} /></span>
        </span>
      </Link>
    </section>
  );
}
