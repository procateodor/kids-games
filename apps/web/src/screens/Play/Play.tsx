import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { BoltIcon, Button, ChestArt, FlameIcon, GemIcon, HeartIcon, STICKER_BORDER, TargetIcon, TrophyIcon, cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { HudRewards } from '@/games/kit/Hud';
import { HeartsRow } from '@/games/kit/HeartsRow';
import { EarnedXp, HeartsLeft, NextHelp, helpFor, noteResult } from '@/games/kit/help';
import { PadWords } from '@/games/kit/padWords';
import { PILL } from '@/games/kit/pills';
// (it listens from here on: a second tap while the game's own code is still loading is known to be one)
import '@/games/kit/strayPress';
import '@/games/kit/guards';
import { ShopGame } from '@/games/kit/BoostShop';
import { SHELL_STRINGS } from '@/games/kit/strings';
import { DEFAULT_DIFFICULTY, type GameOutcome } from '@/games/kit/types';
import { gamePath, playEndlessPath, playLevelPath, type GameMeta, type GameModule } from '@/games/registry';
import {
  gamificationActions, gamificationStrings, selectBoosts, selectCanPlayLevel, selectEndlessBest, selectHearts, selectLevelStatus,
  useGamification, useGamificationSync, useNow, type AchievementId, type OutcomeSummary, type Stars,
} from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { GAMES_STRINGS } from '@/screens/Games/strings';
import { DEV_TOOLS } from '@/platform/devTools';
import '@/design/ui.css';
import { timeLeft } from '@/platform/i18n/duration';
import { usePadWords } from './usePadWords';

/*
 * `/joaca/<slug>/nivel/:levelId` and `/joaca/<slug>/fara-sfarsit/:difficulty` (D-128; any game of the registry since
 * D-143): a game on the whole screen. Every finished run goes to the gamification store (XP, streak, hearts, quests,
 * league), and what it earned shows as pills in the band under the game's bar while the game shows its own result. An adventure level needs a
 * heart; with none left the screen offers an endless run (a good one wins a heart back), a refill for gems, or the
 * wait for the next heart.
 */
export function Play({ game, module }: { game: GameMeta; module: GameModule }) {
  const { levelId, difficulty } = useParams();
  // a fresh screen per level or difficulty, so the heart check below is made once, on the way in
  return <PlayScreen key={`${levelId ?? ''}/${difficulty ?? ''}`} game={game} module={module} levelId={levelId} difficulty={difficulty} />;
}

function PlayScreen({ game, module, levelId, difficulty: asked }: { game: GameMeta; module: GameModule; levelId?: string; difficulty?: string }) {
  const { t } = useTranslation('shell');
  useLibraryPage();
  useGamificationSync();
  const navigate = useNavigate();
  const locale = useSettings((s) => s.locale) as Locale;
  const data = useGamification((d) => d);
  const now = useNow(15_000);
  const padWords = usePadWords(game.id, locale);
  const [summary, setSummary] = useState<OutcomeSummary | null>(null);
  // the last run's XP as the counter and the day's goal take it, for its result card: the card said the game's own part
  // alone („+25”) while the counter rose by 40. It stays after the pills over the board have gone
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const level = levelId ? module.levels.find((l) => l.id === levelId) : undefined;
  // the difficulty asked for in the address, when the game has it
  const difficulty = module.endless?.difficulties.find((d) => d.id === asked)?.id;
  const page = gamePath(game.slug);
  const [entered, setEntered] = useState(false);
  // the tab is named after the game being played (and the level, in adventure), not after the games page
  const gameTitle = t('seo.game', { title: game.title[locale] });
  useDocumentTitle(level ? `${level.title[locale]} · ${gameTitle}` : gameTitle);
  const hearts = selectHearts(data, now);
  // `?open=1` opens a level that is still locked, in a dev-tools build only (as `?bot=1`): to see any level while testing
  const open = DEV_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('open') === '1';
  // a gentle game's levels cannot be lost and cost no heart, so they need none (D-193)
  const canPlay = open || !level || (module.gentle && selectLevelStatus(data, game.id, module.layout, level.id) !== 'locked') || selectCanPlayLevel(data, game.id, module.layout, level.id, now);
  // once the game is shown it stays: losing the last heart ends the run, not the screen
  useEffect(() => { if (canPlay) setEntered(true); }, [canPlay]);

  if (levelId !== undefined && (!level || (!open && selectLevelStatus(data, game.id, module.layout, levelId) === 'locked'))) {
    return <Navigate to={page} replace />;
  }
  if (levelId === undefined && !difficulty) return <Navigate to={page} replace />;

  const mode = level ? 'adventure' : 'endless';

  // a level lost twice running begins with a little help, in the games that take it (kit/help.ts, D-206)
  const help = level && module.eases ? helpFor(game.id, level.id) : 0;

  const finish = (o: GameOutcome) => {
    if (level) noteResult(game.id, level.id, o.won);
    const { recordOutcome } = gamificationActions();
    const earned = recordOutcome({
      // the counters the quests and achievements read: a game that has no such thing reports none, and they count as 0
      foodEaten: 0, maxLength: 0, powerUpsUsed: 0,
      ...o, stars: Math.max(0, Math.min(3, Math.round(o.stars))) as Stars, gameId: game.id, levelId: level ? o.levelId : undefined,
    });
    setSummary(earned);
    setEarnedXp(earned.xp.total);
  };
  const next = () => {
    const after = module.levels[module.levels.findIndex((l) => l.id === levelId) + 1];
    navigate(after ? playLevelPath(game.slug, after.id) : page, { replace: true });
  };

  return (
    <div data-ui className="fixed inset-0 bg-background text-foreground">
      {!entered && !canPlay ? (
        <NoHearts locale={locale} nextHeartAt={hearts.nextHeartAt} now={now} gems={data.gems} refillCost={hearts.refillCost}
          // a game made of levels only has no endless run to win a heart in (D-193)
          onPractice={module.endless ? () => navigate(playEndlessPath(game.slug, DEFAULT_DIFFICULTY), { replace: true }) : undefined}
          onBack={() => navigate(page)} />
      ) : (
        // what the run earned shows in the game's own band under its bar, after its chips (kit/Hud.tsx); an endless run's
        // start panel has the shop of boosts (D-174), which spends the gems and hands the run what was bought
        <HudRewards.Provider value={<Rewards summary={summary} locale={locale} onGone={() => setSummary(null)} />}>
        <PadWords.Provider value={padWords}>
        <NextHelp.Provider value={help}>
        <EarnedXp.Provider value={earnedXp}>
        <HeartsLeft.Provider value={level && !module.gentle ? <HeartsRow count={hearts.hearts} max={hearts.max} label={SHELL_STRINGS[locale].heartsLeft(hearts.hearts)} /> : null}>
        <ShopGame.Provider value={mode === 'endless' ? game.id : null}>
        <module.Game
          // `?bot=1` lets the built-in bot steer, in a dev-tools build only (as `?fps=1`): to see a whole run end to end
          autopilot={DEV_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('bot') === '1'}
          mode={mode}
          levelId={level?.id}
          difficulty={difficulty}
          bestScore={difficulty ? selectEndlessBest(data, game.id, difficulty) : undefined}
          help={help}
          boosts={mode === 'endless' ? selectBoosts(data, game.id) : undefined}
          // a gentle game's levels cannot be lost, so its bar shows no hearts (D-193)
          hearts={level && !module.gentle ? hearts.hearts : undefined}
          onOutOfHearts={() => setEntered(false)}
          locale={locale}
          className="size-full"
          onExit={() => navigate(page)}
          onFinish={finish}
          onNext={level ? next : undefined}
        />
        </ShopGame.Provider>
        </HeartsLeft.Provider>
        </EarnedXp.Provider>
        </NextHelp.Provider>
        </PadWords.Provider>
        </HudRewards.Provider>
      )}
    </div>
  );
}

/* ---------- what a run earned ---------- */

function Rewards({ summary, locale, onGone }: { summary: OutcomeSummary | null; locale: Locale; onGone(): void }) {
  const s = GAMES_STRINGS[locale].rewards;
  const g = gamificationStrings[locale];
  useEffect(() => {
    if (!summary) return;
    const id = window.setTimeout(onGone, 7000);
    return () => window.clearTimeout(id);
  }, [summary, onGone]);
  const chips: Array<{ key: string; icon: React.ReactNode; text: string; tone: string }> = [];
  if (summary) {
    if (summary.xp.total > 0) chips.push({ key: 'xp', icon: <BoltIcon />, text: s.xp(summary.xp.total), tone: PILL.gold });
    if (summary.streak.extended) chips.push({ key: 'streak', icon: <FlameIcon />, text: s.streak(summary.streak.current), tone: PILL.orange });
    if (summary.xp.dailyGoalReached) chips.push({ key: 'goal', icon: <TargetIcon />, text: s.goal, tone: PILL.green });
    if (summary.hearts.gained > 0) chips.push({ key: 'heart', icon: <HeartIcon />, text: s.heart, tone: PILL.red });
    for (const q of summary.quests.filter((q) => q.completed)) chips.push({ key: `q-${q.id}`, icon: <ChestArt fit size={22} />, text: s.quest, tone: PILL.blue });
    // one pill per achievement: a run that passes two of its tiers at once showed its name twice, under one key (D-163)
    const top = new Map<string, number>();
    for (const a of summary.achievements) top.set(a.id, Math.max(top.get(a.id) ?? 0, a.tier));
    for (const [id, tier] of top) chips.push({ key: `a-${id}-${tier}`, icon: <TrophyIcon />, text: `${s.achievement}: ${g.achievement[id as AchievementId].name}`, tone: PILL.purple });
  }
  // pills of the band's own height, one after another. Where they do not all fit (a first win earns six) those after the
  // XP keep only their sign (`data-earned`, kit/Hud.tsx), and one with no room for that either goes to a second line,
  // which the band does not show: half a pill at a phone's edge was all there was of them
  return (
    <div aria-live="polite" className="flex h-14 min-w-0 flex-wrap content-start gap-x-2 gap-y-10 overflow-hidden py-2.5 empty:hidden">
      <AnimatePresence>
        {chips.map((c, i) => (
          <motion.span
            key={c.key}
            initial={{ opacity: 0, x: -12, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1, transition: { delay: 0.25 + i * 0.12, type: 'spring', stiffness: 420, damping: 24 } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            className={cn('inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-small font-extrabold whitespace-nowrap [&_svg]:size-5', i > 0 && 'group-data-earned/band:px-2', STICKER_BORDER, c.tone)}
          >
            {c.icon}<span className={i > 0 ? 'group-data-earned/band:sr-only' : undefined}>{c.text}</span>
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- no hearts left ---------- */

interface NoHeartsProps {
  locale: Locale; nextHeartAt: number | null; now: number; gems: number; refillCost: number;
  onPractice?: () => void; onBack(): void;
}

function NoHearts({ locale, nextHeartAt, now, gems, refillCost, onPractice, onBack }: NoHeartsProps) {
  const short = refillCost - gems;
  const s = GAMES_STRINGS[locale].noHearts;
  const { buyHeartRefill } = gamificationActions();
  return (
    // one column of at most 28rem that may be narrower than its keys' words, less padding on a phone, and the keys'
    // words may wrap: at 320 and 344 px „JOACĂ FĂRĂ SFÂRȘIT” on one line made the panel wider than the screen (D-176).
    // Centred only while it fits (`safe`): taller than the screen, it starts at the top and scrolls. On a phone on its
    // side the heart goes and the three keys stand side by side, so they are in view without a scroll
    <main className="grid size-full grid-cols-[minmax(0,28rem)] justify-center overflow-auto p-4 [align-content:safe_center] sm:p-6 short:grid-cols-[minmax(0,42rem)] short:p-3">
      <section aria-labelledby="no-hearts-title" className="slab-border grid w-full min-w-0 grid-cols-[minmax(0,1fr)] justify-items-center gap-5 rounded-3xl bg-card p-[20px] text-center [overflow-wrap:anywhere] max-[359px]:gap-3 max-[359px]:p-[14px] sm:p-[32px] short:gap-3 short:p-[20px]">
        <span className="grid size-24 place-items-center rounded-full bg-red-500/10 max-[359px]:size-16 short:hidden [&_svg]:size-14 max-[359px]:[&_svg]:size-10"><HeartIcon /></span>
        <h1 id="no-hearts-title" className="text-h1 font-black text-heading short:text-h2">{s.title}</h1>
        <p className="text-body text-muted-foreground">{onPractice ? s.lead : s.leadLevels}</p>
        {nextHeartAt !== null && <p className="text-small font-extrabold text-red-600 dark:text-red-500">{s.wait(timeLeft(nextHeartAt - now, locale))}</p>}
        {short > 0 && <p className="text-small font-bold text-muted-foreground">{s.short(short)}</p>}
        <div className={cn('grid w-full grid-cols-[minmax(0,1fr)] gap-3 [&_button]:h-auto [&_button]:min-h-14 [&_button]:py-3 [&_button]:whitespace-normal max-sm:[&_button]:px-[16px] short:[&_button]:px-[12px]',
          // (side by side while the words have room: with enlarged text they go one under another)
          onPractice ? 'short:grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))]' : 'short:grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))]')}>
          {onPractice && <Button size="lg" block data-pad-main="" onClick={onPractice}>{s.practice}</Button>}
          <Button size="lg" block variant="secondary" disabled={short > 0} leading={<GemIcon aria-hidden className={STICKER_BORDER} />} onClick={() => buyHeartRefill()}>
            {s.refill(refillCost)}
          </Button>
          <Button size="lg" block variant="ghost" leading={<ArrowLeft aria-hidden />} data-pad-back="" onClick={onBack}>{s.back}</Button>
        </div>
      </section>
    </main>
  );
}
