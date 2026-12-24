import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Hourglass, Sparkles } from 'lucide-react';
import { TargetIcon, cn, type CharacterId } from '@poiana/ui';
import { GameStage } from '../../kit/GameStage';
import type { PadButton } from '../../kit/gamepad';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { onButton, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import type { GameProps } from '../../kit/types';
import { useVoice } from '../../kit/voice';
import { botMove } from '../engine/bot';
import { configFromLevel } from '../engine/config';
import { STEP_MS, addOne, cardsOpen, createGame, current, done, pickCard, pickSide, putIn, takeBack, tapThing, tellTotal, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { placeOf } from '../places';
import { SceneryRenderer, overTheCards, readSceneryPalette } from '../../kit/scenery';
import { STRINGS, type HowManyStrings } from '../strings';
import { Board, type BoardActions } from './Board';
import { HowManySound } from './sound';

export type HowManyGameProps = GameProps;

/** The keys that move the ring, choose, and pick a card by its number, as the start panel shows them. */
const KEY_CAPS = [['←', '↑', '↓', '→'], ['Enter'], ['1', '2', '3']] as const;

/** The friend who asks in each unit (all seven take a turn; Sori, whose game it is, opens and closes the path). */
export const HOSTS: readonly CharacterId[] = ['sori', 'tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'];

/** The bar's readings, and the count of what has changed on the table: it is drawn again when that grows. */
type HowManyHud = StandardHudState & { rev: number };
const EMPTY_HUD: HowManyHud = { ...EMPTY_STANDARD_HUD, rev: -1 };

function readHud(s: GameState, t: HowManyStrings): HowManyHud {
  return {
    score: s.score,
    goal: { ...goalProgress(s), label: t.goalShort },
    // no clock anywhere: nobody is hurried
    timeLeft: null,
    combo: 0,
    lives: null,
    spare: 0,
    powers: [],
    rev: s.rev,
  };
}

/** A meadow's small picture on its key in the start panel: its ground and one of the things strewn on it. */
const SWATCH: Record<LookId, ReactNode> = {
  meadow: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#D9F5C2" /><g fill="#FF8AC4"><circle cx="18" cy="12.5" r="3.6" /><circle cx="23.2" cy="16.3" r="3.6" /><circle cx="21.2" cy="22.4" r="3.6" /><circle cx="14.8" cy="22.4" r="3.6" /><circle cx="12.8" cy="16.3" r="3.6" /></g><circle cx="18" cy="18" r="3" fill="#FF9600" /></>,
  pond: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#BFE8FC" /><path d="M18 18 27.5 20.5A10 10 0 1 1 26.8 13.2Z" fill="#6FCF3A" /><circle cx="15.5" cy="17" r="3.2" fill="#FF8AC4" /></>,
  autumn: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#FFE9B0" /><path d="M9 25Q10 11 27 9Q26 26 9 25Z" fill="#FF9600" /><path d="M9 25 22 13" stroke="#C26400" strokeWidth="1.6" strokeLinecap="round" /></>,
  night: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#2A3463" /><circle cx="14" cy="20" r="6" fill="#FFC800" opacity="0.3" /><circle cx="14" cy="20" r="2.6" fill="#FFE98A" /><path d="M25 9Q25 14 30 14Q25 14 25 19Q25 14 20 14Q25 14 25 9Z" fill="#FFFFFF" /></>,
};

const AXIS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const PAD_AXIS: Partial<Record<PadButton, readonly [number, number]>> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
/** Steps within which a second digit makes a number past nine (a second of the game's own time). */
const TWO_DIGITS = 75;

/** The keys on the table that can be pressed now. */
const navKeys = (root: HTMLElement | null): HTMLButtonElement[] => (root ? [...root.querySelectorAll<HTMLButtonElement>('button[data-nav]:not(:disabled)')] : []);

/**
 * Moves the focus among the table's keys with an arrow or a gamepad's direction: to the nearest key that way, and
 * where there is none (the last in a row; a page not laid out) to the next or the previous one in reading order.
 * With no key in focus yet, the first one takes it.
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
 * How Many? („Câte sunt?”, D-202): the kit's session (kit/session.ts) run on this game's engine, words and sounds.
 * The table is the page's own elements (ui/Board.tsx) over the chapter's place, painted once (kit/scenery.ts).
 * A game of levels only, and a gentle one (D-193): there is no clock and no level can be lost. Everything is a tap;
 * at the basket a thing may be dragged as well. The arrows, Tab or a gamepad's cross walk a visible focus over the
 * same keys, Enter, Space or A press, and a digit picks the card that shows it.
 */
export function HowManyGame(props: HowManyGameProps) {
  const { levelId, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = levelById(levelId ?? '') ?? LEVELS[0]!;
  const title = level.title[locale];
  const plan = configFromLevel(level);
  const host = HOSTS[(level.unit - 1) % HOSTS.length]!;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new HowManySound(lvl));
  const looks = useLook('catesunt', LOOKS);
  const session = useRef<Session<GameState, HowManyHud> | null>(null);
  /** The first digit of a number past nine, and the step it was typed at. */
  const typed = useRef({ digit: -1, step: 0 });
  /**
   * Whether the focus is being moved with the arrows or a gamepad. The app draws its focus ring only after Tab; here
   * the arrows are a way to play, so the table shows its own ring round the key in focus until a finger or a mouse
   * takes over.
   */
  const [byKeys, setByKeys] = useState(false);

  const still = useStill();
  const look = looks.look as LookId;
  const place = placeOf(look, level.unit);
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => {
    const r = new SceneryRenderer(cv, pal, place);
    r.horizonAt = (w, h, bleed) => overTheCards(w, h, bleed);
    // on a tablet held upright the table fills the sky
    r.sunlessAt = (w, h) => w >= 600 && h > w;
    // on a tablet or a laptop what stands on the land stands beside the table (56rem at most, ui/Board.tsx), whole, or not at all
    r.takenAt = (w, h, bleed) => {
      if (w < 600) return undefined;
      const side = h <= 520 ? 0 : Math.max(0, (w - 864) / 2);
      return (left, top, right, bottom) => right > side - 6 && left < w - side + 6 && bottom > bleed.top && top < h - 8;
    };
    return r;
  }, readSceneryPalette, (r) => r.setScene(place));
  useEffect(() => { renderer.current?.setScene(place); }, [renderer, place]);

  const game = useGameSession<GameState, GameEvent, HowManyHud>({
    props, t, sound,
    create: (seed) => createGame(configFromLevel(level, seed)),
    stepMs: STEP_MS,
    unhurried: true,
    tick,
    bot: (s) => botMove(s),
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: (a, b) => a.rev === b.rev && sameStandardHud(a, b),
    settleHud: (h) => ({ ...settledStandardHud(h), rev: h.rev }),
    describe: (s, paused) => {
      const task = current(s);
      return t.boardLabel({ step: Math.min(s.done + (s.phase === 'out' ? 0 : 1), s.cfg.tasks), steps: s.cfg.tasks, line: t.ask(task, task.form === 'countAsk' && s.count >= task.n), score: s.score, paused });
    },
    onEvents: (events, s, _now, io) => {
      const task = current(s);
      for (const e of events) {
        switch (e.type) {
          case 'task': sound.turn(); typed.current.digit = -1; io.say(t.ask(task, false), true); break;
          case 'count':
            if (e.last) sound.total(e.n); else sound.counted(e.n);
            // where the cards follow, the question is asked once everything is counted
            io.say(e.last && task.form === 'countAsk' ? `${e.n}. ${t.ask(task, true)}` : String(e.n), true);
            break;
          case 'tell': if (e.last) sound.total(e.n); else sound.counted(e.n); if (e.said) io.say(String(e.n), true); break;
          case 'put': sound.put(); io.say(String(e.n), true); break;
          case 'back': sound.back(); io.say(String(e.n), true); break;
          case 'nope': sound.nope(); break;
          case 'right':
            if (task.form !== 'count') sound.right(e.first);
            io.cheer();
            io.shout(e.first ? t.short.right : t.short.made, e.first ? 'gold' : 'super');
            io.say(t.yes(task), true);
            break;
          case 'wrong':
            sound.almost();
            io.shout(t.short.again, 'info');
            // where the game counts aloud next, the numbers follow the line: the question is on the bubble still
            io.say(tellTotal(task) ? t.help(task, e.over) : `${t.help(task, e.over)} ${t.ask(task, true)}`, true);
            break;
          case 'won': sound.win(); break;
          case 'ask': break;
        }
      }
      // the table follows at once, not at the bar's next reading
      session.current?.refresh();
    },
    // the meadow is painted once for a size, a theme and a look; the table is the page's own elements
    draw: () => renderer.current?.draw(),
    onKeyDown: (e, s, ph) => {
      if (ph !== 'playing') return false;
      const axis = AXIS[e.key];
      if (axis) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); return true; }
      if (e.key.length === 1 && e.key >= '0' && e.key <= '9') {
        const task = current(s);
        if (!e.repeat && task.cards.length && cardsOpen(s)) {
          const d = Number(e.key);
          const was = typed.current;
          // a second digit soon after a first makes a number past nine (1, then 4: the card with 14)
          const two = was.digit >= 0 && s.step - was.step <= TWO_DIGITS ? task.cards.indexOf(was.digit * 10 + d) : -1;
          const at = two >= 0 ? two : task.cards.indexOf(d);
          typed.current = at >= 0 ? { digit: -1, step: 0 } : { digit: d, step: s.step };
          if (at >= 0) { if (task.kind === 'compare') pickSide(s, at); else pickCard(s, at); session.current?.refresh(); }
        }
        return true;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        // on a key of the table, Enter and Space press it as they do any button; elsewhere they take the first key
        if (onButton(e)) return false;
        if (!e.repeat) { moveFocus(wrap.current, 1, 0); setByKeys(true); }
        return true;
      }
      return false;
    },
    onPad: (button, _s, ph) => {
      if (ph !== 'playing') return;
      const axis = PAD_AXIS[button];
      if (axis) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); return; }
      if (button === 'a') {
        const keys = navKeys(wrap.current);
        const at = keys.find((key) => key === document.activeElement);
        if (at) at.click(); else keys[0]?.focus();
        setByKeys(true);
      } else if (button === 'b') { takeBack(_s); session.current?.refresh(); }
    },
    // Space presses the key in focus; only Escape and P pause
    spaceActs: true,
    // the numbers, the things and where they lie are dealt anew on every try
    freshLevels: true,
  });
  session.current = game;

  // Whoever plays with keys (Tab, Enter and Space on the start panel count) has the focus brought to each new task;
  // a finger or a mouse anywhere (the panels' keys too) takes over again.
  useEffect(() => {
    const byHand = () => setByKeys(false);
    const byKey = (e: KeyboardEvent) => { if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ' || e.key in AXIS) setByKeys(true); };
    window.addEventListener('pointerdown', byHand, true);
    window.addEventListener('keydown', byKey, true);
    return () => { window.removeEventListener('pointerdown', byHand, true); window.removeEventListener('keydown', byKey, true); };
  }, []);

  const { phase, hud, outcome } = game;
  const s = game.state();
  const playing = phase === 'playing';

  // With the keys or a gamepad, the focus follows the table: when a task waits (or its cards have just come), and
  // when the key that had the focus is gone (a thing put in the basket, a card that stepped back), the first key that
  // can be pressed takes it, so the arrows go on from there. A focus elsewhere (the bar's keys) is left alone, and so
  // is whoever plays with a finger or a mouse.
  const waits = playing && !!s && s.status === 'playing' && s.phase === 'ask';
  useEffect(() => {
    if (!waits || !byKeys) return;
    const at = document.activeElement;
    const table = wrap.current?.querySelector('[data-board]');
    if (at && at !== document.body && at !== wrap.current && !table?.contains(at)) return;
    const keys = navKeys(wrap.current);
    if (!keys.includes(at as HTMLButtonElement)) keys[0]?.focus();
  }, [waits, byKeys, hud.rev]);

  const act = (move: (state: GameState) => void) => {
    const state = game.state();
    if (!state || !playing) return;
    sound.unlock();
    move(state);
    game.refresh();
  };
  const on: BoardActions = {
    thing: (i) => act((st) => { tapThing(st, i); }),
    card: (i) => act((st) => { pickCard(st, i); }),
    side: (i) => act((st) => { pickSide(st, i); }),
    put: (i) => act((st) => { putIn(st, i); }),
    back: () => act((st) => { takeBack(st); }),
    add: () => act((st) => { addOne(st); }),
    done: () => act((st) => { done(st); }),
  };

  // for those who cannot read yet, the lines a screen reader is given are said aloud (D-207)
  const voice = useVoice(game.said, phase === 'playing' || phase === 'over', locale);
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = [t.starFinish, t.starMisses(plan.par.misses), t.starFirst(plan.par.first, plan.tasks)];
  return (
    <GameStage gameId="catesunt" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: host }}
          callout={game.callout && playing ? <Callout {...game.callout} /> : null} />
      )}>
      {s && phase !== 'intro' && (
        <Board s={s} t={t} voice={voice} host={host} cheers={game.cheers} still={game.still} idle={!playing || s.status !== 'playing'} byKeys={byKeys} on={on} />
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} aloud who={host}
          goals={[
            { icon: <TargetIcon />, text: t.goal(plan.tasks, level.lo, level.hi) },
            { icon: <Hourglass aria-hidden />, text: t.noClock },
          ]}
          stars={starRules}
          coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
          extra={(
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <svg viewBox="0 0 36 36" aria-hidden>{SWATCH[id as LookId]}</svg>} locked={t.looks.locked} onPick={looks.pick} />
          )}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} boss={level.boss} best={bestScore} still={game.still} goal={hud.goal} who={host}
          lost={{ heading: t.never.title, hint: t.never.hint, icon: <Sparkles aria-hidden /> }}
          extra={{ label: t.stats.first, value: `${outcome.foodEaten ?? 0}/${plan.tasks}`, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
