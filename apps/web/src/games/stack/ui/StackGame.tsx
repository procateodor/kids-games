import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { CircleSlash, Hammer, LifeBuoy, Snail } from 'lucide-react';
import { TargetIcon, cn } from '@poiana/ui';
import { GameStage } from '../../kit/GameStage';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { onBoard, onButton, useGameSession, useRenderer, useStill } from '../../kit/session';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOOST, BOOSTS, STEP_MS, applyBoosts, createGame, drop, height, multiplier, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, LostCause } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from '../render/palette';
import { StackRenderer } from '../render/renderer';
import { STRINGS, type StackStrings } from '../strings';
import { StackSound } from './sound';

export type StackGameProps = GameProps;

/** The keys that drop the plank, as the start panel shows them. */
const KEY_CAPS = [['Space'], ['Enter'], ['↓']] as const;

/** Each boost's sign and colours in the bar while it lasts. */
const POWER_UI = {
  slow: { icon: <Snail aria-hidden />, look: { text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' } },
  double: { icon: 'x2', look: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' } },
  shield: { icon: <LifeBuoy aria-hidden />, look: { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' } },
} as const;

/** A wood's small picture on its key in the start panel: two planks of it. */
const SWATCH: Record<LookId, readonly [string, string]> = {
  pine: ['#EDB45C', '#EDB45C'],
  paint: ['#FF4B4B', '#1CB0F6'],
  birch: ['#F7F1E1', '#F7F1E1'],
  gold: ['#FFC800', '#FFB000'],
};
function Swatch({ id }: { id: LookId }) {
  const [a, b] = SWATCH[id];
  const plank = (x: number, y: number, w: number, fill: string) => (
    <>
      <rect x={x} y={y + 1.8} width={w} height="7.4" rx="2" fill={fill} />
      <rect x={x} y={y + 1.8} width={w} height="7.4" rx="2" fill="#000000" opacity="0.24" />
      <rect x={x} y={y} width={w} height="7.4" rx="2" fill={fill} />
    </>
  );
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      {plank(3, 23.4, 30, a)}
      {plank(5, 13.9, 27, b)}
      {plank(9, 4.4, 20, a)}
      {id === 'pine' && <path d="M7 26h9m4 2h8M10 16.5h8m3 2h7M13 7h7" stroke="#8A5A1E" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />}
      {id === 'paint' && <path d="M6 25h9M8 15.5h7M12 6h6" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />}
      {id === 'birch' && <><path d="M8 26h4m7 2h5M10 16.5h4m8 2h4M13 7h4" stroke="#6B5A3A" strokeWidth="1.5" strokeLinecap="round" /><path d="M23 4.6c.3-2.2 1.9-3 4-2.8-.3 2-1.7 3.1-4 2.8z" fill="#58A700" /></>}
      {id === 'gold' && <path d="M6 25h10M8 15.5h8M12 6h6" stroke="#FFF6C9" strokeWidth="1.6" strokeLinecap="round" />}
    </svg>
  );
}

const tiltWord = (tilt: number): 'steady' | 'left' | 'right' => (tilt < 0 ? 'left' : tilt > 0 ? 'right' : 'steady');

function readHud(s: GameState, t: StackStrings): StandardHudState {
  const g = goalProgress(s);
  const powers: Array<{ id: string; left: number }> = [];
  if (s.slowLeft > 0) powers.push({ id: 'slow', left: s.slowLeft / BOOST.slowFloors });
  if (s.doubleLeft > 0) powers.push({ id: 'double', left: s.doubleLeft / BOOST.doubleFloors });
  if (s.shield > 0) powers.push({ id: 'shield', left: 1 });
  return {
    score: s.score,
    goal: g && s.cfg.goal ? { ...g, label: t.goalShort[s.cfg.goal.kind] } : null,
    timeLeft: null,
    combo: s.streak > 1 ? multiplier(s) : 0,
    lives: s.lives,
    spare: s.spare,
    powers,
    ...(s.cfg.mode === 'endless' ? { detail: t.floor(height(s)) } : {}),
  };
}

function describe(s: GameState, t: StackStrings, paused: boolean): string {
  const g = goalProgress(s);
  return t.boardLabel({
    floors: height(s),
    goal: g && s.cfg.goal ? { kind: s.cfg.goal.kind, ...g } : null,
    from: s.mover.from < 0 ? 'left' : 'right',
    tries: s.lives,
    tilt: s.cfg.balance ? tiltWord(s.tilt) : null,
    score: s.score,
    paused,
  });
}

/**
 * The Tower („Turnul”, D-190): the kit's session (kit/session.ts) run on this game's engine, picture, words and sounds.
 * The game has one action, letting the plank go: a tap or a click anywhere on the board, Space, Enter, the down arrow
 * or a gamepad's A. Nothing is held and nothing is aimed, so a single switch plays all of it.
 */
export function StackGame(props: StackGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;
  const rules = useMemo(() => (level ? configFromLevel(level) : null), [level]);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // this run has passed the record
  const beaten = useRef(false);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new StackSound(lvl));
  const looks = useLook('turnul', LOOKS);

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new StackRenderer(cv, pal), readPalette, (r) => r.setLook(look));
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : configForEndless(difficulty, seed)),
    stepMs: STEP_MS,
    tick,
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    describe: (s, paused) => describe(s, t, paused),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: () => { beaten.current = false; renderer.current?.reset(); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now, s);
      // what a screen reader hears of this step, in one line
      let words = '';
      let force = false;
      const tell = (text: string, must = true) => { words = words ? `${words} ${text}` : text; force ||= must; };
      for (const e of events) {
        switch (e.type) {
          case 'drop': sound.let(); break;
          case 'land':
            sound.land(e.cut > 0.02);
            if (e.perfect) {
              sound.perfect(e.streak);
              const row = e.streak >= 3;
              // (the chip beside the score counts the row; the callout speaks up at its start and at round numbers)
              const loud = e.streak === 1 || e.streak === 3 || e.streak % 5 === 0;
              if (loud) io.shout(row ? t.perfectRow(e.streak) : t.perfect, row ? 'super' : 'gold');
              tell(row ? t.perfectRow(e.streak) : t.perfect, row);
              if (row && loud) io.cheer();
            }
            if (e.grew) { sound.grow(); tell(t.grew); }
            if (e.star) { sound.star(); io.shout(t.starWon, 'gold'); tell(t.starWon); io.cheer(); }
            if (e.kind === 'gift') { sound.gift(); io.shout(t.brief.gift, 'info'); tell(t.giftOpened); }
            if (e.fresh) {
              sound.fresh();
              io.shout(t.brief.fresh, e.slip ? 'danger' : 'info');
              tell(e.slip && e.left > 0 ? `${t.freshPlank}. ${t.slipsLeft(e.left)}.` : `${t.freshPlank}.`);
            }
            break;
          case 'miss': {
            sound.miss();
            const text = e.spare ? t.shop.chanceUsed : e.left > 0 ? `${t.missed} ${t.slipsLeft(e.left)}` : t.missed;
            io.shout(e.spare ? text : t.missed, e.spare ? 'super' : 'danger');
            tell(text);
            break;
          }
          case 'caught': sound.caught(); io.shout(t.brief.rope, 'info'); tell(t.ropeHeld); break;
          case 'topple': {
            sound.wobble();
            sound.topple();
            const text = e.spare ? `${t.slid}. ${t.shop.chanceUsed}` : e.left > 0 ? `${t.slid}. ${t.slipsLeft(e.left)}.` : `${t.slid}.`;
            io.shout(e.spare ? t.shop.chanceUsed : t.brief.slid, e.spare ? 'super' : 'danger');
            tell(text);
            break;
          }
          case 'tilt': tell(`${t.tilt[tiltWord(e.tilt)]}.`); break;
          case 'marker': sound.marker(); if (s.cfg.mode === 'adventure' || e.floor % 10) { io.shout(t.floorReached(e.floor), 'info'); tell(t.floorReached(e.floor)); } break;
          case 'milestone': sound.landing(); io.shout(t.brief.landing(e.floor), 'super'); tell(t.landing(e.floor)); io.cheer(); break;
          case 'gust':
            sound.gust(e.blowing);
            if (e.blowing) tell(t.gustNow, false);
            else { const from = t.gustComing[e.dir > 0 ? 'left' : 'right']; io.shout(t.brief.gust, 'info'); tell(`${from}.`); }
            break;
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
        }
      }
      // endless: the record is told as it falls, not only on the result once the run is over
      if (mode === 'endless' && bestScore > 0 && s.score > bestScore && s.status === 'playing' && !beaten.current) {
        beaten.current = true;
        renderer.current?.record(now); sound.record(); io.shout(t.newBest, 'gold'); tell(t.newBest); io.cheer();
      }
      if (words) io.say(words, force);
    },
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now),
    onKeyDown: (e, s, phase) => {
      if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'ArrowDown') return false;
      if (onButton(e)) return false;
      if (!e.repeat && phase === 'playing') drop(s);
      return true;
    },
    onPad: (button, s, phase) => { if ((button === 'a' || button === 'down') && phase === 'playing') drop(s); },
    spaceActs: true,
  });

  // The whole board is the one key: a press anywhere on it lets the plank go.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    sound.unlock();
    const s = game.state();
    if (s && game.live()) drop(s);
  };

  const powers = useMemo(() => ({
    slow: { ...POWER_UI.slow, name: t.power.slow.name },
    double: { ...POWER_UI.double, name: t.power.double.name },
    shield: { ...POWER_UI.shield, name: t.power.shield.name },
  }), [t]);

  const { phase, hud, outcome } = game;
  const cause: LostCause = outcome?.cause === 'lean' ? 'lean' : 'slips';
  return (
    <GameStage gameId="turnul" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore && Math.max(bestScore, hud.score)} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'martinel' }}
          combo={t.combo} lives={{ icon: <Hammer aria-hidden />, label: t.tries }} powers={powers} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="martinel"
          goals={level && rules ? [
            { icon: <TargetIcon />, text: t.goal[level.goal[0]](level.goal[1]) },
            { icon: <Hammer aria-hidden />, text: t.slipsAllowed(rules.lives, rules.balance) },
          ] : undefined}
          stars={rules ? [t.starFinish, rules.par.kind === 'score' ? t.starScore(rules.par.n) : t.starStreak(rules.par.n), t.starSlips(rules.par.slips)] : undefined}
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
        <StandardResult t={t} outcome={outcome} title={title} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="martinel"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost[cause].title, hint: t.lost[cause].hint, icon: <CircleSlash aria-hidden /> }}
          extra={{ label: t.stats.streak, value: outcome.maxCombo ?? 0, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
