import { Suspense, lazy, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Bug, ChevronsUp, Circle, CircleDot, Droplet, House, Magnet, Lightbulb, Rainbow, Rocket, Snowflake, Sparkles, Sun } from 'lucide-react';
import { Button, TargetIcon, TrophyIcon, cn } from '@poiana/ui';
import { Fingers } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { useShortScreen } from '../../kit/screen';
import { StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { readGameSave, useGameSave } from '../../kit/save';
import { boardPoint, capture, onBoard, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { useCoarsePointer } from '../../kit/useCoarsePointer';
import { PowerChip } from '../../kit/Hud';
import { DEFAULT_DIFFICULTY, type GameProps, type Locale } from '../../kit/types';
import { configForEndless, configFromLevel, equip } from '../engine/config';
import { BOOSTS, MAX_FLASHES, MAX_POWER, POWER_STEPS, STEP_MS, applyBoosts, createGame, flash, hold, multiplier, nudge, steerTo, tick } from '../engine/game';
import { LEVELS, levelById, stageNumber } from '../engine/levels';
import { BEAM_NAMES, BOSS_NAMES, CLOUD_NAMES, PILOT_NAMES, ROCKET_NAMES } from '../engine/names';
import { applyRewards, lent, loadoutOf, partWaits, readSave, type Save } from '../engine/save';
import { adventureStars, goalProgress, outcomeOf } from '../engine/scoring';
import type { BeamKind, GameEvent, GameState } from '../engine/types';
import { LOOKS, type PaintId } from '../looks';
import { drawCloud, drawRocket } from '../render/art';
import { wantFarSkies } from '../render/backdrop';
import { readPalette } from '../render/palette';
import { GuardiansRenderer } from '../render/renderer';
import { STRINGS, type GuardiansStrings } from '../strings';
import { Art } from './Art';
import type { firstHint as FirstHint } from './first';
import type { News, newsOf as NewsOf } from './news';
import { GuardiansSound } from './sound';

export type GuardiansGameProps = GameProps;

export const GAME_ID = 'paznicii';

/** What a win has to tell (ui/news.tsx), asked for as the game's file comes: it is first needed at the end of a run. */
let newsOf: typeof NewsOf | null = null;
void import('./news').then((m) => { newsOf = m.newsOf; }, () => {});

/** The camp's screens in their dialog, fetched when the hangar is first opened (they are not part of playing). */
/** The sun flash's key over the picture, fetched only on a touch screen. */
const FlashKey = lazy(() => import('./FlashKey').then((m) => ({ default: m.FlashKey })));
const HangarDialog = lazy(() => import('./HangarDialog').then((m) => ({ default: m.HangarDialog })));

/**
 * The room the sun flash's key takes in the board's lower right corner (its face, its margin and a little air), in CSS
 * pixels; `side`: the column that the key and the two pills take on a phone held on its side.
 */
const KEY_ROOM = { w: 88, h: 88, side: 124 } as const;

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
const flashShare = (s: GameState): number => (s.rocket.flashes >= MAX_FLASHES ? 1 : s.rocket.charge / s.cfg.loadout.need);
/** A pill's ring pulses under a quarter (its time is ending): the two that are always there keep above it. */
const ring = (share: number): number => 0.27 + 0.73 * Math.max(0, Math.min(1, share));

/** The bar's readings, and beside the usual ones the beam with its power and the sun flashes left. */
interface HudState extends StandardHudState { power: number; beam: BeamKind; flashes: number; charge: number }
const EMPTY_HUD: HudState = { ...EMPTY_STANDARD_HUD, power: 1, beam: 'sun', flashes: 0, charge: 0 };
const sameHud = (a: HudState, b: HudState): boolean => sameStandardHud(a, b) && a.power === b.power && a.beam === b.beam && a.flashes === b.flashes && Math.abs(a.charge - b.charge) < 0.01;

function readHud(s: GameState, t: GuardiansStrings, short: boolean): HudState {
  const g = goalProgress(s);
  // the beam's ring is its power out of ten; the lamp's fills with raindrops until the next sun flash. (On a phone held
  // on its side the bar's band is too narrow for the two: they stand at the sky's right edge instead, see `data-side-pills`.)
  // (once the stage is over the bar settles: no pills, no combo)
  const over = s.status !== 'playing';
  const powers: Array<{ id: string; left: number }> = short || over ? [] : [
    { id: 'beam', left: ring(s.rocket.power / MAX_POWER) },
    { id: 'flash', left: ring(flashShare(s)) },
  ];
  if (!over && s.power.magnet > 0) powers.push({ id: 'magnet', left: Math.min(1, s.power.magnet / POWER_STEPS.magnet) });
  if (!over && s.power.slow > 0) powers.push({ id: 'slow', left: Math.min(1, s.power.slow / POWER_STEPS.slow) });
  if (!over && s.power.double > 0) powers.push({ id: 'double', left: Math.min(1, s.power.double / POWER_STEPS.double) });
  return {
    score: s.score,
    goal: g ? { ...g, label: t.goalShort } : null,
    timeLeft: null,
    combo: !over && s.combo > 1 ? multiplier(s) : 0,
    lives: s.rocket.bubbles,
    spare: 0,
    powers,
    power: s.rocket.power, beam: s.rocket.beam, flashes: s.rocket.flashes, charge: flashShare(s),
    ...(s.cfg.mode === 'endless' ? { detail: t.wave(Math.max(1, s.wave + 1)) } : {}),
  };
}

/** What the start panel shows of the camp: the rocket and its pilot, the clouds of this sky, and the hangar's key. */
function Crew({ t, locale, save, paint, clouds, onCamp }: { t: GuardiansStrings; locale: Locale; save: Save; paint: PaintId; clouds: readonly Exclude<GameState['enemies'][number]['kind'], 'boss'>[]; onCamp(): void }) {
  return (
    <div className="flex flex-col gap-2">
      {/* (on the narrowest phones the camp's key takes a line of its own) */}
      <div className="flex flex-wrap items-center gap-3">
        {/* (the smallest phones held sideways have no width for the picture and the drops: they are in the hangar) */}
        <Art size={56} className="slim:hidden max-[359px]:hidden" draw={(ctx, size, pal) => drawRocket(ctx, save.rocket, pal.paint[paint], save.pilot, size * 0.72, pal, 0, save.parts)} />
        <p className="min-w-20 flex-1 text-small font-bold text-muted-foreground">
          <span className="block">{t.intro.rocket}: <b className="text-foreground">{ROCKET_NAMES[save.rocket][locale]}</b></span>
          <span className="block">{t.intro.pilot}: <b className="text-foreground">{PILOT_NAMES[save.pilot][locale]}</b><span className="slim:hidden"> · {t.intro.drops(save.drops)}</span></span>
        </p>
        <Button type="button" variant="secondary" size="sm" className="min-h-11" leading={partWaits(save) ? <ChevronsUp aria-hidden /> : undefined} onClick={onCamp}>{t.intro.camp}</Button>
      </div>
      {clouds.length > 0 && (
        // (a phone on its side has no height for them: the panel keeps to the goal and the keys there)
        <div className="short:hidden">
          <p className="text-caption font-extrabold tracking-wide text-muted-foreground uppercase max-sm:sr-only">{t.intro.clouds}</p>
          <ul className="mt-1 max-sm:mt-0 flex flex-wrap gap-x-3 gap-y-1">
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
 * words and sounds. On a phone held sideways the field lies on its side (render/renderer.ts) and the ways
 * of keys, stick and finger are the screen's. The rocket follows the mouse, moves along with a sliding finger (which
 * never has to cover it), or flies under the arrow keys or a gamepad's stick; the beams fire by themselves; a click, Space, the pad's A or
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
  // (the dialog is fetched at the first press and stays for the next)
  const [campSeen, setCampSeen] = useState(false);
  const [gave, setGave] = useState(0);
  const [news, setNews] = useState<News | null>(null);
  const session = useRef<Session<GameState, HudState> | null>(null);
  const bot = useRef<((s: GameState) => void) | null>(null);
  useEffect(() => {
    if (!props.autopilot || bot.current) return;
    let on = true;
    void import('../engine/bot').then((m) => { if (on) bot.current = m.botMove; });
    return () => { on = false; };
  }, [props.autopilot]);

  const still = useStill();
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new GuardiansRenderer(cv, pal), readPalette, (r) => { r.setLook(paint); r.setCrew(save.rocket, save.pilot, save.parts); r.onDodge = () => sound.near(); });
  const coarse = useCoarsePointer();
  useEffect(() => { renderer.current?.setLook(paint); renderer.current?.setCrew(save.rocket, save.pilot, save.parts); }, [renderer, paint, save.rocket, save.pilot, save.parts]);

  /** The first stage, until it is won: a finger or a key shows how to steer (a file apart, only for it). */
  const hint = useRef<ReturnType<typeof FirstHint> | null>(null);
  const guide = levelId === 'u1-1' && !props.autopilot;
  useEffect(() => {
    if (!guide) return;
    let on = true;
    void import('./first').then((m) => { if (on) hint.current = m.firstHint(coarse); }, () => {});
    return () => { on = false; hint.current?.stop(); hint.current = null; };
  }, [guide, coarse]);

  const short = useShortScreen();
  // the sun flash's key lies over the lower right corner on a touch screen: the field keeps clear of it
  useEffect(() => { renderer.current?.setKeyRoom(coarse ? KEY_ROOM.w : 0, coarse ? KEY_ROOM.h : 0, short ? KEY_ROOM.side : coarse ? KEY_ROOM.w : 0); }, [renderer, coarse, short]);
  const describe = (s: GameState, paused: boolean): string => t.boardLabel({
    wave: Math.max(1, s.wave + 1), waves: s.cfg.waves?.length ?? 0, left: Math.max(0, s.left), bubbles: s.rocket.bubbles, power: s.rocket.power,
    beam: BEAM_NAMES[s.rocket.beam][locale], flashes: s.rocket.flashes, score: s.score, boss: s.boss ? BOSS_NAMES[s.boss.id]![locale] : '', paused,
  });

  // the rocket as the camp has it, and on a stage lost again and again with the parts it is lent
  const flies = (kept: Save) => loadoutOf(level ? lent(kept, stageNumber(level.id), props.help ?? 0) : kept);
  const rocketNow = useRef(flies);
  rocketNow.current = flies;

  const game = useGameSession<GameState, GameEvent, HudState>({
    props, t, sound,
    create: (seed) => {
      const loadout = flies(readGameSave(GAME_ID, readSave));
      return createGame(level ? configFromLevel(level, loadout, seed, props.help) : configForEndless(difficulty, seed, loadout));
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
      // (the ways are the screen's: on a field that lies on its side „right” is towards the clouds)
      if (hx || hy || s.input.hx || s.input.hy) { if (renderer.current?.turned) hold(s, hy, -hx); else hold(s, hx, hy); }
    },
    // (the simulated player is a file apart, fetched only when it is asked to play)
    bot: (s) => bot.current?.(s),
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => readHud(s, t, short),
    sameHud,
    settleHud: (h) => ({ ...h, ...settledStandardHud(h) }),
    describe,
    boosts: { kinds: BOOSTS, apply: applyBoosts },
    onRun: () => { renderer.current?.reset(); setGave(0); setNews(null); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now);
      for (const e of events) {
        switch (e.type) {
          case 'block': sound.block(); break;
          case 'cheer': sound.giggle(e.combo); if (e.combo === 4 || e.combo === 8 || e.combo === 16) io.cheer(); break;
          case 'pick':
            if (e.kind === 'drop') { sound.drop(); break; }
            io.cheer();
            if (e.kind === 'shield' || e.kind === 'magnet' || e.kind === 'slow' || e.kind === 'double') { sound.power(e.kind); io.shout(t.call.gift[e.kind], 'info'); io.say(t.say.gift[e.kind], true); }
            else if (e.changed) { sound.beam(); io.shout(BEAM_NAMES[e.beam][locale], 'super'); io.say(t.say.newBeam(BEAM_NAMES[e.beam][locale], e.power), true); }
            else { sound.power(); io.shout(t.call.power(e.power), 'info'); io.say(t.say.power(e.power), true); }
            break;
          case 'charged': sound.charged(); io.shout(t.call.flashReady, 'info'); io.say(t.say.flashReady(e.flashes), true); break;
          case 'bump':
            sound.bump();
            if (e.left === 1) io.shout(t.call.lastBubble, 'danger');
            if (e.left > 0) io.say(t.say.bump(e.left), true);
            break;
          case 'flash': sound.flash(); io.say(t.say.flash(s.rocket.flashes), true); break;
          case 'noflash': sound.knock(); break;
          case 'tell': sound.tell(); break;
          case 'bored': io.shout(t.call.bored, 'info'); io.say(t.say.bored, true); break;
          case 'wind': sound.wind(); io.shout(t.call.wind, 'danger'); io.say(t.say.wind(e.dir, !!renderer.current?.turned), true); break;
          case 'waveStart':
            // (a stage lost before begins with a hand, and says so)
            if (!e.wave && s.cfg.help) { const given = t.easier.given(s.cfg.loadout.bubbles - loadoutOf(readGameSave(GAME_ID, readSave)).bubbles); io.shout(given, 'super'); io.say(given, true); }
            // (a big cloud's name stands large over the sky; beside the bar only where its picture has not come yet)
            if (e.kind === 'boss') { sound.warn(); const name = BOSS_NAMES[e.boss]![locale]; if (!renderer.current?.announce(name, now)) io.shout(name, 'danger'); io.say(t.say.boss(BOSS_NAMES[e.boss]![locale]), true); }
            // (the last wave of a stage is the largest: a word, so it is met as a feast)
            else if (e.kind === 'form') { if (e.wave && e.wave + 1 === s.cfg.waves?.length) { io.shout(t.call.lastWave, 'super'); io.say(t.call.lastWave); } }
            else { if (e.kind === 'bonus') sound.power(); else sound.warn(); io.shout(t.call.twist[e.kind], e.kind === 'bonus' ? 'super' : 'danger'); io.say(t.say.twist[e.kind], true); }
            break;
          case 'wave':
            if (s.status === 'playing') { sound.cleared(); io.shout(t.call.waveDone, 'super'); io.say(t.say.waveDone(e.wave + 1, s.cfg.waves?.length ?? 0), true); io.cheer(); }
            break;
          case 'phase': sound.warn(); io.shout(t.call.phase(e.phase + 1), 'danger'); io.say(t.say.phase(BOSS_NAMES[e.boss]![locale], e.phase + 1), true); break;
          case 'weak': if (e.on) { sound.laugh(); io.shout(t.call.laughs, 'super'); if (s.boss) io.say(t.say.laughs(BOSS_NAMES[s.boss.id]![locale])); } break;
          case 'bossDown': sound.bossDown(); io.say(t.say.bossDown(BOSS_NAMES[e.boss]![locale]), true); io.cheer(); break;
          case 'won': case 'lost': {
            if (e.type === 'won') sound.win(events.some((x) => x.type === 'bossDown') ? 1 : 0); else sound.lose();
            // what the run gathered goes home to the camp, won or not; a first finish and new stars give more
            const result = { stage: level ? stageNumber(level.id) : 0, won: e.type === 'won', stars: adventureStars(s), drops: s.drops };
            const kept = readGameSave(GAME_ID, readSave);
            const after = applyRewards(kept, result);
            setGave(after.won.total);
            const fresh = level && result.won ? newsOf?.(kept, after.save, level.id, result.stars, locale) : null;
            setNews(fresh ?? null);
            if (fresh?.call) { sound.fresh(); io.shout(fresh.call, 'gold'); }
            setSave((prev) => applyRewards(prev, result).save);
            break;
          }
          default:
        }
      }
    },
    draw: (s, alpha, now) => {
      const r = renderer.current;
      r?.draw(s, alpha, now);
      if (r && session.current?.live()) hint.current?.draw(r, s, now);
    },
    onKeyDown: (e, s) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'a' || k === 'd' || k === 'w' || k === 's') return true;
      if (k === ' ' || k === 'Enter') {
        if (e.target instanceof HTMLElement && e.target.closest('button')) return false;
        // (one press is one flash, and only over a sky that has begun: held down, it used them all up in seconds)
        if (!e.repeat && session.current?.live()) flash(s);
        return true;
      }
      return false;
    },
    onPad: (button, s) => { if (button === 'a' && session.current?.live()) flash(s); },
    spaceActs: true,
  });
  session.current = game;

  // a sky past the first: what its clouds wear is a file apart, and the start panel's small pictures are drawn again
  // once it has come
  const [, setFar] = useState(false);
  const farSky = !!level && level.sky > 0;
  useEffect(() => {
    if (!farSky) return;
    let on = true;
    void wantFarSkies().then(() => { if (on) setFar(true); });
    return () => { on = false; };
  }, [farSky]);

  // the run waiting behind the start panel takes the rocket as the camp has it now
  useEffect(() => {
    const s = game.state();
    if (!s || game.phase !== 'intro') return;
    equip(s, rocketNow.current(save));
    game.refresh();
  }, [game, save]);
  // (the pills change their place as the phone turns)
  useEffect(() => { session.current?.refresh(); }, [short]);

  // The board under the mouse or a finger. The mouse leads the rocket: it flies to the pointer, and a click is the sun
  // flash. A finger slides anywhere and the rocket moves by as much, so the finger never covers it; a short tap sends
  // the rocket to stand just above the place tapped.
  const fingers = useRef(new Fingers());
  /** How far the slide of the finger that has the rocket has been followed, on the page. */
  const slid = useRef({ id: -1, x: 0, y: 0 });
  useEffect(() => { if (game.phase === 'paused') fingers.current.clear(); }, [game.phase]);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    sound.unlock();
    const s = game.state();
    const r = renderer.current;
    if (!s || !r) return;
    const p = boardPoint(e);
    if (e.pointerType === 'mouse') {
      if (game.armed()) steerTo(s, r.fieldX(p.x, p.y), r.fieldY(p.x, p.y));
      if (game.live()) flash(s);
      return;
    }
    capture(e);
    if (fingers.current.press(e)) slid.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    const p = boardPoint(e);
    if (e.pointerType === 'mouse') {
      if (e.target === e.currentTarget || e.target === canvas.current) steerTo(s, r.fieldX(p.x, p.y), r.fieldY(p.x, p.y));
      return;
    }
    const f = fingers.current.move(e);
    if (!f) return;
    // (a finger that takes over brings the slide it has made so far)
    const from = slid.current.id === e.pointerId ? slid.current : f;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    // (a little faster than the finger, so a thumb crosses the field without lifting)
    nudge(s, r.slideX(dx, dy) * 1.25, r.slideY(dx, dy) * 1.25);
    slid.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const f = fingers.current.lift(e);
    if (f) fingers.current.next(e);
    const s = game.state();
    const r = renderer.current;
    if (!f || f.moved || e.timeStamp - f.at >= 350 || !s || !r || !game.armed()) return;
    const p = boardPoint(e);
    steerTo(s, r.fieldX(p.x, p.y), r.fieldY(p.x, p.y) - 1.3);
  };
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => { if (fingers.current.lift(e)) fingers.current.next(e); };

  const flashNow = () => { const s = game.state(); if (s && game.live()) flash(s); };

  const { phase, hud, outcome } = game;
  const powers = useMemo(() => ({
    beam: { icon: BEAM_ICON[hud.beam], name: t.pill.power(hud.power), look: PILL.beam },
    flash: { icon: <Lightbulb aria-hidden />, name: `×${hud.flashes}`, look: PILL.flash },
    magnet: { icon: <Magnet aria-hidden />, name: t.pill.magnet, look: PILL.magnet },
    slow: { icon: <Snowflake aria-hidden />, name: t.pill.slow, look: PILL.slow },
    double: { icon: 'x2', name: t.pill.double, look: PILL.double },
  }), [t, hud.beam, hud.power, hud.flashes]);

  const waves = level?.waves.length ?? 0;
  // behind the start panel the rocket may still change (a part bought in the hangar, another rocket): the board is
  // described as it stands now, not as it was when the run was made
  const waiting = phase === 'intro' ? game.state() : null;
  const introLabel = waiting ? describe(waiting, false) : null;
  const openCamp = () => { setCampSeen(true); setCamp(true); };
  const start = () => { const s = game.state(); if (s) equip(s, flies(readGameSave(GAME_ID, readSave))); game.start(); };
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = level ? [t.starFinish, t.starBumps, t.starScore(level.par)] : undefined;
  return (
    <GameStage gameId={GAME_ID} bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={introLabel ?? game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'sori' }}
          combo={t.combo} lives={{ icon: <Circle aria-hidden />, label: t.bubbles }} powers={powers}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {game.coarse && game.canPause && (
        <Suspense fallback={null}><FlashKey label={t.flashKey} count={hud.flashes} onFlash={flashNow} /></Suspense>
      )}
      {short && phase !== 'intro' && phase !== 'over' && (
        // a phone on its side: the beam's power and the sun flashes stand at the sky's right edge, over the flash's key,
        // where the field leaves a column free (`KEY_ROOM.side`), as the bar's band has no room for them
        <div data-side-pills className={cn('pointer-events-none absolute right-[max(--spacing(2),env(safe-area-inset-right))] flex flex-col items-end gap-2', game.coarse ? 'bottom-[calc(max(--spacing(4),env(safe-area-inset-bottom))_+_--spacing(21))]' : 'bottom-[max(--spacing(4),env(safe-area-inset-bottom))]')}>
          <PowerChip icon={BEAM_ICON[hud.beam]} name={t.pill.power(hud.power)} left={ring(hud.power / MAX_POWER)} still={game.still} look={PILL.beam} />
          <PowerChip icon={<Lightbulb aria-hidden />} name={`×${hud.flashes}`} left={ring(hud.charge)} still={game.still} look={PILL.flash} />
        </div>
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="sori"
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(waves) },
            ...(level.boss ? [{ icon: <TrophyIcon />, text: t.goalBoss(BOSS_NAMES[level.sky]![locale]) }] : []),
          ] : undefined}
          stars={starRules}
          about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }} boosts={game.offers}
          extra={<Crew t={t} locale={locale} save={save} paint={paint} clouds={level ? level.clouds.filter((k) => k !== 'boss') as never : []} onCamp={openCamp} />}
          onStart={start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} news={news?.line} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="sori"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost.title, hint: partWaits(save) ? `${t.partWaits(save.drops)} ${t.lost.hint}` : gave > 0 ? `${t.lost.hint} ${t.gave(gave)}` : t.lost.hint, tell: 'guardians.home', advice: t.lost.hint, icon: <House aria-hidden />,
            // (with drops for a part, the hangar opens right here; its key stays once it has been used, as the focus comes back to it)
            more: partWaits(save) || campSeen ? { label: t.intro.camp, leading: <Rocket aria-hidden />, onPress: openCamp } : undefined }}
          extra={news?.tile ?? { label: t.stats.drops, value: gave, icon: <Droplet aria-hidden />, tone: 'blue' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
      {campSeen && (
        <Suspense fallback={null}>
          <HangarDialog open={camp} onOpenChange={setCamp} locale={locale} title={t.intro.camp} about={t.intro.campAbout} />
        </Suspense>
      )}
    </GameStage>
  );
}
