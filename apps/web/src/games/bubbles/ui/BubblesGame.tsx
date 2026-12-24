import { useEffect, useMemo, useRef, type PointerEvent, type ReactNode } from 'react';
import { ArrowDownToLine, Circle, CircleSlash, Eye, Snail } from 'lucide-react';
import { TargetIcon, cn } from '@poiana/ui';
import { Fingers } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import type { HudChip } from '../../kit/Hud';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOOSTS, BOOST_SHOTS, STEP_MS, aimAt, aimToward, applyBoosts, createGame, fire, missLimit, multiplier, nudge, swap, tick, turn } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, LostCause } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from '../render/palette';
import { BubblesRenderer } from '../render/renderer';
import { STRINGS, type BubblesStrings } from '../strings';
import { aimBeforeLift, type Aimed } from './lift';
import { BubblesSound } from './sound';

export type BubblesGameProps = GameProps;

/** The keys that aim, blow and swap, as the start panel shows them. */
const KEY_CAPS = [['←', '→'], ['A', 'D'], ['Space'], ['S']] as const;

/** Each boost's sign and colours in the bar while it lasts. */
const POWER_UI = {
  double: { icon: 'x2', look: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' } },
  slow: { icon: <Snail aria-hidden />, look: { text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' } },
  hints: { icon: <Eye aria-hidden />, look: { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' } },
} as const;

const LOST_ICON: Record<LostCause, ReactNode> = { shots: <CircleSlash aria-hidden />, line: <ArrowDownToLine aria-hidden /> };

/** What Oac sits on, as a small picture on its key in the start panel. */
const SWATCH: Record<LookId, { face: string; edge: string }> = {
  pad: { face: '#388A36', edge: '#276226' },
  flower: { face: '#3FBF6E', edge: '#2B8A4C' },
  shell: { face: '#FFA8D0', edge: '#D9689F' },
  gold: { face: '#FFC800', edge: '#CD7900' },
};
function Swatch({ id }: { id: LookId }) {
  const c = SWATCH[id];
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      {id === 'shell' ? (
        <>
          <path d="M3 32a15 10 0 0 1 30 0l-10 3.4h-10z" fill={c.edge} />
          <path d="M3 30a15 10 0 0 1 30 0l-10 3.4h-10z" fill={c.face} />
          <path d="M18 33V21M14.6 33 9.4 22.6M21.4 33l5.2-10.4M12.6 32.6 5 27M23.4 32.6 31 27" fill="none" stroke="#FFD3E8" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="18" cy="32" rx="16" ry="5.6" fill={c.edge} />
          <path d="M18 30 30.5 26.5A16 5.6 0 1 1 25 25z" fill={c.face} />
        </>
      )}
      {/* Oac on it, as he sits in the pond */}
      <ellipse cx="13.2" cy="30.2" rx="3.2" ry="1.4" fill="#58A700" />
      <ellipse cx="22.8" cy="30.2" rx="3.2" ry="1.4" fill="#58A700" />
      <rect x="10" y="16.8" width="16" height="13.6" rx="6.4" fill="#79D634" />
      <ellipse cx="18" cy="26.6" rx="4.6" ry="2.9" fill="#D7F5B4" />
      <circle cx="14.2" cy="16.2" r="3.3" fill="#79D634" />
      <circle cx="21.8" cy="16.2" r="3.3" fill="#79D634" />
      <circle cx="14.2" cy="16" r="2.3" fill="#FFFFFF" />
      <circle cx="21.8" cy="16" r="2.3" fill="#FFFFFF" />
      <circle cx="14.4" cy="15.7" r="1.2" fill="#1D1A22" />
      <circle cx="21.6" cy="15.7" r="1.2" fill="#1D1A22" />
      <path d="M15.2 21.4q2.8 2 5.6 0" fill="none" stroke="#1D1A22" strokeWidth="1" strokeLinecap="round" />
      {id === 'flower' && (
        <>
          {[-50, -25, 0, 25, 50].map((a) => <ellipse key={a} cx="6.6" cy="27.2" rx="1.7" ry="3.6" fill="#FF86D0" transform={`rotate(${a} 6.6 31)`} />)}
          <circle cx="6.6" cy="29.6" r="1.5" fill="#FFC800" />
        </>
      )}
      {id === 'gold' && <path d="M6.5 23.4l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1zM30 27l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z" fill="#FFFFFF" />}
    </svg>
  );
}

/** A finger down this long without moving is a hand at rest, not one that aims. */
const RESTING_MS = 1000;

/** The bar's reading: the kit's, and the count beside the score (shots left; in endless, misses until a new row). */
type Hud = StandardHudState & { shots: number | null };
const EMPTY_HUD: Hud = { ...EMPTY_STANDARD_HUD, shots: null };

function readHud(s: GameState, t: BubblesStrings): Hud {
  const g = goalProgress(s);
  const endless = s.cfg.mode === 'endless';
  const powers: Array<{ id: string; left: number }> = [];
  if (s.boost.double > 0) powers.push({ id: 'double', left: s.boost.double / BOOST_SHOTS.double });
  if (s.boost.slow > 0) powers.push({ id: 'slow', left: s.boost.slow / BOOST_SHOTS.slow });
  if (s.boost.hints) powers.push({ id: 'hints', left: 1 });
  return {
    score: s.score,
    goal: g ? { ...g, label: t.goalShort[s.cfg.goal.kind] } : null,
    timeLeft: null,
    combo: s.combo > 1 ? multiplier(s) : 0,
    lives: null,
    spare: s.boost.chance,
    powers,
    shots: endless ? Math.max(0, missLimit(s) - s.misses) : s.cfg.shots ? s.shotsLeft : null,
    ...(endless ? { detail: t.cleared(s.clears) } : {}),
  };
}

/**
 * Bubbles („Bulele”, D-187): the kit's session (kit/session.ts) run on this game's engine, picture, words and sounds.
 * A finger held on the pond (or the mouse over it) aims and letting go blows the bubble; the arrow keys or a gamepad's
 * stick turn the aim and Space or A blows; a tap on the waiting bubble, S or B swaps the two.
 */
export function BubblesGame(props: BubblesGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // this run has passed the record
  const beaten = useRef(false);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new BubblesSound(lvl));
  const looks = useLook('bulele', LOOKS);
  const session = useRef<Session<GameState, Hud> | null>(null);

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new BubblesRenderer(cv, pal), readPalette, (r) => r.setLook(look));
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  const game = useGameSession<GameState, GameEvent, Hud>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : configForEndless(difficulty, seed)),
    stepMs: STEP_MS,
    tick,
    before: (s, pad) => {
      const held = session.current?.held;
      const keys = held ? (held('ArrowRight') || held('d') ? 1 : 0) - (held('ArrowLeft') || held('a') ? 1 : 0) : 0;
      const dir = keys || (pad ? pad.x : 0);
      if (dir || s.input.turn) turn(s, dir);
    },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: (a, b) => sameStandardHud(a, b) && a.shots === b.shots,
    settleHud: (h) => ({ ...settledStandardHud(h), shots: h.shots }),
    describe: (s, paused) => t.boardLabel({
      left: s.left, shots: s.cfg.shots ? s.shotsLeft : null, flies: s.flies, fliesGoal: s.cfg.goal.kind === 'flies' ? s.cfg.goal.n : 0,
      cur: s.cur, next: s.next, score: s.score, paused,
    }),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: () => { beaten.current = false; renderer.current?.reset(); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now);
      let spoke = false;
      // a word or two beside the bar, the whole sentence for the screen reader
      const tell = (short: string, words: string, tone: 'gold' | 'danger' | 'info' | 'super') => { io.shout(short, tone); io.say(words, true); spoke = true; };
      for (const e of events) {
        switch (e.type) {
          case 'shoot': sound.blow(); break;
          case 'bounce': sound.wall(); break;
          case 'land': sound.stick(); break;
          case 'swap': sound.swap(); break;
          case 'burst':
            sound.pop(e.combo, e.popped);
            if (e.dropped) sound.fall(e.dropped);
            if (e.flies) { sound.firefly(); tell(t.call.fly(e.flies), t.flyFree(e.flies), 'gold'); io.cheer(); }
            else if (e.dropped >= 4) { tell(t.call.drop(e.dropped), t.bigDrop(e.dropped), 'super'); io.cheer(); }
            else if (e.combo === 3 || e.combo === 5) io.cheer();
            break;
          case 'miss': if (e.left === 1) tell(t.call.rowSoon, t.rowSoon, 'danger'); break;
          case 'warn': sound.warn(); tell(t.call.sinkSoon, t.sinkSoon, 'danger'); break;
          case 'sink': sound.sink(); if (e.danger) tell(t.call.near, t.near, 'danger'); break;
          case 'cleared': sound.clear(); tell(t.call.pondClear, t.pondClear, 'super'); io.cheer(); break;
          case 'chance': sound.more(); tell(t.call.chance, t.shop.chanceUsed, 'super'); break;
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
        }
        // the last bubbles are counted out loud
        if (e.type === 'land' && s.cfg.shots && s.status === 'playing' && (s.shotsLeft === 3 || s.shotsLeft === 1) && !spoke) tell(t.call.low(s.shotsLeft), t.shotsLow(s.shotsLeft), 'danger');
      }
      // endless: the record is told as it falls, not only on the result once the run is over
      if (mode === 'endless' && bestScore > 0 && s.score > bestScore && s.status === 'playing' && !beaten.current) {
        beaten.current = true;
        renderer.current?.record(now); sound.record(); io.shout(t.newBest, 'gold'); io.say(t.newBest, true); io.cheer();
      }
    },
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now),
    onKeyDown: (e, s, phase) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'a' || k === 'd') {
        // one press is one small step (during the countdown too: a player may line up); held, the aim turns on (before())
        if (!e.repeat) nudge(s, k === 'ArrowLeft' || k === 'a' ? -1 : 1);
        return true;
      }
      if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'Enter') {
        if (e.target instanceof HTMLElement && e.target.closest('button')) return false;
        if (!e.repeat && phase === 'playing') fire(s);
        return true;
      }
      if (k === 's' || k === 'ArrowDown') {
        if (!e.repeat && phase === 'playing') swap(s);
        return true;
      }
      return false;
    },
    onPad: (button, s, phase) => {
      if (phase !== 'playing') return;
      // (not the stick's up and down: a thumb that aims to a side leans a little that way too)
      if (button === 'a') fire(s);
      else if (button === 'b') swap(s);
    },
    spaceActs: true,
  });
  session.current = game;

  // The pond under a finger or the mouse: the aim follows the pointer; letting go blows the bubble there. A press on
  // the bubble that waits swaps the two instead. The mouse aims without a press; a finger aims while it is down.
  const fingers = useRef(new Fingers());
  // (a pause lets go: a finger kept down under the menu does not blow a bubble when it lifts after it)
  useEffect(() => { if (game.phase === 'paused') fingers.current.clear(); }, [game.phase]);
  const aim = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    const at = boardPoint(e);
    const p = r.fieldPoint(at.x, at.y);
    aimToward(s, p.x, p.y);
  };
  // where the aim stood as the finger moved (ui/lift.ts)
  const trail = useRef<Aimed[]>([]);
  const remember = (e: PointerEvent) => {
    const s = game.state();
    if (!s || e.pointerType !== 'touch') return;
    trail.current.push({ x: e.clientX, y: e.clientY, at: e.timeStamp, aim: s.aim });
    if (trail.current.length > 40) trail.current.shift();
  };
  // since when the finger that has the game has been down
  const since = useRef(0);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    capture(e);
    if (!fingers.current.press(e)) return;
    since.current = e.timeStamp;
    trail.current.length = 0;
    sound.unlock();
    const s = game.state();
    const at = boardPoint(e);
    if (s && game.live() && renderer.current?.onNext(at.x, at.y)) { fingers.current.lift(e); swap(s); return; }
    aim(e);
    remember(e);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    // (the mouse aims without a press; a finger only when it has the game)
    const over = e.pointerType === 'mouse' && (e.target === e.currentTarget || e.target === canvas.current);
    if (fingers.current.move(e) || over) { aim(e); remember(e); }
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    // a hand that has rested on the glass for a while does not stop the other one's taps
    if (fingers.current.tapped(e) && e.timeStamp - since.current > RESTING_MS) {
      fingers.current.lift(e);
      const at = boardPoint(e);
      if (!s || !game.live()) return;
      if (renderer.current?.onNext(at.x, at.y)) swap(s);
      else { aim(e); fire(s); }
      return;
    }
    if (!fingers.current.lift(e)) return;
    aim(e);
    const steady = aimBeforeLift(trail.current, e.clientX, e.clientY, e.timeStamp);
    if (s && steady !== null) aimAt(s, steady);
    if (s && game.live()) fire(s);
  };
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => { fingers.current.lift(e); };

  const powers = useMemo(() => ({
    double: { ...POWER_UI.double, name: t.power.double.name },
    slow: { ...POWER_UI.slow, name: t.power.slow.name },
    hints: { ...POWER_UI.hints, name: t.power.hints.name },
  }), [t]);

  const { phase, hud, outcome } = game;
  const cfg = game.state()?.cfg;
  const shots: HudChip[] = hud.shots === null ? [] : [{
    id: 'shots',
    icon: level ? <Circle aria-hidden className="fill-current" /> : <ArrowDownToLine aria-hidden />,
    value: hud.shots,
    digits: 2,
    ariaLabel: `${hud.shots} ${level ? t.shots : t.misses}`,
    tone: hud.shots <= (level ? 3 : 1) ? 'alert' : 'plain',
  }];
  const cause: LostCause = outcome?.cause === 'line' ? 'line' : 'shots';
  return (
    <GameStage gameId="bulele" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore && Math.max(bestScore, hud.score)} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'oac' }}
          combo={t.combo} moreChips={shots} powers={powers} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="oac"
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(level.goal, game.state()?.total ?? 0) },
            { icon: <Circle aria-hidden />, text: t.shotsLine(level.shots) },
            ...(level.sinkEvery ? [{ icon: <ArrowDownToLine aria-hidden />, text: t.sinks(level.sinkEvery) }] : []),
          ] : undefined}
          stars={level ? [t.starFinish, t.starScore(cfg?.par.score ?? 0), t.starShots(cfg?.par.shots ?? 0)] : undefined}
          about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }} boosts={game.offers}
          extra={(
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <Swatch id={id as LookId} />} locked={t.looks.locked} onPick={looks.pick} />
          )}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal}
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost[cause].title, hint: t.lost[cause].hint, icon: LOST_ICON[cause] }}
          extra={{ label: t.stats.combo, value: outcome.maxCombo ?? 0, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
