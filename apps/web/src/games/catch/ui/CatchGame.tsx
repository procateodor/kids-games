import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { Apple, ArrowLeftRight, ChevronsUp, CircleSlash, TimerOff, Umbrella } from 'lucide-react';
import { TargetIcon, ClockIcon, cn } from '@poiana/ui';
import { useHalf } from '../../kit/duel';
import { Fingers } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { LOOK } from '../../kit/powerLook';
import { POWER } from '../../kit/powers';
import { Sign } from '../../kit/signs';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel, hasRotten, parScore } from '../engine/config';
import { BOOSTS, FIELD, POWER_STEPS, RIM_Y, STEP_MS, aimAt, applyBoosts, clockLeft, createGame, hold, landingX, multiplier, progress, slipsLeft, stepsToRim, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, Item, LostCause } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { Swatch } from '../Swatch';
import { readPalette } from '../render/palette';
import { CatchRenderer } from '../render/renderer';
import { STRINGS, type BoardNow, type CatchStrings, type Side } from '../strings';
import { CatchSound } from './sound';

export type CatchGameProps = GameProps;

/** The keys that move the basket, as the start panel shows them. */
const KEY_CAPS = [['←', '→'], ['A', 'D']] as const;

/** Each power's sign and colours in the bar (the field draws the same colours: render/palette.ts). */
const POWER_UI = {
  wide: { icon: <ArrowLeftRight aria-hidden />, look: LOOK.green },
  magnet: POWER.magnet,
  slow: POWER.slow,
  shield: { icon: <Umbrella aria-hidden />, look: LOOK.blue },
  bounce: { icon: <ChevronsUp aria-hidden />, look: LOOK.orange },
} as const;

const LOST_ICON: Record<LostCause, React.ReactNode> = { slips: <CircleSlash aria-hidden />, time: <TimerOff aria-hidden /> };

function readHud(s: GameState, t: CatchStrings): StandardHudState {
  const g = goalProgress(s);
  const left = slipsLeft(s);
  const powers: Array<{ id: string; left: number }> = [];
  if (s.power.wide > 0) powers.push({ id: 'wide', left: s.power.wide / POWER_STEPS.wide });
  if (s.power.magnet > 0) powers.push({ id: 'magnet', left: Math.min(1, s.power.magnet / POWER_STEPS.magnet) });
  if (s.power.slow > 0) powers.push({ id: 'slow', left: Math.min(1, s.power.slow / POWER_STEPS.slow) });
  if (s.power.bounce > 0) powers.push({ id: 'bounce', left: s.power.bounce / POWER_STEPS.bounce });
  if (s.shield > 0) powers.push({ id: 'shield', left: 1 });
  return {
    score: s.score,
    goal: g && s.cfg.goal ? { ...g, label: t.goalShort(s.cfg.goal) } : null,
    timeLeft: clockLeft(s),
    combo: s.combo > 1 ? multiplier(s) : 0,
    lives: left >= 0 ? left : null,
    spare: s.spare,
    powers,
    ...(s.cfg.mode === 'endless' ? { detail: t.wave(s.wave) } : {}),
  };
}

/** The board in words: where the basket is, what lands next and on which side of it, and how the harvest stands. `counted`: mistakes end it, and what is left of them is told. */
function describe(s: GameState, paused: boolean, t: CatchStrings, counted: boolean): string {
  const b = s.basket;
  let next: Item | null = null;
  let soonest = Infinity;
  for (const it of s.items) {
    if (it.y > RIM_Y) continue;
    const at = stepsToRim(it);
    if (at < soonest) { soonest = at; next = it; }
  }
  const off = next ? landingX(s, next) - b.x : 0;
  const side: Side = Math.abs(off) <= b.w / 2 ? 'middle' : off < 0 ? 'left' : 'right';
  const now: BoardNow = {
    paused,
    basket: b.x < FIELD.w * 0.36 ? 'left' : b.x > FIELD.w * 0.64 ? 'right' : 'middle',
    next: next ? { kind: next.kind, variant: next.variant, gift: !!next.power, side } : null,
    goal: s.cfg.goal,
    progress: s.cfg.goal ? Math.min(s.cfg.goal.n, progress(s)) : 0,
    timeLeft: clockLeft(s),
    slipsLeft: counted ? slipsLeft(s) : -1,
    score: s.score,
  };
  return t.boardLabel(now);
}

/** A finger down this long without moving is a hand at rest, not one that plays. */
const RESTING_MS = 1000;
/** Mistakes forgiven at any moment where two play at once. */
const CHANCES = 9;

/**
 * The Harvest („Culesul”, D-185): the kit's session (kit/session.ts) run on this game's engine, picture, words and
 * sounds. The basket goes where a finger or the mouse is, or along under the arrow keys or a gamepad's stick or cross.
 */
export function CatchGame(props: CatchGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new CatchSound(lvl));
  const looks = useLook('culesul', LOOKS);
  const session = useRef<Session<GameState, StandardHudState> | null>(null);
  /** Two play at once, and this is one of the two (kit/duel.ts). */
  const half = useHalf();

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new CatchRenderer(cv, pal), readPalette, (r) => { r.setLook(look); r.ribbon = half?.ink ?? null; });
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : { ...configForEndless(difficulty, seed), ...(half ? { shared: true } : {}) }),
    stepMs: STEP_MS,
    tick: (s) => {
      const events = tick(s);
      // (whoever misses goes on all the same, as often as it takes: two fruit may land at once, and never all of these)
      if (half) { s.spare = CHANCES; half.tell((n) => n.push(s.basket.x, s.basket.w)); }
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
    describe: (s, paused) => describe(s, paused, t, !half),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: () => renderer.current?.reset(),
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now);
      for (const e of events) {
        switch (e.type) {
          case 'spawn': sound.rustle(); break;
          case 'catch':
            if (!e.counted) sound.other(e.kind);
            else if (e.golden) { sound.golden(); io.shout(t.goldenCaught, 'gold'); io.cheer(); }
            else { sound.catch(e.combo, e.kind); if (e.combo === 4 || e.combo === 8) io.cheer(); }
            break;
          case 'gift': sound.power(e.power); io.shout(t.power[e.power].name, 'info'); io.say(t.power[e.power].name, true); io.cheer(); break;
          case 'rotten': {
            if (e.shielded) { sound.shield(); io.shout(t.shielded, 'info'); io.say(t.shielded, true); break; }
            sound.rotten();
            // (with no end to the chances there is none to count)
            if (half) { io.shout(t.short.rotten(0), 'info'); break; }
            io.shout(e.spare ? t.shop.chanceUsed : t.short.rotten(e.left), e.spare ? 'super' : 'danger'); io.say(e.spare ? t.shop.chanceUsed : t.rottenCaught(e.left), true);
            break;
          }
          case 'miss': {
            sound.miss(e.kind);
            if (!e.counted || half) break;
            io.shout(e.spare ? t.shop.chanceUsed : t.short.missed(e.left), e.spare ? 'super' : 'danger'); io.say(e.spare ? t.shop.chanceUsed : t.missed(e.left), true);
            break;
          }
          case 'bounce': sound.bounce(); break;
          case 'stork': sound.stork(); io.shout(t.short.stork, 'info'); io.say(t.stork, true); break;
          case 'melon': sound.melon(); io.shout(t.melon, 'gold'); io.cheer(); break;
          case 'gust': sound.gust(); io.shout(t.gustShort(e.dir), 'info'); io.say(t.gust(e.dir)); break;
          case 'goal': sound.goal(); io.shout(t.short.goal, 'super'); io.say(t.goalMet, true); io.cheer(); break;
          case 'more': sound.more(); io.shout(t.shop.chanceUsed, 'super'); io.say(t.shop.chanceUsed, true); break;
          case 'wave': sound.cleared(); io.shout(t.waveStart(e.wave), 'super'); io.say(t.waveStart(e.wave), true); io.cheer(); break;
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
        }
      }
    },
    onRecord: (now) => renderer.current?.record(now),
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now, half?.ghost()),
    // the keys that move the basket are the game's: the page does not scroll under them
    onKeyDown: (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      return k === 'ArrowLeft' || k === 'ArrowRight' || k === 'a' || k === 'd';
    },
  });
  session.current = game;

  // The board under a finger or the mouse: the basket's middle goes to where the pointer is, across the field. The
  // mouse steers without a press; a finger steers while it is down (anywhere on the board: the grass under the basket
  // is the thumb's place on a phone).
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
    }
    // (the other hand, already down, takes over where it is)
    const other = fingers.current.lift(e) && fingers.current.next(e);
    if (other) { since.current = other.at; steer(Object.create(e, { clientX: { value: other.x } }) as typeof e); }
  };

  const powers = useMemo(() => ({
    wide: { ...POWER_UI.wide, name: t.power.wide.name },
    magnet: { ...POWER_UI.magnet, name: t.power.magnet.name },
    slow: { ...POWER_UI.slow, name: t.power.slow.name },
    shield: { ...POWER_UI.shield, name: t.power.shield.name },
    bounce: { ...POWER_UI.bounce, name: t.power.bounce.name },
  }), [t]);

  const { phase, hud, outcome } = game;
  const cause: LostCause = outcome?.cause === 'time' ? 'time' : 'slips';
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = level ? [t.starFinish, t.starScore(parScore(level)), t.starClean(level.slips, hasRotten(level.rules))] : undefined;
  return (
    <GameStage gameId="culesul" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'martinel' }}
          combo={t.combo} lives={{ icon: <Sign icon={Apple} of="lives" />, label: t.slipsLeft }} powers={powers} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="martinel"
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(level.goal, level.clockSec) },
            ...(level.clockSec ? [{ icon: <ClockIcon />, text: t.timeLimit(level.clockSec) }] : []),
            ...(level.rules.maxSlips > 0 ? [{ icon: <Sign icon={Apple} of="lives" />, text: t.slipsRule(level.rules.maxSlips, level.rules.strict) }] : []),
          ] : undefined}
          stars={starRules}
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
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="martinel"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost[cause].title, hint: t.lost[cause].hint, tell: `catch.${cause}`, icon: LOST_ICON[cause] }}
          extra={{ label: t.stats.combo, value: outcome.maxCombo ?? 0, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
