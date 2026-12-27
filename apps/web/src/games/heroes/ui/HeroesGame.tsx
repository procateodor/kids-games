import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Award, Coins, Moon, Tent, UserPlus } from 'lucide-react';
import { selectLevelRecord, useGamificationStore } from '@/platform/gamification';
import { ClockIcon, StarIcon, TargetIcon, TrophyIcon, cn } from '@poiana/ui';
import { CampKey } from '../../kit/CampLine';
import { GameStage } from '../../kit/GameStage';
import { ARROWS, SPACE, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { readGameSave, useGameSave } from '../../kit/save';
import { useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { Sign } from '../../kit/signs';
import { DEFAULT_DIFFICULTY, type GameProps, type Locale } from '../../kit/types';
import { configForEndless, configFromLevel, equip } from '../engine/config';
import { BOSSES, GRUMPS, HEROES, teamPower } from '../engine/data';
import { HERO_X, STEP_MS, bestTeam, canRelease, createGame, goodMoment, grumpsUp, place, placed, ready, release, setAuto, setSpeed, skipFeast, tick, unplace, wasted } from '../engine/game';
import { LEVELS, levelById, stageNumber } from '../engine/levels';
import { BOSS_NAMES, GRUMP_NAMES, HERO_NAMES, SPECIAL_NAMES } from '../engine/names';
import { applyRewards, gentle, keepLineup, ownedIds, readSave, teamOf, type Rewards, type Save } from '../engine/save';
import { adventureStars, goalProgress, outcomeOf } from '../engine/scoring';
import type { Family, GameEvent, GameState, GrumpId, HeroId, LevelDef, Unit } from '../engine/types';
import { wantFarArt } from '../render/art';
import { readPalette } from '../render/palette';
import { HeroesRenderer } from '../render/renderer';
import { STRINGS, type HeroesStrings } from '../strings';
import { GrumpArt, HeroArt } from './Art';
import { FamSign, FamilyWheel } from './Family';
import { focused, moveFocus } from './nav';
import { PlaceBoard } from './PlaceBoard';
import { useQuietly } from '../camp/quiet';
import type { Portraits as PortraitsPart, Slot } from './Portraits';
import type { News, adviceText as AdviceText, newsOf as NewsOf, teamWaits as TeamWaits } from './news';
import { HeroesSound } from './sound';
import { UPRIGHT, useMedia } from './useMedia';

export type HeroesGameProps = GameProps;

export const GAME_ID = 'eroii';

/** What a win has to tell and what the camp would do next (ui/news.tsx), asked for as the game's file comes: neither is in the way of a start. */
let newsOf: typeof NewsOf | null = null;
let adviceText: typeof AdviceText | null = null;
let teamWaits: typeof TeamWaits | null = null;
const newsComes = import('./news').then((m) => { newsOf = m.newsOf; adviceText = m.adviceText; teamWaits = m.teamWaits; }, () => {});

/** The portraits of a match, asked for as the game's file comes: they are first shown well after the start (the 3-2-1, then the grid). */
let Portraits: typeof PortraitsPart | null = null;
const wantPortraits = (): void => { if (!Portraits) void import('./Portraits').then((m) => { Portraits = m.Portraits; }, () => {}); };
wantPortraits();
/** The camp's screens in their dialog, a file apart (they are not part of a match): asked for quietly once the start card stands, so that its key opens at once on a slow net too. */
const fetchCamp = () => import('./CampDialog');
const CampDialog = lazy(() => fetchCamp().then((m) => ({ default: m.CampDialog })));

/** How long a word about a moment keeps its place beside the bar, in steps. */
const HOLD = 90;

/** The keys that place the team and release the specials, as the start panel shows them. */
const KEY_CAPS = [ARROWS, ['Enter'], ['1', '…', '5'], [SPACE]] as const;
const AXIS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** The bar's readings, and beside the usual ones what the keys over the picture show: the grid while the team is placed, the portraits in a match. */
interface HudState extends StandardHudState { stage: 'place' | 'match'; grid: string; /** The seconds the third star still leaves (0: it is out of reach, or there is none). */ star: number; slots: readonly Slot[]; auto: boolean; speed: 1 | 2; rev: string }
const EMPTY_HUD: HudState = { ...EMPTY_STANDARD_HUD, stage: 'place', grid: '', star: 0, slots: [], auto: false, speed: 1, rev: '' };
const sameHud = (a: HudState, b: HudState): boolean => sameStandardHud(a, b) && a.rev === b.rev;

const unitOf = (s: GameState, id: number): Unit | undefined => s.units.find((u) => u.id === id);
const share = (u: Unit): number => Math.max(0, Math.min(100, Math.round((100 * u.hp) / u.max)));
function slotsOf(s: GameState): Slot[] {
  const out: Slot[] = [];
  for (let i = 0; i < s.team.length; i++) {
    const u = unitOf(s, s.team[i]!);
    if (!u || !u.hero) continue;
    // (in steps of five: the keys are drawn again a few times a second, not sixty)
    const full = canRelease(s, i);
    out.push({
      hero: u.hero, spark: Math.min(100, Math.floor(u.spark / 5) * 5), pep: Math.ceil(share(u) / 5) * 5, state: !u.alive ? 'resting' : u.dazeT > 0 ? 'dazed' : full ? 'ready' : 'filling',
      // the little hint: a good moment (a second into it), or a special that would go into nothing
      moment: !full ? '' : goodMoment(s, i) ? 'good' : wasted(s, i) ? 'weak' : '',
    });
  }
  return out;
}

/** How much of the stage's sulk is gone, in percent: the bar moves with every move that cheers, not only as a Grump is won over. */
export function cheerOf(s: GameState): number {
  let gone = s.cheered;
  let left = 0;
  for (const u of s.units) if (u.side === 1 && u.alive) { left++; if (u.grump !== 'mini') gone += 1 - share(u) / 100; }
  return left ? Math.min(98, Math.floor((50 * gone) / Math.max(1, s.total)) * 2) : 100;
}
/** The last seconds of a match, when its clock is shown. */
const LAST_SEC = 15;

export function readHud(s: GameState, t: HeroesStrings): HudState {
  const g = goalProgress(s);
  // (once the stage is over the keys over the picture are gone: the bar settles)
  const slots = s.status === 'playing' && s.stage === 'match' && !s.feast ? slotsOf(s) : [];
  const grid = s.grid.join(',');
  // the clock counts what the child plays for: the third star's time while it lasts; then nothing, until the match itself
  // is about to end (it ran out and jumped to a higher number: a child thought the time had begun again). The tower has its clock all along
  const left = Math.ceil(s.clock / 60);
  const star = Math.max(0, Math.ceil(s.cfg.parSec - s.timeMs / 1000));
  return {
    score: s.score,
    goal: g ? { value: cheerOf(s), max: 100, label: t.goalShort } : null,
    timeLeft: star || (g && left > LAST_SEC) ? null : left,
    combo: 0, lives: null, spare: 0, powers: [],
    stage: s.stage, grid, star, slots, auto: s.auto, speed: s.speed,
    rev: `${s.stage}|${grid}|${star}|${s.auto ? 1 : 0}${s.speed}|${slots.map((p) => `${p.hero}${p.spark}.${p.pep}${p.state}${p.moment}`).join('|')}`,
    ...(s.cfg.mode === 'endless' ? { detail: t.floor(s.floor) } : {}),
  };
}

/** The specials' names in one language, for the banner on the picture. */
const specialNames = (locale: Locale): Partial<Record<HeroId, string>> => Object.fromEntries(Object.entries(SPECIAL_NAMES).map(([id, n]) => [id, n[locale]]));
const nameOf = (u: Unit, locale: Locale): string => (u.boss >= 0 ? BOSS_NAMES[u.boss]![locale] : u.hero ? HERO_NAMES[u.hero][locale] : GRUMP_NAMES[u.grump || 'mof'][locale]);

const HEADING = 'text-caption font-extrabold tracking-wide text-muted-foreground uppercase max-sm:sr-only';

/** What the start panel shows of the match to come: the rivals with their families, the team as it stands, its power beside the stage's, and the camp's key. */
function Lineup({ t, locale, save, level, grid, power, onCamp }: { t: HeroesStrings; locale: Locale; save: Save; level: LevelDef | undefined; grid: readonly (HeroId | '')[]; power: number; onCamp(): void }) {
  const kinds: Array<{ kind: GrumpId; boss: number; fam: Family; n: number; name: string }> = [];
  if (level) {
    for (const r of level.rivals) {
      const boss = r.kind === 'boss' ? level.bossId : -1;
      const at = kinds.find((k) => k.kind === r.kind);
      if (at) at.n++;
      else kinds.push({ kind: r.kind, boss, fam: boss >= 0 ? BOSSES[boss]!.fam : GRUMPS[r.kind].fam, n: 1, name: boss >= 0 ? BOSS_NAMES[boss]![locale] : GRUMP_NAMES[r.kind][locale] });
    }
  }
  const team = grid.filter((id): id is HeroId => !!id);
  const weak = !!level && power < level.power * 0.9;
  return (
    // (on a phone the goal under this is to be seen without scrolling: no headings there, the wheel waits on the grid's card)
    <div className="flex flex-col gap-2 max-sm:gap-1.5" data-lineup>
      {kinds.length > 0 && (
        <div>
          <p className={cn(HEADING, 'short:sr-only')}>{t.intro.rivals}</p>
          <ul className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 max-sm:mt-0">
            {kinds.map((k) => (
              <li key={k.kind} className="flex items-center gap-1 text-caption font-bold text-foreground">
                <GrumpArt kind={k.kind} boss={k.boss} size={30} />
                <FamSign fam={k.fam} className="size-3.5" />
                <span className="slim:sr-only">{k.name}{k.n > 1 ? ` ×${k.n}` : ''}</span>
                {k.n > 1 && <span aria-hidden className="hidden slim:inline">×{k.n}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <div className="min-w-0 flex-1 slim:hidden">
          <p className={HEADING}>{t.intro.team}</p>
          <ul className="flex items-center gap-0.5 max-[389px]:gap-0 max-[389px]:-space-x-1.5" aria-label={team.map((id) => HERO_NAMES[id][locale]).join(', ')}>
            {team.map((id) => (
              <li key={id} className="relative">
                <HeroArt id={id} size={36} />
                <FamSign fam={HEROES[id].fam} className="absolute top-0 right-0 size-3" />
              </li>
            ))}
          </ul>
        </div>
        <FamilyWheel locale={locale} title={t.wheel.title} cheers={t.wheel.cheers} className="size-12 max-sm:hidden short:hidden" />
        <CampKey waits={!!teamWaits?.(save)} onCamp={onCamp}>{t.intro.camp}</CampKey>
        {/* (the smallest phones held sideways have room beside the camp's key for the power alone) */}
        <p className="basis-full text-small leading-snug font-bold text-muted-foreground slim:-order-1 slim:min-w-0 slim:flex-1 slim:basis-0" data-power>
          <span className="block">{t.intro.power}: <b className={weak ? 'text-warning-text' : 'text-foreground'}>{power}</b>{level && <> · {t.intro.recommended} <b className="text-foreground">{level.power}</b></>}</span>
          {/* under the recommended power: the one thing that would help most */}
          {weak ? <span className="block text-caption slim:hidden" data-advice><span className="max-sm:sr-only short:hidden">{t.intro.weak} </span>{adviceText?.(save, t, locale)}</span> : !level && <span className="block text-caption short:hidden">{t.intro.tower}</span>}
          <span className={cn('block text-caption low:sr-only slim:hidden', weak && 'max-sm:hidden short:hidden')}>{t.intro.coins(save.coins)}</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Heroes of the Meadow („Eroii Poienii”, D-197): the kit's session (kit/session.ts) run on this game's engine, picture,
 * words and sounds. The child places up to five heroes on a grid of three by three (drag, tap and tap, or a cursor of
 * the arrows or a gamepad; „B” is the best team), then the match plays by itself; a portrait whose spark is full glows,
 * and a press (or its number, or the pad's A) releases the special. „Auto” releases them by itself; ×1/×2 sets the
 * pace. What a stage gives goes to the camp's save.
 */
export function HeroesGame(props: HeroesGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new HeroesSound(lvl));
  const [save, setSave] = useGameSave(GAME_ID, readSave);
  const [camp, setCamp] = useState(false);
  // (the dialog is there from the first press and stays for the next)
  const [campSeen, setCampSeen] = useState(false);
  useQuietly(fetchCamp);
  const [gave, setGave] = useState<Rewards | null>(null);
  const [news, setNews] = useState<News | null>(null);
  const [picked, setPicked] = useState<HeroId | null>(null);
  const [byKeys, setByKeys] = useState(false);
  // (the start panel is there before the camp's advice: said as soon as it has come)
  const [, setTold] = useState(false);
  useEffect(() => { if (!adviceText) void newsComes.then(() => setTold(true)); }, []);
  const session = useRef<Session<GameState, HudState> | null>(null);
  /** The first stage, until it is won: a hand shows the first glowing face. */
  const [first] = useState(() => !!level && level === LEVELS[0] && !selectLevelRecord(useGamificationStore.getState().data, GAME_ID, level.id)?.completed);
  const bot = useRef<((s: GameState) => void) | null>(null);
  /** The step until which a word about a moment (a Grump puffing up, a moment well caught) is not replaced by „a spark is ready”. */
  const hold = useRef(0);
  useEffect(() => {
    if (!props.autopilot || bot.current) return;
    let on = true;
    void import('../engine/bot').then((m) => { if (on) bot.current = m.botMove; });
    return () => { on = false; };
  }, [props.autopilot]);

  const still = useStill();
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new HeroesRenderer(cv, pal), readPalette, (r) => { r.setNames(specialNames(locale)); r.onLand = () => sound.land(); });
  useEffect(() => { renderer.current?.setNames(specialNames(locale)); }, [renderer, locale]);
  const upright = useMedia(UPRIGHT);
  const big = useMedia('(min-width: 360px)');
  // (a small upright phone: the grid's card is laid out low, so the field above it is still seen)
  const tight = useMedia('(orientation: portrait) and (max-height: 700px)');

  const describe = (s: GameState, paused: boolean): string => {
    const heroes = s.stage === 'place'
      ? s.grid.flatMap((id, i) => (id ? [{ name: HERO_NAMES[id][locale], column: t.columns[i % 3]!, row: t.rows[Math.floor(i / 3)]!, pep: 100, spark: 0, resting: false }] : []))
      : s.team.flatMap((id) => {
        const u = unitOf(s, id);
        return u ? [{ name: nameOf(u, locale), column: t.columns[Math.max(0, HERO_X.indexOf(u.hx as 4))]!, row: t.rows[Math.round(u.hy)] ?? t.rows[1], pep: share(u), spark: Math.round(u.spark), resting: !u.alive }] : [];
      });
    const rivals = s.units.filter((u) => u.side === 1 && u.alive).map((u) => ({ name: nameOf(u, locale), row: t.rows[Math.round(u.hy)] ?? t.rows[1], sulk: share(u) }));
    const sparks = s.stage === 'match' ? s.team.flatMap((id, i) => (canRelease(s, i) ? [nameOf(unitOf(s, id)!, locale)] : [])) : [];
    return t.boardLabel({ stage: s.stage, heroes, rivals, ready: sparks, clock: Math.ceil(s.clock / 60), floor: s.cfg.mode === 'endless' ? s.floor : 0, auto: s.auto, paused });
  };

  const game = useGameSession<GameState, GameEvent, HudState>({
    props, t, sound,
    feasted: true, // (the stage has its own two seconds of cheer)
    create: (seed) => {
      const kept = readGameSave(GAME_ID, readSave);
      const team = teamOf(kept);
      const s = createGame(level ? configFromLevel(level, team, seed, gentle(kept, stageNumber(level.id))) : configForEndless(difficulty, seed, team));
      setAuto(s, kept.auto);
      setSpeed(s, kept.fast ? 2 : 1);
      return s;
    },
    stepMs: (s) => STEP_MS / s.speed,
    unhurried: true,
    tick,
    // (the simulated player is a file apart, fetched only when it is asked to play)
    bot: (s) => bot.current?.(s),
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => readHud(s, t),
    sameHud,
    settleHud: (h) => ({ ...h, ...settledStandardHud(h), slots: [], rev: 'over' }),
    describe,
    onRun: () => { renderer.current?.reset(); hold.current = 0; setGave(null); setNews(null); setPicked(null); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now);
      const teller = (e: { boss: number; grump: GrumpId }): string => (e.boss >= 0 ? BOSS_NAMES[e.boss]![locale] : GRUMP_NAMES[e.grump][locale]);
      for (const e of events) {
        switch (e.type) {
          case 'go':
            sound.go();
            io.say(t.say.go(s.team.length), true);
            // whoever stood where is kept for the next stage
            setSave((prev) => keepLineup(prev, s.grid));
            break;
          case 'move': sound.move(e.role); break;
          case 'ready':
            // (a word about a moment stays beside the bar for a second and a half: a spark that fills meanwhile only chimes)
            if (!s.auto) { sound.ready(); if (s.step >= hold.current) io.shout(t.call.ready, 'info'); io.say(t.say.ready(HERO_NAMES[e.hero][locale], SPECIAL_NAMES[e.hero][locale], e.slot + 1), s.step >= hold.current); }
            break;
          case 'special': if (e.weak) sound.weak(); else sound.special(HEROES[e.hero].role); io.say(t.say.special(HERO_NAMES[e.hero][locale], SPECIAL_NAMES[e.hero][locale]), true); break;
          case 'mirror': io.shout(t.call.mirror, 'danger'); io.say(t.say.mirror(e.kind), true); break;
          // a Grump tells its move: the moment to catch (a boss, or an ordinary Grump once a stage)
          case 'tell': hold.current = s.step + HOLD; sound.tell(); io.shout(e.boss < 0 && e.great ? t.call.tellGreat : t.call.tell, 'danger'); io.say(t.say.tell(teller(e), e.great), true); break;
          case 'pattern': io.say(t.say.pattern(teller(e), e.soft, e.heart), e.heart); break;
          case 'hush':
            sound.hush();
            // (stopped by a special released in time: „well caught” says it)
            if (!events.some((x) => x.type === 'caught' && x.how === 'stop')) { io.shout(t.call.hush, 'super'); io.say(t.say.hush(teller(e)), true); io.cheer(); }
            break;
          case 'caught': hold.current = s.step + HOLD; sound.caught(); io.shout(t.call.caught, 'super'); io.say(t.say.caught[e.how](HERO_NAMES[e.hero][locale]), true); io.cheer(); break;
          case 'weak': hold.current = s.step + HOLD; io.shout(t.call.weak, 'info'); io.say(t.say.weak(HERO_NAMES[e.hero][locale]), true); break;
          case 'gone':
            sound.giggle(e.boss >= 0);
            io.cheer();
            io.say(t.say.gone(e.boss >= 0 ? BOSS_NAMES[e.boss]![locale] : GRUMP_NAMES[e.grump][locale], grumpsUp(s)), e.boss >= 0);
            break;
          case 'rest': sound.yawn(); io.shout(t.call.rest(HERO_NAMES[e.hero][locale]), 'danger'); io.say(t.say.rest(HERO_NAMES[e.hero][locale]), true); break;
          case 'wake': sound.up(); io.shout(t.call.up(HERO_NAMES[e.hero][locale]), 'info'); io.say(t.say.up(HERO_NAMES[e.hero][locale]), true); break;
          case 'floor': sound.floor(); io.shout(e.rest ? t.call.breather : t.call.floor(e.floor + 1), 'super'); io.say(t.say.floor(e.floor, e.rest), true); io.cheer(); break;
          // the last one is cheered up: the feast begins (what the stage gives comes at its end)
          case 'clear': sound.win(); io.shout(t.call.won, 'gold'); io.say(t.say.won, true); io.cheer(); break;
          case 'won': case 'lost': {
            if (e.type === 'lost') sound.lose();
            // what the stage gives goes home to the camp: coins, a badge at a first win, a friend who joins
            // (a try not won gives by how far the team got: the Grumps cheered up, and the part of the others' sulk that is gone)
            let gone = s.cheered;
            for (const u of s.units) if (u.side === 1 && u.alive && u.max > 0) gone += 1 - Math.max(0, u.hp) / u.max;
            const result = { stage: level ? stageNumber(level.id) : 0, won: e.type === 'won', stars: adventureStars(s), floors: Math.max(0, s.floor - 1), share: s.total > 0 ? gone / s.total : 0 };
            const after = applyRewards(readGameSave(GAME_ID, readSave), result);
            setGave(after.won);
            const fresh = level && result.won ? newsOf?.(after.save, after.won, locale) : null;
            setNews(fresh ?? null);
            if (fresh?.call) { io.shout(fresh.call, 'gold'); sound.fresh(); }
            setSave((prev) => applyRewards(prev, result).save);
            break;
          }
          default:
        }
      }
    },
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now),
    onKeyDown: (e, s, phase) => {
      if (s.feast && (e.key === ' ' || e.key === 'Enter')) { skipFeast(s); return true; }
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const axis = AXIS[k];
      if (phase !== 'playing') return !!axis;
      if (axis) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); return true; }
      if (s.stage === 'place') {
        if (k === 'b') { best(); return true; }
        return false;
      }
      if (k >= '1' && k <= '5') { fire(Number(k) - 1); return true; }
      if (k === ' ' || k === 'Enter') {
        // (on a key of the picture, Space and Enter press that key)
        if (e.target instanceof HTMLElement && e.target.closest('button')) return false;
        fireFirst();
        return true;
      }
      // (held down, the key's own repeats would flicker it on and off, and write each to the save)
      if (k === 'a') { if (!e.repeat) toggleAuto(); return true; }
      if (k === 's') { if (!e.repeat) toggleSpeed(); return true; }
      return false;
    },
    onPad: (button, s, phase) => {
      if (phase !== 'playing') return;
      const axis = AXIS[button];
      if (axis) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); return; }
      if (button === 'a') {
        const at = focused(wrap.current);
        if (at) at.click(); else moveFocus(wrap.current, 1, 0);
        setByKeys(true);
      } else if (button === 'b') { if (s.stage === 'place') best(); else toggleAuto(); }
    },
    spaceActs: true,
  });
  session.current = game;

  /* ---------- what the keys over the picture do ---------- */

  const placing = (): GameState | null => { const s = game.state(); return s && game.live() && s.stage === 'place' ? s : null; };
  const matching = (): GameState | null => { const s = game.state(); return s && game.live() && s.stage === 'match' ? s : null; };
  const where = (cell: number): [string, string] => [t.columns[cell % 3]!, t.rows[Math.floor(cell / 3)]!];
  const put = (s: GameState, id: HeroId, cell: number) => {
    if (place(s, id, cell)) { sound.place(); game.say(t.say.placed(HERO_NAMES[id][locale], ...where(cell)), true); }
    else { sound.knock(); game.say(t.place.full, true); }
  };
  const off = (s: GameState, cell: number) => {
    const id = s.grid[cell];
    if (id && unplace(s, cell)) { sound.lift(); game.say(t.say.removed(HERO_NAMES[id][locale]), true); }
  };
  /** A cell pressed: the hero in hand goes there; with nobody in hand, whoever stands there is picked up; pressed again, it leaves the grid. */
  const onCell = (cell: number) => {
    const s = placing();
    if (!s) return;
    sound.unlock();
    const there = s.grid[cell];
    if (picked && there === picked) { off(s, cell); setPicked(null); }
    else if (picked) { put(s, picked, cell); setPicked(null); }
    else if (there) { sound.lift(); setPicked(there); game.say(t.place.picked(HERO_NAMES[there][locale]), true); }
    else game.say(t.place.hint, true);
    game.refresh();
  };
  const onPick = (id: HeroId | null) => {
    if (!placing()) return;
    sound.unlock();
    setPicked(id);
    if (id) { sound.lift(); game.say(t.place.picked(HERO_NAMES[id][locale]), true); }
  };
  const onDrop = (id: HeroId, cell: number) => {
    const s = placing();
    if (!s) return;
    if (cell >= 0) put(s, id, cell); else off(s, s.grid.indexOf(id));
    setPicked(null);
    game.refresh();
  };
  function best() {
    const s = placing();
    if (!s) return;
    bestTeam(s);
    sound.place();
    setPicked(null);
    game.say(t.say.best(s.grid.filter((id): id is HeroId => !!id).map((id) => HERO_NAMES[id][locale]).join(', ')), true);
    game.refresh();
  }
  const go = () => {
    const s = placing();
    if (!s) return;
    sound.unlock();
    if (!placed(s)) { sound.knock(); game.say(t.place.none, true); return; }
    setPicked(null);
    ready(s);
    game.refresh();
  };
  function fire(slot: number) {
    const s = matching();
    if (!s) return;
    sound.unlock();
    if (release(s, slot)) game.refresh();
    else { const p = slotsOf(s)[slot]; sound.knock(); if (p) game.say(t.match.portrait(HERO_NAMES[p.hero][locale], SPECIAL_NAMES[p.hero][locale], p.spark, p.state, p.moment), true); }
  }
  function fireFirst() {
    const s = matching();
    if (!s) return;
    // (the one whose moment is good first; one that would go into nothing last)
    let pick = -1;
    let rank = 0;
    for (let i = 0; i < s.team.length; i++) {
      if (!canRelease(s, i)) continue;
      const r = goodMoment(s, i) ? 3 : wasted(s, i) ? 1 : 2;
      if (r > rank) { rank = r; pick = i; }
    }
    if (pick >= 0) fire(pick);
  }
  function toggleAuto() {
    const s = matching();
    if (!s) return;
    const on = !s.auto;
    setAuto(s, on);
    sound.toggle(on);
    game.say(t.say.auto(on), true);
    setSave((prev) => ({ ...prev, auto: on }));
    game.refresh();
  }
  function toggleSpeed() {
    const s = matching();
    if (!s) return;
    const fast = s.speed === 1;
    setSpeed(s, fast ? 2 : 1);
    sound.toggle(fast);
    game.say(t.say.speed(fast ? 2 : 1), true);
    setSave((prev) => ({ ...prev, fast }));
    game.refresh();
  }

  // a land past the first, or the tower: what its Grumps wear and its backdrop are a file apart
  const far = !level || level.unit > 1;
  useEffect(() => { if (far) void wantFarArt(); }, [far]);

  // the run waiting behind the start panel takes the team as the camp has it now
  useEffect(() => {
    const s = game.state();
    if (!s || game.phase !== 'intro') return;
    equip(s, teamOf(save));
    setAuto(s, save.auto);
    setSpeed(s, save.fast ? 2 : 1);
    game.refresh();
  }, [game, save]);

  const { phase, hud, outcome } = game;
  const state = game.state();
  const playing = state?.status === 'playing';
  const placeOn = !!state && playing && hud.stage === 'place' && (phase === 'playing' || phase === 'paused');
  // (not here yet, on a line that dropped out: asked for again as the match is made ready, and shown at the bar's next change)
  const trayOn = !!Portraits && !!state && playing && hud.stage === 'match' && hud.slots.length > 0 && phase !== 'intro' && phase !== 'over';

  // a match over, or won and in its feast: its keys go, and the field keeps its place till the card comes (it jumped into their room)
  const stays = !!state && hud.stage === 'match' && phase !== 'intro';

  // the field keeps clear of the keys over the picture: the grid's card (at the left, or under), the portraits (under)
  const card = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = renderer.current;
    const box = wrap.current;
    const el = placeOn ? card.current : trayOn ? tray.current : null;
    if (!r) return;
    if (!el || !box) {
      if (!stays) r.setRooms(0, 0);
      return;
    }
    const measure = () => {
      const a = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (placeOn && !upright) r.setRooms(Math.max(0, a.right - b.left), 0);
      else r.setRooms(0, Math.max(0, b.bottom - a.top));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(box);
    return () => ro.disconnect();
  }, [renderer, placeOn, trayOn, upright, big, tight, hud.slots.length, stays]);

  // behind the start panel and while the team is placed the board changes with no step running: it is described as it
  // stands now
  const label = state && (phase === 'intro' || placeOn) ? describe(state, phase === 'paused') : game.boardLabel;
  const start = () => { wantPortraits(); const s = game.state(); if (s) equip(s, teamOf(readGameSave(GAME_ID, readSave))); game.start(); };
  const openCamp = () => { setCampSeen(true); setCamp(true); };
  const cause = outcome?.cause === 'clock' ? 'clock' : 'rest';
  // a stage not won: what happened, the one thing in the camp that would help most (from the save as it is now, the
  // try's coins in it), that the next try here is a little gentler, and what the try gave
  const lostHint = (): string => [
    t.lost.cause[cause], adviceText?.(save, t, locale) || t.lost.again,
    level && gentle(save, stageNumber(level.id)) < 1 ? t.lost.gentler : '', gave && gave.coins > 0 ? `${t.gave.coins(gave.coins)}.` : '',
  ].filter(Boolean).join(' ');
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = level ? [t.starFinish, t.starAllUp, t.starTime(level.parSec)] : undefined;
  return (
    <GameStage gameId={GAME_ID} bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={label} said={game.said}
      boardProps={{ onPointerDown: () => { const s = game.state(); if (s) skipFeast(s); } }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'martinel' }}
          moreChips={hud.star ? [{ id: 'star', icon: <span className="relative mr-1"><ClockIcon /><StarIcon className="absolute -top-1.5 -right-2 size-3.5!" /></span>, value: hud.star, digits: hud.star > 99 ? 3 : 2, role: 'timer', ariaLabel: t.starLeft(hud.star) }] : undefined}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {placeOn && (
        <PlaceBoard t={t} locale={locale} grid={state.grid} roster={ownedIds(save)} picked={picked} side={!upright} tight={tight} byKeys={byKeys} boxRef={card}
          onPick={onPick} onCell={onCell} onDrop={onDrop} onBest={best} onGo={go} />
      )}
      {trayOn && Portraits && (
        <Portraits t={t} locale={locale} slots={hud.slots} auto={hud.auto} speed={hud.speed} row={!upright} big={big} fine={!game.coarse} byKeys={byKeys} still={game.still} boxRef={tray} point={first}
          onRelease={fire} onAuto={toggleAuto} onSpeed={toggleSpeed} />
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="martinel"
          goals={level ? [
            { icon: level.boss ? <TrophyIcon /> : <TargetIcon />, text: level.boss ? t.goalBoss(BOSS_NAMES[level.bossId]![locale]) : t.goal(level.rivals.length) },
            { icon: <Sign icon={Award} of="news" />, text: t.goalBadge(HERO_NAMES[level.badge][locale]) },
            ...(level.joins ? [{ icon: <Sign icon={UserPlus} of="news" />, text: t.goalJoins(HERO_NAMES[level.joins][locale]) }] : []),
          ] : undefined}
          stars={starRules}
          about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
          extra={state ? <Lineup t={t} locale={locale} save={save} level={level} grid={state.grid} power={Math.round(teamPower(teamOf(save), state.grid))} onCamp={openCamp} /> : undefined}
          onStart={start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} news={news?.line} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="martinel"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost.title, hint: outcome.won ? '' : lostHint(), tell: 'heroes.rest', icon: <Moon aria-hidden />, pose: 'think', more: { label: t.intro.camp, leading: <Tent aria-hidden />, onPress: openCamp } }}
          extra={news?.tile ?? { label: t.stats.coins, value: `+${gave?.coins ?? 0}`, icon: <Coins aria-hidden />, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
      {campSeen && (
        <Suspense fallback={null}>
          <CampDialog open={camp} onOpenChange={setCamp} locale={locale} title={t.intro.camp} about={t.intro.campAbout} />
        </Suspense>
      )}
    </GameStage>
  );
}
