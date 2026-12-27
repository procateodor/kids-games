import { Suspense, lazy, useContext, useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { ArrowLeftRight, CircleSlash, Leaf, Package, Wheat } from 'lucide-react';
import { StarIcon, TargetIcon, cn } from '@poiana/ui';
import { Fingers, wobbled } from '../../kit/fingers';
import { useHalf } from '../../kit/duel';
import { GameStage } from '../../kit/GameStage';
import type { HudChip } from '../../kit/Hud';
import { ARROWS, SPACE, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, cardRules, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, onButton, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { LOOK } from '../../kit/powerLook';
import { POWER } from '../../kit/powers';
import { Sign } from '../../kit/signs';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOOST, BOOSTS, HARVEST, MAX_MULT, STEP_MS, applyBoosts, cancel, createGame, goalCount, isHelper, moveCursor, neighbour, press, swipe, tapCell, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { BEES, COL, CRATE, HIVE, JAR, ROW, type GameEvent, type GameState, type Goal } from '../engine/types';
import { laterComes } from '../come';
import { botMove } from '../engine/bot';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from '../render/palette';
import { MatchRenderer } from '../render/renderer';
import { FirstStart } from '../../kit/help';
import { STRINGS, type MatchStrings } from '../strings';
import { MatchSound } from './sound';
import { swipeWay, tooShort } from './swipe';

/** (comes with the helpers' drawings: come.ts) */
const HelperCards = lazy(() => laterComes.then((m) => ({ default: m.HelperCards })));
const GoalTokens = lazy(() => laterComes.then((m) => ({ default: m.GoalTokens })));
const Swatch = lazy(() => laterComes.then((m) => ({ default: m.Swatch })));
const HelperLesson = lazy(() => laterComes.then((m) => ({ default: m.HelperLesson })));

export type MatchGameProps = GameProps;

/** The keys that move the cursor and pick a piece up, as the start panel shows them. */
const KEY_CAPS = [ARROWS, [SPACE]] as const;
const DIRS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};
const PAD_DIRS: Record<string, readonly [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** A ladder, leaning. */
const LadderIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M5 21 11 3M13 21 19 3M7 15.5h8M8.8 10h8M10.4 5.5h8" /></svg>
);
const LADDER_UI = { icon: <LadderIcon />, look: LOOK.orange };
const FEAST_UI = { icon: <Wheat aria-hidden />, look: LOOK.gold };

/** A goal's small sign on the start panel. */
const goalIcon = (g: Goal) => (g.type === 'score' ? <StarIcon /> : g.type === 'leaves' ? <Sign icon={Leaf} of="news" /> : g.type === 'crates' ? <Sign icon={Package} of="news" /> : <TargetIcon />);

/** The bar's readings: the usual ones and the moves left. */
interface MatchHud extends StandardHudState { moves: number }
const EMPTY_HUD: MatchHud = { ...EMPTY_STANDARD_HUD, moves: 0 };

function readHud(s: GameState, t: MatchStrings): MatchHud {
  const g = goalProgress(s);
  return {
    score: s.score,
    goal: g ? { ...g, label: t.goalLabel(s.cfg.goals) } : null,
    timeLeft: null,
    combo: s.cascade > 1 ? Math.min(MAX_MULT, s.cascade) : 0,
    lives: null,
    spare: s.spare,
    powers: [
      ...(s.ladder > 0 ? [{ id: 'ladder', left: 1 }] : []),
      ...(s.feast > 0 ? [{ id: 'feast', left: s.feast / HARVEST.moves }] : []),
      ...(s.doubleMoves > 0 ? [{ id: 'double', left: s.doubleMoves / BOOST.doubleMoves }] : []),
    ],
    ...(s.cfg.mode === 'endless' ? { detail: t.stage(s.stage + 1) } : {}),
    moves: s.moves,
  };
}

/** Where the cursor is and what lies under it, for a screen reader. */
const cursorWords = (s: GameState, t: MatchStrings): string =>
  t.cursorAt(Math.floor(s.cursor / s.w) + 1, (s.cursor % s.w) + 1, t.piece(s.kind[s.cursor]!, s.special[s.cursor]!), s.sel === s.cursor, isHelper(s, s.cursor));

/**
 * The Orchard („Livada”, D-188): the kit's session (kit/session.ts) run on this game's engine, picture, words and
 * sounds. A piece is swapped with a neighbour by a short drag towards it, by a tap on it and then on the neighbour, by
 * the keyboard's cursor (arrows, Space to pick up, an arrow to swap) or by a gamepad's (stick, A, a direction).
 */
export function MatchGame(props: MatchGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new MatchSound(lvl));
  const looks = useLook('livada', LOOKS);
  const session = useRef<Session<GameState, MatchHud> | null>(null);

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new MatchRenderer(cv, pal), readPalette, (r) => {
    r.setLook(look);
    const s = session.current?.state();
    if (s) r.reset(s);
  });
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  /** This half of the screen, where two play at once (kit/duel.ts); null in every other run. */
  const half = useHalf();
  const game = useGameSession<GameState, GameEvent, MatchHud>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : configForEndless(difficulty, seed)),
    stepMs: STEP_MS,
    tick: (s) => {
      const events = tick(s);
      if (half) {
        // (the time is the turn: the basket of moves never empties, and none is given back)
        s.moves = s.movesCap + 2;
        half.tell((n) => n.push(s.pickedAll, s.phase === 'clear' ? s.phaseStep / s.phaseLen : 0));
      }
      return events;
    },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: (a, b) => a.moves === b.moves && sameStandardHud(a, b),
    settleHud: (h) => ({ ...settledStandardHud(h), moves: h.moves }),
    describe: (s, paused) => t.boardLabel({
      cols: s.w, rows: s.h, moves: half ? null : s.moves, score: s.score, paused,
      goals: s.cfg.goals.map((g) => { const c = goalCount(s, g); return t.goalState(g, c.value, c.max); }),
      cursor: s.cursorOn ? cursorWords(s, t) : null,
    }),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: (s) => renderer.current?.reset(s),
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, s, now);
      const goes = events.filter((e) => e.type === 'blast');
      for (const e of events) {
        switch (e.type) {
          case 'swap': sound.swap(); break;
          case 'nope': sound.nope(); break;
          case 'clear':
            sound.pick(e.cascade, e.count);
            if (e.cascade >= 2) { io.say(t.cascade(Math.min(MAX_MULT, e.cascade))); io.cheer(); }
            break;
          case 'made': sound.made(); io.shout(t.made(e.special), 'info'); io.say(t.madeSaid(e.special)); break;
          case 'pair': { sound.pair(); const words = t.pair(e.one, e.two); io.shout(words, 'super'); io.say(words); io.cheer(); break; }
          case 'blast':
            // (it is told as the clearing starts, and heard when it goes; many of them, one after another, are one wave)
            if (goes.length > 3 && e !== goes[0]) { if (e === goes[1]) sound.wave(e.at / 60, (goes[goes.length - 1]!.at - e.at) / 60); break; }
            if (e.fx === ROW || e.fx === COL) sound.line(e.at / 60, e.fx === COL, e.size > 0);
            else if (e.fx === JAR) sound.burst(e.at / 60, e.size);
            else if (e.fx === BEES) sound.bees(e.at / 60, e.size);
            else sound.hive(e.at / 60, e.n > 20);
            break;
          case 'leaf': sound.leaf(); break;
          case 'crate': sound.crate(); break;
          case 'gold': sound.gold(); break;
          case 'ladder': sound.ladder(); io.shout(t.ladder, 'gold'); io.say(t.ladderSaid, true); io.cheer(); break;
          case 'climb': sound.climb(); break;
          case 'feast': sound.feast(); io.shout(t.feast, 'super'); io.say(t.feastSaid, true); io.cheer(); break;
          case 'land': sound.land(); break;
          case 'goal': {
            sound.goal();
            const words = t.goalDone(s.cfg.goals[e.index]!);
            io.shout(words, 'super'); io.say(words, true); io.cheer();
            break;
          }
          case 'moves': { sound.moveBack(); io.shout(t.movesBack(e.n), 'info'); break; }
          case 'low':
            io.say(t.movesLeft(e.left), true);
            if (e.left <= 3) { sound.low(e.left); io.shout(t.movesLeft(e.left), 'danger'); }
            break;
          case 'hint': sound.hint(); if (e.helper) { io.shout(t.helpers.tap, 'info'); io.say(t.helpers.go); } break;
          case 'shuffle': sound.shuffle(); io.shout(t.shuffle, 'info'); io.say(t.shuffleSaid, true); break;
          case 'stage': {
            const kind = e.what === 'kind' && t.newKind(s.kinds - 1);
            sound.stage(); io.shout(kind || t.newLeaves, 'info'); io.say(kind || t.newLeavesSaid, true);
            break;
          }
          case 'chance': sound.more(); io.shout(t.shop.chanceUsed, 'super'); io.say(t.shop.chanceUsed, true); break;
          case 'bonus': sound.bonus(e.left); break;
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
        }
      }
    },
    onRecord: (now) => renderer.current?.record(now),
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now, half?.ghost()),
    onKeyDown: (e, s) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const dir = DIRS[k];
      if (dir) {
        moveCursor(s, dir[0], dir[1]);
        session.current?.say(cursorWords(s, t), true);
        return true;
      }
      if (k === ' ' || k === 'Enter') {
        if (onButton(e)) return false;
        if (!e.repeat) { press(s); if (s.sel >= 0) sound.take(); session.current?.say(cursorWords(s, t), true); }
        return true;
      }
      if (k === 'Backspace') { cancel(s); return true; }
      return false;
    },
    onPad: (button, s) => {
      const dir = PAD_DIRS[button];
      if (dir) moveCursor(s, dir[0], dir[1]);
      else if (button === 'a') { press(s); if (s.sel >= 0) sound.take(); }
      else if (button === 'b') cancel(s);
    },
    spaceActs: true,
  });
  session.current = game;

  // A finger or the mouse on the crate: a press picks the piece up (a ring shows it); a short swipe
  // (swipe.ts) swaps it with the neighbour on that side; a tap on a neighbour of the piece picked up swaps the two; a second tap
  // on the same piece puts it down, and sets a helper off.
  const fingers = useRef(new Fingers());
  /** The other hand's finger, down while the first rests. */
  const beside = useRef<{ id: number; x: number; y: number; at: number } | null>(null);
  const drag = useRef<{ id: number; cell: number; x: number; y: number; done: boolean; fresh: boolean } | null>(null);
  // (a pause lets go: a finger kept down under the menu swaps nothing when it moves after it)
  useEffect(() => { if (game.phase === 'paused') { drag.current = beside.current = null; fingers.current.clear(); } }, [game.phase]);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.live()) return;
    sound.unlock();
    const p = boardPoint(e);
    const cell = r.cellAt(p.x, p.y);
    if (cell < 0) { if (!fingers.current.busy) cancel(s); return; }
    capture(e);
    if (!fingers.current.press(e)) { beside.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp }; return; }
    const before = s.sel;
    if (before !== cell) tapCell(s, cell);
    if (s.sel === cell && before !== cell) sound.take();
    // (the tap swapped it with the piece picked up before: the same finger drags nothing more)
    drag.current = { id: e.pointerId, cell, x: p.x, y: p.y, done: before >= 0 && s.want.a === before, fresh: before !== cell };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const f = fingers.current.move(e);
    const s = game.state();
    const r = renderer.current;
    if (!f || !s || !r || !game.live()) return;
    const p = boardPoint(e);
    if (drag.current?.id !== e.pointerId) {
      // this finger has just taken the game from one that only rested: its drag began where it came down
      beside.current = null;
      const x = p.x - (e.clientX - f.x);
      const y = p.y - (e.clientY - f.y);
      drag.current = { id: e.pointerId, cell: r.cellAt(x, y), x, y, done: false, fresh: true };
    }
    const d = drag.current;
    if (d.done) return;
    if (swiped(s, d, p.x - d.x, p.y - d.y, false)) fingers.current.lift(e); // its swap is made: the other hand may go on before this finger is up
  };
  /** The piece goes the way of the swipe, once that is known. */
  const swiped = (s: GameState, d: { cell: number; done: boolean }, dx: number, dy: number, lifted: boolean): boolean => {
    const way = swipeWay(dx, dy, lifted, (x, y) => neighbour(s, d.cell, x, y) >= 0);
    if (!way) return false;
    const beside = neighbour(s, d.cell, ...way);
    if (tooShort(Math.hypot(dx, dy), [d.cell, beside].some((i) => i >= 0 && s.kind[i]! >= HIVE && s.kind[i] !== CRATE), renderer.current?.unit ?? 0)) return false;
    d.done = true;
    cancel(s);
    const asked = swipe(s, d.cell, ...way);
    // asked for while the rest still falls: it waits its turn, ringed, and is heard at once
    if (asked && s.phase !== 'idle') sound.take();
    // no neighbour there, or a piece that is on its way out: heard, and that is all
    else if (!asked) sound.knock();
    return true;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    // (two hands tap in turn, one down before the other is up: both taps count)
    fingers.current.lift(e);
    const other = beside.current?.id === e.pointerId ? beside.current : null;
    if (other) beside.current = null;
    if (other && wobbled(other, e) && !drag.current?.done && s && game.live()) {
      const p = boardPoint(e);
      const cell = renderer.current?.cellAt(p.x, p.y) ?? -1;
      if (cell >= 0) tapCell(s, cell);
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!s || d.done || !game.live()) return;
    const p = boardPoint(e);
    // (a flick is over before it is known which way it goes: what it was when it left the glass counts)
    if (!swiped(s, d, p.x - d.x, p.y - d.y, true) && !d.fresh) {
      tapCell(s, d.cell);
      // (a helper told to go while the rest still falls: heard at once)
      if (s.want.a === d.cell && s.phase !== 'idle') sound.take();
    }
  };
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => { fingers.current.lift(e); if (beside.current?.id === e.pointerId) beside.current = null; if (drag.current?.id === e.pointerId) drag.current = null; };

  const powers = useMemo(() => ({ double: { ...POWER.double, name: t.double }, ladder: { ...LADDER_UI, name: t.ladderName }, feast: { ...FEAST_UI, name: t.feastName } }), [t]);
  const { phase, hud, outcome } = game;
  const movesChip: HudChip = {
    id: 'moves', icon: <Sign icon={ArrowLeftRight} of="moves" />, value: hud.moves, digits: 2, ariaLabel: t.moves(hud.moves),
    tone: phase === 'playing' && hud.moves <= 3 ? 'alert' : 'plain',
  };
  // what each star asks: on the start panel, and on the result's card for the first one missed
  // (a child's first, short start card shows the first line alone: all the goals in pictures then, the words behind it for a reader)
  const first = useContext(FirstStart);
  const starRules = level ? [t.starFinish, t.starScore(level.par.score), t.starMoves(level.par.moves)] : undefined;
  return (
    <GameStage gameId="livada" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'mimi' }}
          combo={t.cascade} powers={powers} spare={{ name: t.boost.chance.name }} moreChips={half ? [] : [movesChip]}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="mimi"
          goals={level ? [
            ...(first && level.goals.length > 1 ? [{ icon: <Suspense fallback={null}><GoalTokens level={level} /></Suspense>, text: null }] : []),
            ...level.goals.map((g) => ({ icon: goalIcon(g), text: t.goal(g) })),
            { icon: <Sign icon={ArrowLeftRight} of="moves" />, text: t.movesLine(level.moves) },
          ] : undefined}
          stars={starRules}
          about={`${t.difficulty[difficulty].about} ${t.basketLine}`} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }} boosts={game.offers}
          extra={(<>
            {level?.lesson || level?.together
              ? <Suspense fallback={<div data-lesson="" className="h-30" />}><HelperLesson locale={locale} helper={level.lesson ?? 0} /></Suspense>
              : level?.specials !== 0 && <Suspense fallback={<div className="h-32" />}><HelperCards locale={locale} known={level?.specials} go={level && t.helpers.go} /></Suspense>}
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <Suspense fallback={null}><Swatch id={id as LookId} /></Suspense>} locked={t.looks.locked} onPick={looks.pick} />
          </>)}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit}
        how={level?.specials !== 0 && <Suspense fallback={null}><HelperCards locale={locale} known={level?.specials} /></Suspense>} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={cardRules(t, starRules, game.state()?.refilled)} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="mimi"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost.title, hint: level && level.specials < 2 ? t.lost.hint : `${t.lost.hint} ${t.lost.four}`, tell: 'match.moves', icon: <CircleSlash aria-hidden /> }}
          extra={{ label: t.stats.combo, value: `×${Math.max(1, Math.min(MAX_MULT, outcome.maxCombo ?? 1))}`, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
