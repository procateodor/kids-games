import { useEffect, useRef, useState } from 'react';
import { Hourglass, Sparkles } from 'lucide-react';
import { TargetIcon, cn, type CharacterId } from '@poiana/ui';
import { GameStage } from '../../kit/GameStage';
import type { PadButton } from '../../kit/gamepad';
import { ARROWS, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { onButton, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { Sign } from '../../kit/signs';
import type { GameProps } from '../../kit/types';
import { ReadIntro, starLine, useVoice } from '../../kit/voice';
import { botMove } from '../engine/bot';
import { configFromLevel } from '../engine/config';
import { STEP_MS, createGame, dropAt, dropOn, left, letGo, nope, take, tick, turn } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { PICTURES } from '../engine/pictures';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { flagsOf } from '../places';
import { SWATCH } from '../Swatch';
import { readPalette } from '../render/palette';
import { PiecesRenderer } from '../render/renderer';
import { STRINGS, type PiecesStrings } from '../strings';
import { Board, type BoardActions } from './Board';
import { PiecesSound } from './sound';

export type PiecesGameProps = GameProps;

/** The keys that move the ring, take and put, and turn, as the start panel shows them. */
const KEY_CAPS = [ARROWS, ['Enter'], ['R']] as const;

/** The friend who asks in each unit (all seven take a turn; Nori, whose game it is, opens and closes the path). */
export const HOSTS: readonly CharacterId[] = ['nori', 'tup', 'ilinca', 'martinel', 'oac', 'mimi', 'sori', 'nori'];
/** The two who come to see a chapter's last picture: the friends of the chapters before and after. */
const GUESTS = (unit: number): readonly CharacterId[] => [HOSTS[(unit + 4) % 7]!, HOSTS[unit % 7]!];

/** The bar's readings, and the count of what has changed on the board: it is drawn again when that grows. */
type PiecesHud = StandardHudState & { rev: number };
const EMPTY_HUD: PiecesHud = { ...EMPTY_STANDARD_HUD, rev: -1 };

function readHud(s: GameState, t: PiecesStrings): PiecesHud {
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

const AXIS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const PAD_AXIS: Partial<Record<PadButton, readonly [number, number]>> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** The keys on the board that can be pressed now: the pieces of the tray, then the outlines still empty. */
const navKeys = (root: HTMLElement | null): HTMLButtonElement[] => (root ? [...root.querySelectorAll<HTMLButtonElement>('button[data-nav]:not(:disabled)')] : []);

/**
 * Moves the focus among the board's keys with an arrow or a gamepad's direction: to the nearest key that way, and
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

/** The piece a key press is about: the one in focus, else the one taken. */
function pieceAt(s: GameState): number {
  const at = (document.activeElement as HTMLElement | null)?.dataset?.piece;
  return at !== undefined ? Number(at) : s.held;
}

/** How long after its release a piece is home (seconds; ui/Board.tsx draws it): in its outline, between its touch and its deepest press (51 and 93 ms from the finger, 72 and 132 after a tap: the easing is over the whole way), or back in the tray. */
const SEATS_S = { drag: 0.07, tap: 0.1 }, BACK_S = { drag: 0.3, tap: 0.5 };

/**
 * Bits and Pieces („Bucățele”, D-203): the kit's session (kit/session.ts) run on this game's engine, words and
 * sounds. The board is the page's own elements (ui/Board.tsx) over a table painted once on the canvas
 * (render/renderer.ts). A game of levels only, and a gentle one (D-193): there is no clock and no level can be lost.
 * A piece is dragged to its outline, or tapped and then its outline tapped. The arrows, Tab or a gamepad's cross
 * walk a visible focus over the same keys; Enter, Space or A take and put; R, T or a gamepad's B turn.
 */
export function PiecesGame(props: PiecesGameProps) {
  const { levelId, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = levelById(levelId ?? '') ?? LEVELS[0]!;
  const title = level.title[locale];
  const plan = configFromLevel(level);
  const host = HOSTS[(level.unit - 1) % HOSTS.length]!;
  const said = PICTURES[level.picture]!.said[locale];

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new PiecesSound(lvl));
  const looks = useLook('bucatele', LOOKS);
  const session = useRef<Session<GameState, PiecesHud> | null>(null);
  /** The piece was let go by a finger that carried it (and not sent there by a tap or a key). */
  const letGoBy = useRef(false);
  /**
   * Whether the focus is being moved with the arrows or a gamepad. The app draws its focus ring only after Tab; here
   * the arrows are a way to play, so the board shows its own ring round the key in focus until a finger or a mouse
   * takes over.
   */
  const [byKeys, setByKeys] = useState(false);

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new PiecesRenderer(cv, pal), readPalette, (r) => { r.setLook(look); r.setUnit(level.unit); });
  useEffect(() => { renderer.current?.setLook(look); renderer.current?.setUnit(level.unit); }, [renderer, look, level.unit]);

  const lineOf = (s: GameState): string => (s.round > 0 ? t.practice : t.ask(s.outline, s.turning));
  const pieceName = (s: GameState, id: number): string => { const p = s.pieces[id]!; return t.label.piece(t.shape(p.shape), t.hue(p.hue), ''); };

  const game = useGameSession<GameState, GameEvent, PiecesHud>({
    props, t, sound,
    create: (seed) => createGame(configFromLevel(level, seed)),
    stepMs: STEP_MS,
    unhurried: true,
    feasted: true,
    tick,
    bot: (s) => botMove(s),
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: (a, b) => a.rev === b.rev && sameStandardHud(a, b),
    settleHud: (h) => ({ ...settledStandardHud(h), rev: h.rev }),
    ask: (s) => (s.phase === 'play' ? lineOf(s) : ''),
    describe: (s, paused) => t.boardLabel({ name: title, left: s.round === 0 ? left(s) : 0, total: s.cfg.pieces, line: s.phase === 'alive' || s.status === 'won' ? said : lineOf(s), score: s.score, paused }),
    onEvents: (events, s, _now, io) => {
      for (const e of events) {
        switch (e.type) {
          case 'deal':
            sound.dealt();
            if (e.round > 0) io.shout(t.short.practice, 'info');
            io.say(lineOf(s), true);
            break;
          case 'take': sound.take(); break;
          case 'turn': sound.turned(); break;
          case 'right':
            sound.snap(s.pieces.length - e.left, still ? 0 : letGoBy.current ? SEATS_S.drag : SEATS_S.tap);
            io.cheer();
            io.say(t.label.put(pieceName(s, e.piece), e.left), true);
            break;
          case 'wrong':
            sound.back(still ? 0 : letGoBy.current ? BACK_S.drag : BACK_S.tap);
            io.say(e.hand ? t.handShows : t.help(e.slip), true);
            break;
          case 'back': sound.back(still || !letGoBy.current ? 0 : BACK_S.drag); break;
          case 'nope': sound.nope(); io.say(t.pick, true); break;
          case 'alive':
            sound.alive(s.picture.alive, still ? 0.1 : 0.3);
            io.shout(t.short.done, 'gold');
            io.say(e.round === 0 ? said : t.practiceDone, true);
            break;
          case 'won': sound.win(); break;
          case 'ready': break;
        }
      }
      // the board follows at once, not at the bar's next reading
      session.current?.refresh();
    },
    // the table is painted once for a size, a theme and a look; the board is the page's own elements
    draw: () => renderer.current?.draw(),
    onKeyDown: (e, s, ph) => {
      if (ph !== 'playing') return false;
      const axis = AXIS[e.key];
      if (axis) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); return true; }
      if (e.key === 'r' || e.key === 'R' || e.key === 't' || e.key === 'T') {
        if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { turn(s, pieceAt(s)); session.current?.refresh(); }
        return true;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        // on a key of the board, Enter and Space press it as they do any button; elsewhere they take the first key
        if (onButton(e)) return false;
        if (!e.repeat) { moveFocus(wrap.current, 1, 0); setByKeys(true); }
        return true;
      }
      return false;
    },
    onPad: (button, s, ph) => {
      if (ph !== 'playing') return;
      const axis = PAD_AXIS[button];
      if (axis) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); return; }
      if (button === 'a') {
        const keys = navKeys(wrap.current);
        const at = keys.find((key) => key === document.activeElement);
        if (at) at.click(); else keys[0]?.focus();
        setByKeys(true);
      } else if (button === 'b') { turn(s, pieceAt(s)); session.current?.refresh(); }
    },
    // Space presses the key in focus; only Escape and P pause
    spaceActs: true,
    // the colours, the tray and the turns are dealt anew on every try
    freshLevels: true,
  });
  session.current = game;

  // Whoever plays with keys (Tab, Enter and Space on the start panel count) has the focus brought to the board;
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

  // With the keys or a gamepad, the focus follows the board: when a picture waits, and when the key that had the
  // focus is gone (a piece put in its place, an outline filled), a key that can be pressed takes it, so the arrows go
  // on from there: the piece taken if there is one, else the first of the tray. A focus elsewhere (the bar's keys)
  // is left alone, and so is whoever plays with a finger or a mouse.
  const waits = playing && !!s && s.status === 'playing' && s.phase === 'play';
  useEffect(() => {
    if (!waits || !byKeys) return;
    const at = document.activeElement;
    const board = wrap.current?.querySelector('[data-board]');
    if (at && at !== document.body && at !== wrap.current && !board?.contains(at)) return;
    const keys = navKeys(wrap.current);
    if (!keys.includes(at as HTMLButtonElement)) (keys.find((key) => key.dataset.held !== undefined) ?? keys[0])?.focus();
  }, [waits, byKeys, hud.rev]);

  const act = (move: (state: GameState) => void) => {
    const state = game.state();
    if (!state || !playing) return;
    sound.unlock();
    move(state);
    game.refresh();
  };
  const on: BoardActions = {
    // a piece tapped: taken; tapped again it turns where pieces turn, and is put down where they do not
    piece: (id) => act((st) => { letGoBy.current = false; if (st.held !== id) take(st, id); else if (st.turning) turn(st, id); else letGo(st); }),
    lift: (id) => act((st) => { take(st, id); }),
    // (a piece dragged and let go is no longer in hand, wherever it went)
    drop: (id, x, y) => act((st) => { letGoBy.current = true; dropAt(st, id, x, y); letGo(st); }),
    cancel: () => act((st) => { letGo(st); }),
    // an outline tapped with a piece taken: the piece goes there (and stays taken if it did not fit, to try another)
    slot: (i) => act((st) => { letGoBy.current = false; if (st.held >= 0) dropOn(st, st.held, i); else nope(st); }),
    turn: (id) => act((st) => { turn(st, id); }),
    // the finished picture touched: it jumps, a note higher every time (nothing in the game changes)
    poke: (n) => { sound.unlock(); sound.poke(n, game.state()?.picture.alive); },
    pat: () => { sound.unlock(); sound.chuckle(); },
  };

  // for those who cannot read yet, the lines a screen reader is given are said aloud (D-207)
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = [t.starFinish, t.starMisses(plan.par.misses), t.starFirst(plan.par.first, plan.pieces)];
  const voice = useVoice(starLine(game.said, outcome, starRules, t.starToWin), phase === 'playing' || phase === 'over', locale);
  return (
    <GameStage gameId="bucatele" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: host }}
          callout={game.callout && playing ? <Callout {...game.callout} /> : null} />
      )}>
      {s && phase !== 'intro' && (
        <Board s={s} t={t} voice={voice} host={host} said={said} cheers={game.cheers} still={game.still} idle={!playing || s.status !== 'playing'} byKeys={byKeys} on={on}
          feast={playing && s.status === 'won'} party={level.boss ? { flags: flagsOf(level.unit), friends: GUESTS(level.unit) } : undefined} />
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} aloud={ReadIntro} who={host}
          goals={[
            { icon: <TargetIcon />, text: t.goal(plan.pieces, level.outline, level.turned) },
            { icon: <Sign icon={Hourglass} of="time" />, text: t.noClock },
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
          extra={{ label: t.stats.first, value: `${outcome.foodEaten ?? 0}/${plan.pieces}`, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
