import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Play } from 'lucide-react';
import { Button, Character, ChestArt, Confetti, cn, type CharacterId, type Pose } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { FaceMark, FaceSign } from '@/games/Face';
import { PROFILE_PATH, QUESTS_PATH } from '@/games/paths';
import { MyFace } from '@/avatar/MyFace';
import { useAvatar } from '@/avatar/store';
import { playEndlessPath, playLevelPath, type GameMeta } from '@/games/registry';
import { DEFAULT_PRACTICE_MIN_SCORE, dayKey, selectHearts, gamificationStrings, selectDailyGoal, selectDaysAway, selectQuests, type GamificationData, type RivalId } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';
import { playNextPath } from '@/screens/Play/next';
import { AnimalFace } from './AnimalFace';
import { Buddy } from './Buddy';
import { greeting, guestOf, type Guest } from './greetings';
import { growthOf, skyAt, type Growth, type ThingId } from './growth';
import { GoalLine, useSeenXp } from './GoalStep';
import { forgetPassed, lastPassed } from './passed';
import { ownPace, type HubEntry } from './progress';
import { QUEST_ICON } from './QuestIcons';
import { Scene, Thing, askForMeadow } from './Scene';
import { Speaker } from './Speaker';
import { GAMES_STRINGS } from './strings';
import { WARM_DAYS, lastWon, todayOf, type TodayMood } from './today';

void askForMeadow();

const MAKE_ME: Record<Locale, string> = { ro: 'Fă-ți personajul tău', en: 'Make your own character' };

const POSE: Record<TodayMood, Pose> = { first: 'wave', back: 'wave', rest: 'sleep', done: 'celebrate', again: 'cheer', new: 'point', go: 'cheer' };

/**
 * What is new today: the first of the day's quests still to do, or the chests that wait. The card was the same every day
 * but for the level's number, and on a phone the quests are a page away (from a laptop up they stand beside it).
 */
function TodayQuest({ data, now, locale }: { data: GamificationData; now: number; locale: Locale }) {
  const s = GAMES_STRINGS[locale];
  const quests = selectQuests(data, now);
  const chests = quests.filter((q) => q.done && !q.claimed).length;
  const next = quests.find((q) => !q.done);
  if (!chests && !next) return null;
  return (
    <Row to={QUESTS_PATH} data-today-quest={chests ? 'chest' : next!.id} className="lg:hidden" icon={chests ? <ChestArt fit size={32} /> : QUEST_ICON[next!.kind]}>
      {chests ? s.dayDone.chests(chests) : s.today.quest(gamificationStrings[locale].quest[next!.kind](next!.target))}
    </Row>
  );
}

/**
 * The child's meadow over the card's words, with the friend of the game played last in it, who says the card's own line
 * (aloud too, when pressed, where the device has a voice), and one more, another each day. What has come to the meadow since the hub last showed it
 * springs up once; the outline of what comes next carries the stars it still takes.
 */
function Glade({ who, pose, guest, line, growth, fresh, now, locale, still }: {
  who: CharacterId; pose: Pose; guest: Guest | null; line: string; growth: Growth; fresh: ReadonlySet<ThingId>; now: number; locale: Locale; still: boolean;
}) {
  return (
    <Scene sky={skyAt(now)} growth={growth} still={still} fresh={fresh}
      // (as high as the screen allows, so the key under it stays on a phone's first screen, the browser's own bars counted)
      className="h-[clamp(6rem,34dvh-6rem,13rem)] rounded-t-[calc(1rem-2px)] short:hidden [@media(orientation:landscape)_and_(max-height:27em)]:hidden">
      {fresh.size > 0 && !still && <Confetti fire={1} className="top-10 bottom-auto h-0" />}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2">
        <Speaker line={line} label={GAMES_STRINGS[locale].meadow.say} locale={locale}>
          <Buddy who={who} pose={fresh.size > 0 ? 'celebrate' : pose} size={104} still={still} className="[@media(max-height:700px)]:size-20" />
        </Speaker>
      </div>
      {guest && <div className={cn('absolute', guest.up ? 'top-1' : 'bottom-0', guest.side === 'left' ? 'left-[5%]' : 'right-[5%]')}><Buddy who={guest.who} pose={guest.pose} size={64} still className="[@media(max-height:700px)]:size-12" /></div>}
    </Scene>
  );
}

/**
 * The hub's first card: what to play now (`today.ts`), one tap away. The child's meadow with a friend and a line for the
 * moment, the game's picture and its next level, and a single wide key with a play sign, so a child who cannot read yet
 * knows what to press.
 */
export function TodayCard({ data, entries, now, locale, still, onOpen }: {
  data: GamificationData; entries: ReadonlyArray<HubEntry & { game: GameMeta }>; now: number; locale: Locale; still: boolean; onOpen(id: string): void;
}) {
  const s = GAMES_STRINGS[locale].today;
  const m = GAMES_STRINGS[locale].meadow;
  const { mood, entry, mode, level, eased } = todayOf(data, entries, now);
  const { game, title, progress: p } = entry;
  const goal = selectDailyGoal(data, now);
  const shown = useSeenXp(dayKey(now), goal.xpToday);
  // told once, on the first page after the run that did it
  const [passed] = useState(lastPassed);
  useEffect(() => forgetPassed, []);
  // the meadow grows by the stars alone; what has come since the hub last showed it is told on this visit to the page
  // (a child who had played before there was a meadow finds it grown, with nothing to announce)
  const growth = growthOf(entries.reduce((n, e) => n + e.progress.stars, 0));
  const [seen] = useState(() => useHub.getState().grown);
  // (with the hearts resting, that and the way they come back are what there is to say; the meadow's news waits for the next visit with hearts)
  const resting = selectHearts(data, now).adventureLocked;
  const waits = resting && seen !== null && growth.have.length > seen;
  useEffect(() => { if (!waits) useHub.getState().remember({ grown: growth.have.length }); }, [waits, growth.have.length]);
  const came = growth.have.slice(waits ? growth.have.length : seen ?? growth.have.length);
  const last = entries.reduce<(HubEntry & { game: GameMeta }) | null>((a, e) => (e.lastPlayed > (a?.lastPlayed ?? 0) ? e : a), null);
  const who = mood === 'first' ? 'tup' : (last ?? entry).game.landing.host.who;
  const heading = mood === 'go' ? greeting(who, now, locale) : s.titles[mood];
  const lead = mood === 'first' ? s.first(title) : mood === 'back' ? s.back : mood === 'rest' ? s.rest(DEFAULT_PRACTICE_MIN_SCORE)
    : mood === 'done' ? s.done : mood === 'again' ? s.again : mood === 'new' ? (!eased ? s.new : game.gentle ? s.soft : s.again) : s.goal(goal.goal - goal.xpToday);
  const what = mode === 'level' ? s.level(level, p.total) : p.best > 0 ? s.best(p.best) : s.endless;
  const grew = came.length > 0 && m.grew(came.map((t) => t.name[locale]));
  const partWay = goal.xpToday > 0 && !goal.met && !resting;
  const { next } = growth;
  const warm = mood === 'back' && mode === 'level' && (selectDaysAway(data, now) ?? 0) >= WARM_DAYS ? lastWon(data, game.id) : null;
  const look = useAvatar((a) => a.look);
  const days = Object.values(data.xp.byDay).filter((n) => n > 0).length;
  return (
    <section aria-label={s.label} data-today={mood} className="slab-border rounded-2xl bg-success-soft">
      <Glade who={who} pose={POSE[mood]} guest={mood === 'first' ? null : guestOf(who, now, growth.next?.thing.id)} line={`${heading} ${grew || lead}`} growth={growth} fresh={new Set(came.map((t) => t.id))} now={now} locale={locale} still={still} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-4 pt-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {/* (a phone on its side has no room for the meadow: the friend alone, beside the words) */}
        <Character who={who} pose={POSE[mood]} size={76} motion={!still} className="-my-1 hidden shrink-0 short:block" />
        <div className="grid min-w-0 flex-1 basis-36 gap-1">
          <h2 className="text-h3 leading-tight font-black text-balance text-heading [overflow-wrap:anywhere]">{heading}</h2>
          {/* (one thing said at a time: what is new, on the visit it came) */}
          {grew ? <p data-grew={came.at(-1)!.id} className="text-small font-extrabold text-success-text">{grew}</p> : <p className={cn('text-small font-bold text-foreground', partWay && mood === 'go' && 'low:sr-only')}>{lead}</p>}
          {/* (what today's levels have done so far. On a low phone it stands in the place of the line that says as much, or not at all, so the key
              under it stays on the first screen; from a laptop up the goal's own card is beside this one) */}
          {partWay && <GoalLine value={shown} goal={goal.goal} label={GAMES_STRINGS[locale].goal.title} className={cn('lg:hidden', (grew || mood !== 'go') && 'low:hidden')} />}
          {passed?.animal && (
            <p data-passed="" className="mt-1 flex items-center gap-2 text-small font-extrabold text-success-text">
              <AnimalFace animal={passed.animal} className="size-7 shrink-0" />
              {GAMES_STRINGS[locale].leaguePage.passed(gamificationStrings[locale].rival[passed.id as RivalId])}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className={cn('flex min-w-0 items-center gap-3 max-sm:portrait:w-full sm:flex-1 landscape:flex-1 max-[19rem]:flex-col max-[19rem]:items-start')}>
          <FaceSign game={game} className="size-14 rounded-lg" />
          <span className="grid min-w-0">
            <span className="text-body leading-tight font-black text-heading [overflow-wrap:anywhere]">{title}</span>
            <span className="text-small font-bold text-foreground tabular-nums">{what}</span>
          </span>
        </span>
        <Button asChild size="lg" className="min-w-40 max-sm:portrait:w-full max-[19rem]:min-w-0 max-[19rem]:shrink max-[19rem]:px-2">
          <Link to={mode === 'level' ? playNextPath(game.slug) : playEndlessPath(game.slug, ownPace(data, game.id))} data-pad-start=""
            aria-label={`${s.play} ${title}, ${what}`} onClick={() => onOpen(game.id)}>
            <Play aria-hidden className="fill-current" />{s.play}
          </Link>
        </Button>
      </div>
      {/* (nor before the first win: the quests and the meadow's next thing come once there is something to count) */}
      {mood !== 'first' && !resting && (mood !== 'again' || data.xp.total > 0) && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
          {/* (back after weeks: the next level is as hard as the day it was left, so an easy one stands beside it, in the place of the day's quest) */}
          {warm && <Row to={playLevelPath(game.slug, warm)} data-warm-up={warm} icon={<FaceMark game={game} className="size-8" />} onClick={() => onOpen(game.id)}>{s.warm(p.done)}</Row>}
          {next && <Row to={`${QUESTS_PATH}#poiana`} data-meadow-next={next.thing.id} icon={<Thing id={next.thing.id} className="size-8" />}>{m.next(next.left, next.thing.name[locale])}</Row>}
            {/* (nothing led to the character: one quiet line, on the first two days, while there is none and no chest waits) */}
            {!look && data.stats.wins > 0 && days <= 2 && !selectQuests(data, now).some((q) => q.done && !q.claimed)
              ? <Row to={PROFILE_PATH} data-make-me="" icon={<MyFace size={32} />}>{MAKE_ME[locale]}</Row>
              : !warm && <TodayQuest data={data} now={now} locale={locale} />}
        </div>
      )}
      </div>
    </section>
  );
}

/** A line of the card that leads to a page: its sign, its words. */
function Row({ to, icon, className, children, ...rest }: { to: string; icon: ReactNode; className?: string; children: ReactNode; onClick?: () => void; [data: `data-${string}`]: string }) {
  return (
    <Link to={to} {...rest}
      className={cn('flex min-h-11 items-center gap-3 rounded-xl text-small font-extrabold text-heading no-underline tap hover:opacity-75 max-[19rem]:gap-2', className)}>
      <span aria-hidden className="grid w-12 shrink-0 place-items-center max-[19rem]:w-7 [&>svg]:size-7">{icon}</span>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</span>
      <ChevronRight aria-hidden className="size-5 shrink-0 max-[19rem]:hidden" />
    </Link>
  );
}
