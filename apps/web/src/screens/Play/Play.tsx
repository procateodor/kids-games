import { Fragment, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Play as PlaySign, Sticker } from 'lucide-react';
import { BoltIcon, Button, Character, ChestArt, FlameIcon, GemIcon, HeartIcon, STICKER_BORDER, TargetIcon, cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { useAppSound } from '@/platform/audio/appSound';
import { HudRewards } from '@/games/kit/Hud';
import { HeartsRow } from '@/games/kit/HeartsRow';
import { BackToPath, CalmPace, EarnedXp, FirstStart, HeartHint, HeartWon, HeartsLeft, KnowsSteering, LastHeart, LostAid, MOST_HELP, RivalPassed, NextHelp, RunOf, STEERING_LEVELS, endlessRun, offersCalm } from '@/games/kit/help';
import { PadWords } from '@/games/kit/padWords';
import { PILL } from '@/games/kit/pills';
// (it listens from here on: a second tap while the game's own code is still loading is known to be one)
import '@/games/kit/strayPress';
import '@/games/kit/guards';
import { ShopGame } from '@/games/kit/BoostShop';
import { SHELL_STRINGS } from '@/games/kit/strings';
import type { GameOutcome } from '@/games/kit/types';
import { FaceMark } from '@/games/Face';
import { GAMES_PATH, gamePath, playEndlessPath, playLevelPath, type GameMeta, type GameModule } from '@/games/registry';
import {
  DEFAULT_PRACTICE_MIN_SCORE, SKIP_AFTER, dayKey, gamificationActions, gamificationStrings, passedRivals, selectBoosts, selectCanPlayLevel, selectEndlessBest, selectGameTotals, selectHearts, selectCanSkip, selectLeague, selectLevelHelp, selectLevelRecord, selectLevelStatus, selectNextLevel, selectQuests, selectTries,
  useGamification, useGamificationStore, useGamificationSync, useNow, type LeagueRow, type OutcomeSummary, type RivalId, type Stars,
} from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { FRIEND_WORDS } from '@/games/kit/friend/words';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { AnimalFace } from '@/screens/Games/AnimalFace';
import { MedalArt } from '@/medals/MedalArt';
import { allMedals, grown, type MedalView } from '@/medals/steps';
import { afterLoss, noteWon, useMedalStore } from '@/medals/store';
import { MEDAL_WORDS, nameOf } from '@/medals/words';
import { notePassed } from '@/screens/Games/passed';
import { ownPace } from '@/screens/Games/progress';
import { heartless, isStuck } from '@/screens/Games/today';
import { useHub } from '@/platform/hub/hubStore';
import { GAMES_STRINGS } from '@/screens/Games/strings';
import { judge, stickerById } from '@/album/stickers';
import { ALBUM_WORDS } from '@/album/words';
import { DEV_TOOLS } from '@/platform/devTools';
import '@/design/ui.css';
import { several } from '@/platform/storage/who';
import { timeLeft } from '@/platform/i18n/duration';
import { DayDone, type DayNews } from './DayDone';
import { HowKey } from './HowKey';
import { cameFromPage, noteLeft } from './left';
import { NEXT_LEVEL, playNextPath } from './next';
import { usePadWords } from './usePadWords';

/*
 * `/joaca/<slug>/nivel/:levelId` and `/joaca/<slug>/fara-sfarsit/:difficulty` (D-128; any game of the registry since
 * D-143): a game on the whole screen. Every finished run goes to the gamification store (XP, streak, hearts, quests,
 * league), and what it earned shows as pills in the band under the game's bar while the game shows its own result. An adventure level needs a
 * heart; with none left the screen offers an endless run (a good one wins a heart back) or, in a game without one,
 * another game; a refill when the gems are there; and says when the next heart comes. `nivel/urmatorul` is the next level
 * of the path, whichever it is (the hub's first card). The run that reaches the day's goal is followed, on the way out,
 * by a moment of its own (DayDone.tsx).
 */
export function Play({ game, module }: { game: GameMeta; module: GameModule }) {
  const { levelId, difficulty } = useParams();
  const { state } = useLocation() as { state: unknown };
  const next = useGamification((d) => (levelId === NEXT_LEVEL ? selectNextLevel(d, game.id, module.layout) : null));
  // (a finished path has no next level: its page shows what else there is)
  if (levelId === NEXT_LEVEL) return <Navigate to={next ? playLevelPath(game.slug, next) : gamePath(game.slug)} state={state} replace />;
  // a fresh screen per level or difficulty, so the heart check below is made once, on the way in
  return <PlayScreen key={`${levelId ?? ''}/${difficulty ?? ''}`} game={game} module={module} levelId={levelId} difficulty={difficulty} />;
}

// (only where several children share the device)
const whosRun = () => import('./WhosRun').catch(() => ({ default: () => null }));
const WhosRun = lazy(whosRun);

// a sticker's drawing, for the run that wins one (the drawings are a file of their own)
const drawing = () => import('@/album/Won').catch(() => ({ default: () => null }));
const Won = lazy(drawing);

// the friend who helps a child who is stuck (D-274), a file of its own that comes once the game stands
const Friend = lazy(() => import('@/games/kit/friend/Friend').catch(() => ({ default: () => null })));

/** A level played this long and left without a win was a try, in a game that cannot be lost (a glance at it was not). */
const TRY_MS = 30_000;
/** The medals won and not told yet: the day's last screen says how many there are. */
const untold = (): MedalView[] => { const { floor, told } = useMedalStore.getState(); return grown(allMedals(useGamificationStore.getState().data, floor), told); };

/**
 * A goal reached and not told yet: it goes with the child from level to level (each is a screen of its own). `first`: the
 * first day of all, when it waits until they leave the game.
 */
let waiting: { day: string; first: boolean; news: Omit<DayNews, 'chests' | 'medals'> } | null = null;
const waitingNow = () => (waiting?.day === new Date().toDateString() ? waiting : null);

function PlayScreen({ game, module, levelId, difficulty: asked }: { game: GameMeta; module: GameModule; levelId?: string; difficulty?: string }) {
  const { t } = useTranslation('shell');
  useLibraryPage();
  useGamificationSync();
  useAppSound(); // (opened by the run's first press: the card's stars land when no finger is down)
  const navigate = useNavigate();
  const { state } = useLocation() as { state: unknown };
  const locale = useSettings((s) => s.locale) as Locale;
  const data = useGamification((d) => d);
  const now = useNow(15_000);
  const padWords = usePadWords(game.id, locale);
  const [summary, setSummary] = useState<OutcomeSummary | null>(null);
  // the last run's XP as the counter and the day's goal take it, for its result card: the card said the game's own part
  // alone („+25”) while the counter rose by 40. It stays after the pills over the board have gone
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  // a heart the run won back: a child with none played for it, and only a pill in the bar behind the card told
  const [heartWon, setHeartWon] = useState(false);
  const [heartSpent, setHeartSpent] = useState(false);
  // (asked for before the run and not at its pause: a file that has gone after a release reloads the page)
  useEffect(() => { if (several()) void whosRun(); void drawing(); }, []);
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  // the highest rival the last run passed, for its pill
  const [passed, setPassed] = useState<LeagueRow | null>(null);
  // the stickers the last run won for the album: the first of them on its card (D-255)
  const [stuck, setStuck] = useState<readonly string[]>([]);
  // a win after losses here: the friend is proud, where nothing else takes the line
  const [proudOf, setProudOf] = useState(false);
  // since when this level has been played with no win (for a game that cannot be lost: leaving is what tells it was too much)
  const since = useRef(0);
  useEffect(() => { since.current = Date.now(); }, []);
  // the medals the last run made grow (D-271): the best of them on its card, where no sticker takes the line. Their own
  // moment comes on the first page after the run (medals/News.tsx), never between two levels
  const [medals, setMedals] = useState<readonly MedalView[]>([]);
  const [named, setNamed] = useState<MedalView | null>(null);
  // the first day of all: what nobody has met yet is not told (a first win earned six pills at once): no rival, no day in
  // a row, and the day's goal has its own screen as the child leaves
  const [dayOne, setDayOne] = useState(false);
  // the day's goal was reached on this screen: told as the child leaves it, then on to what they had pressed
  const proud = useRef<Omit<DayNews, 'chests' | 'medals'> | null>(waitingNow()?.news ?? null);
  const firstDay = useRef(waitingNow()?.first ?? false);
  /** It goes on with the child, to be told later. */
  const carry = () => { if (proud.current) waiting = { day: new Date().toDateString(), first: firstDay.current, news: proud.current }; };
  // the run just played was a level lost: what is told as the child leaves it is told without confetti
  const [lost, setLost] = useState(false);
  const [dayDone, setDayDone] = useState<{ news: DayNews; go(): void } | null>(null);
  const leave = (go: () => void) => {
    const news = proud.current;
    if (!news) { go(); return; }
    proud.current = null;
    waiting = null;
    // (the store's own: a run kept as the child leaves it has only just been counted)
    const chests = selectQuests(useGamificationStore.getState().data, Date.now()).filter((q) => q.done && !q.claimed).length;
    setDayDone({ news: { ...news, chests, medals: untold() }, go });
  };
  const level = levelId ? module.levels.find((l) => l.id === levelId) : undefined;
  // the difficulty asked for in the address, when the game has it
  const difficulty = module.endless?.difficulties.find((d) => d.id === asked)?.id;
  /** The record as it stood when the run on the screen was put aside; null while nothing of it is kept yet. */
  const stood = useRef<number | null>(null);
  const best = difficulty && (stood.current ?? selectEndlessBest(data, game.id, difficulty));
  // the page put aside, or closed: nobody can tell which, and a run ended here would be gone for a child who comes back. So
  // its record so far is kept and the run goes on; to the run itself the record is the old one still, till it ends
  useEffect(() => {
    if (!difficulty) return undefined;
    const aside = (e: Event) => {
      if (e.type !== 'pagehide' && !document.hidden) return;
      const was = selectEndlessBest(useGamificationStore.getState().data, game.id, difficulty);
      const score = endlessRun.score();
      if (score <= was) return;
      stood.current ??= was;
      gamificationActions().noteBest(game.id, difficulty, score);
    };
    window.addEventListener('pagehide', aside);
    document.addEventListener('visibilitychange', aside);
    return () => { window.removeEventListener('pagehide', aside); document.removeEventListener('visibilitychange', aside); };
  }, [difficulty, game.id]);
  const page = gamePath(game.slug);
  // back from an endless run, its card on the game's page is in view, at the pace just played (the page went to the path);
  // back from a level, the path is, for a child who has won nothing yet as well
  const toPage = () => {
    const what = difficulty ? { endless: difficulty } : { level: levelId };
    noteLeft(page, what);
    if (cameFromPage(state)) void navigate(-1);
    else void navigate(page, { state: what, replace: true });
  };
  const onExit = () => {
    endlessRun.keep();
    if (level && module.gentle && since.current && Date.now() - since.current >= TRY_MS) gamificationActions().noteTry(game.id, level.id);
    leave(toPage);
  };
  // the same way out for the card of a level won, handed to it past the game
  const exit = useRef(onExit);
  useEffect(() => { exit.current = onExit; });
  const [backToPath] = useState(() => () => exit.current());
  // a game without one level won: its start panel says little, until this key is pressed (kit/help.ts)
  const [how, setHow] = useState(false);
  const [won] = useState(() => selectGameTotals(data, game.id).done);
  const first = !!level && won === 0;
  const [entered, setEntered] = useState(false);
  // a very short endless run: its card offers the calm pace, which opens with its own start panel (D-233)
  const [calmer, setCalmer] = useState(false);
  const toCalm = () => {
    carry();
    navigate(playEndlessPath(game.slug, 'calm'), { replace: true, state });
  };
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
  // (a run begun: what the one before left behind is over)
  useEffect(() => { if (entered) afterLoss.on = false; }, [entered]);

  if (levelId !== undefined && (!level || (!open && selectLevelStatus(data, game.id, module.layout, levelId) === 'locked'))) {
    return <Navigate to={page} replace />;
  }
  if (levelId === undefined && !difficulty) return <Navigate to={page} replace />;

  const mode = level ? 'adventure' : 'endless';

  // a level lost begins with a little help the next time, in the games that take it (kit/help.ts, D-206)
  // how often it was tried without a win: the friend comes sooner, and the lost card offers more (D-274)
  const tries = level ? selectTries(data, game.id, level.id) : 0;
  // (what goes on growing is there to win a level for the first time: a replay for the stars is not made easier by it, D-275)
  const wonOnce = !!level && !!selectLevelRecord(data, game.id, level.id)?.completed;
  const given = level && module.eases && !(wonOnce && module.eases === 'new') ? selectLevelHelp(data, game.id, level.id) : 0;
  const help = given && !wonOnce && module.eases !== true ? Math.max(given, Math.min(MOST_HELP, tries)) : given;

  const finish = (o: GameOutcome) => {
    stood.current = null;
    if (o.won) since.current = 0;
    setLost(!!level && !o.won);
    afterLoss.on = !!level && !o.won;
    setProudOf(o.won && tries >= 2);
    if (!level) setCalmer(!!module.endless?.difficulties.some((d) => d.id === 'calm') && offersCalm(game.id, difficulty!, o));
    const { recordOutcome } = gamificationActions();
    const had = useGamificationStore.getState().data;
    const earned = recordOutcome({
      // the counters the quests and achievements read: a game that has no such thing reports none, and they count as 0
      foodEaten: 0, maxLength: 0, powerUpsUsed: 0,
      ...o, stars: Math.max(0, Math.min(3, Math.round(o.stars))) as Stars, gameId: game.id, levelId: level ? o.levelId : undefined,
    }, { stickers: judge });
    setSummary(earned);
    setEarnedXp(earned.xp.total);
    setStuck(earned.stickers);
    setHeartWon(earned.hearts.gained > 0);
    setHeartSpent(earned.hearts.lost > 0);
    const newcomer = data.xp.total + earned.xp.total === earned.xp.today;
    setDayOne(newcomer);
    const won = noteWon(had, useGamificationStore.getState().data, dayKey(Date.now()));
    setMedals(won);
    // (a level lost has no such line on its card)
    setNamed(!newcomer && !earned.stickers.length && (o.won || !level) ? won[0] ?? null : null);
    // (nor on that day's last screen: „Ai trecut de Lupul Zâmbăreț!” came before anybody had said there is a league)
    const climbed = newcomer ? [] : passedRivals(selectLeague(useGamificationStore.getState().data, Date.now()).rows, earned.league.rankBefore, earned.league.rankAfter);
    setPassed(climbed[0] ?? null);
    notePassed(climbed);
    // the first day of all: the first win reached a goal nobody had told the child of, and its screen stood between them
    // and their second level. That day it waits until they leave the game
    if (earned.xp.dailyGoalReached) firstDay.current = newcomer;
    if (earned.xp.dailyGoalReached) proud.current = { xp: earned.xp.today, streak: earned.streak.current, passed: null };
    // (runs after the one that reached the goal, before leaving, add to the news)
    if (proud.current && earned.xp.today >= proud.current.xp) proud.current = { xp: earned.xp.today, streak: earned.streak.current, passed: climbed[0] ?? proud.current.passed };
  };
  const after = module.levels[module.levels.findIndex((l) => l.id === levelId) + 1];
  const next = () => {
    if (after && firstDay.current && proud.current) {
      carry();
      navigate(playLevelPath(game.slug, after.id), { replace: true, state });
      return;
    }
    leave(() => { if (after) navigate(playLevelPath(game.slug, after.id), { replace: true, state }); else toPage(); });
  };

  // the way round (with no heart left for the next level: to the path, where it is open). It follows a loss, so a goal reached
  // before it is not cheered there: „Ținta de azi e atinsă!” with its confetti came right after four or six lost runs
  const skip = level && after && selectCanSkip(data, game.id, level.id) ? () => {
    gamificationActions().skipLevel(game.id, level.id);
    carry();
    if (hearts.hearts > 0) navigate(playLevelPath(game.slug, after.id), { replace: true, state }); else toPage();
  } : undefined;
  // another game for a change, one that cannot be lost: from the same number of losses on, way round or not
  const change = tries >= SKIP_AFTER ? heartless(data, game, useHub.getState().played) : null;
  const aid: LostAid | null = level && tries > 0 ? {
    tries, friend: module.friend, skip,
    ...(change && { other: { icon: <FaceMark game={change} className="size-8" />, title: change.title[locale], go: () => leave(() => navigate(playNextPath(change.slug), { replace: true })) } }),
  } : null;
  const autopilot = DEV_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('bot') === '1';

  if (dayDone) {
    return (
      <div data-ui className="fixed inset-0 bg-background text-foreground">
        <DayDone news={dayDone.news} locale={locale} still={still} calm={lost} onMore={dayDone.go} onStop={() => navigate(GAMES_PATH, { replace: true, state: { bye: dayKey(now) } })} />
      </div>
    );
  }

  return (
    <div data-ui className="fixed inset-0 bg-background text-foreground">
      {!entered && !canPlay ? (
        <NoHearts locale={locale} still={still} nextHeartAt={hearts.nextHeartAt} now={now} canRefill={hearts.canBuyRefill} refillCost={hearts.refillCost}
          // a game made of levels only has no endless run to win a heart in (D-193)
          onPractice={module.endless ? () => leave(() => navigate(playEndlessPath(game.slug, ownPace(data, game.id)), { replace: true, state })) : undefined}
          // (and a way that asks for no hearts at all; first of all for a child whom this level has beaten again and again)
          gentle={heartless(data, game, useHub.getState().played)} beaten={isStuck(data, game.id)}
          onGentle={(g) => leave(() => navigate(playNextPath(g.slug), { replace: true }))}
          onOther={() => leave(() => navigate(GAMES_PATH, { replace: true }))}
          onBack={() => leave(toPage)} />
      ) : (
        // what the run earned shows in the game's own band under its bar, after its chips (kit/Hud.tsx); an endless run's
        // start panel has the shop of boosts (D-174), which spends the gems and hands the run what was bought
        <HudRewards.Provider value={<Rewards summary={summary} medals={medals} dayOne={dayOne} passed={passed} locale={locale} onGone={() => setSummary(null)} />}>
        <PadWords.Provider value={padWords}>
        <NextHelp.Provider value={help}>
        <LostAid.Provider value={aid}>
        <FirstStart.Provider value={first && !how ? <HowKey locale={locale} onOpen={() => setHow(true)} /> : null}>
        <KnowsSteering.Provider value={won >= STEERING_LEVELS}>
        <RunOf.Provider value={several() ? <Suspense fallback={null}><WhosRun locale={locale} /></Suspense> : null}>
        <EarnedXp.Provider value={earnedXp}>
        <HeartWon.Provider value={heartWon}>
        {/* (no heart left and none won back this time: what brings one, in the words of the page of games) */}
        <HeartHint.Provider value={mode === 'endless' && hearts.hearts === 0 ? GAMES_STRINGS[locale].endless.practice(DEFAULT_PRACTICE_MIN_SCORE) : null}>
        {/* (with a `key`, it comes before the game's own good news: Results.tsx) */}
        <RivalPassed.Provider value={stuck[0] ? <Suspense key="won" fallback={<StickerSaid ids={stuck} locale={locale} />}><Won id={stuck[0]} still={still}><StickerSaid ids={stuck} locale={locale} /></Won></Suspense>
          : named ? <Fragment key="won"><MedalArt id={named.id} made={named.made} size={48} className="short:size-9!" /><span data-medal-won={named.id} className="min-w-0">{MEDAL_WORDS[locale].won(nameOf(named, locale), MEDAL_WORDS[locale].made[named.made!])}</span></Fragment>
          : proudOf ? <Fragment key="won"><HeartIcon aria-hidden /><span data-proud="" className="min-w-0">{FRIEND_WORDS[locale].proud}</span></Fragment>
          : passed?.animal ? <><AnimalFace animal={passed.animal} /><span className="min-w-0">{GAMES_STRINGS[locale].leaguePage.passed(gamificationStrings[locale].rival[passed.id as RivalId])}</span></> : null}>
        <BackToPath.Provider value={backToPath}>
        <CalmPace.Provider value={calmer ? toCalm : null}>
        <HeartsLeft.Provider value={level && !module.gentle ? <HeartsRow spent={heartSpent} count={hearts.hearts} max={hearts.max} label={SHELL_STRINGS[locale].heartsLeft(hearts.hearts)} /> : null}>
        <LastHeart.Provider value={!!level && !module.gentle && hearts.hearts === 0}>
        <ShopGame.Provider value={mode === 'endless' ? game.id : null}>
        <module.Game
          // `?bot=1` lets the built-in bot steer, in a dev-tools build only (as `?fps=1`): to see a whole run end to end
          autopilot={autopilot}
          mode={mode}
          levelId={level?.id}
          difficulty={difficulty}
          bestScore={best}
          help={help}
          boosts={mode === 'endless' ? selectBoosts(data, game.id) : undefined}
          // a gentle game's levels cannot be lost, so its bar shows no hearts (D-193)
          hearts={level && !module.gentle ? hearts.hearts : undefined}
          onOutOfHearts={() => setEntered(false)}
          locale={locale}
          className="size-full"
          onExit={onExit}
          onFinish={finish}
          onNext={level ? next : undefined}
        />
        </ShopGame.Provider>
        </LastHeart.Provider>
        </HeartsLeft.Provider>
        </CalmPace.Provider>
        </BackToPath.Provider>
        </RivalPassed.Provider>
        </HeartHint.Provider>
        </HeartWon.Provider>
        </EarnedXp.Provider>
        </RunOf.Provider>
        </KnowsSteering.Provider>
        </FirstStart.Provider>
        {module.friend && !autopilot && (
          <Suspense fallback={null}>
            <Friend load={module.friend} gameId={game.id} levelId={level?.id} tries={tries} best={best} locale={locale} still={still} />
          </Suspense>
        )}
        </LostAid.Provider>
        </NextHelp.Provider>
        </PadWords.Provider>
        </HudRewards.Provider>
      )}
    </div>
  );
}

/* ---------- what a run earned ---------- */

/** „Abțibild nou: Cometa”: the good line of a run's card (it takes the place of a rival passed). */
function StickerSaid({ ids, locale }: { ids: readonly string[]; locale: Locale }) {
  const w = ALBUM_WORDS[locale];
  const name = stickerById(ids[0]!)!.name[locale];
  return <span data-sticker-won={ids[0]} className="min-w-0">{ids.length > 1 ? w.wonMore(name, ids.length - 1) : w.won(name)}</span>;
}

function Rewards({ summary, medals, dayOne, passed, locale, onGone }: { summary: OutcomeSummary | null; medals: readonly MedalView[]; dayOne: boolean; passed: LeagueRow | null; locale: Locale; onGone(): void }) {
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
    if (summary.stickers.length) chips.push({ key: 'sticker', icon: <Sticker aria-hidden />, text: ALBUM_WORDS[locale].pill, tone: PILL.green });
    if (summary.streak.extended && !dayOne) chips.push({ key: 'streak', icon: <FlameIcon />, text: s.streak(summary.streak.current), tone: PILL.orange });
    if (summary.xp.dailyGoalReached && !dayOne) chips.push({ key: 'goal', icon: <TargetIcon />, text: s.goal, tone: PILL.green });
    if (summary.hearts.gained > 0) chips.push({ key: 'heart', icon: <HeartIcon />, text: s.heart, tone: PILL.red });
    if (passed?.animal) chips.push({ key: 'passed', icon: <AnimalFace animal={passed.animal} />, text: s.passed(g.rival[passed.id as RivalId]), tone: PILL.blue });
    for (const q of summary.quests.filter((q) => q.completed)) chips.push({ key: `q-${q.id}`, icon: <ChestArt fit size={22} />, text: s.quest, tone: PILL.blue });
    // (one pill however many: a first win makes six medals begin)
    if (medals.length) chips.push({ key: 'medal', icon: <MedalArt id={medals[0]!.id} made={medals[0]!.made} size={28} />, text: medals.length > 1 ? MEDAL_WORDS[locale].news(medals.length) : MEDAL_WORDS[locale].pill, tone: PILL.purple });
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
  locale: Locale; still: boolean; nextHeartAt: number | null; now: number; canRefill: boolean; refillCost: number;
  /** An endless run of this game, where a heart can be won; a game without one leads to the others instead. */
  onPractice?: () => void; onOther(): void; onBack(): void;
  gentle?: GameMeta; beaten: boolean; onGentle(game: GameMeta): void;
}

/**
 * No hearts for a level: a rest, not a loss. The first key always leads to something to play; the refill shows only when
 * the gems are there (a grey key with a price nobody could pay stood in the middle), and what is missing is told in the
 * hearts' own card.
 */
function NoHearts({ locale, still, nextHeartAt, now, canRefill, refillCost, onPractice, onOther, onBack, gentle, beaten, onGentle }: NoHeartsProps) {
  const s = GAMES_STRINGS[locale].noHearts;
  const { buyHeartRefill } = gamificationActions();
  const sound = useAppSound();
  const gentleFirst = !!gentle && beaten;
  const gentleKey = gentle && (
    <Button size="lg" block variant={gentleFirst ? undefined : 'secondary'} data-gentle={gentle.id} data-pad-main={gentleFirst ? '' : undefined} leading={<FaceMark game={gentle} className="size-8" />} onClick={() => onGentle(gentle)}>{s.gentle(gentle.title[locale])}</Button>
  );
  return (
    // one column of at most 28rem that may be narrower than its keys' words, less padding on a phone, and the keys'
    // words may wrap: at 320 and 344 px „JOACĂ FĂRĂ SFÂRȘIT” on one line made the panel wider than the screen (D-176).
    // Centred only while it fits (`safe`): taller than the screen, it starts at the top and scrolls. On a phone on its
    // side the friend goes and the keys stand side by side, so they are in view without a scroll
    <main className="grid size-full grid-cols-[minmax(0,28rem)] justify-center overflow-auto p-4 [align-content:safe_center] sm:p-6 short:grid-cols-[minmax(0,42rem)] short:p-3">
      <section aria-labelledby="no-hearts-title" className="slab-border grid w-full min-w-0 grid-cols-[minmax(0,1fr)] justify-items-center gap-5 rounded-3xl bg-card p-[20px] text-center [overflow-wrap:anywhere] max-[359px]:gap-3 max-[359px]:p-[14px] sm:p-[32px] short:gap-3 short:p-[20px]">
        <Character who="tup" pose="sleep" size={128} motion={!still} className={cn('-my-2 short:hidden', gentle ? 'max-[359px]:hidden' : 'max-[359px]:size-24')} />
        <h1 id="no-hearts-title" className="text-[length:min(var(--text-h1),13vw)] leading-tight font-black text-heading short:text-h2">{s.title}</h1>
        <p className="text-body text-foreground">{onPractice ? s.lead(DEFAULT_PRACTICE_MIN_SCORE) : s.leadLevels}</p>
        {nextHeartAt !== null && <p className="flex items-center justify-center gap-2 text-small font-bold text-muted-foreground [&_svg]:size-6 [&_svg]:shrink-0"><HeartIcon />{s.wait(timeLeft(nextHeartAt - now, locale))}</p>}
        <div className={cn('grid w-full grid-cols-[minmax(0,1fr)] gap-3 [&_button]:h-auto [&_button]:min-h-14 [&_button]:py-3 [&_button]:whitespace-normal max-sm:[&_button]:px-[16px] short:[&_button]:px-[12px]',
          // (side by side while the words have room: with enlarged text they go one under another)
          // (four of them in two rows, so that the way back is in view)
          gentle ? 'short:grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]' : canRefill ? 'short:grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))]' : 'short:grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))]')}>
          {gentleFirst && gentleKey}
          <Button size="lg" block variant={gentleFirst ? 'secondary' : undefined} data-pad-main={gentleFirst ? undefined : ''} leading={<PlaySign aria-hidden className="fill-current" />} onClick={onPractice ?? onOther}>{onPractice ? s.practice : s.other}</Button>
          {!gentleFirst && gentleKey}
          {canRefill && (
            <Button size="lg" block variant="secondary" leading={<GemIcon aria-hidden className={STICKER_BORDER} />} onClick={() => { buyHeartRefill(); sound.paid(); }}>
              {s.refill(refillCost)}
            </Button>
          )}
          <Button size="lg" block variant="ghost" leading={<ArrowLeft aria-hidden strokeWidth={3} />} data-pad-back="" onClick={onBack}>{s.back}</Button>
        </div>
      </section>
    </main>
  );
}
