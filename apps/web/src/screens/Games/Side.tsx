import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Apple, ChevronsUp, Crown, Flame, Footprints, Gamepad2, Infinity as InfinityIcon, Play, Ruler, Sticker, Trophy, Zap } from 'lucide-react';
import { LeagueEnd, leagueEnd } from './LeagueEnd';
import { QUEST_ICON } from './QuestIcons';
import {
  AchievementTile, BoltIcon, Button, Character, ChestArt, Confetti, FlameIcon, FlameShieldIcon, GoalBar, DailyQuestCard, GemIcon, HeartIcon, LeagueEmblem, LeagueLadder, LeagueTable, Popover,
  PopoverContent, PopoverTrigger, RewardDialog, STICKER_BORDER, SegmentedControl, SegmentedControlItem, StarIcon, StatPill, StreakWeek, cn, type BadgeTier, type StreakDay as WeekDay,
  flyTo, formatCount,
} from '@poiana/ui';
import { useReducedMotionConfig } from 'motion/react';
import type { Locale } from '@poiana/shared';
import {
  DAILY_GOALS, LEAGUE_TIERS, gamificationActions, gamificationStrings, selectAchievements, selectDailyGoal, selectGems, selectHearts, selectLeague,
  selectQuests, selectStreak, nextRival, type AchievementId, type GamificationData, type LeagueView, type RivalId, type StreakDay,
  useGamificationStore,
} from '@/platform/gamification';
import { useAppSound } from '@/platform/audio/appSound';
import { ToMe, YourRow } from '@/avatar/ToMe';
import { MyFace } from '@/avatar/MyFace';
import { useAvatar } from '@/avatar/store';
import { AnimalFace } from './AnimalFace';
import { forgetPassed, lastPassed } from './passed';
import { GAMES_STRINGS, type GamesStrings } from './strings';
import { timeLeft } from '@/platform/i18n/duration';
import { LEAGUE_PATH, PROFILE_PATH, QUESTS_PATH, gamePath, playEndlessPath } from '@/games/paths';
import { GameIcon } from '@/games/icons';
import { sentPace } from './progress';
import { boostGame, questGame } from './questGame';
import { holdGems, useHeldGems } from './heldGems';
import { useHub } from '@/platform/hub/hubStore';

/*
 * The games' gamification (D-128), laid out as Duolingo lays out its own: each big part has a page (the games, the
 * week's league, today's quests with the achievements), and every page keeps a narrow right-hand panel with the four
 * counters and short cards that lead to the others. Everything reads the device-only gamification store; nothing here
 * knows about a game.
 */

interface SideProps { data: GamificationData; now: number; locale: Locale }
type Part = SideProps & { s: GamesStrings };
/** The games' pages: the games (and each game's own page), the league, and the quests. */
export type GamesPage = 'games' | 'league' | 'quests' | 'me';

const MIN = 60_000;
/** The time until a moment, as a countdown says it (D-173: the two largest units, never „0 h”). */
const until = (at: number | null, now: number, locale: Locale) => timeLeft(at === null ? 0 : at - now, locale);

/**
 * The four counters: streak, gems, hearts and today's XP. Each is a key: hovering it (a mouse), tapping it or pressing
 * Enter opens its card, as Duolingo's do: the streak and its week (and the freezes), the gems (and what they buy), the
 * hearts (and the refill), and today's goal.
 */
export function StatsRow({ data, now, locale, className }: SideProps & { className?: string }) {
  const s = GAMES_STRINGS[locale];
  const p = { data, now, locale, s };
  const streak = selectStreak(data, now);
  const hearts = selectHearts(data, now);
  const goal = selectDailyGoal(data, now);
  const gems = selectGems(data, now).gems;
  const held = useHeldGems((h) => h.held);
  // how much of the row's width a number's size may take: less once the four numbers are long together. After some weeks
  // of play („23”, „1,2 K”, „120”) the XP stood alone on a second line on every phone up to 390 px and on a tablet
  const signs = [streak.current, gems, hearts.hearts, goal.xpToday].map((n) => formatCount(n, locale)).join('').length;
  const fit = Math.min(6.5, 68 / signs);
  return (
    // the counters' numbers and signs shrink a little with the row (a 320 px phone, the laptop's narrow column), and in
    // the last resort the row wraps instead of running off the screen (D-176: a long streak and many gems pushed it 80 px
    // past a 320 px phone and squeezed the signs to nothing)
    <div style={{ '--fit': `${fit.toFixed(2)}cqi` } as CSSProperties}
      className={cn('flex flex-wrap items-center justify-between gap-y-1 [container-type:inline-size]',
      '[&_[data-slot=stat-pill]]:text-[clamp(1.0625rem,var(--fit),var(--text-h2))] [&_[data-slot=stat-pill]_svg]:size-[clamp(1.375rem,var(--fit)*1.3,1.75rem)]', className)}>
      <StatMenu label={s.stats.streak(streak.current)} tone="orange"
        pill={<StatPill kind="streak" value={streak.current} inactive={!streak.todayDone} announce={false} />}>
        <StreakPanel {...p} />
      </StatMenu>
      <StatMenu label={s.stats.gems(gems)} tone="blue" pill={<StatPill kind="gems" value={gems - held} announce={false} />}>
        <GemsPanel {...p} />
      </StatMenu>
      <StatMenu label={s.stats.hearts(hearts.hearts)} tone="red" pill={<StatPill kind="hearts" value={hearts.hearts} announce={false} />}>
        <HeartsPanel {...p} />
      </StatMenu>
      <StatMenu label={s.stats.xp(goal.xpToday)} tone="gold" pill={<StatPill kind="xp" value={goal.xpToday} inactive={goal.xpToday === 0} announce={false} />}>
        <XpPanel {...p} />
      </StatMenu>
    </div>
  );
}

/**
 * A card's colour, from its band: the arrow (fill and line) and the line round the whole card take it, so the card reads
 * as one shape in its counter's colour (D-136). Full class names, so Tailwind sees them.
 */
const CARD_TONE = {
  orange: { arrow: 'fill-orange-500 stroke-orange-500', edge: 'shadow-[inset_0_0_0_2px_var(--color-orange-500)]' },
  blue: { arrow: 'fill-blue-500 stroke-blue-500', edge: 'shadow-[inset_0_0_0_2px_var(--color-blue-500)]' },
  red: { arrow: 'fill-red-500 stroke-red-500', edge: 'shadow-[inset_0_0_0_2px_var(--color-red-500)]' },
  gold: { arrow: 'fill-gold-500 stroke-gold-500', edge: 'shadow-[inset_0_0_0_2px_var(--color-gold-500)]' },
} as const;

/** A counter as a key with its card: open on a mouse's hover (a short wait each way, so passing over does nothing), on a tap or on Enter. */
function StatMenu({ label, pill, tone, children }: { label: string; pill: ReactNode; /** The colour of the card's band. */ tone: keyof typeof CARD_TONE; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  // opened by a mouse's hover: closing does not hand the focus back to the key (no stray focus ring)
  const hovered = useRef(false);
  // the mouse has come onto the key and not moved on it yet: a page that scrolls or changes under a mouse at rest also
  // „enters” it, and opened a card over the levels that nobody had asked for
  const arrived = useRef(false);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const later = (next: boolean, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { if (next) hovered.current = true; setOpen(next); }, ms);
  };
  const mouse = (e: React.PointerEvent) => e.pointerType === 'mouse';
  return (
    <Popover open={open} onOpenChange={(o) => { if (o) hovered.current = false; setOpen(o); }}>
      <PopoverTrigger aria-label={label}
        onPointerEnter={(e) => { arrived.current = mouse(e); }}
        onPointerMove={() => { if (arrived.current) { arrived.current = false; later(true, 120); } }}
        onPointerLeave={(e) => { arrived.current = false; if (mouse(e)) later(false, 220); }}
        // a click on a key whose card the hover has just opened keeps the card (it shut in the child's face); the next one closes it
        onClick={(e) => { window.clearTimeout(timer.current); if (open && hovered.current) { e.preventDefault(); hovered.current = false; } }}
        className="group/stat grid min-h-11 place-items-center rounded-xl px-1.5 outline-offset-2 transition-colors hover:bg-muted data-[state=open]:bg-muted min-[360px]:px-2">
        {/* a counter is a key: it sinks a little under the finger and springs back (D-180); the key's own box stays put */}
        <span className="grid place-items-center transition-[scale] duration-150 ease-(--ease-spring) group-active/stat:scale-92 group-active/stat:duration-75 motion-reduce:transition-none">{pill}</span>
      </PopoverTrigger>
      <PopoverContent aria-label={label} arrowClassName={CARD_TONE[tone].arrow} align="end" collisionPadding={12} className="w-[22rem] max-w-[calc(100vw-1.5rem)] border-0 p-0"
        onPointerEnter={(e) => { if (mouse(e)) window.clearTimeout(timer.current); }}
        onPointerLeave={(e) => { if (mouse(e)) later(false, 220); }}
        // (opened by a key or a tap, the card takes the focus, so Tab goes on to its shop's keys: from the counter it went on
        // to the page, and the card at the end of the page could not be reached)
        onOpenAutoFocus={(e) => { e.preventDefault(); if (!hovered.current) (e.currentTarget as HTMLElement).focus({ preventScroll: true }); }}
        onCloseAutoFocus={(e) => { if (hovered.current) e.preventDefault(); }}>
        {/* the card's corners clip its band (the arrow stays outside, pointing at the counter in the band's colour). The
            card's line is an inset shadow in the band's own colour: over the band it disappears into it, and round the
            plain part below it carries the colour on */}
        {/* never taller than the room the screen leaves under the counter: on a phone held sideways the card scrolls (D-153) */}
        <div className={cn('max-h-[calc(var(--radix-popover-content-available-height,100dvh)-0.75rem)] overflow-x-hidden overflow-y-auto rounded-[inherit] [scrollbar-width:thin]', CARD_TONE[tone].edge)}>{children}</div>
      </PopoverContent>
    </Popover>
  );
}

/** A counter's own icon, big, on its card's coloured band (the same sticker as the counter, with its white border). */
function BandIcon({ children, dim = false }: { children: ReactNode; dim?: boolean }) {
  return <span aria-hidden className={cn('grid shrink-0 place-items-center max-[19rem]:hidden [&_svg]:size-16', STICKER_BORDER, dim && 'opacity-70 grayscale')}>{children}</span>;
}

/** The streak's card: an orange band with the streak, a word about it and a big flame, the week on white, then the freezes. */
function StreakPanel({ data, now, locale, s }: Part) {
  const streak = selectStreak(data, now);
  const gems = selectGems(data, now);
  const { buyStreakFreeze } = gamificationActions();
  return (
    <div className="grid">
      <div data-bright-surface="" className="grid gap-4 bg-orange-500 p-5 text-white">
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-1">
            <p className="text-h2 font-black leading-tight">{streak.current > 0 ? s.streak.title(streak.current) : s.streak.zero}</p>
            {streak.current > 0 && <p className="text-small font-bold">{streak.todayDone ? s.streak.safe : s.streak.atRisk(streak.current + 1)}</p>}
            {/* the longest streak stays the child's, whatever came after it */}
            {streak.longest > Math.max(1, streak.current) && <p className="text-small font-bold">{s.streak.best(streak.longest)}</p>}
          </div>
          <BandIcon dim={!streak.todayDone}><FlameIcon /></BandIcon>
        </div>
        <StreakWeek card={false} stateLabels={s.dayStates} days={weekDays(streak.week, s)} className="rounded-2xl bg-card p-4 text-foreground" />
      </div>
      <div className="grid gap-3 p-5">
        <p className="text-small text-muted-foreground">{s.streak.freezesAbout}</p>
        <ShopLine icon={<FlameShieldIcon />} text={s.streak.freezes} detail={s.streak.freezesCount(streak.freezes, streak.maxFreezes)}
          buy={s.hearts.freeze(gems.freezeCost)} cost={gems.freezeCost} gems={gems.gems} full={streak.freezes >= streak.maxFreezes} locale={locale} onBuy={() => buyStreakFreeze()} />
      </div>
    </div>
  );
}

/** The gems' card: a chest, how many, where they come from, and what they buy. */
function GemsPanel({ data, now, locale, s }: Part) {
  const gems = selectGems(data, now);
  const hearts = selectHearts(data, now);
  const streak = selectStreak(data, now);
  const { buyHeartRefill, buyStreakFreeze } = gamificationActions();
  const game = boostGame(useHub((h) => h.played));
  return (
    <div className="grid">
      {/* as the streak's and the XP's cards: a band in the counter's colour with its own icon, big */}
      <div data-bright-surface="" className="flex items-start justify-between gap-4 bg-blue-500 p-5 text-white">
        <div className="grid gap-1">
          <p className="text-h2 font-black leading-tight">{s.pop.gemsHave(gems.gems)}</p>
          <p className="text-small font-bold">{s.pop.gemsTitle}</p>
        </div>
        <BandIcon><GemIcon /></BandIcon>
      </div>
      <div className="grid gap-4 p-5">
      <p className="text-small text-muted-foreground">{s.pop.gemsEarn}</p>
      <div className="grid gap-2">
        <ShopLine icon={<HeartIcon />} text={s.hearts.refillTitle} detail={hearts.nextHeartAt === null ? s.hearts.full : s.hearts.next(until(hearts.nextHeartAt, now, locale))}
          buy={s.hearts.refill(hearts.refillCost)} cost={hearts.refillCost} gems={gems.gems} full={hearts.hearts >= hearts.max} locale={locale} onBuy={() => buyHeartRefill()} />
        <ShopLine icon={<FlameShieldIcon />} text={s.streak.freezes} detail={s.streak.freezesCount(streak.freezes, streak.maxFreezes)}
          buy={s.hearts.freeze(gems.freezeCost)} cost={gems.freezeCost} gems={gems.gems} full={streak.freezes >= streak.maxFreezes} locale={locale} onBuy={() => buyStreakFreeze()} />
        {/* the hearts and the shields are full most of the time, and thousands of gems lay unspent: the boosts are what
            else they buy, on the start panel of an endless run; the key leads to the one of the game played last */}
        <div className="flex items-center gap-3 rounded-xl border-2 border-border p-3 max-[19rem]:flex-wrap">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted [&>svg]:size-7"><GameIcon id={game.id} /></span>
          <p className="grid min-w-0 flex-1 leading-snug">
            <span className="text-small font-extrabold text-heading">{s.pop.boosts}</span>
            <span className="text-small font-bold text-muted-foreground">{s.pop.boostsAbout}</span>
          </p>
          <Button asChild size="sm" variant="secondary" className="max-[19rem]:w-full">
            <Link to={playEndlessPath(game.slug, sentPace(data, game.id))} data-boosts={game.id} aria-label={s.pop.boostsPlay(game.title[locale])}><Play aria-hidden className="fill-current" /></Link>
          </Button>
        </div>
      </div>
      </div>
    </div>
  );
}

/** The hearts' card: the hearts in a row, what they are for, and the refill with the wait for the next heart under its name (two lines, as the freeze's). */
function HeartsPanel({ data, now, locale, s }: Part) {
  const hearts = selectHearts(data, now);
  const { buyHeartRefill } = gamificationActions();
  return (
    <div className="grid grid-cols-1">
      {/* as the other counters' cards: a band in the counter's colour with its own icon, big; the hearts in a row on white */}
      <div data-bright-surface="" className="flex items-start justify-between gap-4 bg-red-500 p-5 text-white">
        <div className="grid gap-1">
          <p className="text-h2 font-black leading-tight">{s.pop.heartsHave(hearts.hearts, hearts.max)}</p>
          <p className="text-small font-bold">{s.pop.heartsTitle}</p>
        </div>
        <BandIcon><HeartIcon /></BandIcon>
      </div>
      <div className="grid grid-cols-1 gap-4 p-5">
        <div aria-hidden className="flex justify-between rounded-2xl bg-muted p-3">
          {Array.from({ length: hearts.max }, (_, i) => (
            // a refill is seen: the hearts that come back spring up one after another (they turned red all at once)
            <HeartIcon key={i} style={{ transitionDelay: `${Math.max(0, i - 1) * 50}ms` }}
              className={cn('size-9 max-[19rem]:size-5 transition-[scale,opacity] duration-300 ease-(--ease-spring)', i >= hearts.hearts && 'scale-85 opacity-30 grayscale')} />
          ))}
        </div>
        <p className="text-small text-muted-foreground">{s.pop.heartsAbout}</p>
        <ShopLine icon={<HeartIcon />} text={s.hearts.refillTitle} detail={hearts.nextHeartAt === null ? s.hearts.full : s.hearts.next(until(hearts.nextHeartAt, now, locale))}
          buy={s.hearts.refill(hearts.refillCost)} cost={hearts.refillCost} gems={selectGems(data, now).gems} full={hearts.hearts >= hearts.max} locale={locale} onBuy={() => buyHeartRefill()} />
      </div>
    </div>
  );
}

/** Today's goal as a quest row (Duolingo's): the bolt, „Câștigă 20 de XP”, and the bar that ends before its chest. */
function GoalRow({ data, now, s, note = true }: Part & { note?: boolean }) {
  const goal = selectDailyGoal(data, now);
  return (
    <div className="grid gap-2">
      {/* the icon sits at the top of the row, by the title (as the quests') */}
      <div className="flex items-start gap-4 max-[19rem]:flex-col max-[19rem]:items-stretch max-[19rem]:gap-1">
        <span className="grid size-12 shrink-0 place-items-center"><BoltIcon className="size-10" /></span>
        <div className="grid min-w-0 flex-1 gap-2">
          <p className="text-body font-extrabold leading-snug text-heading">{s.goal.earn(goal.goal)}</p>
          <GoalBar value={goal.xpToday} max={goal.goal} label={s.goal.title} end={<ChestArt fit size={34} className="h-auto w-[2.125rem]" state={goal.met ? 'open' : 'closed'} />} />
          {note && <p className="text-small font-bold text-muted-foreground">{goal.met ? s.goal.done : s.goal.left(goal.goal - goal.xpToday)}</p>}
        </div>
      </div>
    </div>
  );
}

/** The daily goal's card in the panel: its title, then the goal row. */
function GoalBody(p: Part) {
  return (
    <div className="grid gap-3 p-5 max-[19rem]:p-3">
      <p className="text-h3 font-black text-heading">{p.s.goal.title}</p>
      <GoalRow {...p} />
    </div>
  );
}

/** Today's XP card: a gold band with the XP so far and an outlined bolt, then today's goal. */
function XpPanel(p: Part) {
  const goal = selectDailyGoal(p.data, p.now);
  return (
    <div className="grid">
      <div data-bright-surface="" className="flex items-start justify-between gap-4 bg-gold-500 p-5 text-night-950">
        <div className="grid gap-1">
          <p className="text-h2 font-black leading-tight">{p.s.pop.xpToday(goal.xpToday)}</p>
          <p className="text-small font-bold">{goal.met ? p.s.goal.done : p.s.goal.left(goal.goal - goal.xpToday)}</p>
        </div>
        <BandIcon><BoltIcon /></BandIcon>
      </div>
      <div className="grid gap-3 p-5">
        <p className="text-h3 font-black text-heading">{p.s.goal.title}</p>
        <GoalRow {...p} note={false} />
        <GoalPicker goal={goal.goal} label={p.s.goal.change} />
      </div>
    </div>
  );
}

/** The goal is the child's to pick, of the four there are (it stood at 20 XP, a single level, with no way to change it). */
function GoalPicker({ goal, label }: { goal: number; label: string }) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <p id={id} className="text-small font-bold text-muted-foreground">{label}</p>
      <SegmentedControl size="sm" block aria-labelledby={id} value={String(goal)} onValueChange={(v) => gamificationActions().setDailyGoal(Number(v))}>
        {DAILY_GOALS.map((n) => <SegmentedControlItem key={n} value={String(n)} aria-label={`${n} XP`} className="min-w-0 px-0 tabular-nums">{n}</SegmentedControlItem>)}
      </SegmentedControl>
    </div>
  );
}

/**
 * The right-hand panel under the counters (and a game's own card): the league in short (not on the leaderboard's own
 * page), today's goal, then today's quests, each leading to its page. The streak, the gems and the hearts
 * live in their counters' cards. The league's page explains the league instead; the quests' page leaves the quests out (they are its content).
 */
export function SidePanel({ data, now, locale, page, brief = false }: SideProps & {
  page: GamesPage;
  /** Only today's goal: for a page whose own card already leads the column (a game's page, D-135). The league and the quests are a tab away. */
  brief?: boolean;
}) {
  const s = GAMES_STRINGS[locale];
  const p = { data, now, locale, s };
  return (
    <>
      {page !== 'league' && !brief && <LeagueCard {...p} />}
      <section className="slab-border overflow-hidden rounded-2xl bg-card"><GoalBody {...p} /></section>
      {page !== 'quests' && !brief && (
        <Card title={s.quests.title} aside={<SeeLink to={QUESTS_PATH}>{s.questsPage.seeAll}</SeeLink>}>
          <QuestList {...p} />
        </Card>
      )}
    </>
  );
}

function Card({ title, aside, children }: { title: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="slab-border grid grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl bg-card p-5 max-[19rem]:p-3">
      <header className="flex items-center justify-between gap-3 max-[19rem]:flex-wrap">
        <h2 className="text-h3 font-black text-heading">{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** A card's way to its page („Vezi toate”): small blue words, never underlined (it darkens under a pointer). */
export function SeeLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="-mx-2 -my-3 shrink-0 rounded-md px-2 py-3 text-small font-extrabold uppercase tracking-[0.06em] text-link no-underline tap hover:opacity-75">
      {children}
    </Link>
  );
}

/* ---------- the league, in short ---------- */

function LeagueCard({ data, now, locale, s }: Part) {
  const g = gamificationStrings[locale];
  const league = selectLeague(data, now);
  const ranked = league.playerXp > 0;
  const end = leagueEnd(now, locale);
  return (
    <Card title={s.league.title(g.league[league.tierId])} aside={<SeeLink to={LEAGUE_PATH}>{s.leaguePage.see}</SeeLink>}>
      <div className="flex items-center gap-4 max-[19rem]:flex-col max-[19rem]:items-start">
        <LeagueEmblem tier={league.tierId} size={52} />
        <div className="grid gap-0.5">
          <p className="text-body font-extrabold text-heading">{ranked ? `${s.leaguePage.placeIs} ${league.playerRank}` : end.text}</p>
          <p className="text-small text-muted-foreground">{ranked ? aheadLine(league, locale) : s.league.unranked}</p>
        </div>
      </div>
      {/* (from Friday on the short card says it too) */}
      {ranked && end.tone !== 'calm' && <LeagueEnd now={now} locale={locale} />}
    </Card>
  );
}

/**
 * The one just ahead and what passes them: always the next step up, never how near the end of the table is. From the
 * first place (where a child who plays every day stands all week) the next step is their own last week, once half of it
 * is there: on a Monday it is too far to be a step.
 */
function aheadLine(league: LeagueView, locale: Locale): string {
  const s = GAMES_STRINGS[locale].leaguePage;
  const next = nextRival(league);
  if (next) return s.next(next.xp, gamificationStrings[locale].rival[next.rival.id as RivalId]);
  if (league.lastWeekXp === 0 || league.playerXp * 2 < league.lastWeekXp) return s.first;
  const left = league.lastWeekXp - league.playerXp;
  return `${s.first} ${left >= 0 ? s.lastWeek(left + 1) : s.lastWeekPassed}`;
}

/* ---------- the day: goal, streak, and the shop ---------- */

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

/**
 * One line of the shop: what you have, and a small key with the price that buys more (named in full for screen readers).
 * A key greyed for want of gems says how many are missing: it was grey with no reason beside it.
 */
function ShopLine({ icon, text, detail, buy, cost, gems, full, locale, onBuy }: {
  icon: ReactNode; text: string; /** A second line under it (how many). */ detail: string; buy: string; cost: number;
  /** The gems there are. */ gems: number; /** There is nothing left to buy. */ full: boolean; locale: Locale; onBuy(): void;
}) {
  const short = !full && gems < cost;
  const sound = useAppSound();
  return (
    <div className="flex items-center gap-3 rounded-xl border-2 border-border p-3 max-[19rem]:flex-wrap">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted [&_svg]:size-6">{icon}</span>
      <p className="grid min-w-0 flex-1 leading-snug">
        <span className="text-small font-extrabold text-heading">{text}</span>
        <span className="text-small font-bold text-muted-foreground">{detail}</span>
        {short && <span className="text-small font-bold text-muted-foreground">{GAMES_STRINGS[locale].short(cost - gems)}</span>}
      </p>
      <Button size="sm" variant="secondary" className="max-[19rem]:w-full" disabled={full || short} aria-label={buy} title={buy} leading={<GemIcon aria-hidden className={STICKER_BORDER} />} onClick={() => { onBuy(); sound.paid(); }}>
        {cost}
      </Button>
    </div>
  );
}

/* ---------- the week: the league ---------- */

/**
 * The league's page: the tiers around this week's (the ones passed in colour, the ones ahead locked), its name as the
 * page's title, the time left, the outcome of last week if it waits to be seen, and the whole table.
 */
export function LeagueBoard({ data, now, locale, titleId, still = false }: SideProps & { titleId: string; still?: boolean }) {
  const s = GAMES_STRINGS[locale];
  const g = gamificationStrings[locale];
  const league = selectLeague(data, now);
  const mine = useAvatar((a) => !!a.look);
  const rows = league.rows.map((r) => ({
    id: r.id, name: r.isPlayer ? <YourRow you={s.league.you} locale={locale} /> : g.rival[r.id as RivalId], xp: r.xp, you: r.isPlayer,
    // (their faces: a child who cannot read yet met fourteen initials)
    avatar: r.animal ? <AnimalFace animal={r.animal} /> : <span className="grid size-full place-items-center bg-gold-500/25 [&_svg]:size-8!">{mine ? <MyFace size={44} /> : <StarIcon />}</span>,
  }));
  const promote = league.rows.filter((r) => r.zone === 'promote').length;
  const title = s.league.title(g.league[league.tierId]);
  const at = league.tier;
  // seven leagues round this week's, as many as fit: the ones passed, this one, the ones ahead
  const from = Math.max(0, Math.min(at - 3, LEAGUE_TIERS.length - 7));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {/* pinned, but not on a phone held sideways, where it took 190 of 320 px and left two places of the table in view */}
      <header className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)] justify-items-center gap-1 border-b-2 max-[19rem]:static max-lg:short:static border-border bg-background pb-4 pt-2 text-center">
        <LeagueLadder aria-hidden className="mb-2" tiers={LEAGUE_TIERS.slice(from, from + 7)} current={league.tierId} />
        <h1 id={titleId} tabIndex={-1} className="text-h1 font-black text-heading outline-none">{title}</h1>
        <p className="text-body text-muted-foreground">{promote ? s.leaguePage.moveUp(promote) : s.leaguePage.top}</p>
        {!promote && <p className="text-body text-balance text-muted-foreground">{s.leaguePage.topNext}</p>}
        <div className="mt-1 max-w-full"><LeagueEnd week now={now} locale={locale} /></div>
      </header>
      <LeagueNews data={data} locale={locale} still={still} focusOnClose={titleId} />
      <AheadCard league={league} locale={locale} />
      <p className="text-center text-small text-muted-foreground">{s.leaguePage.invented}{league.matched && ` ${s.leaguePage.matched}`}</p>
      <LeagueTable
        rows={rows}
        promote={promote}
        promoteLabel={s.league.promote}
        xpText={(xp) => `${formatCount(xp, locale)} XP`}
        label={title}
      />
    </div>
  );
}

/**
 * The child's own place and the next one up, over the table (the row itself may be fourteen rows down a phone): the
 * animal just ahead and the XP that passes it. After a run that passed someone, that comes first.
 */
function AheadCard({ league, locale }: { league: LeagueView; locale: Locale }) {
  const s = GAMES_STRINGS[locale];
  const g = gamificationStrings[locale];
  const [passed] = useState(lastPassed);
  useEffect(() => forgetPassed, []);
  if (league.playerXp === 0) return <div className="grid justify-items-center gap-2"><p className="text-center text-body font-extrabold text-heading">{s.league.unranked}</p><ToMe locale={locale} /></div>;
  const next = nextRival(league);
  return (
    <div data-ahead={next?.rival.id ?? 'first'} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-info-soft p-4">
      <span aria-hidden className="grid size-14 shrink-0 place-items-center [&_svg]:size-full">{next?.rival.animal ? <AnimalFace animal={next.rival.animal} /> : <StarIcon />}</span>
      <div className="grid min-w-0 flex-1 basis-36 gap-0.5 [overflow-wrap:anywhere]">
        {passed && <p data-passed="" className="text-body font-extrabold text-success-text">{s.leaguePage.passed(g.rival[passed.id as RivalId])}</p>}
        <p className="text-body font-extrabold text-heading">{s.leaguePage.placeIs} {league.playerRank}</p>
        <p className="text-small font-bold text-foreground">{aheadLine(league, locale)}</p>
      </div>
      <ToMe locale={locale} />
    </div>
  );
}

/** The good news of last week's league that still waits to be seen: a step up, or among the first three where nobody moves up. */
export function leagueUp(data: GamificationData) {
  const pending = data.league.pending;
  const podium = !!pending && pending.fromTier === LEAGUE_TIERS.length - 1 && pending.rank <= 3;
  return pending && (pending.outcome === 'promoted' || podium) ? { ...pending, podium } : null;
}

/**
 * How last week's league ended, once, until the child has seen it: the league's emblem and the place; a step up with
 * its gems and confetti. The hub shows only a step up (`onlyUp`): the other news wait on the league's own page. In the
 * last league nobody moves up, so its first three places are the good news there (a week won read „Rămâi în Liga de Diamant”).
 */
export function LeagueNews({ data, locale, still, onlyUp = false, focusOnClose }: { data: GamificationData; locale: Locale; still: boolean; onlyUp?: boolean; /** Where the focus goes as the card leaves (its key had it). */ focusOnClose?: string }) {
  const s = GAMES_STRINGS[locale].league;
  const g = gamificationStrings[locale];
  const pending = data.league.pending;
  const up = leagueUp(data);
  const podium = !!up?.podium;
  const sound = useAppSound();
  const heard = !!up;
  useEffect(() => { if (heard) sound.league(); }, [heard, sound]);
  if (!pending || (onlyUp && !up)) return null;
  const tier = LEAGUE_TIERS[pending.toTier] ?? 'bronze';
  const close = () => {
    gamificationActions().acknowledgeLeagueResult();
    document.getElementById(focusOnClose ?? 'games-title')?.focus({ preventScroll: true });
  };
  return (
    <section data-league-news={pending.outcome} className={cn('relative grid grid-cols-[minmax(0,1fr)] justify-items-center gap-3 rounded-2xl p-5 text-center [overflow-wrap:anywhere]', up ? 'bg-warning-soft' : 'bg-muted')}>
      {up && !still && <Confetti fire={1} className="top-10 bottom-auto h-0" />}
      <LeagueEmblem tier={tier} size={72} />
      <div className="grid gap-1">
        <h2 className="text-h3 leading-tight font-black text-balance text-heading">{podium ? s.podium(pending.rank, g.league[tier]) : g.leagueOutcome[pending.outcome](g.league[tier])}</h2>
        {/* (among the last five the place is left unsaid: the week ahead is what counts) */}
        {pending.rank <= 10 && <p className="text-small font-bold text-foreground">{s.finished(pending.rank)}</p>}
      </div>
      {pending.gems > 0 && <p className="flex items-center gap-2 text-h3 font-black text-heading [&_svg]:size-7"><GemIcon aria-hidden />+{pending.gems}<span className="sr-only"> {s.gems(pending.gems)}</span></p>}
      <Button className="min-w-[min(10rem,100%)]" onClick={close}>{up ? s.ackUp : s.ack}</Button>
    </section>
  );
}

/* ---------- today's quests ---------- */


/** Today's three quests, when new ones come, and the dialog a claimed chest opens. */
/** Today's quests. On their own page (`played`: when each game was last played) those that not every game answers lead to one that does. */
export function QuestList({ data, now, locale, s, played }: Part & { played?: Readonly<Record<string, number>> }) {
  const g = gamificationStrings[locale];
  const quests = selectQuests(data, now);
  const { claimQuest } = gamificationActions();
  // (the app's own motion setting, through the MotionConfig the providers set, as well as the system's)
  const reduce = !!useReducedMotionConfig();
  // the chest a claim opens: its gems stay while the dialog closes
  const [chest, setChest] = useState({ open: false, gems: 0, id: '' });
  const sound = useAppSound();
  const claim = (id: string) => {
    const r = claimQuest(id);
    if (!r.ok) return;
    setChest({ open: true, gems: r.gems ?? 0, id });
    holdGems(r.gems ?? 0);
    sound.chest(1, reduce ? 0 : undefined);
  };
  // as the dialog closes, the gems come out of the quest's chest and fly to the gem counter (D-180), which counts
  // up as the first one lands (heldGems.ts): the child sees where they went. The counter in view (the laptop's column, or the phone's
  // band when it is on screen); nothing flies when it has scrolled away or motion is off.
  const list = useRef<HTMLDivElement>(null);
  const stopFlight = useRef<() => void>(() => {});
  useEffect(() => () => { stopFlight.current(); holdGems(0); }, []);
  const flyGems = (id: string) => {
    const from = list.current?.querySelector(`[data-quest="${CSS.escape(id)}"] [data-slot=goal-bar] > :last-child`);
    const to = [...document.querySelectorAll('[data-slot=stat-pill][data-kind=gems]')].find((el) => el.getBoundingClientRect().width > 0);
    stopFlight.current();
    if (!from || !to) { holdGems(0); return; }
    stopFlight.current = flyTo(from, to, { reduce, onLand: () => holdGems(0) });
    if (!reduce) sound.gems();
  };
  const allDone = quests.every((q) => q.claimed);
  const late = useGamificationStore((st) => st.chestsLeft);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {late > 0 && (
        <p data-chests-left={late} className="flex items-center gap-2 rounded-2xl bg-info-soft p-3 text-body leading-snug font-extrabold text-heading [&_svg]:size-7 [&_svg]:shrink-0">
          <GemIcon aria-hidden /><span className="min-w-0">{s.quests.late(late)}</span>
        </p>
      )}
      {allDone ? (
        // all three chests open: a proud end, said as one (the list was three greyed rows)
        <div data-all-done="" className="flex items-center gap-3 rounded-2xl bg-success-soft p-3">
          <Character who="tup" pose="celebrate" size={64} motion={!reduce} className="-my-1 shrink-0" />
          <p className="min-w-0 text-body leading-snug font-extrabold text-heading">{s.quests.allDone}</p>
        </div>
      ) : <p className="text-small font-bold text-muted-foreground">{s.quests.resets}</p>}
      {/* the quests as rows, a line between them (Duolingo's) */}
      <div ref={list} className="grid grid-cols-[minmax(0,1fr)] divide-y-2 divide-border">
      {quests.map((q) => {
        // time is counted in minutes on the bar, as the title says
        const scale = q.kind === 'playMs' ? MIN : 1;
        const game = played && !q.done && questGame(q.kind, played, data.quests.games);
        // (another game is met on its page, a feat is done in its endless run)
        const way = game && (q.kind === 'games' ? gamePath(game.slug) : playEndlessPath(game.slug, sentPace(data, game.id)));
        return (
          <DailyQuestCard
            key={q.id}
            data-quest={q.id}
            tabIndex={-1}
            className="outline-none"
            icon={QUEST_ICON[q.kind]}
            title={g.quest[q.kind](q.target)}
            value={Math.floor(Math.min(q.progress, q.target) / scale)}
            max={Math.round(q.target / scale)}
            status={q.claimed ? 'claimed' : q.done ? 'ready' : 'in-progress'}
            onClaim={() => claim(q.id)}
            action={played && !q.done && q.kind === 'dress' ? (
              <Button asChild variant="quiet" className="h-auto min-h-11 max-w-full justify-self-start py-1.5 whitespace-normal">
                <Link to={PROFILE_PATH} data-quest-dress="">{QUEST_ICON.dress}{s.quests.dress}</Link>
              </Button>
            ) : game && way && (
              <Button asChild variant="quiet" className="h-auto min-h-11 max-w-full justify-self-start py-1.5 whitespace-normal">
                <Link to={way} data-quest-game={game.id}>
                  <span aria-hidden className="grid size-7 shrink-0 place-items-center [&>svg]:size-full"><GameIcon id={game.id} /></span>
                  {s.quests.play(game.title[locale])}
                </Link>
              </Button>
            )}
            claimLabel={s.quests.claim}
            claimedLabel={s.quests.claimed}
          />
        );
      })}
      </div>
      <RewardDialog
        open={chest.open}
        onOpenChange={(open) => { if (!open && chest.open) flyGems(chest.id); setChest((c) => ({ ...c, open })); }}
        title={s.chest.title}
        description={s.chest.got(chest.gems)}
        rewards={[{ icon: <GemIcon aria-hidden />, amount: `+${chest.gems}`, label: s.chest.gems }]}
        continueLabel={s.chest.continue}
        closeLabel={s.chest.close}
        // the key that opened the chest has gone with it, and the focus was lost to the page's top: it goes to the next
        // chest's key, or to the quest just done
        onCloseAutoFocus={(e) => {
          const next = list.current?.querySelector<HTMLElement>('[data-status="ready"] button') ?? list.current?.querySelector<HTMLElement>(`[data-quest="${CSS.escape(chest.id)}"]`);
          if (next) { e.preventDefault(); next.focus({ preventScroll: true }); }
        }}
      />
    </div>
  );
}

/* ---------- achievements ---------- */

export const ACHIEVEMENT_ICON: Record<AchievementId, ReactNode> = {
  length: <Ruler aria-hidden />,
  levels: <Footprints aria-hidden />,
  perfect: <Crown aria-hidden />,
  streak: <Flame aria-hidden />,
  xp: <Zap aria-hidden />,
  food: <Apple aria-hidden />,
  powerUps: <Trophy aria-hidden />,
  games: <Gamepad2 aria-hidden />,
  endless: <InfinityIcon aria-hidden />,
  combo: <ChevronsUp aria-hidden />,
  stickers: <Sticker aria-hidden />,
};
const BADGE: BadgeTier[] = ['bronze', 'silver', 'gold', 'legendary'];
/** The badge of a tier; the steps past the fourth keep the legendary one. */
export const badgeOf = (tier: number): BadgeTier => BADGE[Math.min(BADGE.length, Math.max(1, tier)) - 1]!;

/**
 * The tier of each achievement as the child last saw it (or had it as the app opened), in memory for this visit alone:
 * one won since then pops as the page shows it, once, with „Nou!” beside its name.
 */
const lastTiers = new Map<string, number>(selectAchievements(useGamificationStore.getState().data).map((a) => [a.id, a.tier]));

/** Every achievement as a tile: its badge, what it asks for next, how far along, and the badge that brings. */
export function AchievementGrid({ data, locale, s, className }: Omit<Part, 'now'> & { className?: string }) {
  const g = gamificationStrings[locale];
  const all = selectAchievements(data);
  const [won] = useState(() => new Set(all.filter((a) => a.tier > (lastTiers.get(a.id) ?? 0)).map((a) => a.id)));
  useEffect(() => { for (const a of all) lastTiers.set(a.id, a.tier); });
  return (
    <div className={cn('grid gap-3', className)}>
      {all.map((a) => (
        <AchievementTile
          key={a.id}
          icon={ACHIEVEMENT_ICON[a.id]}
          title={g.achievement[a.id].name}
          description={a.next === null ? s.achievements.top[a.id](a.value) : g.achievement[a.id].goal(a.next)}
          tier={badgeOf(a.tier)}
          locked={a.tier === 0}
          labels={s.achievements.labels}
          justUnlocked={won.has(a.id)}
          next={a.next === null ? undefined : badgeOf(a.tier + 1)}
          progress={a.next === null ? undefined : { value: a.value, max: a.next }}
        />
      ))}
    </div>
  );
}
