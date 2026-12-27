import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { BoltIcon, Button, ChestArt, Confetti, FlameIcon } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { MedalArt } from '@/medals/MedalArt';
import type { MedalView } from '@/medals/steps';
import { MEDAL_WORDS } from '@/medals/words';
import { useAppSound } from '@/platform/audio/appSound';
import { gamificationStrings, type LeagueRow, type RivalId } from '@/platform/gamification';
import { AnimalFace } from '@/screens/Games/AnimalFace';
import { DayMeadow } from '@/screens/Games/DayMeadow';
import { GAMES_STRINGS } from '@/screens/Games/strings';

/** What the day has brought by the time its goal is reached. */
export interface DayNews { xp: number; streak: number; chests: number; medals: readonly MedalView[]; passed: LeagueRow | null }

/**
 * The day's goal reached: once a day, as the child leaves the run that did it. On the play screen the news was a green
 * dot in the bar for half a second, then blurred under the result. Here it is said in full, with the flame, a rival
 * passed and the chests that wait, and it is a good place to stop: „Gata pe azi” stands beside „Mai departe”, which
 * goes on to what the child had pressed.
 */
export function DayDone({ news, locale, still, calm = false, onMore, onStop }: { news: DayNews; locale: Locale; still: boolean; /** Right after a level lost: no confetti. */ calm?: boolean; onMore(): void; onStop(): void }) {
  const s = GAMES_STRINGS[locale];
  const more = useRef<HTMLButtonElement>(null);
  const sound = useAppSound();
  useEffect(() => { more.current?.focus({ preventScroll: true }); sound.dayDone(); }, [sound]);
  const lines = [
    { key: 'xp', icon: <BoltIcon />, text: s.dayDone.xp(news.xp) },
    ...(news.medals.length ? [{ key: 'medals', icon: <MedalArt id={news.medals[0]!.id} made={news.medals[0]!.made} size={36} />, text: MEDAL_WORDS[locale].news(news.medals.length) }] : []),
    ...(news.streak > 1 ? [{ key: 'streak', icon: <FlameIcon />, text: s.rewards.streak(news.streak) }] : []),
    ...(news.passed?.animal ? [{ key: 'passed', icon: <AnimalFace animal={news.passed.animal} />, text: s.leaguePage.passed(gamificationStrings[locale].rival[news.passed.id as RivalId]) }] : []),
    ...(news.chests > 0 ? [{ key: 'chests', icon: <ChestArt fit size={32} />, text: s.dayDone.chests(news.chests) }] : []),
  ];
  return (
    <main className="grid size-full grid-cols-[minmax(0,28rem)] justify-center overflow-auto p-4 max-[359px]:p-2 [align-content:safe_center] sm:p-6 short:grid-cols-[minmax(0,42rem)] short:p-3">
      <section aria-labelledby="day-done-title" className="slab-border relative grid w-full min-w-0 grid-cols-[minmax(0,1fr)] justify-items-center gap-4 rounded-3xl bg-card p-[20px] text-center [overflow-wrap:anywhere] max-[359px]:gap-2 max-[359px]:p-[14px] sm:p-[32px] short:gap-2 short:p-[16px]">
        {!still && !calm && <Confetti fire={1} className="top-16 bottom-auto h-0" />}
        {/* the child's own meadow, with what came to it today */}
        <DayMeadow locale={locale} still={still} className="h-36 w-full rounded-2xl max-[359px]:h-24 short:hidden" />
        <h1 id="day-done-title" className="text-h1 leading-tight font-black text-balance text-heading short:text-h2">{s.dayDone.title}</h1>
        <ul className="grid w-full grid-cols-[minmax(0,1fr)] gap-2 short:grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]">
          {lines.map((l) => (
            <li key={l.key} data-news={l.key} className="flex min-h-12 items-center gap-3 rounded-2xl bg-muted px-4 py-2 text-left text-body font-extrabold text-heading short:min-h-10 short:py-1 short:text-small">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center [&>svg]:size-8">{l.icon}</span>{l.text}
            </li>
          ))}
        </ul>
        <p className="text-body text-muted-foreground short:text-small">{s.dayDone.lead}</p>
        <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-3 short:grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] [&_button]:h-auto [&_button]:min-h-14 [&_button]:py-3 [&_button]:whitespace-normal max-sm:[&_button]:px-[16px] short:[&_button]:min-h-12 short:[&_button]:py-2">
          <Button ref={more} size="lg" block data-pad-main="" trailing={<ArrowRight aria-hidden />} onClick={onMore}>{s.dayDone.more}</Button>
          <Button size="lg" block variant="secondary" data-pad-back="" onClick={onStop}>{s.dayDone.stop}</Button>
        </div>
      </section>
    </main>
  );
}
