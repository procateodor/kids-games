import type { ReactNode } from 'react';
import { Apple, Crown, Flame, Footprints, Ruler, Sparkles, Star, Target, Timer, Trophy, Zap } from 'lucide-react';
import {
  AchievementTile, BoltIcon, Button, DailyQuestCard, GemIcon, HeartIcon, LeagueEmblem, LeagueTable, ProgressBar, StatPill,
  StreakWeek, cn, type BadgeTier, type StreakDay as WeekDay,
} from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import {
  gamificationActions, gamificationStrings, selectAchievements, selectDailyGoal, selectGems, selectHearts, selectLeague,
  selectQuests, selectStreak, type AchievementId, type GamificationData, type QuestKind, type StreakDay,
} from '@/platform/gamification';
import { GAMES_STRINGS, type GamesStrings } from './strings';

/*
 * The games page's side (D-128): the four stats, then the day (goal, streak, shop), the week (league), today's quests
 * and the achievements. Everything reads the device-only gamification store; nothing here knows about a game.
 */

interface SideProps { data: GamificationData; now: number; locale: Locale }

const MIN = 60_000;
const minutesUntil = (at: number | null, now: number) => (at === null ? 0 : Math.max(1, Math.ceil((at - now) / MIN)));

/** The four counters: streak, gems, hearts and today's XP. */
export function StatsRow({ data, now, locale, className }: SideProps & { className?: string }) {
  const s = GAMES_STRINGS[locale];
  const streak = selectStreak(data, now);
  const hearts = selectHearts(data, now);
  const goal = selectDailyGoal(data, now);
  return (
    <div className={cn('flex items-center justify-between gap-2', className)}>
      <StatPill kind="streak" value={streak.current} inactive={!streak.todayDone} label={s.stats.streak} />
      <StatPill kind="gems" value={selectGems(data, now).gems} label={s.stats.gems} />
      <StatPill kind="hearts" value={hearts.hearts} label={s.stats.hearts} />
      <StatPill kind="xp" value={goal.xpToday} inactive={goal.xpToday === 0} label={s.stats.xp} />
    </div>
  );
}

export function Side({ data, now, locale }: SideProps) {
  const s = GAMES_STRINGS[locale];
  return (
    <>
      <DayCard data={data} now={now} locale={locale} s={s} />
      <LeagueCard data={data} now={now} locale={locale} s={s} />
      <QuestsCard data={data} now={now} locale={locale} s={s} />
      <AchievementsCard data={data} locale={locale} s={s} />
    </>
  );
}

function Card({ title, aside, children, className }: { title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('slab-border grid gap-4 rounded-2xl bg-card p-5', className)}>
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-h3 font-black text-heading">{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

/* ---------- the day: goal, streak, hearts and the shop ---------- */

const weekdayIndex = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return (new Date(y!, m! - 1, d!).getDay() + 6) % 7; // Monday first
};

function weekDays(week: StreakDay[], s: GamesStrings): WeekDay[] {
  return week.map((d) => {
    const { label, name } = s.days[weekdayIndex(d.day)]!;
    const state = d.isToday ? (d.done ? 'today-played' : 'today') : d.done || d.frozen ? 'played' : 'not-played';
    return { label, name, state };
  });
}

function DayCard({ data, now, s }: SideProps & { s: GamesStrings }) {
  const goal = selectDailyGoal(data, now);
  const streak = selectStreak(data, now);
  const hearts = selectHearts(data, now);
  const gems = selectGems(data, now);
  const { buyHeartRefill, buyStreakFreeze } = gamificationActions();
  return (
    <Card title={s.goal.title} aside={<span className="text-small font-extrabold text-muted-foreground tabular-nums">{goal.xpToday} / {goal.goal} XP</span>}>
      <ProgressBar value={Math.min(goal.xpToday, goal.goal)} max={goal.goal} tone="gold" size="lg" aria-label={s.goal.title} />
      <p className="text-small font-bold text-muted-foreground">{goal.met ? s.goal.done : s.goal.left(goal.goal - goal.xpToday)}</p>
      <StreakWeek
        card={false}
        stateLabels={s.dayStates}
        days={weekDays(streak.week, s)}
        message={streak.current > 0 ? s.streak.title(streak.current) : s.streak.zero}
        hint={streak.current === 0 ? undefined : streak.todayDone ? s.streak.safe : s.streak.atRisk}
      />
      <div className="grid gap-2 border-t border-border pt-4">
        <p className="flex items-center gap-2 text-small font-bold text-muted-foreground [&_svg]:size-5">
          <HeartIcon /> {hearts.nextHeartAt === null ? s.hearts.full : s.hearts.next(minutesUntil(hearts.nextHeartAt, now))}
        </p>
        <p className="flex items-center gap-2 text-small font-bold text-muted-foreground [&_svg]:size-5">
          <Snowflake /> {s.streak.freezes(streak.freezes, streak.maxFreezes)}
        </p>
        <div className="grid gap-2">
          <Button size="sm" variant="secondary" disabled={!hearts.canBuyRefill} leading={<GemIcon aria-hidden />} onClick={() => buyHeartRefill()}>
            {s.hearts.refill(hearts.refillCost)}
          </Button>
          <Button size="sm" variant="secondary" disabled={!gems.canBuyFreeze} leading={<GemIcon aria-hidden />} onClick={() => buyStreakFreeze()}>
            {s.hearts.freeze(gems.freezeCost)}
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** The streak freeze's mark: the flame under ice. */
function Snowflake() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="text-blue-500">
      <path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="m9 4 3 2 3-2M9 20l3-2 3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

/* ---------- the week: the league ---------- */

function LeagueCard({ data, now, locale, s }: SideProps & { s: GamesStrings }) {
  const g = gamificationStrings[locale];
  const league = selectLeague(data, now);
  const left = Math.max(0, league.endsAt - now);
  const days = Math.floor(left / 86_400_000);
  const hours = Math.floor((left % 86_400_000) / 3_600_000);
  const rows = league.rows.map((r) => ({ id: r.id, name: r.isPlayer ? s.league.you : g.rival[r.id as keyof typeof g.rival], xp: r.xp, you: r.isPlayer }));
  const promote = league.rows.filter((r) => r.zone === 'promote').length;
  const demote = league.rows.filter((r) => r.zone === 'demote').length;
  const { acknowledgeLeagueResult } = gamificationActions();
  const pending = league.pending;
  return (
    <Card
      title={s.league.title(g.league[league.tierId])}
      aside={<LeagueEmblem tier={league.tierId} size={40} />}
    >
      <p className="-mt-2 text-small font-bold text-muted-foreground">{s.league.endsIn(days, hours)}</p>
      {pending && (
        <div className="grid gap-3 rounded-xl bg-muted p-4">
          <p className="text-body font-extrabold text-heading">
            {g.leagueOutcome[pending.outcome](g.leagueName(league.tierId))}
          </p>
          <Button size="sm" onClick={acknowledgeLeagueResult}>{s.league.ack}</Button>
        </div>
      )}
      {league.playerXp === 0 && <p className="text-small text-muted-foreground">{s.league.unranked}</p>}
      <LeagueTable
        rows={rows}
        promote={promote}
        demote={demote}
        promoteLabel={s.league.promote}
        demoteLabel={s.league.demote}
        xpText={(xp) => `${xp.toLocaleString(locale === 'ro' ? 'ro-RO' : 'en-GB')} XP`}
        label={s.league.title(g.league[league.tierId])}
        className="-mx-1 border-0 shadow-none"
      />
    </Card>
  );
}

/* ---------- today's quests ---------- */

const QUEST_ICON: Record<QuestKind, ReactNode> = {
  xp: <BoltIcon />,
  perfectLevels: <Star className="fill-gold-500 text-gold-600" aria-hidden />,
  wins: <Target className="text-green-600" aria-hidden />,
  food: <Apple className="text-red-500" aria-hidden />,
  powerUps: <Sparkles className="text-purple-500" aria-hidden />,
  playMs: <Timer className="text-blue-500" aria-hidden />,
  combo: <Zap className="text-orange-500" aria-hidden />,
  length: <Ruler className="text-green-600" aria-hidden />,
};

function QuestsCard({ data, now, locale, s }: SideProps & { s: GamesStrings }) {
  const g = gamificationStrings[locale];
  const quests = selectQuests(data, now);
  const { claimQuest } = gamificationActions();
  const midnight = new Date(now); midnight.setHours(24, 0, 0, 0);
  const hours = Math.max(1, Math.ceil((midnight.getTime() - now) / 3_600_000));
  return (
    <Card title={s.quests.title} aside={<span className="text-small font-bold text-muted-foreground">{s.quests.resets(hours)}</span>}>
      <div className="grid gap-3">
        {quests.map((q) => {
          // time is counted in minutes on the bar, as the title says
          const scale = q.kind === 'playMs' ? MIN : 1;
          return (
            <DailyQuestCard
              key={q.id}
              icon={QUEST_ICON[q.kind]}
              title={g.quest[q.kind](q.target)}
              value={Math.floor(Math.min(q.progress, q.target) / scale)}
              max={Math.round(q.target / scale)}
              status={q.claimed ? 'claimed' : q.done ? 'ready' : 'in-progress'}
              onClaim={() => claimQuest(q.id)}
              claimLabel={s.quests.claim}
              claimedLabel={s.quests.claimed}
            />
          );
        })}
      </div>
    </Card>
  );
}

/* ---------- achievements ---------- */

const ACHIEVEMENT_ICON: Record<AchievementId, ReactNode> = {
  length: <Ruler aria-hidden />,
  levels: <Footprints aria-hidden />,
  perfect: <Crown aria-hidden />,
  streak: <Flame aria-hidden />,
  xp: <Zap aria-hidden />,
  food: <Apple aria-hidden />,
  powerUps: <Trophy aria-hidden />,
};
const BADGE: BadgeTier[] = ['bronze', 'silver', 'gold', 'legendary'];

function AchievementsCard({ data, locale, s }: Omit<SideProps, 'now'> & { s: GamesStrings }) {
  const g = gamificationStrings[locale];
  const list = selectAchievements(data);
  return (
    <Card title={s.achievements.title}>
      <div className="grid gap-3">
        {list.map((a) => (
          <AchievementTile
            key={a.id}
            icon={ACHIEVEMENT_ICON[a.id]}
            title={g.achievement[a.id].name}
            description={a.next === null ? s.achievements.tier(a.tier, a.tiers) : g.achievement[a.id].goal(a.next)}
            tier={BADGE[Math.min(BADGE.length - 1, Math.max(0, a.tier - 1))]}
            locked={a.tier === 0}
            level={a.tier || undefined}
            progress={a.next === null ? undefined : { value: a.value, max: a.next }}
          />
        ))}
      </div>
    </Card>
  );
}
