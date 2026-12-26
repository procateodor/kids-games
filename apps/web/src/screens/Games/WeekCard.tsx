import { useEffect, useId } from 'react';
import { BoltIcon, Button, Character, Confetti, FinishIcon, GemIcon, LeagueEmblem, StarIcon } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { useAppSound } from '@/platform/audio/appSound';
import { GameIcon } from '@/games/icons';
import { GAMES } from '@/games/registry';
import { LEAGUE_TIERS, gamificationActions, gamificationStrings, selectDaysAway, type GamificationData } from '@/platform/gamification';
import { useHub, type WeekNews } from '@/platform/hub/hubStore';
import { Buddy } from './Buddy';
import { Scene } from './Scene';
import { leagueUp } from './Side';
import { growthOf, skyAt } from './growth';
import { allStars } from './MyMeadow';
import { GAMES_STRINGS } from './strings';
import { AWAY_DAYS } from './today';

/**
 * The week just gone, as one picture to be proud of: the child's meadow with the friends of the games they played, a sun
 * for each day played (the days not played are not drawn, nor spoken of), and what it brought. A child back after some
 * days away is welcomed first. A step up in the league is told in the same card, so the new week opens with one good
 * thing and one key.
 */
export default function WeekCard({ news, data, now, locale, still }: { news: WeekNews; data: GamificationData; now: number; locale: Locale; still: boolean }) {
  const s = GAMES_STRINGS[locale].week;
  const league = GAMES_STRINGS[locale].league;
  const id = useId();
  const games = GAMES.filter((g) => news.games.includes(g.id));
  const friends = [...new Set(games.map((g) => g.landing.host.who))].slice(0, 3);
  const up = leagueUp(data);
  const sound = useAppSound();
  const heard = !!up;
  useEffect(() => { if (heard) sound.league(); }, [heard, sound]);
  const tier = LEAGUE_TIERS[data.league.pending?.toTier ?? 0] ?? 'bronze';
  const close = () => {
    useHub.getState().remember({ news: null });
    if (up) gamificationActions().acknowledgeLeagueResult();
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    document.getElementById('games-title')?.focus({ preventScroll: true });
  };
  return (
    <section aria-labelledby={id} data-week={news.start} className="slab-border relative rounded-2xl bg-card">
      {!still && <Confetti fire={1} className="top-16 bottom-auto h-0" />}
      <Scene sky={skyAt(now)} growth={growthOf(allStars(data))} ghost={false} still={still} className="h-[clamp(6rem,30dvh-6rem,13rem)] rounded-t-[calc(1rem-2px)]">
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-center">
          {friends.map((who, i) => <Buddy key={who} who={who} pose={(['celebrate', 'cheer', 'wave'] as const)[i]!} size={i ? 76 : 100} still={still} />)}
        </div>
      </Scene>
      <div className="grid grid-cols-[minmax(0,1fr)] justify-items-center gap-3 p-4 text-center sm:gap-4 sm:px-5">
        <div className="grid justify-items-center gap-1.5">
          <h2 id={id} className="text-h2 leading-tight font-black text-balance text-heading">{(selectDaysAway(data, now) ?? 0) >= AWAY_DAYS ? s.back : s.title}</h2>
          <p role="img" aria-label={s.days(news.days)} data-days={news.days} className="flex justify-center gap-1">
            {Array.from({ length: news.days }, (_, i) => <Character key={i} who="sori" motion={false} shadow={false} size={36} />)}
          </p>
        </div>
        {/* (in one row, so the key under it is on a phone's first screen) */}
        <ul className="grid w-full max-w-md grid-cols-3 gap-2 max-[19rem]:grid-cols-1">
          {([[s.stars, `+${news.stars}`, <StarIcon key="i" />], [s.levels, `+${news.levels}`, <FinishIcon key="i" />], [s.xp, news.xp.toLocaleString(locale === 'ro' ? 'ro-RO' : 'en-GB'), <BoltIcon key="i" />]] as const).map(([label, value, icon]) => (
            <li key={label} className="flex h-12 min-w-0 items-center justify-center gap-1.5 rounded-xl bg-muted px-2 text-body font-black whitespace-nowrap text-heading tabular-nums max-[359px]:text-small [&_svg]:size-6 [&_svg]:shrink-0">{icon}<span className="sr-only">{label}: </span>{value}</li>
          ))}
        </ul>
        <ul aria-label={s.games} className="flex flex-wrap justify-center gap-2">
          {games.map((g) => <li key={g.id} title={g.title[locale]} className="size-9 [&>svg]:size-full"><GameIcon id={g.id} /><span className="sr-only">{g.title[locale]}</span></li>)}
        </ul>
        {up && (
          <p data-league-news="promoted" className="flex w-full items-center justify-center gap-3 rounded-2xl bg-warning-soft px-3 py-2 text-left text-body leading-snug font-extrabold text-heading">
            <LeagueEmblem tier={tier} size={44} />
            <span className="min-w-0">{up.podium ? league.podium(up.rank, gamificationStrings[locale].league[tier]) : gamificationStrings[locale].leagueOutcome.promoted(gamificationStrings[locale].league[tier])}</span>
            {up.gems > 0 && <span className="flex shrink-0 items-center gap-1 text-h3 font-black [&_svg]:size-6"><GemIcon aria-hidden />+{up.gems}<span className="sr-only"> {league.gems(up.gems)}</span></span>}
          </p>
        )}
        <Button size="lg" className="min-w-[min(14rem,100%)] max-sm:w-full" data-pad-start="" onClick={close}>{s.ack}</Button>
      </div>
    </section>
  );
}
