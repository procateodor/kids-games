import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Heart, Hourglass, LifeBuoy } from 'lucide-react';
import { Confetti, TargetIcon, cn } from '@poiana/ui';
import { gamificationActions } from '@/platform/gamification';
import { GameStage } from '../../kit/GameStage';
import { ARROWS, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { readGameSave } from '../../kit/save';
import { SceneryRenderer, readSceneryPalette } from '../../kit/scenery';
import { onButton, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import type { PadButton } from '../../kit/gamepad';
import { Sign } from '../../kit/signs';
import type { GameProps, Locale } from '../../kit/types';
import { ReadIntro, starLine, useVoice } from '../../kit/voice';
import { castOf } from '../cast';
import { botMove } from '../engine/bot';
import { configFromLevel } from '../engine/config';
import { MAX_MULTIPLIER, SPARK_ROW, STEP_MS, answer, applyBoosts, canUse, createGame, current, lifeline, missed, multiplier, next, thinking, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, Lifeline, Question } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { placeOf } from '../places';
import { EMPTY_BANK, loadBank, type Bank } from '../questions/bank';
import { drawRound, keysOf, readSave } from '../questions/draw';
import { LETTERS, STRINGS, WHO, type QuizStrings } from '../strings';
import { Board, Spark } from './Board';
import type { News, newsOf as NewsOf } from './news';
import { QuizSound } from './sound';
import { Swatch } from './Swatch';

export type QuizGameProps = GameProps;

/** What a win has to tell (ui/news.tsx), asked for as the game's file comes: it is first needed at the end of a run. */
let newsOf: typeof NewsOf | null = null;
void import('./news').then((m) => { newsOf = m.newsOf; }, () => {});

/** The keys that pick an answer, move among the keys on the table and press, as the start panel shows them. */
const KEY_CAPS = [['1', '2', '3', '4'], ARROWS, ['Enter']] as const;

/** The question and the answers still open, as the voice says them. */
const askedAloud = (s: GameState): string => {
  const q = current(s);
  return [q.text, ...q.options.flatMap((o, i) => (s.hidden[i] ? [] : [`${LETTERS[i]}: ${o}.`]))].join(' ');
};

/** The bar's readings, and the count of things that happened in the round: the table is drawn again when it grows. */
type QuizHud = StandardHudState & { rev: number };
const EMPTY_HUD: QuizHud = { ...EMPTY_STANDARD_HUD, rev: -1 };

function readHud(s: GameState, t: QuizStrings): QuizHud {
  return {
    score: s.score,
    goal: { ...goalProgress(s), label: t.goalShort },
    // no clock anywhere: nobody is hurried
    timeLeft: null,
    combo: s.streak >= 2 ? multiplier(s.streak) : 0,
    lives: null,
    spare: s.spare,
    powers: [],
    rev: s.rev,
  };
}

/** The facts already fetched, by language. */
const BANKS = new Map<Locale, Bank>();
/** Fetches a language's facts once (tests and the game's own start use it). */
export async function readyBank(locale: Locale): Promise<Bank> {
  const have = BANKS.get(locale);
  if (have) return have;
  const bank = await loadBank(locale);
  BANKS.set(locale, bank);
  return bank;
}

const AXIS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const PAD_AXIS: Partial<Record<PadButton, readonly [number, number]>> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const ANSWER_KEYS: Record<string, number> = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };

/** The keys on the table that can be pressed now. */
const navKeys = (root: HTMLElement | null): HTMLButtonElement[] => (root ? [...root.querySelectorAll<HTMLButtonElement>('button[data-nav]:not(:disabled)')] : []);

/** Up and down through what is to be remembered, for as long as there is more that way. Says whether there was. */
function scrollFacts(root: HTMLElement | null, dy: number): boolean {
  const box = root?.querySelector('[data-facts]');
  if (!box || !dy || (dy < 0 ? box.scrollTop <= 1 : box.scrollHeight - box.clientHeight - box.scrollTop <= 1)) return false;
  box.scrollBy({ top: dy * box.clientHeight * 0.6, behavior: document.documentElement.dataset.reducedMotion === 'true' ? 'auto' : 'smooth' });
  return true;
}

/**
 * Moves the focus among the table's keys with an arrow or a gamepad's direction: to the nearest key that way, and
 * where there is none (a single column and an arrow to the side; a page not laid out) to the next or the previous one
 * in reading order. With no key in focus yet, the first one takes it.
 */
function moveFocus(root: HTMLElement | null, dx: number, dy: number): void {
  const keys = navKeys(root);
  if (!keys.length) return;
  const from = keys.indexOf(document.activeElement as HTMLButtonElement);
  if (from < 0) { keys[0]!.focus(); return; }
  const a = keys[from]!.getBoundingClientRect();
  let best = -1;
  let least = Infinity;
  keys.forEach((key, i) => {
    if (i === from) return;
    const b = key.getBoundingClientRect();
    const x = b.left + b.width / 2 - (a.left + a.width / 2);
    const y = b.top + b.height / 2 - (a.top + a.height / 2);
    const along = dx ? x * dx : y * dy;
    if (along <= 4) return;
    const cost = along + 2 * Math.abs(dx ? y : x);
    if (cost < least) { least = cost; best = i; }
  });
  if (best < 0) best = (from + (dx + dy > 0 ? 1 : -1) + keys.length) % keys.length;
  keys[best]!.focus();
}

/**
 * Bright Sparks („Isteții”, D-196): a quiz of rounds for children who read. This outer part fetches the active
 * language's bank of facts (its own file, loaded only now) and then plays; should the fetch fail, the round is dealt
 * from the generated questions alone, so there is always a round to play.
 */
export function QuizGame(props: QuizGameProps) {
  const { locale } = props;
  const [got, setGot] = useState<{ locale: Locale; bank: Bank } | null>(() => {
    const bank = BANKS.get(locale);
    return bank ? { locale, bank } : null;
  });
  useEffect(() => {
    if (BANKS.has(locale)) return undefined;
    let live = true;
    readyBank(locale).catch(() => EMPTY_BANK).then((bank) => { if (live) setGot({ locale, bank }); });
    return () => { live = false; };
  }, [locale]);
  const bank = got?.locale === locale ? got.bank : BANKS.get(locale);
  if (!bank) {
    return (
      <div data-ui data-game="istetii" className={cn('grid h-full min-h-[22rem] w-full place-items-center bg-background text-foreground', props.className)}>
        <p role="status" className="text-lg font-bold text-muted-foreground">{STRINGS[locale].loading}</p>
      </div>
    );
  }
  return <Round key={locale} {...props} bank={bank} />;
}

/**
 * A round on the kit's session (kit/session.ts): the start panel, the countdown, the pause, the result, the lines for
 * a screen reader and the autopilot are the kit's; the table is this game's own, in the page's elements (ui/Board.tsx).
 * A game of levels only. Nothing is timed.
 */
function Round(props: QuizGameProps & { bank: Bank }) {
  const { levelId, bestScore = 0, hearts, locale, onExit, onNext, className, bank } = props;
  const t = STRINGS[locale];
  const level = levelById(levelId ?? '') ?? LEVELS[0]!;
  const title = level.title[locale];
  const cast = castOf(level.unit);
  const friendName = WHO[cast.friend] ?? cast.friend;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const question = useRef<HTMLHeadingElement>(null);
  const onward = useRef<HTMLButtonElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new QuizSound(lvl));
  const onPet = useCallback(() => { sound.unlock(); sound.chuckle(); }, [sound]);
  const looks = useLook('istetii', LOOKS);
  /** The round just lost and what was missed in it, for the next try alone; never kept with the save. */
  const lately = useRef<{ level: string; missed: readonly Question[] } | null>(null);
  const session = useRef<Session<GameState, QuizHud> | null>(null);
  /** A perfect round throws confetti (the piece itself stays away under reduced motion). */
  const [confetti, setConfetti] = useState(0);
  const [news, setNews] = useState<News | null>(null);
  /**
   * Whether the focus is being moved with the arrows or a gamepad. The app draws its focus ring only after Tab; here
   * the arrows are a way to play, so the table shows its own ring round the key in focus until a finger or a mouse
   * takes over.
   */
  const [byKeys, setByKeys] = useState(false);

  const still = useStill();
  const place = placeOf(level.unit);
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new SceneryRenderer(cv, pal, place), readSceneryPalette, (r) => r.setScene(place));
  useEffect(() => { renderer.current?.setScene(place); }, [renderer, place]);

  const game = useGameSession<GameState, GameEvent, QuizHud>({
    props, t, sound,
    create: (seed) => {
      // a fixed seed (a test, a replay) deals the same round every time; otherwise the round before is not asked again,
      // but for a few questions missed in a round just lost
      if (props.seed !== undefined) return createGame(configFromLevel(level, drawRound(level, { locale, seed, bank }), seed));
      const again = lately.current?.level === level.id ? lately.current.missed : [];
      const questions = drawRound(level, { locale, seed, bank, avoid: new Set(readGameSave('istetii', readSave).asked), again });
      gamificationActions().saveGame('istetii', { asked: [...keysOf(questions)] });
      return createGame(configFromLevel(level, questions, seed));
    },
    boosts: { kinds: ['chance'], apply: applyBoosts },
    stepMs: STEP_MS,
    unhurried: true,
    feasted: true,
    tick,
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: (a, b) => a.rev === b.rev && sameStandardHud(a, b),
    settleHud: (h) => ({ ...settledStandardHud(h), rev: h.rev }),
    describe: (s, paused) => t.boardLabel({
      n: Math.min(s.index + 1, s.cfg.questions.length), total: s.cfg.questions.length, right: s.right, score: s.score, review: s.phase === 'review', paused,
    }),
    onRun: () => setNews(null),
    onEvents: (events, s, _now, io) => {
      for (const e of events) {
        const q = current(s);
        switch (e.type) {
          case 'answered':
            if (e.right) {
              sound.right(e.streak);
              io.cheer();
              if (e.streak >= 2 && e.streak <= MAX_MULTIPLIER) { sound.streak(); io.shout(t.short.row(multiplier(e.streak)), 'gold'); }
              io.say(t.saidRight(e.points, q.why), true);
            } else {
              sound.almost();
              io.say(t.saidAlmost(q.options[q.right] ?? '', q.why), true);
            }
            break;
          case 'spared':
            if (e.spark) sound.sparkUsed(); else sound.almost();
            // (its key goes out: the focus it held goes to the question, not to nowhere)
            question.current?.focus({ preventScroll: true });
            io.shout(e.spark ? t.spark.used : t.shop.chanceUsed, 'super');
            io.say(t.saidSpared(q.options[e.option] ?? ''), true);
            break;
          case 'spark': sound.spark(); io.shout(t.spark.got, 'super'); io.say(t.spark.held); break;
          case 'golden': sound.golden(); io.shout(t.golden.name, 'gold'); io.say(t.golden.said, true); break;
          case 'goldenAnswered':
            if (e.right) { sound.known(); io.cheer(); setConfetti((n) => n + 1); io.say(`${t.golden.known} ${t.saidRight(e.points, q.why)}`, true); } else { sound.almost(); io.say(t.saidAlmost(q.options[q.right] ?? '', q.why), true); }
            break;
          case 'half':
            sound.lifeline();
            io.shout(t.short.half, 'info');
            io.say(t.saidHalf(LETTERS.filter((_, i) => i < q.options.length && !s.hidden[i])), true);
            break;
          case 'asked': sound.lifeline(); io.say(t.thinks(friendName), true); break;
          case 'hint': sound.hint(); io.say(t.saidHint(friendName, LETTERS[e.option] ?? '', q.options[e.option] ?? ''), true); break;
          case 'question': sound.turn(); break;
          case 'review': io.say(t.review.said(e.missed), true); break;
          case 'won':
            lately.current = null;
            sound.won(e.perfect);
            if (e.perfect) { io.shout(t.short.perfect, 'gold'); setConfetti((n) => n + 1); }
            {
              const fresh = newsOf?.(level.id, outcomeOf(s).stars, locale);
              setNews(fresh ?? null);
              if (fresh?.call) { sound.fresh(); io.shout(fresh.call, 'gold'); }
            }
            break;
          case 'lost': lately.current = { level: level.id, missed: missed(s) }; sound.again(); break;
        }
      }
      // the table follows at once, in this very frame, not at the bar's next reading
      flushSync(() => session.current?.refresh());
    },
    // the table is the page's own elements; the chapter's place under it is painted once (kit/scenery.ts)
    draw: () => renderer.current?.draw(),
    onKeyDown: (e, s, ph) => {
      if (ph !== 'playing') return false;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const axis = AXIS[k];
      if (axis) { if (!scrollFacts(wrap.current, axis[1])) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); } return true; }
      if (s.phase === 'ask') {
        const i = ANSWER_KEYS[k];
        if (i !== undefined) { if (!e.repeat) answer(s, i); return true; }
        if (k === '5' || k === '6') { if (!e.repeat) lifeline(s, k === '5' ? 'half' : 'friend'); return true; }
      }
      if (k === 'Enter' || k === ' ') {
        // on a key of the table, Enter and Space press it as they do any button
        if (onButton(e)) return false;
        // (Space goes down a list that has more below, as on any page)
        if (k === ' ' && scrollFacts(wrap.current, 1)) return true;
        if (s.phase !== 'ask' && !e.repeat) next(s);
        return true;
      }
      return false;
    },
    onPad: (button, s, ph) => {
      if (ph !== 'playing') return;
      const axis = PAD_AXIS[button];
      if (axis) { if (!scrollFacts(wrap.current, axis[1])) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); } return; }
      if (button === 'a') {
        const keys = navKeys(wrap.current);
        const at = keys.find((key) => key === document.activeElement);
        if (at) at.click(); else keys[0]?.focus();
      } else if (button === 'b') {
        if (s.phase !== 'ask') next(s);
        else lifeline(s, canUse(s, 'half') ? 'half' : 'friend');
      }
    },
    // Space presses the key in focus; only Escape and P pause
    spaceActs: true,
    // every try deals other questions
    freshLevels: true,
  });
  session.current = game;

  const { phase, hud, outcome } = game;
  const s = game.state();
  const playing = phase === 'playing';
  const look = looks.look as LookId;
  // START is answered first (the panel goes), and the table is laid right after it
  const laid = useDeferredValue(phase !== 'intro');

  // The focus follows the round: to the question when one comes (a screen reader reads it), to the key that goes on
  // once it is answered, so Enter is all a keyboard needs between questions.
  const stage = s ? `${s.phase}:${s.golden ? 'golden' : s.index}` : '';
  useEffect(() => {
    if (!playing || !stage) return;
    const to = stage.startsWith('shown') ? onward.current : question.current;
    // a new question is read from its top, also on a phone where the table scrolls
    if (!stage.startsWith('shown')) { const table = question.current?.closest('[data-board]'); if (table) table.scrollTop = 0; }
    to?.focus();
  }, [playing, stage]);

  const act = (move: (state: GameState) => void) => {
    const state = game.state();
    if (!state || !playing) return;
    sound.unlock();
    move(state);
  };
  const onPick = (i: number) => act((state) => answer(state, i));
  const onUse = (which: Lifeline) => act((state) => {
    // a help's key goes out once used: the focus it held goes to the question, not to nowhere
    const at = document.activeElement;
    lifeline(state, which);
    if (at instanceof HTMLElement && at.dataset.help) question.current?.focus({ preventScroll: true });
  });
  const onNextKey = () => act((state) => next(state));

  const helps = t.helps(level.lifelines);
  // the question and its answers are read aloud where a voice can, then what is said of them (D-207)
  // (a forgiven answer: that it was not the one is said, not the whole question over again)
  const forgiven = !!s && s.hidden.some((h, i) => h && game.said === t.saidSpared(current(s).options[i] ?? ''));
  const asking = s && s.phase === 'ask' && !thinking(s) && s.hint < 0 && !forgiven ? askedAloud(s) : '';
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = [t.starWin(level.need, level.questions), t.starAll(level.questions), t.starNoHelp];
  const voice = useVoice(starLine(asking || game.said, outcome, starRules, t.starToWin), phase === 'playing' || phase === 'over', locale);
  return (
    <GameStage gameId="istetii" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: cast.host }}
          combo={t.combo} spare={{ name: t.boost.chance.name }}
          callout={game.callout && playing ? <Callout {...game.callout} /> : null} />
      )}>
      {s && laid && (
        <Board s={s} t={t} voice={voice} aloud={s.phase === 'ask' ? askedAloud(s) : ''} look={look} host={cast.host} friend={cast.friend} still={game.still} idle={!playing}
          byKeys={byKeys} onPointer={() => setByKeys(false)} onPet={onPet}
          questionRef={question} onwardRef={onward} onPick={onPick} onUse={onUse} onNext={onNextKey} />
      )}
      <Confetti fire={confetti} count={48} spread={220} />
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} aloud={ReadIntro} who={cast.host}
          goals={[
            { icon: <TargetIcon />, text: t.goal(level.need, level.questions) },
            { icon: <Sign icon={Hourglass} of="time" />, text: t.noClock },
            ...(helps ? [{ icon: <Sign icon={LifeBuoy} of="help" />, text: helps }] : []),
            // (the round that brings it in says it in its tip)
            ...(level.extras && !level.tip ? [{ icon: <Sign icon={Spark} of="help" />, text: t.spark.rule(SPARK_ROW) }] : []),
          ]}
          stars={starRules}
          coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys(level.lifelines.length), caps: KEY_CAPS }}
          extra={(
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <Swatch id={id as LookId} />} locked={t.looks.locked} onPick={looks.pick} />
          )}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} news={news?.line} boss={level.boss} best={bestScore} still={game.still} who={cast.host}
          goal={{ value: outcome.foodEaten ?? 0, max: level.questions, label: t.stats.right }}
          lost={{ heading: t.lost.heading, hint: `${t.lost.hint(outcome.foodEaten ?? 0, level.need)} ${t.lost.back}`, tell: 'quiz.few', advice: t.lost.back, icon: <Heart aria-hidden />, pose: 'think' }}
          extra={news?.tile ?? { label: t.stats.right, value: `${outcome.foodEaten ?? 0}/${level.questions}`, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
