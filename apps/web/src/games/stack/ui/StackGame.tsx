import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { CircleSlash, Hammer } from 'lucide-react';
import { TargetIcon, cn } from '@poiana/ui';
import { useHalf } from '../../kit/duel';
import { GameStage } from '../../kit/GameStage';
import { SPACE, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { onBoard, onButton, useGameSession, useRenderer, useStill } from '../../kit/session';
import { POWER } from '../../kit/powers';
import { Sign } from '../../kit/signs';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { BOOST, BOOSTS, FLOOR_H, MAGNET, STEP_MS, TIMING, applyBoosts, createGame, drop, height, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, LostCause } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { Swatch } from '../Swatch';
import { readPalette } from '../render/palette';
import { StackRenderer } from '../render/renderer';
import { STRINGS, type StackStrings } from '../strings';
import { StackSound } from './sound';

export type StackGameProps = GameProps;

/** The keys that drop the plank, as the start panel shows them. */
const KEY_CAPS = [[SPACE], ['Enter'], ['↓']] as const;

/** Each boost's sign and colours in the bar while it lasts. */
const POWER_UI = POWER;

/** Seconds until what fell off the tower is heard in the grass, as it is drawn (render/renderer.ts, `thud`); from a tall tower, from out of sight, no later than a child still waits for it. */
const fallFor = (s: GameState, fall: number): number => Math.min(0.55, Math.sqrt((s.floors.length * FLOOR_H) / fall));

const tiltWord = (tilt: number): 'steady' | 'left' | 'right' => (tilt < 0 ? 'left' : tilt > 0 ? 'right' : 'steady');

function readHud(s: GameState, t: StackStrings): StandardHudState {
  const g = goalProgress(s);
  const powers: Array<{ id: string; left: number }> = [];
  if (s.slowLeft > 0) powers.push({ id: 'slow', left: s.slowLeft / BOOST.slowFloors });
  if (s.doubleLeft > 0) powers.push({ id: 'double', left: s.doubleLeft / BOOST.doubleFloors });
  if (s.pull > 0) powers.push({ id: 'magnet', left: s.pull / MAGNET.planks });
  if (s.shield > 0) powers.push({ id: 'shield', left: 1 });
  return {
    score: s.score,
    goal: g && s.cfg.goal ? { ...g, label: t.goalShort[s.cfg.goal.kind] } : null,
    timeLeft: null,
    // (the row itself, not the multiplier it stops at: „Perfect x5” stood beside „10 la rând!”)
    combo: s.streak > 1 ? s.streak : 0,
    lives: s.lives,
    spare: s.spare,
    powers,
    ...(s.cfg.mode === 'endless' ? { detail: t.floor(height(s)) } : {}),
  };
}

function describe(s: GameState, t: StackStrings, paused: boolean, endless = false): string {
  const g = goalProgress(s);
  return t.boardLabel({
    floors: height(s),
    goal: g && s.cfg.goal ? { kind: s.cfg.goal.kind, ...g } : null,
    from: s.mover.from < 0 ? 'left' : 'right',
    tries: endless ? -1 : s.lives,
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
  const { sound, muted, toggleSound } = useGameSound((lvl) => new StackSound(lvl));
  const looks = useLook('turnul', LOOKS);

  const still = useStill();
  /** Two play at once, and this is one of the two (kit/duel.ts). */
  const half = useHalf();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new StackRenderer(cv, pal), readPalette, (r) => { r.two = !!half; r.setLook(look); });
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, props.seed) : { ...configForEndless(difficulty, seed), ...(half ? { shared: true } : {}) }),
    stepMs: STEP_MS,
    tick: (s) => {
      const events = tick(s);
      if (half) {
        // (a slip is always forgiven; one floor can bring two: a plank too thin, and the tower's slide)
        s.spare = 2;
        const { mover: m, floors } = s;
        const top = floors[floors.length - 1]!;
        const falls = s.phase === 'falling';
        half.tell((n) => n.push(floors.length, m.x, m.w, top.x, top.w, falls || s.phase === 'moving' ? 1 : 0, falls ? 1 - s.wait / TIMING.fall : 0));
      }
      return events;
    },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => ({ ...readHud(s, t), ...(half ? { lives: null, spare: 0 } : {}) }),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    describe: (s, paused) => describe(s, t, paused, !!half),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: () => renderer.current?.reset(),
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now, s);
      // what a screen reader hears of this step, in one line
      let words = '';
      let force = false;
      const tell = (text: string, must = true) => { words = words ? `${words} ${text}` : text; force ||= must; };
      // (a gift, a landing and the shower of stars can fall on one floor: the biggest of them is heard, not each cut off by the next)
      const landing = events.some((e) => e.type === 'milestone'), feast = events.some((e) => e.type === 'feast');
      for (const e of events) {
        switch (e.type) {
          case 'drop': sound.let(); break;
          case 'land':
            if (!e.perfect) sound.land(e.cut > 0.02, e.floor);
            else {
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
            if (e.magnet) { sound.power('magnet'); io.shout(t.power.magnet.name, 'super'); tell(t.magnetWon(MAGNET.planks)); io.cheer(); }
            if (e.kind === 'gift') { if (!landing) sound.gift(); io.shout(t.brief.gift, 'info'); tell(t.giftOpened); }
            if (e.fresh) {
              sound.plank();
              io.shout(t.brief.fresh, e.slip && !half ? 'danger' : 'info');
              tell(e.slip && e.left > 0 && !half ? `${t.freshPlank}. ${t.slipsLeft(e.left)}.` : `${t.freshPlank}.`);
            }
            break;
          case 'miss': {
            sound.miss(fallFor(s, 22));
            const text = half ? t.missed : e.spare ? t.shop.chanceUsed : e.left > 0 ? `${t.missed} ${t.slipsLeft(e.left)}` : t.missed;
            io.shout(e.spare ? text : t.missed, half ? 'info' : e.spare ? 'super' : 'danger');
            tell(text);
            break;
          }
          case 'caught': sound.caught(); io.shout(t.brief.rope, 'info'); tell(t.ropeHeld); break;
          case 'topple': {
            sound.topple(e.count, fallFor(s, 15));
            const text = half ? `${t.slid}.` : e.spare ? `${t.slid}. ${t.shop.chanceUsed}` : e.left > 0 ? `${t.slid}. ${t.slipsLeft(e.left)}.` : `${t.slid}.`;
            io.shout(e.spare && !half ? t.shop.chanceUsed : t.brief.slid, half ? 'info' : e.spare ? 'super' : 'danger');
            tell(text);
            break;
          }
          case 'tilt': tell(`${t.tilt[tiltWord(e.tilt)]}.`); break;
          case 'marker': sound.marker(); if (s.cfg.mode === 'adventure' || e.floor % 10) { io.shout(t.floorReached(e.floor), 'info'); tell(t.floorReached(e.floor)); } break;
          case 'milestone': if (!feast) sound.landing(); io.shout(t.brief.landing(e.floor), 'super'); tell(t.landing(e.floor)); io.cheer(); break;
          case 'feast': sound.feast(); io.shout(t.feast, 'gold'); tell(t.feastSaid); io.cheer(); break;
          case 'gust':
            sound.gust(e.blowing);
            if (e.blowing) tell(t.gustNow, false);
            else { const from = t.gustComing[e.dir > 0 ? 'left' : 'right']; io.shout(t.brief.gust, 'info'); tell(`${from}.`); }
            break;
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
        }
      }
      if (words) io.say(words, force);
    },
    onRecord: (now) => renderer.current?.record(now),
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now, half?.ghost()),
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
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = rules ? [t.starFinish, rules.par.kind === 'score' ? t.starScore(rules.par.n) : t.starStreak(rules.par.n), t.starSlips(rules.par.slips)] : undefined;
  return (
    <GameStage gameId="turnul" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'martinel' }}
          combo={t.combo} lives={{ icon: <Sign icon={Hammer} of="lives" />, label: t.tries }} powers={powers} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="martinel"
          goals={level && rules ? [
            { icon: <TargetIcon />, text: t.goal[level.goal[0]](level.goal[1]) },
            { icon: <Sign icon={Hammer} of="lives" />, text: t.slipsAllowed(rules.lives, rules.balance) },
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
          lost={{ heading: t.lost[cause].title, hint: t.lost[cause].hint, tell: `stack.${cause}`, icon: <CircleSlash aria-hidden /> }}
          extra={{ label: t.stats.streak, value: outcome.maxCombo ?? 0, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
