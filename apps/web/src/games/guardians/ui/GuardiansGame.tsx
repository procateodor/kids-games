import { Suspense, lazy, useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { Bug, Circle, CircleDot, Droplet, House, Magnet, Lightbulb, Rainbow, Snowflake, Sparkles, Sun } from 'lucide-react';
import { Button, Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle, TargetIcon, TrophyIcon, cn } from '@poiana/ui';
import { GameStage } from '../../kit/GameStage';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { OVER_KEY, PAD_KEY } from '../../kit/TouchPad';
import { StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { readGameSave, useGameSave } from '../../kit/save';
import { boardPoint, capture, onBoard, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { DEFAULT_DIFFICULTY, type GameProps, type Locale } from '../../kit/types';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel, equip } from '../engine/config';
import { BOOSTS, MAX_FLASHES, MAX_POWER, POWER_STEPS, STEP_MS, applyBoosts, createGame, flash, hold, multiplier, nudge, steerTo, tick } from '../engine/game';
import { LEVELS, levelById, stageNumber } from '../engine/levels';
import { BEAM_NAMES, BOSS_NAMES, CLOUD_NAMES, PILOT_NAMES, ROCKET_NAMES } from '../engine/names';
import { applyRewards, loadoutOf, readSave, type Save } from '../engine/save';
import { adventureStars, goalProgress, outcomeOf } from '../engine/scoring';
import type { BeamKind, GameEvent, GameState } from '../engine/types';
import { LOOKS, type PaintId } from '../looks';
import { drawCloud, drawRocket } from '../render/art';
import { readPalette } from '../render/palette';
import { GuardiansRenderer } from '../render/renderer';
import { STRINGS, type GuardiansStrings } from '../strings';
import { Art } from './Art';
import { GuardiansSound } from './sound';

export type GuardiansGameProps = GameProps;

export const GAME_ID = 'paznicii';

/** The camp's screens, loaded when they are first opened (they are not part of playing). */
const Camp = lazy(() => import('../camp/Camp').then((m) => ({ default: m.Camp })));

/** The room the sun flash's key takes in the board's lower right corner (its face, its margin and a little air), in CSS pixels. */
const KEY_ROOM = { w: 88, h: 88 } as const;

/** The keys that move the rocket and flash, as the start panel shows them. */
const KEY_CAPS = [['←', '→', '↑', '↓'], ['W', 'A', 'S', 'D'], ['Space']] as const;

const BEAM_ICON: Record<BeamKind, React.ReactNode> = {
  sun: <Sun aria-hidden />, spark: <Sparkles aria-hidden />, bubble: <CircleDot aria-hidden />, firefly: <Bug aria-hidden />, ribbon: <Rainbow aria-hidden />,
};

/** The pills under the bar: the beam with its power and the sun flashes (always there), then each timed help while it lasts. */
const PILL = {
  beam: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' },
  flash: { text: 'text-orange-700 dark:text-orange-300', ring: 'text-orange-500', soft: 'bg-orange-50 dark:bg-orange-500/15' },
  magnet: { text: 'text-red-700 dark:text-red-300', ring: 'text-red-500', soft: 'bg-red-50 dark:bg-red-500/15' },
  slow: { text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' },
  double: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' },
} as const;
/** A pill's ring pulses under a quarter (its time is ending): the two that are always there keep above it. */
const ring = (share: number): number => 0.27 + 0.73 * Math.max(0, Math.min(1, share));

/** The bar's readings, and beside the usual ones the beam with its power and the sun flashes left. */
interface HudState extends StandardHudState { power: number; beam: BeamKind; flashes: number }
const EMPTY_HUD: HudState = { ...EMPTY_STANDARD_HUD, power: 1, beam: 'sun', flashes: 0 };
const sameHud = (a: HudState, b: HudState): boolean => sameStandardHud(a, b) && a.power === b.power && a.beam === b.beam && a.flashes === b.flashes;

function readHud(s: GameState, t: GuardiansStrings): HudState {
  const g = goalProgress(s);
  // the beam's ring is its power out of ten; the lamp's fills with raindrops until the next sun flash
  const powers: Array<{ id: string; left: number }> = [
    { id: 'beam', left: ring(s.rocket.power / MAX_POWER) },
    { id: 'flash', left: ring(s.rocket.flashes >= MAX_FLASHES ? 1 : s.rocket.charge / s.cfg.loadout.need) },
  ];
  if (s.power.magnet > 0) powers.push({ id: 'magnet', left: Math.min(1, s.power.magnet / POWER_STEPS.magnet) });
  if (s.power.slow > 0) powers.push({ id: 'slow', left: Math.min(1, s.power.slow / POWER_STEPS.slow) });
  if (s.power.double > 0) powers.push({ id: 'double', left: Math.min(1, s.power.double / POWER_STEPS.double) });
  return {
    score: s.score,
    goal: g ? { ...g, label: t.goalShort } : null,
    timeLeft: null,
    combo: s.combo > 1 ? multiplier(s) : 0,
    lives: s.rocket.bubbles,
    spare: 0,
    powers,
    power: s.rocket.power, beam: s.rocket.beam, flashes: s.rocket.flashes,
    ...(s.cfg.mode === 'endless' ? { detail: t.wave(Math.max(1, s.wave + 1)) } : {}),
  };
}

/** What the start panel shows of the camp: the rocket and its pilot, the clouds of this sky, and the hangar's key. */
function Crew({ t, locale, save, paint, clouds, onCamp }: { t: GuardiansStrings; locale: Locale; save: Save; paint: PaintId; clouds: readonly Exclude<GameState['enemies'][number]['kind'], 'boss'>[]; onCamp(): void }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Art size={56} draw={(ctx, size, pal) => drawRocket(ctx, save.rocket, pal.paint[paint], save.pilot, size * 0.72, pal)} />
        <p className="min-w-0 flex-1 text-small font-bold text-muted-foreground">
          <span className="block">{t.intro.rocket}: <b className="text-foreground">{ROCKET_NAMES[save.rocket][locale]}</b></span>
          <span className="block">{t.intro.pilot}: <b className="text-foreground">{PILOT_NAMES[save.pilot][locale]}</b> · {t.intro.drops(save.drops)}</span>
        </p>
        <Button type="button" variant="secondary" size="sm" onClick={onCamp}>{t.intro.camp}</Button>
      </div>
      {clouds.length > 0 && (
        // (a phone on its side has no height for them: the panel keeps to the goal and the keys there)
        <div className="short:hidden">
          <p className="text-caption font-extrabold tracking-wide text-muted-foreground uppercase">{t.intro.clouds}</p>
          <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {clouds.map((k) => (
              <li key={k} className="flex items-center gap-1 text-caption font-bold text-foreground">
                <Art size={30} draw={(ctx, size, pal) => drawCloud(ctx, k, size * 0.25, 0, pal)} />
                {CLOUD_NAMES[k][locale]}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * Sky Guardians („Paznicii Cerului”, D-200): the kit's session (kit/session.ts) run on this game's engine, picture,
 * words and sounds. The rocket follows the mouse, moves along with a sliding finger (which never has to cover it),
 * or flies under the arrow keys or a gamepad's stick; the beams fire by themselves; a click, Space, the pad's A or
 * the see-through key in the lower corner sets off the sun flash. What the run gathers goes to the camp's save.
 */
export function GuardiansGame(props: GuardiansGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new GuardiansSound(lvl));
  const looks = useLook(GAME_ID, LOOKS);
  const paint = looks.look as PaintId;
  const [save, setSave] = useGameSave(GAME_ID, readSave);
  const [camp, setCamp] = useState(false);
  const [gave, setGave] = useState(0);
  const session = useRef<Session<GameState, HudState> | null>(null);

  const still = useStill();
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new GuardiansRenderer(cv, pal), readPalette, (r) => { r.setLook(paint); r.setCrew(save.rocket, save.pilot); });
  const coarse = useCoarsePointer();
  // the sun flash's key lies over the lower right corner on a touch screen: the field keeps clear of it
  useEffect(() => { renderer.current?.setKeyRoom(coarse ? KEY_ROOM.w : 0, coarse ? KEY_ROOM.h : 0); }, [renderer, coarse]);
  useEffect(() => { renderer.current?.setLook(paint); renderer.current?.setCrew(save.rocket, save.pilot); }, [renderer, paint, save.rocket, save.pilot]);

  const game = useGameSession<GameState, GameEvent, HudState>({
    props, t, sound,
    create: (seed) => {
      const loadout = loadoutOf(readGameSave(GAME_ID, readSave));
      return createGame(level ? configFromLevel(level, loadout, seed) : configForEndless(difficulty, seed, loadout));
    },
    stepMs: STEP_MS,
    tick,
    before: (s, pad) => {
      const held = session.current?.held;
      let hx = 0;
      let hy = 0;
      if (held) {
        hx = (held('ArrowRight') || held('d') ? 1 : 0) - (held('ArrowLeft') || held('a') ? 1 : 0);
        hy = (held('ArrowDown') || held('s') ? 1 : 0) - (held('ArrowUp') || held('w') ? 1 : 0);
      }
      if (!hx && !hy && pad) { hx = pad.x; hy = pad.y; }
      if (hx || hy || s.input.hx || s.input.hy) hold(s, hx, hy);
    },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => readHud(s, t),
    sameHud,
    settleHud: (h) => ({ ...h, ...settledStandardHud(h) }),
    describe: (s, paused) => t.boardLabel({
      wave: Math.max(1, s.wave + 1), waves: s.cfg.waves?.length ?? 0, left: Math.max(0, s.left), bubbles: s.rocket.bubbles, power: s.rocket.power,
      beam: BEAM_NAMES[s.rocket.beam][locale], flashes: s.rocket.flashes, score: s.score, boss: s.boss ? BOSS_NAMES[s.boss.id]![locale] : '', paused,
    }),
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: () => { renderer.current?.reset(); setGave(0); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now);
      for (const e of events) {
        switch (e.type) {
          case 'fire': sound.fire(); break;
          case 'block': sound.block(); break;
          case 'cheer': sound.giggle(e.combo); if (e.combo === 4 || e.combo === 8 || e.combo === 16) io.cheer(); break;
          case 'pick':
            if (e.kind === 'drop') { sound.drop(); break; }
            io.cheer();
            if (e.kind === 'shield' || e.kind === 'magnet' || e.kind === 'slow' || e.kind === 'double') { sound.gift(); io.shout(t.call.gift[e.kind], 'info'); io.say(t.say.gift[e.kind], true); }
            else if (e.changed) { sound.beam(); io.shout(BEAM_NAMES[e.beam][locale], 'super'); io.say(t.say.newBeam(BEAM_NAMES[e.beam][locale], e.power), true); }
            else { sound.gift(); io.shout(t.call.power(e.power), 'info'); io.say(t.say.power(e.power), true); }
            break;
          case 'charged': sound.charged(); io.shout(t.call.flashReady, 'info'); io.say(t.say.flashReady(e.flashes), true); break;
          case 'bump':
            sound.bump();
            if (e.left === 1) io.shout(t.call.lastBubble, 'danger');
            if (e.left > 0) io.say(t.say.bump(e.left), true);
            break;
          case 'flash': sound.flash(); io.say(t.say.flash(s.rocket.flashes), true); break;
          case 'tell': sound.tell(); break;
          case 'bored': io.shout(t.call.bored, 'info'); io.say(t.say.bored, true); break;
          case 'wind': sound.warn(); io.shout(t.call.wind, 'danger'); io.say(t.say.wind(e.dir), true); break;
          case 'waveStart':
            if (e.kind === 'boss') { sound.warn(); io.shout(BOSS_NAMES[e.boss]![locale], 'danger'); io.say(t.say.boss(BOSS_NAMES[e.boss]![locale]), true); }
            else if (e.kind !== 'form') { sound.warn(); io.shout(t.call.twist[e.kind], e.kind === 'bonus' ? 'super' : 'danger'); io.say(t.say.twist[e.kind], true); }
            break;
          case 'wave':
            if (s.status === 'playing') { sound.wave(); io.shout(t.call.waveDone, 'super'); io.say(t.say.waveDone(e.wave + 1, s.cfg.waves?.length ?? 0), true); io.cheer(); }
            break;
          case 'phase': sound.warn(); io.shout(t.call.phase(e.phase + 1), 'danger'); io.say(t.say.phase(BOSS_NAMES[e.boss]![locale], e.phase + 1), true); break;
          case 'weak': if (e.on) { sound.laugh(); io.shout(t.call.laughs, 'super'); if (s.boss) io.say(t.say.laughs(BOSS_NAMES[s.boss.id]![locale])); } break;
          case 'bossDown': sound.bossDown(); io.say(t.say.bossDown(BOSS_NAMES[e.boss]![locale]), true); io.cheer(); break;
          case 'won': case 'lost': {
            if (e.type === 'won') sound.win(); else sound.lose();
            // what the run gathered goes home to the camp, won or not; a first finish and new stars give more
            const result = { stage: level ? stageNumber(level.id) : 0, won: e.type === 'won', stars: adventureStars(s), drops: s.drops };
            setGave(applyRewards(readGameSave(GAME_ID, readSave), result).won.total);
            setSave((prev) => applyRewards(prev, result).save);
            break;
          }
          default:
        }
      }
    },
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now),
    onKeyDown: (e, s) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'a' || k === 'd' || k === 'w' || k === 's') return true;
      if (k === ' ' || k === 'Enter') {
        if (e.target instanceof HTMLElement && e.target.closest('button')) return false;
        flash(s);
        return true;
      }
      return false;
    },
    onPad: (button, s) => { if (button === 'a') flash(s); },
    spaceActs: true,
  });
  session.current = game;

  // the run waiting behind the start panel takes the rocket as the camp has it now
  useEffect(() => {
    const s = game.state();
    if (!s || game.phase !== 'intro') return;
    equip(s, loadoutOf(save));
    game.refresh();
  }, [game, save]);

  // The board under the mouse or a finger. The mouse leads the rocket: it flies to the pointer, and a click is the sun
  // flash. A finger slides anywhere and the rocket moves by as much, so the finger never covers it; a short tap sends
  // the rocket to stand just above the place tapped.
  const finger = useRef<{ id: number; x: number; y: number; from: number; far: boolean } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    sound.unlock();
    const s = game.state();
    const r = renderer.current;
    if (!s || !r) return;
    const p = boardPoint(e);
    if (e.pointerType === 'mouse') {
      if (game.armed()) steerTo(s, r.fieldX(p.x), r.fieldY(p.y));
      if (game.live()) flash(s);
      return;
    }
    capture(e);
    finger.current = { id: e.pointerId, x: p.x, y: p.y, from: e.timeStamp, far: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    const p = boardPoint(e);
    if (e.pointerType === 'mouse') {
      if (e.target === e.currentTarget || e.target === canvas.current) steerTo(s, r.fieldX(p.x), r.fieldY(p.y));
      return;
    }
    const f = finger.current;
    if (!f || f.id !== e.pointerId) return;
    const dx = p.x - f.x;
    const dy = p.y - f.y;
    if (!f.far && Math.hypot(dx, dy) < 6) return;
    f.far = true;
    // (a little faster than the finger, so a thumb crosses the field without lifting)
    nudge(s, (dx / r.unit) * 1.25, (dy / r.unit) * 1.25);
    f.x = p.x;
    f.y = p.y;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const f = finger.current;
    if (!f || f.id !== e.pointerId) return;
    finger.current = null;
    const s = game.state();
    const r = renderer.current;
    if (!f.far && e.timeStamp - f.from < 350 && s && r && game.armed()) steerTo(s, r.fieldX(f.x), r.fieldY(f.y) - 1.3);
  };

  const flashNow = () => { const s = game.state(); if (s && game.live()) flash(s); };
  const keyDown = (e: PointerEvent<HTMLButtonElement>) => { e.preventDefault(); e.stopPropagation(); flashNow(); };
  const keyClick = (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) flashNow(); };

  const { phase, hud, outcome } = game;
  const powers = useMemo(() => ({
    beam: { icon: BEAM_ICON[hud.beam], name: t.pill.power(hud.power), look: PILL.beam },
    flash: { icon: <Lightbulb aria-hidden />, name: `×${hud.flashes}`, look: PILL.flash },
    magnet: { icon: <Magnet aria-hidden />, name: t.pill.magnet, look: PILL.magnet },
    slow: { icon: <Snowflake aria-hidden />, name: t.pill.slow, look: PILL.slow },
    double: { icon: 'x2', name: t.pill.double, look: PILL.double },
  }), [t, hud.beam, hud.power, hud.flashes]);

  const waves = level?.waves.length ?? 0;
  const start = () => { const s = game.state(); if (s) equip(s, loadoutOf(readGameSave(GAME_ID, readSave))); game.start(); };
  return (
    <GameStage gameId={GAME_ID} bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won }}
          combo={t.combo} lives={{ icon: <Circle aria-hidden />, label: t.bubbles }} powers={powers}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {game.coarse && game.canPause && (
        // the sun flash under the right thumb: over the board, its face see-through, clear of where the rocket flies
        <div className="pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))]">
          <Button type="button" variant="neutral" size="icon-lg" aria-label={`${t.flashKey}: ${hud.flashes}`} data-flash-key disabled={hud.flashes <= 0}
            className={cn(PAD_KEY, OVER_KEY, 'pointer-events-auto relative touch-none text-orange-600 disabled:opacity-45')}
            onPointerDown={keyDown} onClick={keyClick} onContextMenu={(e) => e.preventDefault()}>
            <Lightbulb aria-hidden />
            <span aria-hidden className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-card text-caption font-black tabular-nums text-heading shadow-[0_0_0_2px_var(--color-border-strong)]">{hud.flashes}</span>
          </Button>
        </div>
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="sori"
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(waves) },
            ...(level.boss ? [{ icon: <TrophyIcon />, text: t.goalBoss(BOSS_NAMES[level.sky]![locale]) }] : []),
          ] : undefined}
          stars={level ? [t.starFinish, t.starBumps, t.starScore(level.par)] : undefined}
          about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }} boosts={game.offers}
          extra={<Crew t={t} locale={locale} save={save} paint={paint} clouds={level ? level.clouds.filter((k) => k !== 'boss') as never : []} onCamp={() => setCamp(true)} />}
          onStart={start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="sori"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost.title, hint: gave > 0 ? `${t.lost.hint} ${t.gave(gave)}` : t.lost.hint, icon: <House aria-hidden /> }}
          extra={{ label: t.stats.drops, value: gave, icon: <Droplet aria-hidden />, tone: 'blue' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
      <Dialog open={camp} onOpenChange={setCamp}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>{t.intro.camp}</DialogTitle>
            <DialogDescription>{t.intro.campAbout}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Suspense fallback={null}>{camp && <Camp locale={locale} />}</Suspense>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </GameStage>
  );
}
