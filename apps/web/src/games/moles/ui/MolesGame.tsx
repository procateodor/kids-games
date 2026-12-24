import { useEffect, useRef, type PointerEvent } from 'react';
import { Carrot, Fence, Hand, Snail, TimerOff } from 'lucide-react';
import { ClockIcon, TargetIcon, cn } from '@poiana/ui';
import { GameStage } from '../../kit/GameStage';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { useShortScreen } from '../../kit/screen';
import { boardPoint, onBoard, onButton, useGameSession, useRenderer, useStill } from '../../kit/session';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { ENDLESS, OOPS, configForEndless, configFromLevel, hasFriends } from '../engine/config';
import { BOOSTS, FENCE, KEY_ROWS, POWER_STEPS, STEP_MS, applyBoosts, createGame, holeForKey, moveCursor, multiplier, tapAt, tapCursor, tick, timeLeft } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, Kind, LostCause } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from '../render/palette';
import { MolesRenderer } from '../render/renderer';
import { STRINGS, type MolesStrings } from '../strings';
import { MolesSound } from './sound';

export type MolesGameProps = GameProps;

/** Each power's sign and colours in the bar (the garden draws the same colours: render/palette.ts). */
const POWER_UI = {
  slow: { icon: <Snail aria-hidden />, look: { text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' } },
  sun: { icon: 'x2', look: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' } },
  fence: { icon: <Fence aria-hidden />, look: { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' } },
  // the friends tapped by mistake: a ring that empties towards the last one the round forgives
  oops: { icon: <Hand aria-hidden />, look: { text: 'text-red-700 dark:text-red-300', ring: 'text-red-500', soft: 'bg-red-50 dark:bg-red-500/15' } },
} as const;

const LOST_ICON: Record<LostCause, React.ReactNode> = { carrots: <Carrot aria-hidden />, friends: <Hand aria-hidden />, time: <TimerOff aria-hidden /> };

/** A look's small picture on its key in the start panel: a mole's head and what it wears. */
function Swatch({ id }: { id: LookId }) {
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      <ellipse cx="18" cy="31.6" rx="16" ry="5.4" fill="#9C8468" />
      <ellipse cx="18" cy="30.6" rx="16" ry="5.2" fill="#D9C2A8" />
      <path d="M7 31.5 V20 a11 11 0 0 1 22 0 V31.5 a11 2.6 0 0 1 -22 0Z" fill="#7C4A1C" />
      <ellipse cx="10.4" cy="23.6" rx="1.9" ry="1.3" fill="#FF6FB5" opacity="0.5" />
      <ellipse cx="25.6" cy="23.6" rx="1.9" ry="1.3" fill="#FF6FB5" opacity="0.5" />
      <ellipse cx="9" cy="31.3" rx="2.8" ry="1.9" fill="#FFA0D0" />
      <ellipse cx="27" cy="31.3" rx="2.8" ry="1.9" fill="#FFA0D0" />
      {id === 'plain' && <path d="M17 9.8c-.4-1.6-1.1-2.3-2-2.6M18 9.6V6.4M19 9.8c.4-1.6 1.1-2.3 2-2.6" fill="none" stroke="#5A3412" strokeWidth="1.2" strokeLinecap="round" />}
      <ellipse cx="18" cy="25" rx="5.6" ry="4" fill="#D2B193" />
      <rect x="15.8" y="25" width="4.4" height="3.8" rx="0.8" fill="#FFFFFF" />
      <ellipse cx="18" cy="23.4" rx="2.6" ry="1.9" fill="#FF6FB5" />
      {id === 'shades' ? (
        <path d="M9.5 16.5 h7.4 v4 h-7.4Z M19.1 16.5 h7.4 v4 h-7.4Z M16 17.4 h4 v1.2 h-4Z" fill="#131F24" />
      ) : (
        <><circle cx="13.4" cy="19" r="1.5" fill="#1D1A22" /><circle cx="22.6" cy="19" r="1.5" fill="#1D1A22" /></>
      )}
      {id === 'hat' && (
        <>
          <ellipse cx="18" cy="11.6" rx="13" ry="3" fill="#CDA020" />
          <path d="M11.5 11 V7.5 a3.5 3.5 0 0 1 3.5 -3.5 h6 a3.5 3.5 0 0 1 3.5 3.5 V11Z" fill="#FFD84D" />
          <ellipse cx="18" cy="10.8" rx="13" ry="3" fill="#FFD84D" />
          <rect x="11.5" y="8.4" width="13" height="2" fill="#FF4B4B" />
        </>
      )}
      {id === 'crown' && [[8.5, 13.5, '#FF6FB5'], [13, 10.6, '#FFFFFF'], [18, 9.6, '#CE82FF'], [23, 10.6, '#FFC800'], [27.5, 13.5, '#8ED8FB']].map(([x, y, c]) => (
        <g key={x}><circle cx={x} cy={y} r="2.7" fill={c as string} /><circle cx={x} cy={y} r="1" fill={c === '#FFC800' ? '#FF6FB5' : '#FFC800'} /></g>
      ))}
    </svg>
  );
}

type MolesHud = StandardHudState;

function readHud(s: GameState, t: MolesStrings): MolesHud {
  const g = goalProgress(s);
  const powers: Array<{ id: string; left: number }> = [];
  if (s.power.slow > 0) powers.push({ id: 'slow', left: Math.min(1, s.power.slow / POWER_STEPS.slow) });
  if (s.power.double > 0) powers.push({ id: 'sun', left: Math.min(1, s.power.double / POWER_STEPS.double) });
  if (s.fence > 0) powers.push({ id: 'fence', left: s.fence / FENCE });
  if (s.oops > 0) powers.push({ id: 'oops', left: Math.max(0, 1 - s.oops / s.cfg.oops) });
  return {
    score: s.score,
    goal: g && s.cfg.goal ? { ...g, label: t.goalShort[s.cfg.goal.kind] } : null,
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
  return t.boardLabel({ cols: s.cfg.grid.cols, rows: s.cfg.grid.rows, up, carrots: s.carrots, score: s.score, paused });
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
  // this run has passed the record
  const beaten = useRef(false);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new MolesSound(lvl));
  const looks = useLook('cartitele', LOOKS);

  const still = useStill();
  // a phone on its side has one short line for the bar: the hearts and Ilinca (she is in the garden there) give way to
  // the round's progress, the clock, the carrots and the score
  const short = useShortScreen();
  const lastUp = useRef('');
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new MolesRenderer(cv, pal), readPalette, (r) => r.setLook(look));
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  const game = useGameSession<GameState, GameEvent, MolesHud>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : configForEndless(difficulty, seed)),
    stepMs: STEP_MS,
    tick,
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: sameStandardHud,
    settleHud: (h) => ({ ...settledStandardHud(h), powers: h.powers.filter((p) => p.id === 'oops') }),
    describe: (s, paused) => describe(s, t, paused),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: (s) => { beaten.current = false; renderer.current?.reset(s); },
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
          case 'tickle': sound.tickle(e.combo, e.kind === 'gold'); if (e.combo === 3 || e.combo === 5 || e.kind === 'gold') io.cheer(); break;
          case 'yawn': sound.yawn(); break;
          case 'pot': sound.pot(); break;
          case 'miss': case 'puff': sound.miss(); break;
          case 'oops': {
            sound.oops();
            const words = e.spare ? t.shop.chanceUsed : t.oopsSaid(e.left);
            io.shout(words, e.spare ? 'super' : 'danger'); io.say(words, true);
            break;
          }
          case 'gift': sound.gift(); io.shout(t.power[e.kind].name, e.kind === 'sun' ? 'gold' : 'info'); io.say(t.power[e.kind].name, true); io.cheer(); break;
          case 'stolen': {
            if (e.saved) sound.saved(); else sound.stolen();
            const words = e.saved === 'fence' ? t.fenceSaved : e.saved === 'spare' ? t.shop.chanceUsed : e.left > 0 ? t.stolen(e.left) : '';
            if (words) { io.shout(words, e.saved ? 'super' : 'danger'); io.say(words, true); }
            break;
          }
          case 'grown': sound.grown(); io.shout(t.grown, 'super'); io.say(t.grown, true); io.cheer(); break;
          case 'wave': sound.next(); io.shout(t.wave(e.wave), 'info'); io.say(t.wave(e.wave), true); break;
          case 'goal': sound.goal(); io.shout(t.goalMet, 'gold'); io.say(t.goalMet, true); io.cheer(); break;
          case 'more': sound.more(); io.shout(t.shop.chanceUsed, 'super'); io.say(t.shop.chanceUsed, true); break;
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
    onKeyDown: (e, s, phase) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const r = renderer.current;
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
      const hole = dx || dy ? -1 : holeForKey(k, s.cfg.grid.cols, s.cfg.grid.rows);
      if (!dx && !dy && hole < 0) return false;
      if (dx || dy) { moveCursor(s, dx, dy); r?.showCursor(true); }
      else if (!e.repeat && phase === 'playing') tapAt(s, hole);
      r?.showKeys(true);
      // the child is playing with the keys now, not walking the bar's: Space is the garden's from here on
      if (onButton(e) && document.activeElement instanceof HTMLElement) document.activeElement.blur();
      return true;
    },
    onPad: (button, s, phase) => {
      const r = renderer.current;
      r?.showCursor(true);
      if (button === 'left') moveCursor(s, -1, 0);
      else if (button === 'right') moveCursor(s, 1, 0);
      else if (button === 'up') moveCursor(s, 0, -1);
      else if (button === 'down') moveCursor(s, 0, 1);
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
    if (e.pointerType !== 'mouse') r.showKeys(false);
    if (!game.live()) return;
    const p = boardPoint(e);
    const hole = r.holeAt(p.x, p.y);
    if (hole >= 0) tapAt(s, hole);
  };

  const cfg = game.state()?.cfg;
  const powers = {
    slow: { ...POWER_UI.slow, name: t.power.slow.name },
    sun: { ...POWER_UI.sun, name: t.power.sun.name },
    fence: { ...POWER_UI.fence, name: t.power.fence.name },
    oops: { ...POWER_UI.oops, name: t.oops(game.state()?.oops ?? 0, cfg?.oops ?? OOPS) },
  };

  const { phase, hud, outcome } = game;
  const friends = level ? hasFriends(level.plan) : true;
  // the burrows' keys as the start panel shows them: the letters of the garden's own rows
  const [cols, rows] = level ? level.grid : ENDLESS[difficulty].grid;
  const caps = KEY_ROWS.slice(0, rows).map((row) => row.slice(0, cols).toUpperCase().split(''));
  const cause: LostCause = outcome?.cause === 'friends' ? 'friends' : outcome?.cause === 'time' ? 'time' : 'carrots';
  return (
    <GameStage gameId="cartitele" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={short ? undefined : hearts} best={bestScore && Math.max(bestScore, hud.score)} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={short ? undefined : { cheers: game.cheers, won: game.won, who: 'ilinca' }}
          combo={t.combo} lives={{ icon: <Carrot aria-hidden />, label: t.carrots }} powers={powers} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="ilinca"
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(level.goal) },
            { icon: <ClockIcon />, text: t.timeLimit(level.plan.sec) },
            ...(friends ? [{ icon: <Hand aria-hidden />, text: t.friendsRule(OOPS) }] : []),
          ] : undefined}
          stars={level ? [t.starFinish, t.starScore(cfg?.par.score ?? 0), t.starMistakes(level.mistakes, friends)] : undefined}
          about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps }} boosts={game.offers}
          extra={(
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <Swatch id={id as LookId} />} locked={t.looks.locked} onPick={looks.pick} />
          )}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="ilinca"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost[cause].title, hint: t.lost[cause].hint, icon: LOST_ICON[cause] }}
          extra={{ label: t.stats.combo, value: outcome.maxCombo ?? 0, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
