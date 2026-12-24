import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { ArrowLeftRight, Circle, CircleSlash, LifeBuoy, Snail, ArrowDownToLine } from 'lucide-react';
import { TargetIcon, ClockIcon, cn } from '@poiana/ui';
import { Fingers } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOOSTS, FIELD, POWER_STEPS, STEP_MS, aimAt, applyBoosts, createGame, hold, multiplier, serve, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, LostCause } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from '../render/palette';
import { BricksRenderer } from '../render/renderer';
import { STRINGS, type BricksStrings } from '../strings';
import { BricksSound } from './sound';

export type BricksGameProps = GameProps;

/** The keys that move the paddle and serve, as the start panel shows them. */
const KEY_CAPS = [['←', '→'], ['A', 'D'], ['Space']] as const;

/** Each power's sign and colours in the bar (the field draws the same colours: render/palette.ts). */
const POWER_UI = {
  wide: { icon: <ArrowLeftRight aria-hidden />, look: { text: 'text-green-700 dark:text-green-300', ring: 'text-green-500', soft: 'bg-green-50 dark:bg-green-500/15' } },
  slow: { icon: <Snail aria-hidden />, look: { text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' } },
  net: { icon: <LifeBuoy aria-hidden />, look: { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' } },
  double: { icon: 'x2', look: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' } },
} as const;

const LOST_ICON: Record<LostCause, React.ReactNode> = { balls: <CircleSlash aria-hidden />, wall: <ArrowDownToLine aria-hidden /> };

/** A paddle's small picture on its key in the start panel. */
const SWATCH: Record<LookId, readonly string[]> = {
  plank: ['#E08A1E'],
  leaf: ['#58CC02'],
  cloud: ['#8ED8FB'],
  rainbow: ['#FF4B4B', '#FF9600', '#FFC800', '#58CC02', '#1CB0F6', '#CE82FF'],
};
function Swatch({ id }: { id: LookId }) {
  const colors = SWATCH[id];
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      <circle cx="23" cy="9.5" r="5.2" fill="#3C3C46" />
      <circle cx="23" cy="9.5" r="4.2" fill="#FFFFFF" />
      <path d="M20.4 6.2a4.2 4.2 0 0 1 5.2 0L23 9.5zM20.4 12.8a4.2 4.2 0 0 0 5.2 0L23 9.5z" fill="#FF4B4B" />
      <clipPath id={`zid-${id}`}><rect x="2" y="18" width="32" height="12" rx="6" /></clipPath>
      <g clipPath={`url(#zid-${id})`}>
        {colors.map((c, i) => <rect key={c} x={2 + (32 / colors.length) * i} y="18" width={32 / colors.length + 0.5} height="12" fill={c} />)}
        <path d="M2 23.5a6 6 0 0 0 6 4h20a6 6 0 0 0 6-4V31H2z" fill="#000000" opacity="0.2" />
      </g>
      {id === 'plank' && <><path d="M9 20.6h10" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" /><circle cx="8" cy="24" r="1.3" fill="#7A4B12" /><circle cx="28" cy="24" r="1.3" fill="#7A4B12" /></>}
      {id === 'leaf' && <path d="M6 23.3h24M13 19.8l-2 3.5 2 3.2M20 19.8l-2 3.5 2 3.2M27 19.8l-2 3.5 2 3.2" fill="none" stroke="#C6F59A" strokeWidth="1.4" strokeLinecap="round" />}
      {id === 'cloud' && <path d="M7 24a3.2 3.2 0 0 1 4-3.6 4.6 4.6 0 0 1 8-.6 4 4 0 0 1 6.6.6A3 3 0 0 1 29 24z" fill="#FFFFFF" />}
    </svg>
  );
}

function readHud(s: GameState, t: BricksStrings): StandardHudState {
  const g = goalProgress(s);
  const powers: Array<{ id: string; left: number }> = [];
  if (s.power.wide > 0) powers.push({ id: 'wide', left: s.power.wide / POWER_STEPS.wide });
  if (s.power.slow > 0) powers.push({ id: 'slow', left: Math.min(1, s.power.slow / POWER_STEPS.slow) });
  if (s.power.double > 0) powers.push({ id: 'double', left: s.power.double / POWER_STEPS.double });
  if (s.net > 0) powers.push({ id: 'net', left: 1 });
  return {
    score: s.score,
    goal: g ? { ...g, label: t.goalShort } : null,
    timeLeft: null,
    combo: s.combo > 1 ? multiplier(s) : 0,
    lives: s.lives,
    spare: s.spare,
    powers,
    ...(s.cfg.mode === 'endless' ? { detail: t.wave(s.wave) } : {}),
  };
}

/** A finger down this long without moving is a hand at rest, not one that plays. */
const RESTING_MS = 1000;

/**
 * The Wall („Zidul”, D-184): the kit's session (kit/session.ts) run on this game's engine, picture, words and sounds.
 * The paddle goes where a finger or the mouse is, or along under the arrow keys or a gamepad's stick; a tap, Space or
 * the pad's A serves the ball, which also serves itself after a moment.
 */
export function BricksGame(props: BricksGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // this run has passed the record
  const beaten = useRef(false);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new BricksSound(lvl));
  const looks = useLook('zidul', LOOKS);
  const session = useRef<Session<GameState, StandardHudState> | null>(null);

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new BricksRenderer(cv, pal), readPalette, (r) => r.setLook(look));
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : configForEndless(difficulty, seed)),
    stepMs: STEP_MS,
    tick,
    before: (s, pad) => {
      const held = session.current?.held;
      const keys = held ? (held('ArrowRight') || held('d') ? 1 : 0) - (held('ArrowLeft') || held('a') ? 1 : 0) : 0;
      const dir = keys || (pad ? pad.x : 0);
      if (dir || s.input.dir) hold(s, dir);
    },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    describe: (s, paused) => t.boardLabel({ left: s.left, balls: s.lives, score: s.score, paused }),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: () => { beaten.current = false; renderer.current?.reset(); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now);
      for (const e of events) {
        switch (e.type) {
          case 'serve': sound.serve(); break;
          case 'paddle': sound.paddle(); break;
          case 'wall': sound.side(); break;
          case 'brick':
            if (e.broke) { sound.brick(e.combo); if (e.combo === 3 || e.combo === 6) io.cheer(); }
            else if (e.kind === 'stone') sound.stone();
            else sound.knock();
            break;
          case 'caught':
            if (e.kind === 'coin') sound.coin();
            else { sound.gift(); io.shout(t.power[e.kind].name, 'info'); io.say(t.power[e.kind].name, true); }
            io.cheer();
            break;
          case 'net': sound.net(); io.shout(t.netSaved, 'info'); io.say(t.netSaved, true); break;
          case 'dropped': {
            sound.drop();
            const words = e.spare ? t.shop.chanceUsed : e.left > 0 ? t.ballsLeft(e.left) : '';
            if (words) { io.shout(words, e.spare ? 'super' : 'danger'); io.say(words, true); }
            break;
          }
          case 'sink': sound.sink(); if (e.danger) { io.shout(t.wallNear, 'danger'); io.say(t.wallNear); } break;
          case 'lifted': sound.lift(); io.shout(t.shop.chanceUsed, 'super'); io.say(t.shop.chanceUsed, true); break;
          case 'wave': {
            sound.wave();
            const words = e.life ? `${t.waveDone(e.wave)} ${t.extraBall}` : t.waveDone(e.wave);
            io.shout(words, 'super'); io.say(words, true); io.cheer();
            break;
          }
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
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'a' || k === 'd') return true;
      if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'Enter') {
        if (e.target instanceof HTMLElement && e.target.closest('button')) return false;
        serve(s);
        return true;
      }
      return false;
    },
    onPad: (button, s) => { if (button === 'a' || button === 'up') serve(s); },
    spaceActs: true,
  });
  session.current = game;

  // The board under a finger or the mouse: the paddle's middle goes to where the pointer is, across the field. A press
  // serves the ball. The mouse steers without a press; a finger steers while it is down.
  const fingers = useRef(new Fingers());
  // since when the finger that has the game has been down
  const since = useRef(0);
  const steer = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    aimAt(s, Math.max(0, Math.min(FIELD.w, r.fieldX(boardPoint(e).x))));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    capture(e);
    if (!fingers.current.press(e)) return;
    since.current = e.timeStamp;
    sound.unlock();
    steer(e);
    const s = game.state();
    if (s && game.live()) serve(s);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    // (the mouse steers without a press; a finger only when it has the game)
    const over = e.pointerType === 'mouse' && (e.target === e.currentTarget || e.target === canvas.current);
    if (fingers.current.move(e) || over) steer(e);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    // a hand that has rested on the glass for a while does not stop the other one's taps
    if (e.type === 'pointerup' && fingers.current.tapped(e) && e.timeStamp - since.current > RESTING_MS) {
      steer(e);
      const s = game.state();
      if (s && game.live()) serve(s);
    }
    fingers.current.lift(e);
  };

  const powers = useMemo(() => ({
    wide: { ...POWER_UI.wide, name: t.power.wide.name },
    slow: { ...POWER_UI.slow, name: t.power.slow.name },
    net: { ...POWER_UI.net, name: t.power.net.name },
    double: { ...POWER_UI.double, name: t.power.double.name },
  }), [t]);

  const { phase, hud, outcome } = game;
  const total = hud.goal?.max ?? 0;
  return (
    <GameStage gameId="zidul" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore && Math.max(bestScore, hud.score)} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won }}
          combo={t.combo} lives={{ icon: <Circle aria-hidden className="fill-current" />, label: t.balls }} powers={powers} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level}
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(total) },
            ...(level.sinkSec ? [{ icon: <ClockIcon />, text: t.sinks(level.sinkSec) }] : []),
          ] : undefined}
          stars={level ? [t.starFinish, t.starScore(game.state()?.cfg.par.score ?? 0), t.starDrops(level.drops ?? 0)] : undefined}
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
          lost={{ heading: t.lost[outcome.cause === 'wall' ? 'wall' : 'balls'].title, hint: t.lost[outcome.cause === 'wall' ? 'wall' : 'balls'].hint, icon: LOST_ICON[outcome.cause === 'wall' ? 'wall' : 'balls'] }}
          extra={{ label: t.stats.combo, value: outcome.maxCombo ?? 0, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
