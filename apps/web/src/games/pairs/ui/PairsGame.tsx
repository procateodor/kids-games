import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { GameStage } from '../../kit/GameStage';
import {
  COUNT_FROM, focusBoard, isTyping, newClock, resultAfter, tellRecord, useAnnouncer, useBoard, useCallout, useCountdown, useGameLoop, useGameSound,
  usePauseOnLeave, type LoopClock,
} from '../../kit/run';
import { usePad, type PadButton } from '../../kit/gamepad';
import { placeOf as chapterOf } from '../../kit/place';
import { stage } from '../../kit/stage';
import { SceneryRenderer, readSceneryPalette } from '../../kit/scenery';
import { pickBoosts, type GameOutcome, type GameProps, type Phase } from '../../kit/types';
import { boostOffers } from '../../kit/BoostShop';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { botTurn } from '../engine/bot';
import { configForEndless, configFromLevel, ease } from '../engine/config';
import { BOOSTS, STEP_MS, applyBoosts, cardAt, createGame, tick, turn } from '../engine/game';
import { cellOf, fitGrid, stepFrom, type Grid } from '../engine/layout';
import { levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { isFriend, type BoardSpec, type GameState, type PairsEvent } from '../engine/types';
import { sceneOf } from '../places';
import { STRINGS } from '../strings';
import { Board, SLIDE_MS, type CardView } from './Board';
import { EMPTY_HUD, Hud, sameHud, type HudState } from './Hud';
import { Callout, Countdown, Intro, PauseMenu, Result } from './Overlays';
import { PairsSound } from './sound';
import '@/design/ui.css';

/** What the play screen hands Pairs: the shared props (kit/types.ts; `levelId` is one of PAIRS_LEVELS). */
export type PairsGameProps = GameProps;

/** A run: the game's state, the loop's clock, and how often each card has hopped for a pair or shaken its head. */
interface Run extends LoopClock { s: GameState; done: boolean; cheer: number[]; wrong: number[]; /** Its number, so a board's cards are new cards to the picture. */ n: number }

/** The table as the picture needs it: which board (its key), what it asks, and its cards by id. */
interface TableView { key: string; party: boolean; spec: BoardSpec; cards: CardView[] }
const EMPTY_TABLE: TableView = { key: '', party: false, spec: { pairs: 2, kind: 'same', peekMs: 0 }, cards: [] };

/** The steps the arrows and WASD take over the table. */
const MOVES: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1], A: [-1, 0], D: [1, 0], W: [0, -1], S: [0, 1],
};
const PAD_MOVE: Partial<Record<PadButton, readonly [number, number]>> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
/** A click this soon after a press (a pointer's, a key's) is that same press, not another. */
const SAME_PRESS_MS = 700;
/** With motion off the two cards trade places in one step; their frames stay this long after it, so it can still be seen which two. */
const STILL_TRADE_MS = 1800;

/** The board's box in CSS pixels, kept as it changes (a board not laid out yet, as in a test, counts as a small phone's). */
function useBoxSize(ref: RefObject<HTMLElement | null>): { w: number; h: number } {
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return { w: box.w || 360, h: box.h || 480 };
}

/**
 * Pairs („Perechile”, D-163): one game, two modes on one engine. The adventure is a board to clear; endless is board
 * after board until its clock (or, on calm, its mistakes) ends it. The engine keeps the cards (engine/game.ts) and
 * turns one the moment it is pressed; the kit's loop only lets time pass (the peek, the look at two that differ, the
 * clock, a trade of places), in fixed steps. The table is DOM (ui/Board.tsx) over a meadow drawn once on the canvas.
 * A press or a click turns a card; the arrows or WASD move a cursor and Enter or Space turns the card under it;
 * Escape or P pause; leaving the window pauses; every start and resume counts down 3-2-1.
 */
export function PairsGame({ mode, levelId, difficulty = 'classic', bestScore = 0, boosts, hearts, onOutOfHearts, locale, onExit, onFinish, onNext, seed, autopilot = false, help = 0, className }: PairsGameProps) {
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') : undefined;
  if (mode === 'adventure' && !level) throw new Error(`Pairs: unknown level "${levelId}"`);
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const place = chapterOf({ levelId, difficulty });
  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const coarse = useCoarsePointer();
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [table, setTable] = useState<TableView>(EMPTY_TABLE);
  const [trade, setTrade] = useState<{ a: number; b: number; sliding: boolean } | null>(null);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const { callout, shout, calm, clear: clearCallout } = useCallout();
  const { said, say } = useAnnouncer();
  const [attempt, setAttempt] = useState(0);
  // the keyboard's cursor: the slot it is on, and whether the keys are in use (a pointer's press puts the cursor away)
  const [cursor, setCursor] = useState(0);
  const [keys, setKeys] = useState(false);
  // Mimi in the bar: a hop for each pair, a celebration for a win
  const [cheers, setCheers] = useState(0);
  const [won, setWon] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pauseKey = useRef<HTMLButtonElement>(null);
  const renderer = useRef<SceneryRenderer | null>(null);
  const run = useRef<Run | null>(null);
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const auto = useRef(autopilot);
  auto.current = autopilot;
  const { sound, muted, toggleSound } = useGameSound((volume) => new PairsSound(volume));
  useEffect(() => { sound.setStill(still); }, [sound, still]);
  const keysRef = useRef(keys);
  keysRef.current = keys;
  const cursorRef = useRef(cursor);
  cursorRef.current = cursor;
  const lastHud = useRef(0);
  const lastPress = useRef(-1e9);
  const tradeTimer = useRef(0);

  const box = useBoxSize(wrap);
  const grid = useMemo(() => fitGrid(table.spec.pairs, box.w, box.h), [table.spec.pairs, box.w, box.h]);
  const gridRef = useRef<Grid>(grid);
  gridRef.current = grid;

  /* ---------- a run: build it, read it back for the bar and the table ---------- */

  const readHud = (s: GameState): HudState => {
    const g = goalProgress(s);
    return {
      score: s.score,
      goal: g ? { ...g, label: t.goalShort } : null,
      mistakes: s.mistakes,
      budget: s.cfg.mistakeBudget ? s.cfg.mistakeBudget + s.extraMistakes : 0,
      streak: s.streak,
      timeLeft: s.cfg.clockMs ? Math.max(0, Math.ceil(s.clockMs / 1000)) : null,
      // (a clock wound past its top by the boost of time, D-174, shows full until it is back under it)
      timeMax: Math.max(Math.round(Math.max(s.cfg.clockMs, s.cfg.clockCapMs) / 1000), Math.ceil(s.clockMs / 1000)),
      turnsLeft: s.cfg.turnLimit ? Math.max(0, s.turnsLeft) : null,
    };
  };

  /** The table read from the run; a card that has not changed keeps its object, so only the cards that did are drawn again. */
  const readTable = (r: Run, prev: TableView): TableView => {
    const key = `${r.n}-${r.s.board}`;
    const old = prev.key === key ? prev.cards : null;
    return {
      key,
      party: r.s.party,
      spec: r.s.spec,
      cards: r.s.cards.map((c) => {
        const p = old?.[c.id];
        const cheer = r.cheer[c.id] ?? 0;
        const wrong = r.wrong[c.id] ?? 0;
        const lit = r.s.lit.includes(c.id);
        return p && p.lit === lit && p.face === c.face && p.slot === c.slot && p.up === c.up && p.matched === c.matched && p.cheer === cheer && p.wrong === wrong
          ? p : { id: c.id, face: c.face, slot: c.slot, up: c.up, matched: c.matched, lantern: c.lantern, lit, cheer, wrong };
      }),
    };
  };

  const endTrade = () => { window.clearTimeout(tradeTimer.current); setTrade(null); };

  const newRun = (n: number) => {
    // the cards are dealt anew on every try (a level whose deal never changed could be learnt by heart)
    const runSeed = seed ?? (Date.now() ^ (n * 0x9e3779b9)) >>> 0;
    const cfg = level ? configFromLevel(level, runSeed) : configForEndless(difficulty, runSeed);
    const eased = level ? ease(cfg, help) : null;
    const r: Run = { s: createGame(cfg), ...newClock(), done: false, cheer: [], wrong: [], n };
    run.current = r;
    setHud(readHud(r.s));
    setTable((v) => readTable(r, v));
    setOutcome(null);
    setWon(false);
    setCursor(0);
    endTrade();
    clearCallout();
    boostCall.current = !eased ? '' : eased === 'free' ? t.freeTurns : eased === 'time' ? t.moreTime : t.moreTurns(eased.turns);
  };

  /* ---------- events: sound, callouts, announcements, the table ---------- */

  /** A card's place in words: its row and column, from 1. */
  const placeOf = (s: GameState, id: number) => {
    const { col, row } = cellOf(s.cards[id]!.slot, s.spec.pairs, gridRef.current);
    return { row: row + 1, col: col + 1 };
  };

  const handle = (events: readonly PairsEvent[], r: Run) => {
    stage.heard?.(events, r.s);
    const { s } = r;
    const name = (id: number) => t.face[s.cards[id]!.face];
    for (const e of events) {
      switch (e.type) {
        case 'up': sound.flip(); say(t.announce.up(name(e.id)), true); break;
        case 'down': sound.back(); break;
        case 'peekLine': sound.flip(); break;
        case 'peekEnd': sound.back(); say(t.announce.peekEnd, true); break;
        case 'pair': {
          sound.pair(e.streak);
          r.cheer[e.a] = (r.cheer[e.a] ?? 0) + 1;
          r.cheer[e.b] = (r.cheer[e.b] ?? 0) + 1;
          setCheers((n) => n + 1);
          // a friend and their thing: the friend is named first
          const [first, second] = isFriend(s.cards[e.a]!.face) ? [e.a, e.b] : [e.b, e.a];
          const other = s.spec.kind === 'belong' ? name(second) : null;
          shout(t.shout.pair(name(first), other), 'gold');
          say(t.announce.pair(name(first), other, s.found, s.spec.pairs), true);
          break;
        }
        case 'miss':
          sound.miss(e.mistake);
          r.wrong[e.a] = (r.wrong[e.a] ?? 0) + 1;
          r.wrong[e.b] = (r.wrong[e.b] ?? 0) + 1;
          if (e.mistake && s.cfg.clockPerMistakeMs) shout(t.shout.cost(s.cfg.clockPerMistakeMs / 1000), 'danger');
          say(t.announce.miss(name(e.a), name(e.b), e.mistake), true);
          break;
        case 'swapWarn':
          sound.warn();
          window.clearTimeout(tradeTimer.current);
          setTrade({ a: e.a, b: e.b, sliding: false });
          shout(t.shout.swap, 'info');
          say(t.announce.swapSoon(placeOf(s, e.a), placeOf(s, e.b)), true);
          break;
        case 'swap':
          sound.trade();
          window.clearTimeout(tradeTimer.current);
          setTrade({ a: e.a, b: e.b, sliding: true });
          tradeTimer.current = window.setTimeout(() => setTrade(null), still ? STILL_TRADE_MS : SLIDE_MS + 80);
          // (the two have traded: each is now where the other was)
          say(t.announce.swapped(placeOf(s, e.b), placeOf(s, e.a)), true);
          break;
        case 'swapOff': endTrade(); break;
        case 'boardDone':
          if (s.cfg.mode === 'endless') { sound.boardDone(); if (e.bonus) shout(t.shout.bonus(e.bonus), 'gold'); }
          break;
        case 'light':
          sound.light();
          shout(t.shout.light, 'super');
          say(t.announce.light(e.ids.map(name)), true);
          break;
        case 'lightEnd': sound.back(); break;
        case 'deal':
          r.cheer = [];
          r.wrong = [];
          setCursor(0);
          sound.deal(s.cards.length);
          if (e.party) { sound.party(); shout(t.shout.party, 'gold'); setCheers((n) => n + 1); }
          say(e.party ? t.announce.party(s.cards.length) : t.announce.deal(e.board + 1, s.cards.length, s.spec.kind === 'belong'), true);
          break;
        case 'win': sound.win(); setWon(true); calm(); break;
        case 'lose': sound.lose(); break;
        default: break;
      }
    }
    setTable((v) => readTable(r, v));
    const next = readHud(s);
    setHud((h) => (sameHud(h, next) ? h : next));
  };

  const finish = (r: Run) => {
    if (r.done) return;
    r.done = true;
    const o = outcomeOf(r.s, bestScore);
    // the row of pairs is over with the run: its pill leaves the band to what the run earned
    setHud({ ...readHud(r.s), streak: 0 });
    onFinish(o);
    resultAfter(r.s.status === 'won', () => {
      if (run.current !== r) return;
      setOutcome(o);
      setPhase('over');
    });
  };

  /* ---------- phases and input ---------- */

  const begin = (from: number = COUNT_FROM.start) => {
    sound.unlock();
    setCount(from);
    setPhase('countdown');
  };
  // endless: the run from the start panel takes the boosts bought for it (D-174), called out as it goes
  const offers = mode === 'endless' ? boostOffers(t, BOOSTS[difficulty]) : undefined;
  const boostCall = useRef('');
  const startFromIntro = () => {
    const r = run.current;
    const kinds = mode === 'endless' ? pickBoosts(boosts, BOOSTS[difficulty]) : [];
    if (kinds.length && r) {
      applyBoosts(r.s, kinds);
      setHud(readHud(r.s));
      setTable((v) => readTable(r, v));
      boostCall.current = t.shop.boostsOn(kinds.map((k) => t.boost[k].name));
    }
    begin();
  };
  const pause = () => {
    if (phaseRef.current !== 'playing' && phaseRef.current !== 'countdown') return;
    setPhase('paused');
  };
  // a panel's key goes away with its panel: the focus comes to the table, not to the top of the page
  const toBoard = () => window.setTimeout(() => focusBoard(wrap.current), 0);
  const resume = () => {
    if (phaseRef.current !== 'paused') return;
    begin();
    toBoard();
  };
  const restart = () => {
    if (mode === 'adventure' && hearts === 0 && onOutOfHearts) { onOutOfHearts(); return; }
    setAttempt((a) => a + 1);
    begin(COUNT_FROM.again);
    toBoard();
  };

  /**
   * A press on a card, from a pointer, a key or a click: the card turns here and now, not at the loop's next step, so
   * the very next frame shows it turning. `click` is a click with no pointer behind it: let go when it is only the
   * echo of a press just made (a key on a focused card makes one).
   */
  const press = (id: number, click = false) => {
    const r = run.current;
    if (phaseRef.current !== 'playing' || !r || r.done) return;
    const now = performance.now();
    if (click && now - lastPress.current < SAME_PRESS_MS) return;
    lastPress.current = now;
    sound.unlock();
    const card = r.s.cards[id];
    if (card) setCursor(card.slot);
    const ev = turn(r.s, id);
    if (ev.length) handle(ev, r);
    // a friend already found has nothing more to show: it chuckles and gives a small hop (`translate`: its place on the board is its `transform`)
    else if (card?.matched) {
      sound.chuckle();
      if (!still) wrap.current?.querySelector(`[data-card="${id}"]`)?.animate?.([{ translate: '0 0' }, { translate: '0 -7%' }, { translate: '0 0' }], 260);
    }
    // a run that ends on a press ends outside the loop's steps: the loop will not report it
    if (r.s.status !== 'playing') finish(r);
  };

  /** An arrow, or a gamepad's push: the first only shows the cursor where it is; from then on each moves it. */
  const moveBy = (move: readonly [number, number]) => {
    const r = run.current;
    if (!r) return;
    setKeys(true);
    setCursor((slot) => {
      const here = Math.min(slot, r.s.cards.length - 1);
      return keysRef.current ? stepFrom(here, move[0], move[1], r.s.spec.pairs, gridRef.current) : here;
    });
  };

  // the key listener, the cards and the effects below live longer than a render and call the latest of these
  const api = useRef({ newRun, pause, resume, press, moveBy });
  api.current = { newRun, pause, resume, press, moveBy };

  /** A card pressed by a pointer (or clicked by a screen reader): the cursor's frame goes away, the card turns. */
  const onCardPress = useCallback((id: number, click: boolean) => {
    if (!click) setKeys(false);
    api.current.press(id, click);
  }, []);

  // a new run per attempt (and per level or difficulty); the first shows behind the start panel
  useEffect(() => { api.current.newRun(attempt); }, [attempt, mode, levelId, difficulty, seed]);
  useEffect(() => () => window.clearTimeout(tradeTimer.current), []);

  /* ---------- the chapter's place: canvas, palette, size ---------- */

  useBoard(wrap, canvas, (cv, el) => {
    let r: SceneryRenderer;
    try { r = new SceneryRenderer(cv, readSceneryPalette(el), sceneOf(place)); } catch { return null; }
    // on a tablet or a laptop what stands on the land stands beside the cards, whole, or not at all; on a phone held upright it looks out from under them
    r.takenAt = (w, _h, bleed) => {
      if (w < 600) return undefined;
      const { x0, y0, cols, rows, cardW, cardH, gap } = gridRef.current;
      const [x, y] = [x0 + bleed.left, y0 + bleed.top];
      const [toX, toY] = [x + cols * (cardW + gap) - gap, y + rows * (cardH + gap)];
      return (left, top, right, bottom) => right > x - 4 && left < toX + 4 && bottom > y && top < toY;
    };
    renderer.current = r;
    return { resize: (w, h, dpr, bleed) => r.resize(w, h, dpr, bleed), retheme: () => r.setPalette(readSceneryPalette(el)), dispose: () => { renderer.current = null; } };
  });

  // (a scene handed over anew is painted anew: another board leaves other ground free)
  useEffect(() => { renderer.current?.setScene({ ...sceneOf(place) }); }, [place, grid]);

  /* ---------- the loop: time in fixed steps (the cards themselves are moved by the browser) ---------- */

  useGameLoop({
    clock: () => run.current,
    running: () => phaseRef.current === 'playing' && run.current?.s.status === 'playing',
    covered: () => phaseRef.current === 'intro' || phaseRef.current === 'paused' || phaseRef.current === 'over',
    stepMs: () => STEP_MS,
    step: () => {
      const r = run.current!;
      if (auto.current) {
        const id = botTurn(r.s);
        if (id !== null) { const ev = turn(r.s, id); if (ev.length) handle(ev, r); }
      }
      const ev = tick(r.s);
      if (ev.length) handle(ev, r);
      tellRecord(r, mode, bestScore, t, { shout, say, cheer: () => setCheers((n) => n + 1), falls: () => { sound.record(); } });
    },
    ended: () => finish(run.current!),
    outcome: () => outcomeOf(run.current!.s, bestScore),
    after: (now, steps) => {
      // the clock's seconds: looked at a few times a second, set only when the number changes
      if (!steps || now - lastHud.current < 60) return;
      lastHud.current = now;
      const next = readHud(run.current!.s);
      setHud((h) => (sameHud(h, next) ? h : next));
    },
    draw: () => { renderer.current?.draw(); },
  });

  // 3, 2, 1, go
  useCountdown({
    active: phase === 'countdown', count, setCount, sound, go: t.go,
    onGo: (word) => say(word, true),
    onDone: () => {
      const r = run.current;
      if (r) { r.last = 0; if (r.s.stage === 'peek') say(t.announce.peek, true); }
      setPhase('playing');
      if (boostCall.current) { shout(boostCall.current, 'super'); say(boostCall.current, true); boostCall.current = ''; }
    },
  });

  // keys: the arrows and WASD move the cursor; Enter or Space turn the card under it; Escape or P pause and resume
  useEffect(() => {
    const cardOf = (e: KeyboardEvent): number | null => {
      const el = e.target instanceof HTMLElement ? e.target.closest<HTMLElement>('[data-card]') : null;
      return el ? Number(el.dataset.card) : null;
    };
    const onDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e)) return;
      const ph = phaseRef.current;
      const r = run.current;
      const move = MOVES[e.key];
      if (move && ph === 'playing' && r) {
        e.preventDefault();
        api.current.moveBy(move);
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') && ph === 'playing' && r) {
        const focused = cardOf(e);
        // (on any other focused button the key keeps its own meaning: it presses that button)
        if (focused === null && e.target instanceof HTMLElement && e.target.closest('button, a, [role="button"]')) return;
        e.preventDefault();
        if (e.repeat) return; // a held key is one press
        setKeys(true);
        const id = focused ?? cardAt(r.s, Math.min(cursorRef.current, r.s.cards.length - 1))?.id;
        if (id !== undefined) api.current.press(id);
        return;
      }
      if (e.repeat || (e.key !== 'Escape' && e.key !== 'p' && e.key !== 'P')) return;
      if (ph === 'playing' || ph === 'countdown') { e.preventDefault(); api.current.pause(); }
      else if (ph === 'paused') { e.preventDefault(); api.current.resume(); }
    };
    // Space presses a focused button when the key comes up: on a card that press was made on the way down
    const onUp = (e: KeyboardEvent) => { if ((e.key === ' ' || e.key === 'Spacebar') && phaseRef.current === 'playing' && cardOf(e) !== null) e.preventDefault(); };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); };
  }, []);
  // a gamepad: the stick or the cross moves the cursor as the arrows do, A turns the card under it
  usePad({
    phase: () => phaseRef.current, pause, resume,
    press: (b, ph) => {
      const r = run.current;
      if (ph !== 'playing' || !r) return;
      if (b === 'a') {
        setKeys(true);
        const id = cardAt(r.s, Math.min(cursorRef.current, r.s.cards.length - 1))?.id;
        if (id !== undefined) press(id);
        return;
      }
      const move = PAD_MOVE[b];
      if (move) moveBy(move);
    },
  });
  // while the keys are in use the focus follows the cursor, so a screen reader says the card it is on
  useEffect(() => {
    if (!keys || phase !== 'playing') return;
    wrap.current?.querySelector<HTMLElement>(`[data-slot="${cursor}"]`)?.focus({ preventScroll: true });
  }, [keys, cursor, phase, table.key]);

  // leaving the window or the tab pauses
  usePauseOnLeave(() => pause());

  const exit = () => { setPhase((p) => (p === 'playing' || p === 'countdown' ? 'paused' : p)); onExit(); };
  const next = () => (onNext ? onNext() : onExit());
  const canPause = phase === 'playing' || phase === 'countdown';
  const live = phase === 'playing' || phase === 'over';
  const found = table.cards.filter((c) => c.matched).length / 2;
  const boardLabel = t.boardLabel({ cards: table.cards.length, rows: grid.rows, cols: grid.cols, found, pairs: table.spec.pairs, mistakes: hud.mistakes, paused: phase === 'paused' });

  return (
    <GameStage gameId="perechile" bleed className={className} wrapRef={wrap} canvasRef={canvas} boardLabel={boardLabel} said={said}
      hud={(
        <Hud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={still} canPause={canPause}
          onPause={pause} onExit={exit} onToggleSound={toggleSound} pauseRef={pauseKey} buddy={{ cheers, won, who: 'mimi' }}
          callout={callout && phase === 'playing' ? <Callout {...callout} /> : null} />
      )}
      >
      <Board key={table.key} t={t} place={place} party={table.party} spec={table.spec} cards={table.cards} grid={grid} covered={!live} idle={phase !== 'playing'} still={still}
        trade={trade} cursor={keys && phase === 'playing' ? Math.min(cursor, table.cards.length - 1) : null} tabSlot={Math.min(cursor, Math.max(0, table.cards.length - 1))}
        onPress={onCardPress} />
      {phase === 'countdown' && <Countdown n={count} t={t} still={still} />}
      {phase === 'intro' && (
        <Intro t={t} locale={locale} level={level} difficulty={level ? undefined : difficulty} best={bestScore} coarse={coarse}
          title={title} boosts={offers} onStart={startFromIntro} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={resume} onRestart={restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <Result t={t} outcome={outcome} level={level} title={title} best={bestScore} still={still} goal={hud.goal} mistakes={hud.mistakes}
          hasNext={!!onNext} onNext={next} onRetry={restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
