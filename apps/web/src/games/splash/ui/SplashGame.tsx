import { Suspense, lazy, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Bath, ChevronsUp, CircleDashed, Droplet, Droplets, Sparkles, Tent, Zap } from 'lucide-react';
import { Button, TargetIcon, TrophyIcon, cn } from '@poiana/ui';
import { Fingers } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import { PowerChip } from '../../kit/Hud';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { useShortScreen } from '../../kit/screen';
import { StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { readGameSave, useGameSave } from '../../kit/save';
import { boardPoint, capture, onBoard, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import { DEFAULT_DIFFICULTY, type GameProps, type Locale } from '../../kit/types';
import { configForEndless, configFromLevel, endlessLoadout, type Shape } from '../engine/config';
import { PLACE_KINDS, SKILLS } from '../engine/data';
import { STEP_MS, TANK_STEPS, bossOf, choose, createGame, equip, steer, tick, walkTo, xpShare } from '../engine/game';
import { LEVELS, levelById, stageNumber } from '../engine/levels';
import { BOSS_NAMES, HERO_NAMES, ITEM_NAMES, KIND_NAMES, SKILL_NAMES } from '../engine/names';
import type { SKILL_LINES as SkillLines } from '../engine/skillLines';
import { SLOTS, applyRewards, campWaits, helpFor, lent, loadoutOf, readSave, type Save } from '../engine/save';
import { adventureStars, coinsOf, goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState, KindId, SkillId } from '../engine/types';
import { atGate } from '../engine/world';
import { EASY_POSE, HERO_AT_EASE, drawHero, drawMudling } from '../render/art';
import { readPalette } from '../render/palette';
import { CORNER, SplashRenderer } from '../render/renderer';
import type { drawSkill as DrawSkill } from '../render/skillArt';
import { STRINGS, type SplashStrings } from '../strings';
import { Art } from './Art';
import type { firstHint as FirstHint } from './first';
import type { News, newsOf as NewsOf } from './news';
import { SplashSound } from './sound';

export type SplashGameProps = GameProps;

export const GAME_ID = 'stropii';

/** What a win has to tell (ui/news.tsx), asked for as the game's file comes: it is first needed at the end of a run. */
let newsOf: typeof NewsOf | null = null;
void import('./news').then((m) => { newsOf = m.newsOf; }, () => {});

/** The skills' lines and pictures, asked for the same way: should they not come, a card still has its name and tier. */
let skillLines: typeof SkillLines | null = null;
let drawSkill: typeof DrawSkill | null = null;
void import('../render/skillArt').then((m) => { drawSkill = m.drawSkill; }, () => {});
void import('../engine/skillLines').then((m) => { skillLines = m.SKILL_LINES; }, () => {});

/** The camp's screens in their dialog, fetched when the camp is first opened (they are not part of playing). */
const CampDialog = lazy(() => import('./CampDialog').then((m) => ({ default: m.CampDialog })));

/** The keys that walk the hero, as the start panel shows them (its line says the rest). */
const KEY_CAPS = [['←', '→', '↑', '↓'], ['W', 'A', 'S', 'D']] as const;

/** A board this much wider than tall gets its rooms on their side. */
const WIDE_BOARD = 1.15;

/** A box under the bar this low, and this much longer than high, is a phone held sideways: its rooms are long and low as well. */
const LOW_BOX = 400;
const LONG_BOX = 1.7;

/** How far a thumb slides from where it came down for a full step, in CSS pixels. */
const STICK = 46;

/** The pills under the bar: the skills gathered with the bar that fills towards the next (always there), then what holds for a while. */
const PILL = {
  xp: { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-info-soft' },
  tank: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' },
  bubble: { text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' },
} as const;
/** A pill's ring pulses under a quarter (its time is ending): the bar towards the next skill keeps above it. */
const ring = (share: number): number => 0.27 + 0.73 * Math.max(0, Math.min(1, share));

/** A tier's look: its colour and its mark (the mark says it without colour). */
const TIER = [
  { mark: '●', card: 'border-border', badge: 'bg-muted text-muted-foreground' },
  { mark: '◆', card: 'border-blue-500', badge: 'bg-info-soft text-info-text' },
  { mark: '★', card: 'border-gold-500', badge: 'bg-warning-soft text-gold-700 dark:text-gold-500' },
] as const;

/** The bar's readings, and beside the usual ones the skills gathered and how full the bar towards the next is. */
interface HudState extends StandardHudState { skills: number; xp: number; tank: number; bubble: number; roomy: boolean }
const EMPTY_HUD: HudState = { ...EMPTY_STANDARD_HUD, skills: 0, xp: 0, tank: 0, bubble: 0, roomy: true };
const sameHud = (a: HudState, b: HudState): boolean => sameStandardHud(a, b) && a.skills === b.skills && Math.abs(a.xp - b.xp) < 0.02 && Math.abs(a.tank - b.tank) < 0.02 && a.bubble === b.bubble && a.roomy === b.roomy;

/** The skills taken so far (the one being chosen is not yet one). */
const taken = (s: GameState): number => s.level - (s.choice || s.due > 0 ? 1 : 0);

function readHud(s: GameState, t: SplashStrings, short: boolean, roomy: boolean): HudState {
  const g = goalProgress(s);
  // (once the trail is over the bar settles: no pills. On a phone held on its side the bar's band is too narrow for
  // them: they stand over the free lower left corner beside the room instead, see `data-side-pills`.)
  const over = s.status !== 'playing';
  const xp = s.cfg.skills ? xpShare(s) : 0;
  const tank = s.hero.tank / TANK_STEPS;
  const powers: Array<{ id: string; left: number }> = [];
  if (!over && !short) {
    if (s.cfg.skills) powers.push({ id: 'xp', left: s.choice || s.due > 0 ? 1 : ring(xp) });
    if (s.hero.tank > 0) powers.push({ id: 'tank', left: Math.min(1, tank) });
    if (s.hero.bubble > 0) powers.push({ id: 'bubble', left: 1 });
  }
  return {
    score: s.score,
    goal: g ? { ...g, label: t.goalShort } : null,
    timeLeft: null,
    combo: 0,
    lives: s.hero.shine,
    spare: 0,
    powers,
    skills: taken(s), xp: s.choice || s.due > 0 ? 1 : xp, tank: over ? 0 : tank, bubble: over ? 0 : s.hero.bubble, roomy,
    ...(s.cfg.mode === 'endless' ? { detail: t.room(s.room.index + 1) } : {}),
  };
}

/** What the start panel shows of the camp: the hero and what it wears, the Mudlings of this place met so far, and the camp's key. */
function Crew({ t, locale, save, kinds, onCamp }: { t: SplashStrings; locale: Locale; save: Save; kinds: readonly KindId[]; onCamp(): void }) {
  return (
    <div className="flex flex-col gap-2">
      {/* (on the narrowest phones the camp's key takes a line of its own) */}
      <div className="flex flex-wrap items-center gap-3">
        <Art size={56} className="max-sm:size-[48px]! short:size-[44px]!" draw={(ctx, size, pal) => { ctx.translate(0, size * 0.08); drawHero(ctx, save.hero, size * 0.26, { ...HERO_AT_EASE, ...save.gear, trim: save.tiers }, pal); }} />
        <p className="min-w-20 flex-1 text-small font-bold text-muted-foreground">
          <span className="block">{t.intro.hero}: <b className="text-foreground">{HERO_NAMES[save.hero][locale]}</b> · {t.intro.drops(save.coins)}</span>
          <span className="block max-sm:hidden short:hidden">{t.intro.wears}: {SLOTS.map((slot) => ITEM_NAMES[save.gear[slot]][locale]).join(', ')}</span>
        </p>
        <Button type="button" variant="secondary" size="sm" className="min-h-11" leading={campWaits(save) ? <ChevronsUp aria-hidden /> : undefined} onClick={onCamp}>{t.intro.camp}</Button>
      </div>
      {kinds.length > 0 && (
        // (a phone on its side has no height for them: the panel keeps to the goal and the keys there)
        <div className="short:hidden">
          <p className="text-caption font-extrabold tracking-wide text-muted-foreground uppercase">{t.intro.met}</p>
          <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {kinds.map((k) => (
              <li key={k} className="flex items-center gap-1 text-caption font-bold text-foreground">
                <Art size={30} draw={(ctx, size, pal) => { ctx.translate(0, size * 0.1); drawMudling(ctx, k, size * 0.27, EASY_POSE, pal); }} />
                {KIND_NAMES[k][locale]}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Who walks and all it wears, as the picture takes it. */
const crewOf = (save: Save) => [save.hero, save.gear.hat, save.gear.sprayer, save.gear.boots, save.gear.pack, save.tiers] as const;

/** The stick is let go: it goes, and the hero stands. */
function letGo(s: GameState | null, r: SplashRenderer | null): void {
  r?.clearStick();
  if (s) steer(s, 0, 0);
}

/** The choice of a skill: three (now and then four) cards over the room, which waits. Real keys: a finger, Tab and Enter, 1 to 4, or a pad reach them. */
function SkillCards({ t, locale, cards, levels, keys, onPick }: { t: SplashStrings; locale: Locale; cards: readonly SkillId[]; levels: Record<SkillId, number>; keys: boolean; onPick(i: number): void }) {
  const first = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // (a press that was already on its way when the cards came up is not a choice: they take one a moment later)
  const ready = useRef(false);
  useEffect(() => {
    ready.current = false;
    const focus = window.setTimeout(() => first.current?.focus({ preventScroll: true }), 60);
    const arm = window.setTimeout(() => { ready.current = true; }, 280);
    return () => { window.clearTimeout(focus); window.clearTimeout(arm); };
  }, [cards]);
  // The focus stays among the cards until one is taken: Tab and Shift+Tab go round them (from anywhere else, to the
  // first or the last), and the arrow keys step along them as well (the hero does not walk while the room waits).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const arrow = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (e.key !== 'Tab' && !arrow) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const keys = Array.from(box.current?.querySelectorAll<HTMLButtonElement>('[data-skill]') ?? []);
      if (!keys.length) return;
      const at = keys.indexOf(document.activeElement as HTMLButtonElement);
      const step = arrow || (e.shiftKey ? -1 : 1);
      const to = at < 0 ? (step > 0 ? 0 : keys.length - 1) : (at + step + keys.length) % keys.length;
      e.preventDefault();
      // (one press, one card: a key still held from walking would spin through them)
      if (e.repeat) return;
      keys[to]!.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);
  const pick = (i: number) => { if (ready.current) onPick(i); };
  return (
    // (the cards stand in the middle where they fit, and scroll from the top where a small screen has no room for all)
    <div ref={box} role="dialog" aria-modal="true" aria-labelledby="splash-choice" data-skill-cards className="absolute inset-0 z-20 flex overflow-y-auto bg-black/40 p-3 short:p-2">
      <div className="m-auto flex w-full max-w-3xl flex-col items-center gap-2 sm:gap-3 short:gap-1.5">
        <div className="text-center">
          <h2 id="splash-choice" className="text-h3 font-black text-white drop-shadow short:text-body">{t.choice.title}</h2>
          <p className="text-small font-bold text-white/90 max-sm:hidden short:hidden">{t.choice.hint}</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-stretch sm:justify-center short:flex-row">
          {cards.map((id, i) => {
            const tier = SKILLS[id].tier;
            const look = TIER[tier];
            const level = levels[id] + 1;
            const name = SKILL_NAMES[id][locale];
            const line = skillLines?.[id][locale];
            return (
              <button key={id} ref={i === 0 ? first : undefined} type="button" data-skill={id} onClick={() => pick(i)}
                className={cn('slab-border flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-2xl border-2 bg-card px-3 py-2 text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-0.5 sm:max-w-56 sm:flex-col sm:p-4 sm:text-center short:flex-col short:gap-1 short:p-2 short:text-center',
                  look.card)}>
                <Art size={52} className="max-sm:hidden short:hidden" draw={(ctx, size, pal) => drawSkill?.(ctx, id, size * 0.9, pal)} />
                <Art size={36} className="hidden max-sm:block short:block" draw={(ctx, size, pal) => drawSkill?.(ctx, id, size * 0.9, pal)} />
                <span className="grid min-w-0 flex-1 gap-0.5 sm:flex-none sm:gap-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:flex-col short:flex-col">
                    {/* (the card's name for a screen reader is what is written on it, with a stop after each part) */}
                    <span className="text-body font-black text-heading short:text-small">{name}<span className="sr-only">. </span></span>
                    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-extrabold', look.badge)}>
                      <span aria-hidden>{look.mark}</span>{t.choice.tier[tier]}{level > 1 ? `, ${t.choice.level(level)}` : ''}<span className="sr-only">. </span>
                    </span>
                  </span>
                  {line && <span className="text-small font-bold text-muted-foreground short:text-caption">{line}</span>}
                </span>
                {keys && <kbd aria-hidden className="hidden rounded-md bg-muted px-2 py-0.5 text-caption font-black text-muted-foreground sm:block short:hidden">{i + 1}</kbd>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Splash Trail („Poteca Stropilor”, D-198): the kit's session (kit/session.ts) run on this game's engine, picture,
 * words and sounds. The hero walks under a see-through stick that appears where a thumb comes down, towards a held
 * mouse pointer, or under the arrow keys or a gamepad's stick; standing still, it sprays by itself. When the bar
 * fills, the room waits and a skill is chosen from the cards. What the run gathers goes to the camp's save.
 */
export function SplashGame(props: SplashGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new SplashSound(lvl));
  const [save, setSave] = useGameSave(GAME_ID, readSave);
  const [camp, setCamp] = useState(false);
  // (the dialog is fetched at the first press and stays for the next)
  const [campSeen, setCampSeen] = useState(false);
  const [gave, setGave] = useState(0);
  const [news, setNews] = useState<News | null>(null);
  const [cards, setCards] = useState<readonly SkillId[] | null>(null);
  const session = useRef<Session<GameState, HudState> | null>(null);
  const bot = useRef<((s: GameState) => void) | null>(null);
  useEffect(() => {
    if (!props.autopilot || bot.current) return;
    let on = true;
    void import('../engine/bot').then((m) => { if (on) bot.current = m.botMove; });
    return () => { on = false; };
  }, [props.autopilot]);

  const still = useStill();
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new SplashRenderer(cv, pal), readPalette, (r) => { r.setCrew(...crewOf(save)); r.onDodge = () => sound.near(); });
  useEffect(() => { renderer.current?.setCrew(...crewOf(save)); }, [renderer, save]);

  const short = useShortScreen();
  // The rooms' shape for a trail about to be made: on their side where the board is clearly wider than tall. It is
  // asked once per trail (as it is made, and again as START is pressed), never while one is played: a phone turned
  // in the middle of a trail keeps the rooms it started with.
  const wideNow = (): Shape => {
    let w = renderer.current?.boxW ?? 0;
    let h = renderer.current?.boxH ?? 0;
    if (!(w > 0 && h > 0)) { const box = wrap.current?.getBoundingClientRect(); w = box?.width ?? 0; h = box?.height ?? 0; }
    if (!(w > 0 && h > 0) && typeof window !== 'undefined') { w = window.innerWidth; h = window.innerHeight; }
    return h <= LOW_BOX && w >= h * LONG_BOX ? 'low' : w >= h * WIDE_BOARD;
  };
  const describe = (s: GameState, paused: boolean): string => {
    const big = bossOf(s);
    return t.boardLabel({
      room: s.room.index + 1, rooms: s.rooms, left: s.muds.length, shine: s.hero.shine, max: s.hero.maxShine, clear: s.clear, wide: s.room.wide,
      boss: big ? BOSS_NAMES[big.boss]![locale] : '', skills: taken(s), score: s.score, paused, choosing: !!s.choice,
    });
  };

  // which way the keys or a pad's stick last walked the hero: letting go of them stands it still (a thumb's stick and
  // the mouse write their own way themselves)
  const keysWalk = useRef(false);
  const padCard = useRef(0);
  const seenUnit = useRef(0);

  // the hero as the camp has it, and on a trail just lost with what it is lent there
  const walks = (kept: Save) => loadoutOf(level ? lent(kept, level.stage) : kept);

  const game = useGameSession<GameState, GameEvent, HudState>({
    props, t, sound,
    create: (seed) => {
      const kept = readGameSave(GAME_ID, readSave);
      const loadout = walks(kept);
      // (a trail lost last time begins gentler)
      return createGame(level ? configFromLevel(level, loadout, seed, wideNow(), helpFor(kept, level.stage)) : configForEndless(difficulty, seed, loadout, wideNow()));
    },
    stepMs: STEP_MS,
    feasted: true,
    tick,
    before: (s, pad) => {
      const held = session.current?.held;
      let hx = 0;
      let hy = 0;
      if (held) {
        hx = (held('ArrowRight') || held('d') ? 1 : 0) - (held('ArrowLeft') || held('a') ? 1 : 0);
        hy = (held('ArrowDown') || held('s') ? 1 : 0) - (held('ArrowUp') || held('w') ? 1 : 0);
      }
      if (!hx && !hy && pad && Math.hypot(pad.x, pad.y) > 0.25) { hx = pad.x; hy = pad.y; }
      if (hx || hy) { steer(s, hx, hy); keysWalk.current = true; }
      else if (keysWalk.current) { steer(s, 0, 0); keysWalk.current = false; }
    },
    // (the simulated player is a file apart, fetched only when it is asked to play)
    bot: (s) => bot.current?.(s),
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    // (beside the room, a pill has its words only where the strip there is wide enough for them)
    readHud: (s) => readHud(s, t, short, (renderer.current?.cornerPx ?? CORNER) >= CORNER),
    sameHud,
    settleHud: (h) => ({ ...h, ...settledStandardHud(h), tank: 0, bubble: 0 }),
    describe,
    onRun: () => { renderer.current?.reset(); renderer.current?.clearStick(); setGave(0); setNews(null); setCards(null); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, now);
      for (const e of events) {
        switch (e.type) {
          case 'spray': sound.spray(); break;
          case 'hit': sound.hit(e.blocked); break;
          case 'tell': sound.tell(); break;
          case 'shut': sound.knock(); break;
          case 'land': if (!e.water) sound.plop(); break;
          case 'wash':
            if (e.boss < 0) sound.giggle();
            else { sound.bossGone(); io.shout(t.call.bossGone, 'super'); io.say(t.say.bossGone(BOSS_NAMES[e.boss]![locale]), true); io.cheer(); }
            break;
          case 'splat':
            if (e.saved) { sound.pop(); io.say(t.say.saved, true); break; }
            sound.splat();
            if (e.left === 1) io.shout(t.call.lastShine, 'danger');
            if (e.left > 0) io.say(t.say.splat(e.left), true);
            break;
          case 'pick':
            if (e.kind === 'coin') { sound.drop(); break; }
            sound.power(e.kind === 'bubble' ? 'shield' : undefined);
            io.shout(t.call.pick[e.kind], 'info');
            io.say(t.say.pick[e.kind], true);
            break;
          case 'clear':
            if (!e.last) { sound.gate(); io.shout(t.call.gate, 'super'); io.say(t.say.gate(s.room.wide), true); io.cheer(); }
            break;
          case 'room':
            // (a big one's name stands large in its room; beside the bar only where its picture has not come yet)
            if (e.boss >= 0) { sound.warn(); const name = BOSS_NAMES[e.boss]![locale]; if (!renderer.current?.announce(name, now)) io.shout(name, 'danger'); io.say(t.say.boss(BOSS_NAMES[e.boss]![locale]), true); }
            else if (e.room > 0) {
              // (the quiet room says what lies in it)
              const two = s.picks.some((p) => p.pair);
              if (two) io.shout(t.call.gifts, 'info');
              io.say(`${t.say.room(e.room + 1, s.rooms, s.muds.length)}${two ? ` ${t.say.gifts}` : ''}`, true);
            }
            break;
          case 'offer':
            sound.offer();
            // the room waits: nothing is held over into it
            steer(s, 0, 0);
            walkTo(s, null);
            renderer.current?.clearStick();
            padCard.current = 0;
            setCards(e.skills);
            io.say(t.say.offer(e.skills.map((id) => SKILL_NAMES[id][locale]).join(', ')), true);
            break;
          case 'skill':
            sound.power();
            setCards(null);
            io.shout(SKILL_NAMES[e.skill][locale], SKILLS[e.skill].tier === 2 ? 'super' : 'info');
            io.say(t.say.skill(SKILL_NAMES[e.skill][locale], e.level), true);
            break;
          case 'phase': { sound.warn(); const big = bossOf(s); if (big) io.say(t.say.phase(BOSS_NAMES[big.boss]![locale]), true); break; }
          case 'ease': io.shout(t.call.eased, 'info'); io.say(t.say.eased, true); break;
          case 'courier': io.shout(t.call.courier, 'info'); io.say(t.say.courier, true); break;
          case 'second': sound.power(); io.shout(t.call.second, 'super'); io.say(t.say.second, true); break;
          case 'heal': sound.heal(); io.say(t.say.heal(e.left), true); break;
          case 'won': case 'lost': {
            if (e.type === 'won') sound.win(); else sound.lose();
            renderer.current?.clearStick();
            setCards(null);
            // what the run gathered goes home to the camp, won or not; a first finish and new stars give more
            const result = { stage: level ? stageNumber(level.id) : 0, won: e.type === 'won', stars: adventureStars(s), coins: coinsOf(s) };
            const kept = readGameSave(GAME_ID, readSave);
            const after = applyRewards(kept, result);
            setGave(after.won.total);
            const fresh = level && result.won ? newsOf?.(kept, after.save, after.won, locale) : null;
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
      if (!r) return;
      r.draw(s, alpha, now);
      if (session.current?.live()) hint.current?.draw(r, s, now);
      // (the hero's size on this screen, for the checks that measure it)
      if (r.unit !== seenUnit.current && canvas.current) {
        seenUnit.current = r.unit;
        const d = canvas.current.dataset;
        d.heroPx = String(Math.round(r.heroPx));
        d.tilePx = String(Math.round(r.unit * 10) / 10);
        d.shape = `${s.room.wide ? 'wide' : 'upright'} ${s.room.w}x${s.room.h} ${r.whole ? 'whole' : 'followed'} in ${Math.round(r.boxW)}x${Math.round(r.boxH)}`;
      }
    },
    onKeyDown: (e, s) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (s.choice) {
        const n = Number(k);
        if (n >= 1 && n <= s.choice.length && !e.repeat) { choose(s, n - 1); return true; }
        return false;
      }
      return k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'a' || k === 'd' || k === 'w' || k === 's';
    },
    onPad: (button, s) => {
      if (!s.choice) return;
      // a pad walks the cards with its cross or stick and takes the one in focus with A
      const n = s.choice.length;
      const keys = Array.from(wrap.current?.querySelectorAll<HTMLButtonElement>('[data-skill]') ?? []);
      const focused = keys.indexOf(document.activeElement as HTMLButtonElement);
      const at = focused >= 0 ? focused : padCard.current % n;
      if (button === 'a') { choose(s, at); return; }
      if (button === 'left' || button === 'up') padCard.current = (at + n - 1) % n;
      else if (button === 'right' || button === 'down') padCard.current = (at + 1) % n;
      else return;
      keys[padCard.current]?.focus({ preventScroll: true });
    },
  });
  session.current = game;

  /** The first trail, until it is won: a finger or a key shows how to steer (a file apart, only for it). */
  const hint = useRef<ReturnType<typeof FirstHint> | null>(null);
  const guide = levelId === 'u1-1' && !props.autopilot;
  useEffect(() => {
    if (!guide) return;
    let on = true;
    void import('./first').then((m) => { if (on) hint.current = m.firstHint(game.coarse); }, () => {});
    return () => { on = false; hint.current?.stop(); hint.current = null; };
  }, [guide, game.coarse]);

  // the run waiting behind the start panel takes the hero as the camp has it now
  const endless = mode === 'endless';
  const outfit = (from: Save) => (endless ? endlessLoadout(difficulty, loadoutOf(from)) : walks(from));
  const outfitNow = useRef(outfit);
  outfitNow.current = outfit;
  // (and the rooms' shape as the screen is now: behind the start panel a turned phone still changes it)
  const [turned, setTurned] = useState(0);
  useEffect(() => {
    let id = 0;
    const on = () => { window.clearTimeout(id); id = window.setTimeout(() => setTurned((n) => n + 1), 200); };
    window.addEventListener('resize', on);
    // (and once more as the board's own box is measured, a moment after the screen opens)
    on();
    return () => { window.clearTimeout(id); window.removeEventListener('resize', on); };
  }, []);
  const shape = useRef(wideNow);
  shape.current = wideNow;
  useEffect(() => {
    const s = game.state();
    if (!s || game.phase !== 'intro') return;
    equip(s, outfitNow.current(save), shape.current());
    game.refresh();
  }, [game, save, turned]);
  // (the pills change their place as the phone turns)
  useEffect(() => { renderer.current?.setCorner(short); session.current?.refresh(); }, [short, renderer]);

  // The board under a finger or the mouse. A finger: a see-through stick appears where it comes down, and the hero
  // walks the way the finger is dragged from there; lifting it stands the hero still (and standing sprays). The mouse:
  // the hero walks to where the held pointer is.
  const fingers = useRef(new Fingers());
  /** Where the stick stands on the board, and the finger that holds it. */
  const stick = useRef({ id: -1, x: 0, y: 0 });
  useEffect(() => { if (game.phase === 'paused' && fingers.current.busy) { fingers.current.clear(); letGo(game.state(), renderer.current); } }, [game, renderer]);
  const mouse = useRef(false);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    sound.unlock();
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.armed() || s.choice) return;
    const p = boardPoint(e);
    capture(e);
    // the shut gate, tapped, answers as when the hero is pushed into it
    if (!s.clear && atGate(s.room, r.worldX(p.x), r.worldY(p.y))) { sound.knock(); r.onEvents([{ type: 'shut' }], performance.now()); }
    if (e.pointerType === 'mouse') {
      mouse.current = true;
      walkTo(s, r.worldX(p.x), r.worldY(p.y));
      return;
    }
    if (!fingers.current.press(e)) return;
    stick.current = { id: e.pointerId, x: p.x, y: p.y };
    r.setStick(p.x, p.y, p.x, p.y);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.armed() || s.choice) return;
    const p = boardPoint(e);
    if (e.pointerType === 'mouse') {
      if (mouse.current) walkTo(s, r.worldX(p.x), r.worldY(p.y));
      return;
    }
    const f = fingers.current.move(e);
    if (!f) return;
    // (a finger that takes over has the stick where it came down)
    if (stick.current.id !== e.pointerId) stick.current = { id: e.pointerId, x: p.x - (e.clientX - f.x), y: p.y - (e.clientY - f.y) };
    const at = stick.current;
    let dx = p.x - at.x;
    let dy = p.y - at.y;
    const d = Math.hypot(dx, dy);
    // (the stick comes along with a thumb that slides far, so a change of way is always a short slide)
    if (d > STICK * 1.25) { at.x += (dx / d) * (d - STICK * 1.25); at.y += (dy / d) * (d - STICK * 1.25); dx = p.x - at.x; dy = p.y - at.y; }
    const far = Math.hypot(dx, dy);
    const k = Math.min(1, far / STICK);
    if (k < 0.22) steer(s, 0, 0); else steer(s, (dx / far) * k, (dy / far) * k);
    const reach = Math.min(STICK, far) / (far || 1);
    r.setStick(at.x, at.y, at.x + dx * reach, at.y + dy * reach);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = game.state();
    if (e.pointerType === 'mouse') {
      if (mouse.current && s) walkTo(s, null);
      mouse.current = false;
      return;
    }
    // (the other thumb, already down, has the stick from here: where it came down)
    if (fingers.current.lift(e)) { letGo(s, renderer.current); fingers.current.next(e); }
  };

  const { phase, hud, outcome } = game;
  const powers = useMemo(() => ({
    xp: { icon: <Zap aria-hidden />, name: t.pill.skills(hud.skills), look: PILL.xp },
    tank: { icon: <Droplets aria-hidden />, name: t.pill.tank, look: PILL.tank },
    bubble: { icon: <CircleDashed aria-hidden />, name: hud.bubble > 1 ? `${t.pill.bubble} ×${hud.bubble}` : t.pill.bubble, look: PILL.bubble },
  }), [t, hud.skills, hud.bubble]);

  // behind the start panel the hero may still change (gear bought in the camp, another friend): the board is described
  // as it stands now, not as it was when the run was made
  const waiting = phase === 'intro' ? game.state() : null;
  const introLabel = waiting ? describe(waiting, false) : null;
  const openCamp = () => { setCampSeen(true); setCamp(true); };
  const start = () => { const s = game.state(); if (s) equip(s, outfit(readGameSave(GAME_ID, readSave)), wideNow()); game.start(); };
  const pick = (i: number) => { const s = game.state(); if (s && game.live()) choose(s, i); };
  const state = game.state();
  const met = level ? level.cast ?? PLACE_KINDS[level.place]!.filter((k) => level.kinds.includes(k)) : [];
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = level ? [t.starFinish, t.starShine(level.splats), t.starTime(level.par)] : undefined;
  return (
    <GameStage gameId={GAME_ID} bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={introLabel ?? game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: 'oac' }}
          lives={{ icon: <Sparkles aria-hidden />, label: t.shine }} powers={powers}
          callout={game.callout && phase === 'playing' && !cards ? <Callout {...game.callout} /> : null} />
      )}>
      {short && phase !== 'intro' && phase !== 'over' && !cards && state?.cfg.skills && (
        // a phone on its side: the skills' pill stands over the free lower left corner beside the room, as the bar's
        // band has no room for it (the picture keeps that corner clear; where the strip is narrow the pill is its number alone)
        <div data-side-pills className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] flex flex-col items-start gap-2">
          <PowerChip icon={<Zap aria-hidden />} name={hud.roomy ? t.pill.skills(hud.skills) : String(hud.skills)} left={ring(hud.xp)} still={game.still} look={PILL.xp} />
          {hud.tank > 0 && <PowerChip icon={<Droplets aria-hidden />} name={hud.roomy ? t.pill.tank : ''} left={Math.min(1, hud.tank)} still={game.still} look={PILL.tank} />}
        </div>
      )}
      {phase === 'playing' && cards && state && (
        <SkillCards t={t} locale={locale} cards={cards} levels={state.skills} keys={!game.coarse} onPick={pick} />
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="oac"
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(level.rooms.length) },
            ...(level.boss ? [{ icon: <TrophyIcon />, text: t.goalBoss(BOSS_NAMES[level.place]![locale]) }] : []),
          ] : undefined}
          stars={starRules}
          about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
          extra={<Crew t={t} locale={locale} save={save} kinds={met} onCamp={openCamp} />}
          onStart={start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        // (what a first finish brought, or what comes next, is said in the result itself, after the trail's name)
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} news={news?.line} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who="oac"
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: t.lost.title, hint: [t.lost.hint, ...(level ? [t.lost.help] : []), ...(gave > 0 ? [t.gave(gave)] : [])].join(' '), tell: 'splash.bath', advice: t.lost.hint, icon: <Bath aria-hidden />,
            // (with drops for a tier or a talent, the camp opens right here; its key stays once it has been used, as the focus comes back to it)
            more: campWaits(save) || campSeen ? { label: t.intro.camp, leading: <Tent aria-hidden />, onPress: openCamp } : undefined }}
          extra={news?.tile ?? { label: t.stats.drops, value: gave, icon: <Droplet aria-hidden />, tone: 'blue' }}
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
