import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Play } from 'lucide-react';
import { Button, Character, ChestArt, cn, type Pose } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { GameIcon } from '@/games/icons';
import { DEFAULT_DIFFICULTY } from '@/games/kit/types';
import { QUESTS_PATH } from '@/games/paths';
import { playEndlessPath, type GameMeta } from '@/games/registry';
import { DEFAULT_PRACTICE_MIN_SCORE, gamificationStrings, selectDailyGoal, selectQuests, type GamificationData, type RivalId } from '@/platform/gamification';
import { playNextPath } from '@/screens/Play/next';
import { AnimalFace } from './AnimalFace';
import { forgetPassed, lastPassed } from './passed';
import type { HubEntry } from './progress';
import { QUEST_ICON } from './QuestIcons';
import { GAMES_STRINGS } from './strings';
import { todayOf, type TodayMood } from './today';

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
    <Link to={QUESTS_PATH} data-today-quest={chests ? 'chest' : next!.id}
      className="-my-1 flex min-h-11 items-center gap-3 rounded-xl text-small font-extrabold text-heading no-underline hover:opacity-75 max-[19rem]:gap-2 lg:hidden">
      <span aria-hidden className="grid w-12 shrink-0 place-items-center max-[19rem]:w-7 [&>svg]:size-7">{chests ? <ChestArt fit size={32} /> : QUEST_ICON[next!.kind]}</span>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{chests ? s.dayDone.chests(chests) : s.today.quest(gamificationStrings[locale].quest[next!.kind](next!.target))}</span>
      <ChevronRight aria-hidden className="size-5 shrink-0 max-[19rem]:hidden" />
    </Link>
  );
}

/**
 * The hub's first card: what to play now (`today.ts`), one tap away. Țup and a line for the moment, the game's picture
 * and its next level, and a single wide key with a play sign, so a child who cannot read yet knows what to press.
 */
export function TodayCard({ data, entries, now, locale, still, onOpen }: {
  data: GamificationData; entries: ReadonlyArray<HubEntry & { game: GameMeta }>; now: number; locale: Locale; still: boolean; onOpen(id: string): void;
}) {
  const s = GAMES_STRINGS[locale].today;
  const { mood, entry, mode, level } = todayOf(data, entries, now);
  const { game, title, progress: p } = entry;
  const goal = selectDailyGoal(data, now);
  // told once, on the first page after the run that did it
  const [passed] = useState(lastPassed);
  useEffect(() => forgetPassed, []);
  const lead = mood === 'first' ? s.first(title) : mood === 'back' ? s.back : mood === 'rest' ? s.rest(DEFAULT_PRACTICE_MIN_SCORE)
    : mood === 'done' ? s.done : mood === 'again' ? s.again : mood === 'new' ? s.new : s.goal(goal.goal - goal.xpToday);
  const what = mode === 'level' ? s.level(level, p.total) : p.best > 0 ? s.best(p.best) : s.endless;
  return (
    <section aria-label={s.label} data-today={mood} className="slab-border grid grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl bg-success-soft p-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Character who="tup" pose={POSE[mood]} size={76} motion={!still} className="-my-1 shrink-0" />
        <div className="grid min-w-0 flex-1 basis-36 gap-1">
          <h2 className="text-h3 leading-tight font-black text-balance text-heading [overflow-wrap:anywhere]">{s.titles[mood]}</h2>
          <p className="text-small font-bold text-foreground">{lead}</p>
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
          <span aria-hidden className="grid size-12 shrink-0 place-items-center [&>svg]:size-full"><GameIcon id={game.id} /></span>
          <span className="grid min-w-0">
            <span className="text-body leading-tight font-black text-heading [overflow-wrap:anywhere]">{title}</span>
            <span className="text-small font-bold text-foreground tabular-nums">{what}</span>
          </span>
        </span>
        <Button asChild size="lg" className="min-w-40 max-sm:portrait:w-full max-[19rem]:min-w-0 max-[19rem]:shrink max-[19rem]:px-2">
          <Link to={mode === 'level' ? playNextPath(game.slug) : playEndlessPath(game.slug, DEFAULT_DIFFICULTY)} data-pad-start=""
            aria-label={`${s.play} ${title}, ${what}`} onClick={() => onOpen(game.id)}>
            <Play aria-hidden className="fill-current" />{s.play}
          </Link>
        </Button>
      </div>
      {/* (nor before the first win: the quests come once there is something to count) */}
      {mood !== 'first' && mood !== 'rest' && (mood !== 'again' || data.xp.total > 0) && <TodayQuest data={data} now={now} locale={locale} />}
    </section>
  );
}
