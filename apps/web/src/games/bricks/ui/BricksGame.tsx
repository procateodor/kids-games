import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { ArrowLeftRight, Circle, CircleSlash, ArrowDownToLine } from 'lucide-react';
import { TargetIcon, ClockIcon, cn } from '@poiana/ui';
import { useHalf } from '../../kit/duel';
import { Fingers, wobbled } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import { SPACE, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { selectLevelRecord, useGamificationStore } from '@/platform/gamification';
import { padName } from '../../kit/gamepad';
import { boardPoint, capture, onBoard, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { LOOK } from '../../kit/powerLook';
import { POWER } from '../../kit/powers';
import { Sign } from '../../kit/signs';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOOSTS, FIELD, POWER_STEPS, STEP_MS, act, aimAt, blow, applyBoosts, createGame, hold, multiplier, serve, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, LostCause } from '../engine/types';
import { DandelionHow } from '../DandelionHow';
import { LOOKS, type LookId } from '../looks';
import { Swatch } from '../Swatch';
import { readPalette } from '../render/palette';
import { BricksRenderer } from '../render/renderer';
import { STRINGS, type BricksStrings } from '../strings';
import { BricksSound } from './sound';

export type BricksGameProps = GameProps;

/** The keys that move the paddle and serve, as the start panel shows them. */
const KEY_CAPS = [['←', '→'], ['A', 'D'], [SPACE]] as const;

/** Each power's sign and colours in the bar (the field draws the same colours: render/palette.ts). */
const POWER_UI = {
  wide: { icon: <ArrowLeftRight aria-hidden />, look: LOOK.green },
  slow: POWER.slow,
  net: POWER.shield,
  comet: { icon: <CometIcon />, look: LOOK.red },
  kite: { icon: <KiteIcon />, look: { text: 'text-blue-800 dark:text-blue-200', ring: 'text-blue-400', soft: 'bg-blue-50 dark:bg-blue-500/15' } },
  double: POWER.double,
} as const;

/** The comet's sign in the bar: a star and its tail, as on the gift that falls. */
function CometIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12.5 8.5 17 4M15 12l5-5M16.5 15.5 20 12" />
      <path fill="currentColor" d="m8.5 9.5 1.6 3.3 3.6.5-2.6 2.6.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.6 3.6-.5z" />
    </svg>
  );
}

/** The kite's: a diamond with its cross and a tail. */
function KiteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2.5 21 9l-7 8-6-8zM14 2.5V17M8 9h13M14 17c-2 0-2 2.5-4.5 2.5S7 21.5 4 21.5" />
    </svg>
  );
}

const LOST_ICON: Record<LostCause, React.ReactNode> = { balls: <CircleSlash aria-hidden />, wall: <ArrowDownToLine aria-hidden /> };

function readHud(s: GameState, t: BricksStrings): StandardHudState {
  const g = goalProgress(s);
  const powers: Array<{ id: string; left: number }> = [];
  if (s.power.wide > 0) powers.push({ id: 'wide', left: s.power.wide / POWER_STEPS.wide });
  if (s.power.slow > 0) powers.push({ id: 'slow', left: Math.min(1, s.power.slow / POWER_STEPS.slow) });
  if (s.power.comet > 0) powers.push({ id: 'comet', left: s.power.comet / POWER_STEPS.comet });
  if (s.power.kite > 0) powers.push({ id: 'kite', left: s.power.kite / POWER_STEPS.kite });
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

/** The level that first has a dandelion. */
const FIRST_BLOOM = 'u1-5';
/** A finger that taps beside the paddle by less than this (in blocks) taps the paddle. */
const NEAR = 0.9;
/** The steering finger that went so far aside (CSS px), however briefly, moved the paddle: that is no tap. */
const SLID = 14;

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
  const { sound, muted, toggleSound } = useGameSound((lvl) => new BricksSound(lvl));
  const looks = useLook('zidul', LOOKS);
  const session = useRef<Session<GameState, StandardHudState> | null>(null);
  /** Two play at once, and this is one of the two (kit/duel.ts). */
  const half = useHalf();

  /** What lets a dandelion go for this child now: a tap, or the key or the controller's button to press; whether it was told in this run, and whether they have done it (or won the level that teaches it). */
  const by = useRef('tap');
  const told = useRef(false);
  const knows = useRef(false);
  const padA = useRef('');
  const actKey = half?.side === 'right' ? '↵' : SPACE;
  const showHow = () => renderer.current?.showHow(knows.current ? '' : by.current);
  const playsBy = (what: string) => { if (by.current !== what) { by.current = what; showHow(); } };

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new BricksRenderer(cv, pal), readPalette, (r) => {
    r.setLook(look);
    r.band = half?.ink ?? null;
    r.onAir = (place, i) => { if (place === 1) sound.bubble(i); else if (place === 2) sound.seed(); else sound.firefly(i); };
  });
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : { ...configForEndless(difficulty, seed), ...(half ? { shared: true } : {}) }),
    stepMs: STEP_MS,
    tick: (s) => {
      const events = tick(s);
      // (a ball lost is a new one, always; a second for the wall that comes down in the same moment)
      if (half) { s.spare = 2; half.tell((n) => n.push(s.paddle.x, s.paddle.w, s.bloom.n)); }
      return events;
    },
    before: (s, pad) => {
      const held = session.current?.held;
      const keys = held ? (held('ArrowRight') || held('d') ? 1 : 0) - (held('ArrowLeft') || held('a') ? 1 : 0) : 0;
      const dir = keys || (pad ? pad.x : 0);
      if (dir || s.input.dir) hold(s, dir);
    },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => ({ ...readHud(s, t), ...(half ? { lives: null, spare: 0 } : {}) }),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    describe: (s, paused) => t.boardLabel({ left: s.left, balls: half ? -1 : s.lives, score: s.score, blooms: s.bloom.n, paused }),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: () => {
      told.current = false;
      if (selectLevelRecord(useGamificationStore.getState().data, 'zidul', FIRST_BLOOM)?.completed) knows.current = true;
      renderer.current?.reset();
      showHow();
    },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now);
      for (const e of events) {
        switch (e.type) {
          case 'serve': sound.serve(); break;
          case 'paddle': sound.paddle(Math.min(1, Math.abs(e.x - s.paddle.x) / (s.paddle.w / 2))); break;
          case 'wall': sound.side(); break;
          case 'brick':
            // (what the seeds reach is one soft run of sounds, however many land)
            if (e.seed) sound.land(now);
            else if (e.broke) { sound.brick(e.combo); if (e.combo === 3 || e.combo === 6) io.cheer(); }
            else if (e.kind === 'stone') sound.stone();
            else sound.tough();
            break;
          case 'caught':
            if (e.kind === 'coin') sound.coin();
            else { sound.power(e.kind); io.shout(t.power[e.kind].name, 'info'); io.say(t.power[e.kind].name, true); }
            io.cheer();
            break;
          case 'bloom':
            sound.bloom(e.n);
            // (how to let it go is told with the first one of a run)
            io.shout(t.bloom(e.n, told.current ? '' : by.current === SPACE ? t.space : by.current === '↵' ? 'Enter' : by.current), 'super');
            told.current = true;
            io.say(t.bloomSaid(e.n, actKey === SPACE ? t.space : 'Enter'), true); io.cheer();
            break;
          case 'blow': knows.current = true; showHow(); sound.blow(e.big); break;
          case 'lean':
            sound.lean(e.on);
            if (e.on && !knows.current) io.shout(t.leans, 'info');
            io.say(t.leanSaid(e.on), true);
            break;
          case 'open': io.say(t.opened(e.seeds.length), true); io.cheer(); break;
          case 'net': sound.net(); io.shout(t.netSaved, 'info'); io.say(t.netSaved, true); break;
          case 'dropped': {
            sound.drop();
            const words = e.spare ? t.shop.chanceUsed : e.left > 0 ? t.ballsLeft(e.left) : '';
            if (words) { io.shout(words, half ? 'info' : e.spare ? 'super' : 'danger'); io.say(words, true); }
            break;
          }
          case 'sink': sound.sink(e.danger); if (e.danger) { io.shout(t.wallNear, 'danger'); io.say(t.wallNear); } break;
          case 'lifted': sound.lift(); io.shout(t.shop.chanceUsed, 'super'); io.say(t.shop.chanceUsed, true); break;
          case 'guest':
            if (e.given) { sound.basket(); io.shout(t.guest, 'super'); io.say(t.guest, true); io.cheer(); } else sound.magpie();
            break;
          case 'wave': {
            if (e.feast) sound.feast(); else sound.cleared();
            const done = e.feast ? t.feast : t.waveDone(e.wave);
            const words = e.life && !half ? `${done} ${t.extraBall}` : done;
            io.shout(words, 'super'); io.say(words, true); io.cheer();
            break;
          }
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
        }
      }
    },
    onRecord: (now) => renderer.current?.record(now),
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now, half?.ghost()),
    onKeyDown: (e, s) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'a' || k === 'd') return true;
      if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'Enter') {
        if (e.target instanceof HTMLElement && e.target.closest('button')) return false;
        // (a key held down serves, and does not go on to open the dandelion)
        if (e.repeat) return true;
        playsBy(actKey);
        act(s);
        return true;
      }
      return false;
    },
    onPad: (button, s) => {
      if (padA.current) playsBy(padA.current);
      else { padA.current = 'A'; void import('../../kit/padHints').then((m) => { playsBy(padA.current = m.padSigns(padName() ?? '').a); }, () => undefined); }
      if (button === 'a' || button === 'up') act(s);
    },
    spaceActs: true,
  });
  session.current = game;

  // The board under a finger or the mouse: the paddle's middle goes to where the pointer is, across the field. A press
  // serves the ball. The mouse steers without a press; a finger steers while it is down.
  // The dandelion is let go by a click, or by a finger's short tap: on the paddle for the one that steers (put back down
  // and kept there, or tapped elsewhere to send the paddle there, it only steers), anywhere for another finger beside it.
  const fingers = useRef(new Fingers());
  // since when the finger that has the game has been down
  const since = useRef(0);
  const taps = useRef(new Map<number, { x: number; y: number; at: number; opens: boolean; leads: boolean }>());
  const steer = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    aimAt(s, Math.max(0, Math.min(FIELD.w, r.fieldX(boardPoint(e).x))));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    capture(e);
    const run = game.state();
    const leads = fingers.current.press(e);
    // (a press that serves does nothing else)
    const opens = !!run && game.live() && !run.balls.some((b) => b.stuck);
    if (e.pointerType !== 'mouse') {
      playsBy('tap');
      const at = (renderer.current?.fieldX(boardPoint(e).x) ?? 0) - (run?.paddle.x ?? 0);
      taps.current.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp, leads, opens: opens && (!leads || Math.abs(at) < (run?.paddle.w ?? 0) / 2 + NEAR) });
    } else if (opens && leads) { playsBy('tap'); blow(run); }
    if (!leads) return;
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
    const tap = taps.current.get(e.pointerId);
    taps.current.delete(e.pointerId);
    const run = game.state();
    const opened = !!run && !!tap?.opens && run.bloom.n > 0 && e.type === 'pointerup' && game.live() && wobbled(tap, e) && !(tap.leads && Math.abs(e.clientX - tap.x) > SLID);
    if (opened) blow(run);
    // a hand that has rested on the glass for a while does not stop the other one's taps
    if (!opened && e.type === 'pointerup' && fingers.current.tapped(e) && e.timeStamp - since.current > RESTING_MS) {
      steer(e);
      const s = game.state();
      if (s && game.live()) serve(s);
    }
    // (the other hand, already down, takes over where it is)
    const other = fingers.current.lift(e) && fingers.current.next(e);
    if (other) { since.current = other.at; steer(Object.create(e, { clientX: { value: other.x } }) as typeof e); }
  };

  const powers = useMemo(() => ({
    wide: { ...POWER_UI.wide, name: t.power.wide.name },
    slow: { ...POWER_UI.slow, name: t.power.slow.name },
    net: { ...POWER_UI.net, name: t.power.net.name },
    comet: { ...POWER_UI.comet, name: t.power.comet.name },
    kite: { ...POWER_UI.kite, name: t.power.kite.name },
    double: { ...POWER_UI.double, name: t.power.double.name },
  }), [t]);

  const { phase, hud, outcome } = game;
  const total = hud.goal?.max ?? 0;
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = level ? [t.starFinish, t.starScore(game.state()?.cfg.par.score ?? 0), t.starDrops(level.drops ?? 0)] : undefined;
  return (
    <GameStage gameId="zidul" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won }}
          combo={t.combo} lives={{ icon: <Sign icon={Circle} of="lives" />, label: t.balls }} powers={powers} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level}
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(total) },
            ...(level.sinkSec ? [{ icon: <ClockIcon />, text: t.sinks(level.sinkSec) }] : []),
          ] : undefined}
          stars={starRules}
          about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: level?.bloom ? `${t.controlsKeys} ${t.controlsBloom}` : t.controlsKeys, caps: KEY_CAPS }} boosts={game.offers}
          extra={(<>
            {(level ? level.id === FIRST_BLOOM : true) && <DandelionHow t={t} lesson={!!level} className={cn('short:hidden', !level && 'max-sm:hidden')} />}
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <Swatch id={id as LookId} />} locked={t.looks.locked} onPick={looks.pick} />
          </>)}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} how={game.state()?.cfg.bloom ? <DandelionHow t={t} /> : undefined} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal}
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost[outcome.cause === 'wall' ? 'wall' : 'balls'].title, hint: t.lost[outcome.cause === 'wall' ? 'wall' : 'balls'].hint, tell: `bricks.${outcome.cause === 'wall' ? 'wall' : 'balls'}`, icon: LOST_ICON[outcome.cause === 'wall' ? 'wall' : 'balls'] }}
          extra={{ label: t.stats.combo, value: outcome.maxCombo ?? 0, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
