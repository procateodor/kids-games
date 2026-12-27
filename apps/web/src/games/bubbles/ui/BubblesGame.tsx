import { Suspense, lazy, useEffect, useMemo, useRef, type PointerEvent, type ReactNode } from 'react';
import { ArrowDownToLine, Circle, CircleSlash, Eye } from 'lucide-react';
import { TargetIcon, cn } from '@poiana/ui';
import { Fingers } from '../../kit/fingers';
import { useHalf } from '../../kit/duel';
import { GameStage } from '../../kit/GameStage';
import type { HudChip } from '../../kit/Hud';
import { SPACE, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, cardRules, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { LOOK } from '../../kit/powerLook';
import { POWER } from '../../kit/powers';
import { Sign } from '../../kit/signs';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { AGAIN_STEPS, BOOSTS, BOOST_SHOTS, FIELD, STEP_MS, THANKS, aimAt, aimToward, applyBoosts, createGame, fire, hold, isOut, load, missLimit, multiplier, newSweep, nudge, swap, sweep, tick, turn } from '../engine/game';
import { FIRST_BREATH, LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, LostCause } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { laterComes } from '../come';
import { Swatch } from '../Swatch';
import { readPalette } from '../render/palette';
import { BubblesRenderer } from '../render/renderer';
import { STRINGS, type BubblesStrings } from '../strings';
import { aimBeforeLift, type Aimed } from './lift';
import { BubblesSound } from './sound';

export type BubblesGameProps = GameProps;

/** The keys that aim, blow and swap, as the start panel shows them. */
/** (comes with the long breath's drawings: come.ts) */
const BreathCard = lazy(() => laterComes.then((m) => ({ default: m.BreathCard })));
const KEY_CAPS = [['←', '→'], ['A', 'D'], [SPACE], ['S']] as const;

/** Each boost's sign and colours in the bar while it lasts. */
const POWER_UI = {
  double: POWER.double,
  slow: POWER.slow,
  hints: { icon: <Eye aria-hidden />, look: LOOK.blue },
} as const;

const LOST_ICON: Record<LostCause, ReactNode> = { shots: <CircleSlash aria-hidden />, line: <ArrowDownToLine aria-hidden /> };

/** How many the long breath would take now, for the screen reader. */
const WAY = newSweep();
const reach = (s: GameState): number => { sweep(s, s.aim, s.loaded, WAY); return WAY.nc + WAY.nl; };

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
    ...(endless ? { detail: t.freed(s.flies % THANKS, THANKS) } : {}),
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
  const { sound, muted, toggleSound } = useGameSound((lvl) => new BubblesSound(lvl));
  const looks = useLook('bulele', LOOKS);
  const session = useRef<Session<GameState, Hud> | null>(null);

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new BubblesRenderer(cv, pal), readPalette, (r) => r.setLook(look));
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  /** This half of the screen, where two play at once (kit/duel.ts); null in every other run. */
  const half = useHalf();
  const game = useGameSession<GameState, GameEvent, Hud>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : configForEndless(difficulty, seed)),
    stepMs: STEP_MS,
    tick: (s) => {
      const events = tick(s);
      if (half) {
        s.boost.chance = 2;
        const { shot } = s;
        half.tell((n) => n.push(s.aim, shot.on ? Math.atan2(shot.pts[2]! - shot.pts[0]!, shot.pts[1]! - shot.pts[3]!) : 0, shot.on ? shot.at : 0, s.breaths));
      }
      return events;
    },
    before: (s, pad) => {
      const held = session.current?.held;
      const keys = held ? (held('ArrowRight') || held('d') ? 1 : 0) - (held('ArrowLeft') || held('a') ? 1 : 0) : 0;
      const dir = keys || (pad ? pad.x : 0);
      if (dir || s.input.turn) turn(s, dir);
    },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => ({ ...readHud(s, t), ...(half ? { spare: 0 } : {}) }),
    sameHud: (a, b) => sameStandardHud(a, b) && a.shots === b.shots,
    settleHud: (h) => ({ ...settledStandardHud(h), shots: h.shots }),
    describe: (s, paused) => t.boardLabel({
      left: s.left, shots: s.cfg.shots ? s.shotsLeft : null, flies: s.flies, fliesGoal: s.cfg.goal.kind === 'flies' ? s.cfg.goal.n : 0,
      cur: s.cur, next: s.next, score: s.score, paused, breaths: s.breaths, loaded: s.loaded,
    }),
    // (a level lost twice shows the shot's whole way as well, D-275: aim is what is hard for a small hand)
    boosts: { kinds: BOOSTS, apply: (s, kinds) => { applyBoosts(s, kinds); if (level && kinds.length > 1) s.boost.hints = true; } },
    onRun: () => renderer.current?.reset(),
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now);
      let spoke = false;
      // (what hangs lets go one by one and falls to the water: render/renderer.ts, `drop`)
      const plop = events.reduce((first, e) => e.type === 'drop' ? Math.min(first, still ? 0.2 : 0.12 + Math.min(e.i, 18) * 0.024 + (2.5 + Math.sqrt(6.25 + 92 * Math.max(0, FIELD.h - 0.3 - e.y))) / 46) : first, 1);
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
            if (e.dropped) sound.fall(e.dropped, plop);
            if (e.flies) { sound.firefly(); tell(t.call.fly(e.flies), t.flyFree(e.flies), 'gold'); io.cheer(); }
            else if (e.dropped >= 4) { tell(t.call.drop(e.dropped), t.bigDrop(e.dropped), 'super'); io.cheer(); }
            else if (e.combo === 3 || e.combo === 5) io.cheer();
            break;
          case 'paint': if (e.first) sound.paint(); break;
          case 'earned': sound.power(); tell(t.call.earned, t.earned, 'gold'); io.cheer(); break;
          case 'thanks': if (e.n) { sound.thanks(); tell(t.call.thanks, t.thanks, 'super'); io.cheer(); } break;
          case 'miss': if (e.left === 1) tell(t.call.rowSoon, t.rowSoon, 'danger'); break;
          case 'breath': sound.kept(); tell(t.call.breath, t.breath, 'super'); io.cheer(); break;
          case 'load':
            sound.inhale(e.n);
            // (after the last bubble he takes it up himself: that is said aloud)
            if (isOut(s) && e.n === 1) { tell(t.call.breath, t.loaded(1, reach(s)), 'super'); break; }
            io.say(e.n ? t.loaded(e.n, reach(s)) : t.putBack, true); spoke = true; break;
          case 'breathe': sound.longBlow(e.big); break;
          case 'gather': sound.gather(e.i); break;
          case 'swept':
            if (!e.carried) { sound.swap(); break; }
            sound.burst(e.carried);
            if (e.dropped) sound.fall(e.dropped, 0.7);
            if (e.flies) sound.firefly();
            tell(t.call.swept(e.carried + e.dropped), t.swept(e.carried, e.dropped), 'super');
            io.cheer();
            break;
          case 'warn': sound.warn(); tell(t.call.sinkSoon, t.sinkSoon, 'danger'); break;
          case 'sink': sound.sink(); if (e.danger) tell(t.call.near, t.near, 'danger'); break;
          case 'cleared': sound.clear(); tell(t.call.pondClear(s.clears), t.pondClear, 'super'); io.cheer(); break;
          case 'chance': sound.more(); tell(t.call.chance, t.shop.chanceUsed, 'super'); break;
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
        }
        // the last bubbles are counted out loud
        if (e.type === 'land' && s.cfg.shots && s.status === 'playing' && (s.shotsLeft === 3 || s.shotsLeft === 1) && !spoke) tell(t.call.low(s.shotsLeft), t.shotsLow(s.shotsLeft), 'danger');
      }
    },
    onRecord: (now) => renderer.current?.record(now),
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now, half?.ghost()),
    onKeyDown: (e, s, phase) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      // (the hand at the leaf shows the key E: the right child of two has another)
      renderer.current?.playedBy(half?.side !== 'right');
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
      if (k === 'e' || k === 'b' || (half && (k === 'q' || k === 'Shift'))) {
        if (!s.cfg.breathAt) return false;
        if (!e.repeat && phase === 'playing') load(s);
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
      // (one key for all he may blow next: the other bubble, then the long breaths, then round again)
      else if (button === 'b') {
        // (a double press is one, where a second would already be the next in the round)
        if (s.breaths && s.step - s.swappedAt <= AGAIN_STEPS) return;
        if (s.breaths && (s.loaded || s.swappedAt > Math.max(s.firedAt, s.loadedAt))) load(s); else swap(s);
      }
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
  // a press that began on the leaf: how many breaths it is for, and whether it has gone away from the leaf (it aims with them)
  const leaf = useRef({ on: false, n: 0, away: false });
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    capture(e);
    if (!fingers.current.press(e)) return;
    since.current = e.timeStamp;
    trail.current.length = 0;
    sound.unlock();
    const s = game.state();
    const at = boardPoint(e);
    renderer.current?.playedBy(false);
    if (s && game.live() && renderer.current?.onNext(at.x, at.y)) { fingers.current.lift(e); swap(s); return; }
    leaf.current.on = false;
    if (s?.breaths && game.live() && renderer.current?.onLeaf(at.x, at.y)) {
      // (what a tap comes to, and if it slides away it takes at least one along: up from the leaf and into the aim in one go)
      const n = s.loaded < s.breaths ? s.loaded + 1 : s.loaded;
      leaf.current = { on: true, n: s.step - s.loadedAt <= AGAIN_STEPS ? Math.max(1, s.loaded) : n, away: false };
      load(s);
      return;
    }
    aim(e);
    remember(e);
  };
  /** A press that began on the leaf and is over it (true): away from it the breath is his and aims, back over it it lies down again. */
  const fromLeaf = (e: PointerEvent<HTMLDivElement>): boolean => {
    const s = game.state();
    const { current: l } = leaf;
    if (!l.on || !s || !game.live()) return false;
    const at = boardPoint(e);
    const on = !!renderer.current?.onLeaf(at.x, at.y, l.away ? 1 : 1.25);
    if (on === l.away) { l.away = !on; hold(s, on ? 0 : l.n); }
    return on;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    // (the mouse aims without a press; a finger only when it has the game)
    const over = e.pointerType === 'mouse' && (e.target === e.currentTarget || e.target === canvas.current);
    if (fingers.current.move(e) || over) { if (fromLeaf(e)) return; aim(e); remember(e); }
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    // a hand that has rested on the glass for a while does not stop the other one's taps
    if (fingers.current.tapped(e) && e.timeStamp - since.current > RESTING_MS) {
      fingers.current.lift(e);
      const at = boardPoint(e);
      if (!s || !game.live()) return;
      if (renderer.current?.onNext(at.x, at.y)) swap(s);
      else if (s.breaths && renderer.current?.onLeaf(at.x, at.y)) load(s);
      else { aim(e); fire(s); }
      return;
    }
    if (!fingers.current.lift(e)) return;
    // (let go over the leaf: a tap, or it was brought back)
    if (fromLeaf(e)) { leaf.current.on = false; return; }
    leaf.current.on = false;
    aim(e);
    const steady = aimBeforeLift(trail.current, e.clientX, e.clientY, e.timeStamp);
    if (s && steady !== null) aimAt(s, steady);
    if (s && game.live()) fire(s);
  };
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => { if (fingers.current.lift(e)) leaf.current.on = false; };

  const powers = useMemo(() => ({
    double: { ...POWER_UI.double, name: t.power.double.name },
    slow: { ...POWER_UI.slow, name: t.power.slow.name },
    hints: { ...POWER_UI.hints, name: t.power.hints.name },
  }), [t]);

  const { phase, hud, outcome } = game;
  const cfg = game.state()?.cfg;
  const shots: HudChip[] = hud.shots === null ? [] : [{
    id: 'shots',
    icon: level ? <Sign icon={Circle} of="moves" /> : <Sign icon={ArrowDownToLine} of="news" />,
    value: hud.shots,
    digits: 2,
    ariaLabel: `${hud.shots} ${level ? t.shots : t.misses}`,
    tone: hud.shots <= (level ? 3 : 1) ? 'alert' : 'plain',
  }];
  const cause: LostCause = outcome?.cause === 'line' ? 'line' : 'shots';
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = level ? [t.starFinish, t.starScore(cfg?.par.score ?? 0), t.starShots(cfg?.par.shots ?? 0)] : undefined;
  return (
    <GameStage gameId="bulele" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'oac' }}
          combo={t.combo} moreChips={shots} powers={powers} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="oac"
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(level.goal, game.state()?.total ?? 0) },
            { icon: <Sign icon={Circle} of="moves" />, text: t.shotsLine(level.shots) },
            ...(level.sinkEvery ? [{ icon: <Sign icon={ArrowDownToLine} of="news" />, text: t.sinks(level.sinkEvery) }] : []),
          ] : undefined}
          stars={starRules}
          about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={cfg?.breathAt
            ? { touch: `${t.controlsTouch} ${t.breathBy.touch(cfg.breathAt)}`, keys: `${t.controlsKeys} ${t.breathBy.keys(cfg.breathAt)}`, caps: [...KEY_CAPS, ['E']] }
            : { touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }} boosts={game.offers}
          extra={(<>
            {!!cfg?.breathAt && <Suspense fallback={<div className="h-24" />}><BreathCard t={t} n={cfg.breathAt} lesson={level?.id === FIRST_BREATH} /></Suspense>}
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <Swatch id={id as LookId} />} locked={t.looks.locked} onPick={looks.pick} />
          </>)}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit}
        how={!!cfg?.breathAt && <Suspense fallback={null}><BreathCard t={t} n={cfg.breathAt} /></Suspense>} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={cardRules(t, starRules, game.state()?.refilled)} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal}
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost[cause].title, hint: t.lost[cause].hint, tell: `bubbles.${cause}`, icon: LOST_ICON[cause] }}
          extra={{ label: t.stats.combo, value: outcome.maxCombo ?? 0, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
