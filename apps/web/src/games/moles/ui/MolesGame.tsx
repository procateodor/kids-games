import { useEffect, useRef, type PointerEvent } from 'react';
import { Carrot, Feather, Fence, Hand, TimerOff } from 'lucide-react';
import { ClockIcon, TargetIcon, cn } from '@poiana/ui';
import { selectLevelRecord, useGamificationStore } from '@/platform/gamification';
import { useHalf } from '../../kit/duel';
import { padName } from '../../kit/gamepad';
import { GameStage } from '../../kit/GameStage';
import { ARROWS, SPACE, WASD, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { useShortScreen } from '../../kit/screen';
import { boardPoint, onBoard, onButton, useGameSession, useRenderer, useStill } from '../../kit/session';
import { LOOK } from '../../kit/powerLook';
import { POWER } from '../../kit/powers';
import { Sign } from '../../kit/signs';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { ENDLESS, OOPS, configForEndless, configFromLevel, hasFriends } from '../engine/config';
import { BOOSTS, FENCE, KEY_ROWS, POWER_STEPS, STEP_MS, applyBoosts, createGame, holeForKey, letGo, moveCursor, multiplier, tapAt, tapCursor, tick, timeLeft } from '../engine/game';
import { LEVELS, levelById, teachesLaugh } from '../engine/levels';
import { barProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, Kind, LostCause } from '../engine/types';
import { LaughHow } from '../LaughHow';
import { LOOKS, type LookId } from '../looks';
import { Swatch } from '../Swatch';
import { readPalette } from '../render/palette';
import { MolesRenderer, PRINT_STEPS } from '../render/renderer';
import { STRINGS, type MolesStrings } from '../strings';
import { MolesSound } from './sound';

export type MolesGameProps = GameProps;

/** Each power's sign and colours in the bar (the garden draws the same colours: render/palette.ts). */
const POWER_UI = {
  slow: POWER.slow,
  sun: POWER.double,
  feather: { icon: <Feather aria-hidden />, look: LOOK.pink },
  fence: { icon: <Fence aria-hidden />, look: LOOK.blue },
  // the friends tapped by mistake: a ring that empties towards the last one the round forgives
  oops: { icon: <Hand aria-hidden />, look: LOOK.red },
} as const;

const LOST_ICON: Record<LostCause, React.ReactNode> = { carrots: <Carrot aria-hidden />, friends: <Hand aria-hidden />, time: <TimerOff aria-hidden /> };

/** Two at one keyboard: the keys of each child's half, which move the cursor and tickle (a letter for each burrow would be the other's too). */
const HALF_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};
const HALF_CAPS = { left: [WASD, [SPACE]], right: [ARROWS, ['Enter']] } as const;

/** The key that lets the ball of laughter go: B, beside the burrows' letters. At one keyboard for two: E, and the right Shift. */
const BALL_KEY = 'b';
/** The level that teaches it. */
const FIRST_LAUGH = 'u2-3';

type MolesHud = StandardHudState;

function readHud(s: GameState, t: MolesStrings): MolesHud {
  const g = barProgress(s);
  const powers: Array<{ id: string; left: number }> = [];
  if (s.power.slow > 0) powers.push({ id: 'slow', left: Math.min(1, s.power.slow / POWER_STEPS.slow) });
  if (s.power.double > 0) powers.push({ id: 'sun', left: Math.min(1, s.power.double / POWER_STEPS.double) });
  if (s.power.feather > 0) powers.push({ id: 'feather', left: Math.min(1, s.power.feather / POWER_STEPS.feather) });
  if (s.fence > 0) powers.push({ id: 'fence', left: s.fence / FENCE });
  if (s.oops > 0) powers.push({ id: 'oops', left: Math.max(0, 1 - s.oops / s.cfg.oops) });
  return {
    score: s.score,
    goal: g && s.cfg.goal ? { value: g.value, max: g.max, label: t.goalShort[g.time ? 'carrots' : s.cfg.goal.kind] } : null,
    timeLeft: timeLeft(s),
    combo: s.combo > 1 ? multiplier(s) : 0,
    lives: s.carrots,
    spare: s.spare,
    powers,
    ...(s.cfg.mode === 'endless' ? { detail: t.wave(s.wave) } : {}),
  };
}

/** The garden in words: what is out of which burrow. */
function describe(s: GameState, t: MolesStrings, paused: boolean): string {
  const up: Array<{ kind: Kind; n: number }> = [];
  s.holes.forEach((h, i) => { if (h.kind !== null && h.phase === 'up') up.push({ kind: h.kind, n: i + 1 }); });
  return t.boardLabel({ cols: s.cfg.grid.cols, rows: s.cfg.grid.rows, up, carrots: s.carrots, balls: s.balls, score: s.score, paused });
}

/**
 * The Moles („Cârtițele”, D-186): the kit's session (kit/session.ts) run on this game's engine, picture, words and
 * sounds. One action, a tap on a burrow, from four inputs: a finger or the mouse on the burrow's cell; the burrow's
 * own key (the letters lie as the burrows do: Q W E R / A S D F / Z X C V, and the digits in reading order); the arrow
 * keys moving a cursor that Space or Enter taps; a gamepad's stick or cross moving the same cursor that A taps.
 */
export function MolesGame(props: MolesGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new MolesSound(lvl));
  const looks = useLook('cartitele', LOOKS);

  const still = useStill();
  // a phone on its side has one short line for the bar: the hearts and Ilinca (she is in the garden there) give way to
  // the round's progress, the clock, the carrots and the score
  const short = useShortScreen();
  const lastUp = useRef('');
  /** Two play at once, and this is one of the two (kit/duel.ts); how many steps ago each burrow's mole was tickled here. */
  const half = useHalf();
  const prints = useRef<number[]>([]);
  /** What the child plays with now, as the first ball of a round is told: „atinge-l”, or the key or the controller's button to press, which is then written on the barrow too. */
  const by = useRef('tap');
  const padB = useRef('');
  const ballTold = useRef(false);
  /** The child has let a ball go: the hand that shows how (until the level that teaches it is won) is not needed any more. */
  const letOnce = useRef(false);
  const playsBy = (what: string) => { by.current = what; renderer.current?.showBallKey(what === 'tap' ? '' : what); };
  /** The key that lets the ball go. */
  const ballKey = half ? (half.side === 'left' ? 'E' : '⇧') : BALL_KEY.toUpperCase();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new MolesRenderer(cv, pal), readPalette, (r) => r.setLook(look));
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  const game = useGameSession<GameState, GameEvent, MolesHud>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : { ...configForEndless(difficulty, seed), ...(half ? { shared: true } : {}) }),
    stepMs: STEP_MS,
    tick: (s) => {
      const events = tick(s);
      if (half) {
        const at = prints.current;
        for (let i = 0; i < s.holes.length; i++) at[i] = Math.min(PRINT_STEPS, (at[i] ?? PRINT_STEPS) + 1);
        for (const e of events) if (e.type === 'tickle' || e.type === 'yawn') at[e.hole] = 0;
        half.tell((n) => { for (const steps of at) n.push(steps); n.push(s.roll?.t ?? 0, s.roll?.big ? 1 : 0); });
      }
      return events;
    },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    // (carrots without end: the garden shows those that stand, the bar counts no chances)
    readHud: (s) => ({ ...readHud(s, t), ...(half ? { lives: null } : {}) }),
    sameHud: sameStandardHud,
    settleHud: (h) => ({ ...settledStandardHud(h), powers: h.powers.filter((p) => p.id === 'oops') }),
    describe: (s, paused) => describe(s, t, paused),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: (s) => { prints.current = []; ballTold.current = false; renderer.current?.reset(s); renderer.current?.showHand(!letOnce.current && !selectLevelRecord(useGamificationStore.getState().data, 'cartitele', FIRST_LAUGH)?.completed); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, s, now);
      for (const e of events) {
        switch (e.type) {
          case 'tell': sound.stir(); break;
          case 'up':
            if (e.kind === 'friend') sound.wave(); else sound.pop();
            // the same words twice in a row would not be read again: the second time they say so
            lastUp.current = t.upAt(e.kind, e.hole + 1) === lastUp.current ? t.again(t.upAt(e.kind, e.hole + 1)) : t.upAt(e.kind, e.hole + 1);
            io.say(lastUp.current, true);
            break;
          // (a whole garden laughing is one sound: the ball's)
          case 'tickle': if (e.wave) break; sound.tickle(e.combo, e.kind === 'gold'); if (e.combo === 3 || e.combo === 5 || e.kind === 'gold') io.cheer(); break;
          case 'yawn': sound.yawn(); break;
          case 'pot': if (!e.wave) sound.pot(); break;
          case 'laugh': if (e.n > 1) sound.caught(e.n); break;
          case 'ball': {
            sound.ball(e.balls);
            // (how to let it go is told with the first one of a round)
            io.shout(t.ball(e.balls, ballTold.current ? '' : by.current), 'super');
            ballTold.current = true;
            io.say(t.ballSaid(e.balls, ballKey), true); io.cheer();
            break;
          }
          case 'roll': letOnce.current = true; renderer.current?.showHand(false); sound.roll(e.big); io.shout(e.big ? t.rollBig : t.roll, 'gold'); io.cheer(); break;
          case 'rolled': io.say(t.rolled(e.n), true); break;
          case 'miss': case 'puff': sound.miss(); break;
          case 'oops': {
            sound.oops();
            const words = e.spare ? t.shop.chanceUsed : t.oopsSaid(e.left);
            io.shout(words, half ? 'info' : e.spare ? 'super' : 'danger'); io.say(words, true);
            break;
          }
          case 'gift': sound.power(e.kind); io.shout(t.power[e.kind].name, e.kind === 'sun' ? 'gold' : 'info'); io.say(t.power[e.kind].name, true); io.cheer(); break;
          case 'brush': if (e.reached) sound.brush(); break;
          case 'parade': sound.parade(); io.shout(t.parade, 'gold'); io.say(t.paradeSaid, true); io.cheer(); break;
          case 'back': sound.grown(); io.shout(t.back(e.full), 'super'); io.say(t.back(e.full), true); io.cheer(); break;
          case 'stolen': {
            if (e.saved) sound.saved(); else sound.stolen();
            const words = half ? '' : e.saved === 'fence' ? t.fenceSaved : e.saved === 'spare' ? t.shop.chanceUsed : e.left > 0 ? t.stolen(e.left) : '';
            if (words) { io.shout(words, e.saved ? 'super' : 'danger'); io.say(words, true); }
            break;
          }
          case 'replant': sound.grown(); io.shout(t.back(true), 'info'); io.say(t.back(true), true); break;
          case 'grown': sound.grown(); io.shout(t.grown, 'super'); io.say(t.grown, true); io.cheer(); break;
          case 'wave': sound.cleared(); io.shout(t.wave(e.wave), 'info'); io.say(t.wave(e.wave), true); break;
          case 'goal': sound.goal(); io.shout(t.goalMet, 'gold'); io.say(t.goalMet, true); io.cheer(); break;
          case 'more': sound.more(); io.shout(t.shop.chanceUsed, 'super'); io.say(t.shop.chanceUsed, true); break;
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
        }
      }
    },
    onRecord: (now) => renderer.current?.record(now),
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now, half?.ghost()),
    onKeyDown: (e, s, phase) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const r = renderer.current;
      playsBy(ballKey);
      if (half) {
        const to = HALF_KEYS[e.code];
        if (to) moveCursor(s, to[0], to[1]);
        else if (e.code === 'KeyQ' || e.code === 'KeyE' || e.code === 'ShiftRight') { if (!e.repeat && phase === 'playing') letGo(s); }
        else if (onButton(e)) return false;
        else if (!e.repeat && phase === 'playing') tapCursor(s);
        r?.showCursor(true);
        return true;
      }
      const dx = (k === 'ArrowRight' ? 1 : 0) - (k === 'ArrowLeft' ? 1 : 0);
      const dy = (k === 'ArrowDown' ? 1 : 0) - (k === 'ArrowUp' ? 1 : 0);
      if (k === ' ' || k === 'Enter') {
        // on a focused key of the bar, Space and Enter stay that key's own
        if (onButton(e)) return false;
        if (!e.repeat && phase === 'playing') tapCursor(s);
        r?.showCursor(true);
        r?.showKeys(true);
        return true;
      }
      const ball = k === BALL_KEY && s.balls > 0;
      const hole = dx || dy ? -1 : holeForKey(k, s.cfg.grid.cols, s.cfg.grid.rows);
      if (!dx && !dy && hole < 0 && !ball) return false;
      if (dx || dy) { moveCursor(s, dx, dy); r?.showCursor(true); }
      else if (ball) { if (!e.repeat && phase === 'playing') letGo(s); }
      else if (!e.repeat && phase === 'playing') tapAt(s, hole);
      r?.showKeys(true);
      // the child is playing with the keys now, not walking the bar's: Space is the garden's from here on
      if (onButton(e) && document.activeElement instanceof HTMLElement) document.activeElement.blur();
      return true;
    },
    onPad: (button, s, phase) => {
      const r = renderer.current;
      if (!padB.current) { padB.current = 'B'; void import('../../kit/padHints').then((m) => { playsBy(padB.current = m.padSigns(padName() ?? '').b); }, () => undefined); }
      playsBy(padB.current);
      r?.showCursor(true);
      if (button === 'left') moveCursor(s, -1, 0);
      else if (button === 'right') moveCursor(s, 1, 0);
      else if (button === 'up') moveCursor(s, 0, -1);
      else if (button === 'down') moveCursor(s, 0, 1);
      else if (button === 'b' && s.balls > 0) { if (phase === 'playing') letGo(s); }
      else if ((button === 'a' || button === 'b') && phase === 'playing') tapCursor(s);
    },
    spaceActs: true,
  });

  // A finger or the mouse on the garden: the burrow whose cell is under it is tapped. Every finger that comes down is
  // a tap of its own; nothing is dragged or held.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    sound.unlock();
    const s = game.state();
    const r = renderer.current;
    if (!s || !r) return;
    r.showCursor(false);
    if (e.pointerType !== 'mouse') playsBy('tap');
    if (e.pointerType !== 'mouse') r.showKeys(false);
    if (!game.live()) return;
    const p = boardPoint(e);
    if (r.onBarrow(p.x, p.y)) { if (s.balls > 0) letGo(s); else r.nudge(); return; }
    const hole = r.holeAt(p.x, p.y);
    if (hole >= 0) tapAt(s, hole);
  };

  const cfg = game.state()?.cfg;
  const powers = {
    slow: { ...POWER_UI.slow, name: t.power.slow.name },
    sun: { ...POWER_UI.sun, name: t.power.sun.name },
    feather: { ...POWER_UI.feather, name: t.power.feather.name },
    fence: { ...POWER_UI.fence, name: t.power.fence.name },
    oops: { ...POWER_UI.oops, name: t.oops(game.state()?.oops ?? 0, cfg?.oops ?? OOPS) },
  };

  const { phase, hud, outcome } = game;
  const friends = level ? hasFriends(level.plan) : true;
  // the burrows' keys as the start panel shows them: the letters of the garden's own rows
  const [cols, rows] = level ? level.grid : ENDLESS[difficulty].grid;
  const caps = KEY_ROWS.slice(0, rows).map((row) => row.slice(0, cols).toUpperCase().split(''));
  const cause: LostCause = outcome?.cause === 'friends' ? 'friends' : outcome?.cause === 'time' ? 'time' : 'carrots';
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = level ? [t.starFinish, t.starScore(cfg?.par.score ?? 0), t.starMistakes(level.mistakes, friends)] : undefined;
  return (
    <GameStage gameId="cartitele" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={short ? undefined : hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={short ? undefined : { cheers: game.cheers, won: game.won, who: 'ilinca' }}
          combo={t.combo} lives={{ icon: <Sign icon={Carrot} of="lives" />, label: t.carrots }} powers={powers} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="ilinca"
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(level.goal) },
            { icon: <ClockIcon />, text: t.timeLimit(level.plan.sec) },
            ...(friends ? [{ icon: <Sign icon={Hand} of="lives" />, text: t.friendsRule(OOPS) }] : []),
          ] : undefined}
          stars={starRules}
          about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: half ? t.controlsHalf[half.side] : t.controlsKeys, caps: half ? HALF_CAPS[half.side] : caps }} boosts={game.offers}
          extra={(<>
            {!!cfg?.laugh && (level ? teachesLaugh(level) : true) && <LaughHow t={t} chain={cfg.laugh} lesson={level?.id === FIRST_LAUGH} phoneLong className={cn('short:hidden', !level && 'max-sm:hidden')} />}
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <Swatch id={id as LookId} />} locked={t.looks.locked} onPick={looks.pick} />
          </>)}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} how={cfg?.laugh ? <LaughHow t={t} chain={cfg.laugh} /> : undefined} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="ilinca"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost[cause].title, hint: t.lost[cause].hint, tell: `moles.${cause}`, icon: LOST_ICON[cause] }}
          extra={{ label: t.stats.combo, value: outcome.maxCombo ?? 0, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
