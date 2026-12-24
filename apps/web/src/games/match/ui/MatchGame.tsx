import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { ArrowLeftRight, CircleSlash, Leaf, Package } from 'lucide-react';
import { StarIcon, TargetIcon, cn } from '@poiana/ui';
import { Fingers } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import type { HudChip } from '../../kit/Hud';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, onButton, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOOST, BOOSTS, MAX_MULT, STEP_MS, applyBoosts, cancel, createGame, goalCount, moveCursor, press, swipe, tapCell, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { BURST, BIG, COL, ROW, type GameEvent, type GameState, type Goal } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from '../render/palette';
import { MatchRenderer } from '../render/renderer';
import { STRINGS, type MatchStrings } from '../strings';
import { MatchSound } from './sound';

export type MatchGameProps = GameProps;

/** The keys that move the cursor and pick a piece up, as the start panel shows them. */
const KEY_CAPS = [{ up: '↑', left: '←', down: '↓', right: '→' }, ['Space']] as const;
const DIRS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};
const PAD_DIRS: Record<string, readonly [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

const DOUBLE_UI = { icon: 'x2', look: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' } } as const;

/** A goal's small sign on the start panel. */
const goalIcon = (g: Goal) => (g.type === 'score' ? <StarIcon /> : g.type === 'leaves' ? <Leaf aria-hidden /> : g.type === 'crates' ? <Package aria-hidden /> : <TargetIcon />);

/** A crate's small picture on its key in the start panel: its frame and four wells. */
const SWATCH: Record<LookId, readonly [frame: string, well: string, alt: string, lip: string]> = {
  crate: ['#E08A1E', '#FBE7C8', '#FBE7C8', '#A86210'],
  cloth: ['#FF5A5A', '#FFD6D6', '#FFFFFF', '#C93434'],
  tray: ['#1CB0F6', '#D3EEFD', '#D3EEFD', '#1482B8'],
  gold: ['#FFC800', '#FFF0B8', '#FFF0B8', '#CD7900'],
};
function Swatch({ id }: { id: LookId }) {
  const [frame, well, alt, lip] = SWATCH[id];
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      <rect x="3" y="8" width="30" height="28" rx="6.5" fill={lip} />
      <rect x="3" y="6" width="30" height="28" rx="6.5" fill={frame} />
      <rect x="6" y="9" width="11.5" height="10.5" rx="2.6" fill={well} />
      <rect x="18.5" y="9" width="11.5" height="10.5" rx="2.6" fill={alt} />
      <rect x="6" y="20.5" width="11.5" height="10.5" rx="2.6" fill={alt} />
      <rect x="18.5" y="20.5" width="11.5" height="10.5" rx="2.6" fill={well} />
      {/* a fruit of the harvest in each: an apple, a drop of dew, a gem and a berry */}
      <path d="M11.7 12.4q.2-1.7 1.7-2" fill="none" stroke="#7C4A1C" strokeWidth="1" strokeLinecap="round" />
      <path d="M11.7 12.7c4-2 5 5.3.9 5.9-.6.1-1.2.1-1.8 0-4.1-.6-3.1-7.9.9-5.9z" fill="#7BC600" />
      <path d="M24.2 10.2c1.6 2.5 3.2 3.8 3.2 5.5a3.2 3.2 0 0 1-6.4 0c0-1.7 1.6-3 3.2-5.5z" fill="#1CB0F6" />
      <path d="M9 22.8h5.4l2 2.5-4.7 4.7L7 25.3z" fill="#CE82FF" />
      <path d="M9 22.8h5.4l-2.7 7.2z" fill="#B45EF0" opacity="0.5" />
      <path d="M24.2 30c-3-1.8-4.2-4.2-3.6-5.9.8-1.8 2.5-1.5 3.6-.9 1.1-.6 2.8-.9 3.6.9.6 1.7-.6 4.1-3.6 5.9z" fill="#FF4B4B" />
      <path d="M21.8 23.2l1.5-.5.9-1.1.9 1.1 1.5.5-2.4 1.1z" fill="#58A700" />
    </svg>
  );
}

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
    powers: s.doubleMoves > 0 ? [{ id: 'double', left: s.doubleMoves / BOOST.doubleMoves }] : [],
    ...(s.cfg.mode === 'endless' ? { detail: t.stage(s.stage + 1) } : {}),
    moves: s.moves,
  };
}

/** Where the cursor is and what lies under it, for a screen reader. */
const cursorWords = (s: GameState, t: MatchStrings): string =>
  t.cursorAt(Math.floor(s.cursor / s.w) + 1, (s.cursor % s.w) + 1, t.piece(s.kind[s.cursor]!, s.special[s.cursor]!), s.sel === s.cursor);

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
  // this run has passed the record
  const beaten = useRef(false);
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

  const game = useGameSession<GameState, GameEvent, MatchHud>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : configForEndless(difficulty, seed)),
    stepMs: STEP_MS,
    tick,
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: (a, b) => a.moves === b.moves && sameStandardHud(a, b),
    settleHud: (h) => ({ ...settledStandardHud(h), moves: h.moves }),
    describe: (s, paused) => t.boardLabel({
      cols: s.w, rows: s.h, moves: s.moves, score: s.score, paused,
      goals: s.cfg.goals.map((g) => { const c = goalCount(s, g); return t.goalState(g, c.value, c.max); }),
      cursor: s.cursorOn ? cursorWords(s, t) : null,
    }),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: (s) => { beaten.current = false; renderer.current?.reset(s); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, s, now);
      for (const e of events) {
        switch (e.type) {
          case 'swap': sound.swap(); break;
          case 'nope': sound.nope(); break;
          case 'clear':
            sound.pick(e.cascade);
            if (e.cascade >= 2) { io.say(t.cascade(Math.min(MAX_MULT, e.cascade))); io.cheer(); }
            break;
          case 'made': { sound.made(); const words = t.made(e.special); io.shout(words, 'info'); io.say(words); break; }
          case 'blast':
            if (e.fx === ROW || e.fx === COL) sound.line(); else if (e.fx === BURST || e.fx === BIG) sound.burst(); else sound.rainbow();
            break;
          case 'leaf': sound.leaf(); break;
          case 'crate': sound.crate(); break;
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
            if (e.left <= 3) { sound.low(); io.shout(t.movesLeft(e.left), 'danger'); }
            break;
          case 'hint': sound.hint(); break;
          case 'shuffle': sound.shuffle(); io.shout(t.shuffle, 'info'); io.say(t.shuffle, true); break;
          case 'stage': {
            const words = e.what === 'kind' ? t.newKind(s.kinds - 1) : t.newLeaves;
            sound.made(); io.shout(words, 'info'); io.say(words, true);
            break;
          }
          case 'chance': sound.more(); io.shout(t.shop.chanceUsed, 'super'); io.say(t.shop.chanceUsed, true); break;
          case 'bonus': sound.bonus(e.left); break;
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
        }
      }
      // endless: the record is told as it falls, not only on the result once the run is over
      if (mode === 'endless' && bestScore > 0 && s.score > bestScore && s.status === 'playing' && !beaten.current) {
        beaten.current = true;
        renderer.current?.record(now); sound.record(); io.shout(t.newBest, 'gold'); io.say(t.newBest, true); io.cheer();
      }
    },
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now),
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

  // A finger or the mouse on the crate: a press picks the piece up (a ring shows it); a short drag, a third of a cell,
  // swaps it with the neighbour on that side; a tap on a neighbour of the piece picked up swaps the two; a second tap
  // on the same piece puts it down.
  const fingers = useRef(new Fingers());
  const drag = useRef<{ id: number; cell: number; x: number; y: number; done: boolean; fresh: boolean } | null>(null);
  // (a pause lets go: a finger kept down under the menu swaps nothing when it moves after it)
  useEffect(() => { if (game.phase === 'paused') { drag.current = null; fingers.current.clear(); } }, [game.phase]);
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
    if (!fingers.current.press(e)) return;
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
      const x = p.x - (e.clientX - f.x);
      const y = p.y - (e.clientY - f.y);
      drag.current = { id: e.pointerId, cell: r.cellAt(x, y), x, y, done: false, fresh: true };
    }
    const d = drag.current;
    if (d.done) return;
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < r.unit / 3) return;
    d.done = true;
    fingers.current.lift(e); // its swap is made: the other hand may go on before this finger is up
    cancel(s);
    const asked = Math.abs(dx) > Math.abs(dy) ? swipe(s, d.cell, dx > 0 ? 1 : -1, 0) : swipe(s, d.cell, 0, dy > 0 ? 1 : -1);
    // asked for while the rest still falls: it waits its turn, ringed, and is heard at once
    if (asked && s.phase !== 'idle') sound.take();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    // (two hands tap in turn, one down before the other is up: both taps count)
    const other = fingers.current.tapped(e);
    fingers.current.lift(e);
    if (other && s && game.live()) {
      const p = boardPoint(e);
      const cell = renderer.current?.cellAt(p.x, p.y) ?? -1;
      if (cell >= 0) tapCell(s, cell);
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (s && !d.done && !d.fresh && game.live()) tapCell(s, d.cell);
  };
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => { fingers.current.lift(e); if (drag.current?.id === e.pointerId) drag.current = null; };

  const powers = useMemo(() => ({ double: { ...DOUBLE_UI, name: t.double } }), [t]);
  const { phase, hud, outcome } = game;
  const movesChip: HudChip = {
    id: 'moves', icon: <ArrowLeftRight aria-hidden />, value: hud.moves, digits: 2, ariaLabel: t.moves(hud.moves),
    tone: phase === 'playing' && hud.moves <= 3 ? 'alert' : 'plain',
  };
  return (
    <GameStage gameId="livada" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore && Math.max(bestScore, hud.score)} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'mimi' }}
          combo={t.cascade} powers={powers} spare={{ name: t.boost.chance.name }} moreChips={[movesChip]}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="mimi"
          goals={level ? [
            ...level.goals.map((g) => ({ icon: goalIcon(g), text: t.goal(g) })),
            { icon: <ArrowLeftRight aria-hidden />, text: t.movesLine(level.moves) },
          ] : undefined}
          stars={level ? [t.starFinish, t.starScore(level.par.score), t.starMoves(level.par.moves)] : undefined}
          about={`${t.difficulty[difficulty].about} ${t.basketLine}`} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }} boosts={game.offers}
          extra={(
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <Swatch id={id as LookId} />} locked={t.looks.locked} onPick={looks.pick} />
          )}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="mimi"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost.title, hint: t.lost.hint, icon: <CircleSlash aria-hidden /> }}
          extra={{ label: t.stats.combo, value: `×${Math.max(1, Math.min(MAX_MULT, outcome.maxCombo ?? 1))}`, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
