import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Coins, Flag, Megaphone, Tent, Waves } from 'lucide-react';
import { selectLevelRecord, useGamificationStore } from '@/platform/gamification';
import { ClockIcon, TargetIcon, TrophyIcon, cn } from '@poiana/ui';
import { GameStage } from '../../kit/GameStage';
import { ARROWS, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { readGameSave, useGameSave } from '../../kit/save';
import { onButton, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import type { GameProps, Locale } from '../../kit/types';
import { FLOWERS, SIG_PACE, specOf, supportOf } from '../engine/data';
import { STEP_MS, chanceOf, choose, createGame, endsBy, equip, ownReady, tick, whyNot } from '../engine/game';
import { LEVELS, configFromLevel, levelById, limitOf, type LevelDef } from '../engine/levels';
import { CHAMPIONS, PERSONALITY_ABOUT, PERSONALITY_NAMES, TWIST_NAMES, nickname, quoted } from '../engine/names';
import { applyRewards, campWaits, cornerFor, cornerOf, lends, levelOfSave, pointsLeft, readSave, supportFor, type Rewards, type Save } from '../engine/save';
import { adventureStars, goalProgress, outcomeOf, scoreOf } from '../engine/scoring';
import type { GameEvent, GameState, MoveId } from '../engine/types';
import { drawPortrait } from '../render/art';
import { readPalette } from '../render/palette';
import { ArenaRenderer, wantOwn } from '../render/renderer';
import type * as Own from '../own';
import { STRINGS, type ArenaStrings } from '../strings';
import { CAMP_ART, CampLine } from '../../kit/CampLine';
import { Art } from './Art';
import { MoveTray, PLACES, type TrayKey, type TrayMove } from './MoveTray';
import type { News, newsOf as NewsOf } from './news';
import { ArenaSound } from './sound';
import { LOW_AND_WIDE, LOW_UPRIGHT, ROOF, SMALL_UPRIGHT, TINY_UPRIGHT, useMedia } from './useMedia';

export type ArenaGameProps = GameProps;

export const GAME_ID = 'turnirul';

/** What a win has to tell (ui/news.tsx), asked for as the game's file comes: it is first needed at the end of a run. */
let newsOf: typeof NewsOf | null = null;
void import('./news').then((m) => { newsOf = m.newsOf; }, () => {});

/** The camp's screens and the champion's maker in their dialog, fetched when first opened (they are not part of a match). */
const CampDialog = lazy(() => import('./CampDialog').then((m) => ({ default: m.CampDialog })));

/** The keys that choose a move, as the start panel shows them. */
const KEY_CAPS = [['1', '2', '3', '…', '9'], ARROWS, ['Enter']] as const;
const AXIS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
/** The first matches: only the keys that help, no chances yet, and a hand on the one that helps now (match 3 is about the chances). */
const FIRST = 2;
const NO_REWARDS: Rewards = { coins: 0, xp: 0, levels: 0, points: 0, first: false };

/** The bar's readings, and a number that changes whenever the tray has something new to show. */
interface HudState extends StandardHudState { rev: number }
const EMPTY_HUD: HudState = { ...EMPTY_STANDARD_HUD, rev: -1 };
const revOf = (s: GameState): number => s.last.n * 32 + (s.phase === 'choose' ? 0 : s.phase === 'act' ? 8 : 16) + s.turn * 4 + (s.pick ? 2 : 0) + (s.status === 'playing' ? 0 : 1);

function readHud(s: GameState, t: ArenaStrings): HudState {
  return { score: scoreOf(s), goal: { ...goalProgress(s), label: t.goalShort }, timeLeft: null, combo: 0, lives: null, spare: 0, powers: [], rev: revOf(s) };
}

/** The moves in the order of their keys: what the number keys press too. */
const placed = (s: GameState): TrayMove[] => PLACES.filter((id) => s.cfg.moves.includes(id));
const can = (s: GameState, id: MoveId): boolean => { const why = whyNot(s, 0, id); return s.cfg.moves.includes(id) && (!why || why === 'none'); };
/** The one move that helps now: a new one first (the tap), then the push, a step nearer, or a rest when the breath is short. */
export const helps = (s: GameState, known: ReadonlySet<MoveId>): MoveId =>
  (can(s, 'tap') && !known.has('tap') ? 'tap' : can(s, 'push') ? 'push' : can(s, 'fwd') ? 'fwd' : 'rest');

const navKeys = (root: HTMLElement | null): HTMLButtonElement[] => Array.from(root?.querySelectorAll<HTMLButtonElement>('button[data-nav]') ?? []);
/** The focus moved to the nearest key of the tray in a direction (the next or the one before where the keys have no places, as in a test). */
function moveFocus(root: HTMLElement | null, dx: number, dy: number): void {
  const keys = navKeys(root);
  if (!keys.length) return;
  const from = keys.indexOf(document.activeElement as HTMLButtonElement);
  if (from < 0) { (keys.find((k) => k.getAttribute('aria-disabled') !== 'true') ?? keys[0]!).focus(); return; }
  const a = keys[from]!.getBoundingClientRect();
  let best = -1;
  let least = Infinity;
  keys.forEach((key, i) => {
    if (i === from) return;
    const b = key.getBoundingClientRect();
    const x = b.left + b.width / 2 - (a.left + a.width / 2);
    const y = b.top + b.height / 2 - (a.top + a.height / 2);
    const along = dx ? x * dx : y * dy;
    if (along <= 4) return;
    const cost = along + 2 * Math.abs(dx ? y : x);
    if (cost < least) { least = cost; best = i; }
  });
  if (best < 0) best = (from + (dx + dy > 0 ? 1 : -1) + keys.length) % keys.length;
  keys[best]!.focus();
}

/** What the start panel shows of the two corners: the child's champion with the camp's key, and the rival it meets. */
function Corners({ t, locale, save, level, onCamp, own }: { t: ArenaStrings; locale: Locale; save: Save; level: LevelDef; onCamp(): void; own: typeof Own | null }) {
  const points = pointsLeft(save);
  const support = supportFor(save, level.stage);
  const mine = cornerOf(save).look;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2" data-corners>
      {own && level.own !== undefined && <own.HowOwn locale={locale} mine={mine} rival={level.rival.look} pics={level.own !== 2} />}
      <CampLine camp={t.intro.camp} waits={!!campWaits(save)} onCamp={onCamp}
        art={<Art size={56} className={cn('rounded-xl bg-success-soft', CAMP_ART)} draw={(ctx, size, pal) => drawPortrait(ctx, mine, size, pal)} />}
        lines={[
          <b className="text-foreground">{save.made ? nickname(save.nick[0], save.nick[1])[locale] : t.intro.champion}</b>,
          <>{t.intro.level(levelOfSave(save))}<span className="low:sr-only"> · {t.intro.coins(save.coins)}</span></>,
          points > 0 && <span className="text-success-text low:sr-only">{t.intro.points(points)}</span>,
        ]} />
      <div className="flex items-center gap-3 short:hidden">
        <Art size={56} className={cn('rounded-xl bg-muted', CAMP_ART)} draw={(ctx, size, pal) => { ctx.scale(-1, 1); drawPortrait(ctx, level.rival.look, size, pal); }} />
        <p className="min-w-0 flex-1 text-small leading-snug font-bold text-muted-foreground max-sm:text-caption max-sm:leading-tight">
          <span className="block text-foreground">{t.intro.rival(level.rival.name[locale], PERSONALITY_NAMES[level.rival.personality][locale])}</span>
          <span className="block low:sr-only">{PERSONALITY_ABOUT[level.rival.personality][locale]}</span>
        </p>
      </div>
      {support > 0 && <p className="text-small font-bold text-success-text" data-support>{t.intro.support(supportOf(support, level.boss), lends(save, level.stage))}</p>}
    </div>
  );
}

/** On a low screen the bars stand right under the score, so the fade behind it ends there and does not pale them. */
const CLEAR_BARS = '[@media(max-height:640px)]:[&>canvas+div]:before:-bottom-1';

/**
 * The Tournament („Turnirul”, D-199): the kit's session (kit/session.ts) run on this game's engine, picture, words
 * and sounds. Two contestants on a log, a turn each and no clock: the child chooses one move from the tray's keys
 * (a tap or a click, the number keys, the arrows with Enter, a gamepad), each key showing the chance and the breath it
 * costs before it is chosen; then the rival moves. What a match gives goes to the camp's save.
 */
export function ArenaGame(props: ArenaGameProps) {
  const { levelId, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = levelById(levelId ?? '') ?? LEVELS[0]!;
  const rival = level.rival.name[locale];
  const sig = level.rival.sig >= 0 ? CHAMPIONS[level.rival.sig]! : null;
  const title = level.title[locale];

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new ArenaSound(lvl));
  const [save, setSave] = useGameSave(GAME_ID, readSave);
  const [camp, setCamp] = useState<'camp' | 'maker' | null>(null);
  // (the dialog is fetched at the first press and stays for the next)
  const [campSeen, setCampSeen] = useState(false);
  const [gave, setGave] = useState<Rewards>(NO_REWARDS);
  const [news, setNews] = useState<News | null>(null);
  const [line, setLine] = useState('');
  // (what the line says now, for the events' handler, which is made once)
  const shown = useRef('');
  /** What an action's outcome has the screen say: kept until the picture shows it land. */
  const later = useRef<Array<() => void>>([]);
  const tellNow = () => { const all = later.current; later.current = []; for (const f of all) f(); if (all.length) session.current?.refresh(); };
  /** The bar's count as it was before the move being shown: it takes the points as the move lands. */
  const before = useRef<HudState>(EMPTY_HUD);
  // the first matches, until they are won: the keys that help and no others, and the hand
  const plain = level.stage <= FIRST;
  const [first] = useState(() => plain && !selectLevelRecord(useGamificationStore.getState().data, GAME_ID, level.id)?.completed);
  const known = useRef(new Set<MoveId>());
  useEffect(() => { shown.current = line; }, [line]);
  /** The arrows or a gamepad are moving the focus: the key in focus wears a ring until a finger or a mouse takes over. */
  const [byKeys, setByKeys] = useState(false);
  /** Counts the times the waiting match took the camp's champion, so the board's description follows. */
  const [, setEquipped] = useState(0);
  const session = useRef<Session<GameState, HudState> | null>(null);
  const sigFirst = useRef(false);
  const bot = useRef<((s: GameState) => void) | null>(null);
  useEffect(() => {
    if (!props.autopilot || bot.current) return;
    let on = true;
    void import('../engine/bot').then((m) => { if (on) bot.current = m.botMove; });
    return () => { on = false; };
  }, [props.autopilot]);

  // the child's own move (D-285): its words, its drawing and its key, in the matches that have it
  const [own, setOwn] = useState<typeof Own | null>(null);
  const ownPlace = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (level.own === undefined) return;
    let on = true;
    void wantOwn().then((m) => { if (on) setOwn(m); });
    return () => { on = false; };
  }, [level.own]);
  /** The medal lies on its pad (the picture says so), so the key beside it is there. */
  const [medal, setMedal] = useState(false);
  const medalOn = useRef(false);
  /** The flowers open before the move being told. */
  const had = useRef(0);

  const still = useStill();
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new ArenaRenderer(cv, pal), readPalette);
  const side = useMedia(LOW_AND_WIDE);
  const small = useMedia(SMALL_UPRIGHT);
  const lowish = useMedia(LOW_UPRIGHT);
  const low = useMedia(TINY_UPRIGHT) ? 2 : lowish ? 1 : 0;

  const describe = (s: GameState, paused: boolean): string => {
    const [me, you] = s.side;
    return t.boardLabel({
      me: me.pos + 1, rival: you.pos + 1, name: rival, bal: me.balance, maxBal: me.maxBalance, breath: me.breath, maxBreath: me.maxBreath,
      rBal: you.balance, rMaxBal: you.maxBalance, rBreath: you.breath, rMaxBreath: you.maxBreath,
      turn: s.status !== 'playing' || s.out ? 'none' : s.turn === 0 && s.phase === 'choose' ? 'you' : 'rival', paused,
      out: s.out ? (s.out.who === 0 ? 'you' : 'rival') : null, how: s.out?.cause ?? null, turns: s.turns, limit: s.cfg.limit,
      own: own && s.cfg.own !== undefined && !s.out ? own.OWN_SAY[locale].board(s.flowers, own.OWN_WORDS[s.cfg.player.look.animal]!.name[locale]) : '',
    });
  };

  /** The match's first line: who moves first, after a champion's greeting or what is different about the match. */
  const opening = (s: GameState): string => `${sig ? `${rival}: ${quoted(locale, sig.hello[locale])} ` : ''}${(level.twists ?? []).map((w) => `${TWIST_NAMES[w][locale]}! `).join('')}${t.line.start(s.turn === 0, rival)}`;

  const game = useGameSession<GameState, GameEvent, HudState>({
    props, t, sound,
    feasted: true, // (the splash and the crowd are over when the match is)
    create: (seed) => {
      const kept = readGameSave(GAME_ID, readSave);
      return createGame(configFromLevel(level, cornerFor(kept, level.stage), seed, supportFor(kept, level.stage)));
    },
    stepMs: STEP_MS,
    unhurried: true,
    tick,
    // (the simulated player is a file apart, fetched only when it is asked to play)
    bot: (s) => bot.current?.(s),
    outcome: outcomeOf,
    emptyHud: EMPTY_HUD,
    readHud: (s) => {
      const h = readHud(s, t);
      if (later.current.length) return { ...h, score: before.current.score, goal: before.current.goal };
      return (before.current = h);
    },
    sameHud: (a, b) => a.rev === b.rev && sameStandardHud(a, b),
    settleHud: (h) => ({ ...h, ...settledStandardHud(h) }),
    describe,
    onRun: (s) => { had.current = s.flowers; renderer.current?.reset(); setGave(NO_REWARDS); setNews(null); sigFirst.current = false; later.current = []; setLine(opening(s)); },
    onEvents: (events, s, now, io) => {
      tellNow();
      const after = (f: () => void) => { if (later.current.length) later.current.push(f); else f(); };
      renderer.current?.onEvents(events, now);
      for (const e of events) {
        switch (e.type) {
          case 'sig': sigFirst.current = true; sound.power(); if (sig) io.shout(sig.sig[locale], 'danger'); break;
          case 'wobbly': after(() => { sound.wobbly(); io.shout(t.call.wobbly, 'danger'); }); break;
          case 'turn': if (e.who === 0) { sound.turn(); } break;
          case 'soon': {
            // the referee's call is near: said in time, so nobody is surprised by it
            const text = t.line.soon(e.left);
            after(() => {
              sound.soon();
              io.shout(t.call.soon(e.left), 'info');
              // (the line shows this alone: with the rival's move before it, it did not fit a phone; read out, both are kept)
              io.say(`${shown.current} ${text}`.trim(), true);
              setLine(text);
            });
            break;
          }
          case 'call': {
            tellNow();
            const text = t.line.refCall(e.winner === 0, rival, e.by);
            sound.whistle();
            io.shout(t.call.whistle, e.winner === 0 ? 'gold' : 'info');
            if (e.winner === 0) io.cheer();
            setLine(text);
            io.say(text, true);
            break;
          }
          case 'act': {
            const a = e.a;
            const mine = a.who === 0;
            const animal = s.cfg.player.look.animal;
            const spec = specOf(a.move, s.cfg.rival.sig, animal);
            const words = a.move === 'own' ? own?.OWN_WORDS[animal] : undefined;
            const big = a.move === 'sig' || a.move === 'own';
            const name = a.move === 'sig' ? sig?.sig[locale] ?? '' : a.move === 'own' ? words?.name[locale] ?? '' : t.move[a.move].name;
            // (a champion's own move is shown for longer, and its sounds wait for it)
            // (the first time a champion shows its own move, the line says what it does)
            const first = sigFirst.current && a.move === 'sig';
            const long = big ? SIG_PACE : 1;
            // (when the picture has them meet: render/renderer.ts, HIT and CONTACT)
            const hit = big ? 0.76 : 0.4;
            let text: string;
            const says: Array<() => void> = [];
            if (spec.kind === 'walk') { text = t.line.walk(mine, rival, a.move as 'fwd'); if (a.move === 'hop') sound.hop(); else sound.step(); }
            else if (spec.kind === 'rest') { text = t.line.rest(mine, rival, a.gain); sound.rest(); }
            else if (spec.kind === 'brace') { text = t.line.brace(mine, rival, a.gain); sound.brace(); }
            else if (spec.kind === 'cheer') {
              text = mine && own && ownReady(s) ? own.OWN_SAY[locale].cheered(a.gain) : t.line.cheer(mine, rival, a.ok);
              if (a.ok) { sound.cheer(); if (mine) says.push(() => { io.shout(t.call.cheer, 'gold'); io.cheer(); }); } else sound.shrug();
            } else {
              text = t.line.nudge({ mine, who: rival, move: first ? '' : name, ok: a.ok, force: a.force, shift: a.shift, blocked: a.blocked, slip: a.slip });
              if (a.move === 'own' && own) sound.own((b) => own.ownVoice(b, animal));
              if (a.ok) {
                if (a.blocked) sound.block(hit); else if (a.move !== 'own') sound.bop((spec.shift ?? 0) >= 2 ? 3 : (spec.force ?? 0) <= 2 ? 1 : 2, hit);
                if (mine) says.push(() => { io.cheer(); if (!a.out) io.shout(a.blocked ? t.call.blocked : t.call.hit, a.blocked ? 'info' : 'super'); });
              } else { sound.miss(0.3 * long); if (mine) says.push(() => io.shout(t.call.miss, 'info')); }
            }
            if (first && sig) { text = `${t.line.sig(sig.sig[locale], sig.sigAbout[locale])} ${text}`; sigFirst.current = false; }
            // (at the end the line keeps to the ending: there is no room for both, and the ending is what matters)
            let seen = first && sig ? t.line.sig(sig.sig[locale], sig.sigAbout[locale]) : text;
            if (a.out) {
              seen = `${t.line.out(mine, rival, a.out)}${mine && sig ? ` ${rival}: ${quoted(locale, (a.out === 'flag' && sig.tired ? sig.tired : sig.bye)[locale])}` : ''}`;
              text = `${text} ${seen}`;
              if (a.out === 'pond') { sound.splash(0.75 * long); says.push(() => io.shout(t.call.splash, mine ? 'gold' : 'info')); } else { sound.flag(0.5 * long); says.push(() => io.shout(t.call.flag, mine ? 'gold' : 'info')); }
            } else if (!mine && s.side[0].balance < s.side[0].maxBalance / 3 && a.force > 0) { text = `${text} ${t.line.wobbly}`; if (!first) seen = text; }
            // a flower opens for a nudge that landed, and three become the child's own move (the picture sends them off as it lands)
            if (own && s.cfg.own !== undefined && mine && spec.kind === 'nudge' && a.ok && !a.out && s.flowers > (a.move === 'own' ? 0 : had.current)) {
              const n = s.flowers;
              const first = a.move === 'own' ? 1 : had.current + 1;
              const ready = n >= FLOWERS;
              text = `${text} ${ready ? own.OWN_SAY[locale].got(own.OWN_WORDS[animal]!.name[locale]) : own.OWN_SAY[locale].opened(n)}`;
              says.push(() => { for (let i = first; i <= n; i++) sound.flower(i, (a.move === 'own' ? 0.9 : 0.42) + (i - first) * 0.12); if (ready) sound.ready(0.72 + (n - first) * 0.12); });
            }
            had.current = s.flowers;
            // (told as it lands: before that the line gave the ending away)
            says.push(() => { setLine(seen); io.say(text, true); });
            later.current.push(...says);
            break;
          }
          case 'won': case 'lost': {
            // what the match gave goes home to the camp; a lost one costs nothing and brings the crowd behind the next try
            const result = { stage: level.stage, boss: level.boss, won: e.type === 'won', stars: adventureStars(s) };
            const kept = readGameSave(GAME_ID, readSave);
            const r = applyRewards(kept, result);
            setGave(r.won);
            setSave((prev) => applyRewards(prev, result).save);
            if (e.type === 'won') {
              sound.win();
              io.say(`${t.wonSay(r.won.coins, r.won.xp)}${r.won.levels > 0 ? ` ${t.levelSay(levelOfSave(r.save), r.won.points)}` : ''}`, true);
              if (r.won.levels > 0) { sound.levelUp(); io.shout(t.call.level(levelOfSave(r.save)), 'gold'); }
              const fresh = newsOf?.(kept, r.save, r.won, locale);
              setNews(fresh ?? null);
              if (fresh?.call) { if (!r.won.levels) sound.fresh(); io.shout(fresh.call, 'gold'); }
            } else sound.lose();
            break;
          }
          default:
        }
      }
    },
    draw: (s, alpha, now) => {
      renderer.current?.draw(s, alpha, now);
      const has = ownReady(s) && (renderer.current?.medal ?? true);
      if (has !== medalOn.current) { medalOn.current = has; setMedal(has); }
      if (later.current.length && (renderer.current?.struck ?? true)) tellNow();
    },
    onKeyDown: (e, s, phase) => {
      const axis = AXIS[e.key];
      if (axis) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); return true; }
      if (e.key >= '0' && e.key <= '9') {
        const move = e.key === '0' ? (ownReady(s) ? 'own' : undefined) : placed(s)[Number(e.key) - 1];
        if (move && !e.repeat && phase === 'playing') pick(move);
        return true;
      }
      // on a key of the tray, Enter and Space press it as they do any button; with the focus elsewhere they bring it to the tray
      if ((e.key === 'Enter' || e.key === ' ') && phase === 'playing' && !onButton(e)) { moveFocus(wrap.current, 1, 0); setByKeys(true); return true; }
      return false;
    },
    onPad: (button, _s, phase) => {
      const axis = AXIS[button];
      if (axis) { moveFocus(wrap.current, axis[0], axis[1]); setByKeys(true); return; }
      if (button === 'a' && phase === 'playing') {
        const keys = navKeys(wrap.current);
        const at = keys.find((key) => key === document.activeElement);
        if (at) at.click(); else moveFocus(wrap.current, 1, 0);
        setByKeys(true);
      }
    },
    // Space presses the key in focus; only Escape and P pause
    spaceActs: true,
    // every try rolls other dice
    freshLevels: true,
  });
  session.current = game;

  /** The child's choice: taken when it is its turn and the move can be made; otherwise the reason is said. */
  function pick(move: MoveId): void {
    const g = session.current;
    const s = g?.state();
    if (!g || !s || !g.live()) return;
    sound.unlock();
    if (s.turn !== 0 || s.phase !== 'choose' || s.pick) { sound.knock(); g.say(t.why.wait, true); return; }
    const why = whyNot(s, 0, move);
    if (why && why !== 'none') { sound.knock(); g.say(t.why[why], true); setLine(`${move === 'own' ? own?.OWN_WORDS[s.cfg.player.look.animal]!.name[locale] : t.move[move as 'fwd'].name}: ${t.why[why]}.`); return; }
    if (choose(s, move)) { known.current.add(move); sound.click(); g.refresh(); }
  }

  // the match waiting behind the start panel takes the champion as the camp has it now
  const introOn = game.phase === 'intro';
  useEffect(() => {
    const s = session.current?.state();
    if (!s || !introOn) return;
    equip(s, cornerFor(save, level.stage), supportFor(save, level.stage));
    setEquipped((n) => n + 1);
  }, [introOn, save, level.stage]);

  // the picture keeps the log clear of the tray, wherever it stands
  const { phase, hud, outcome } = game;
  const trayOn = phase === 'playing' || phase === 'countdown' || phase === 'paused';
  useEffect(() => {
    const r = renderer.current;
    const box = wrap.current;
    const el = tray.current;
    if (!r) return;
    r.setRoof(small ? ROOF : 0);
    // (once the match is over the tray goes and the log stays where it is: it fell half the screen just before the card)
    if (!trayOn || !el || !box) { if (phase !== 'over') r.setTray(0, 0); return; }
    const measure = () => {
      const b = box.getBoundingClientRect();
      const k = el.getBoundingClientRect();
      if (side) r.setTray(0, Math.max(0, Math.round(b.right - k.left)));
      else r.setTray(Math.max(0, Math.round(b.bottom - k.top)), 0);
      const o = ownPlace.current?.getBoundingClientRect();
      if (o) r.setPad(o.left - b.left, o.top - b.top, o.width, o.height);
    };
    measure();
    if (typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(box);
    return () => ro.disconnect();
  }, [renderer, side, small, trayOn, phase, hud.rev, own, low]);

  const s = game.state();
  const waiting = !s || phase !== 'playing' || s.turn !== 0 || s.phase !== 'choose' || !!s.pick || s.status !== 'playing';
  const keys: TrayKey[] = !s ? [] : placed(s).map((id) => {
    const why = whyNot(s, 0, id);
    // (a cheer is sure once the medal lies there to be seen: told sooner, its key gave the third nudge away)
    const early = id === 'cheer' && ownReady(s) && !medal;
    const chance = chanceOf(early ? { ...s, flowers: 0 } : s, 0, id);
    const cost = specOf(id, -1).cost;
    const reason = why && why !== 'none' ? t.why[why] : null;
    const name = t.move[id as 'fwd'].name;
    const ends = why || waiting ? null : endsBy(s, 0, id);
    const lift = id === 'cheer' && ownReady(s) && medal && own;
    return { id, name, chance, sure: lift ? t.sure : undefined, cost, why: reason, ends, hidden: first && (!!why || id === 'back' || id === 'hop'), label: `${t.keyLabel(name, chance, cost, reason)}. ${ends ? t.ends[ends] : lift ? own.OWN_SAY[locale].cheer : t.move[id as 'fwd'].about}` };
  });

  // (made with the arrows or a gamepad, its key goes and takes the focus with it: it lands on the push, not nowhere)
  const keyWas = useRef(false);
  useEffect(() => {
    if (keyWas.current && !medal && byKeys && document.activeElement === document.body) wrap.current?.querySelector<HTMLElement>('[data-move="push"]')?.focus();
    keyWas.current = medal;
  }, [medal, byKeys]);

  // the child's own move, once its medal lies on the pad
  const animal = s?.cfg.player.look.animal ?? 0;
  const words = own?.OWN_WORDS[animal];
  const ownKey = (): ReactNode => {
    if (!own || !words || !s || !medal || !ownReady(s)) return null;
    const why = whyNot(s, 0, 'own');
    const reason = why && why !== 'none' ? t.why[why] : null;
    const ends = why || waiting ? null : endsBy(s, 0, 'own');
    const cost = specOf('own', -1, animal).cost;
    const k = { id: 'sig' as const, name: words.name[locale], chance: 100, cost, why: reason, ends, label: `${t.keyLabel(words.name[locale], 100, cost, reason)}. ${ends ? t.ends[ends] : words.about[locale]}` };
    return <own.OwnKey k={k} waiting={waiting} byKeys={byKeys} fine={!game.coarse} still={game.still} hand={level.own === 2 && !known.current.has('own')} sure={t.sure} low={low} onPick={() => pick('own')} />;
  };

  const point = first && s && !waiting ? helps(s, known.current) : null;

  // a turn-based board is described as it stands at every change (the champion may change behind the start panel too),
  // not a moment later: whose turn it is must never lag
  const label = s ? describe(s, phase === 'paused') : game.boardLabel;
  const openCamp = () => { setCampSeen(true); setCamp('camp'); };
  const go = () => {
    const state = game.state();
    const kept = readGameSave(GAME_ID, readSave);
    if (state) { equip(state, cornerFor(kept, level.stage), supportFor(kept, level.stage)); setLine(opening(state)); }
    game.start();
    if (state) game.say(opening(state), true);
  };
  // the first match of all: the child makes its champion first (the bot plays with the one there is)
  const start = () => {
    if (!save.made && !props.autopilot) { setCampSeen(true); setCamp('maker'); return; }
    go();
  };
  const cause = outcome?.cause === 'flag' ? 'flag' : outcome?.cause === 'call' ? 'call' : 'pond';
  const support = supportOf(supportFor(save, level.stage), level.boss);

  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = [t.starFinish, t.starSteady, t.starTurns(level.par)];
  return (
    <GameStage gameId={GAME_ID} bleed className={cn(CLEAR_BARS, className)} wrapRef={wrap} canvasRef={canvas} boardLabel={label} said={game.said}
      boardProps={{ onPointerDown: () => { sound.unlock(); setByKeys(false); } }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won }}
          // (on a small phone the bars stand where the callout would, and the line over the keys says the same)
          callout={game.callout && phase === 'playing' && !small ? <Callout {...game.callout} /> : null} />
      )}>
      {trayOn && (
        <MoveTray low={low} keys={keys} side={side} waiting={waiting} byKeys={byKeys} fine={!game.coarse} line={line} boxRef={tray} plain={plain} still={game.still} point={point && { move: point, known: known.current.has(point) }}
          turn={!s || s.out ? '…' : s.turn === 1 ? t.turn.rival : waiting ? t.turn.acting : t.turn.you}
          count={s && !s.out ? `${Math.min(s.turns + (s.turn === 0 && !waiting ? 1 : 0), s.cfg.limit)}/${s.cfg.limit}` : ''} label={t.tray} onPick={pick}
          own={level.own !== undefined && <div ref={ownPlace} data-own className={cn(low < 2 && 'absolute', side ? 'bottom-2' : low > 1 ? 'relative shrink-0' : 'bottom-full left-1/2 -translate-x-1/2')}
            style={side ? { right: 'calc(100% + 8px)', height: 'min(72px, 20vh)', width: 'min(224px, 42vw)' } : low > 1 ? { width: '42%' } : { width: 'min(240px, 66vw)', height: low ? 52 : 'min(76px, 11vh)' }}>{ownKey()}</div>} />
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} who="tup"
          goals={[
            level.own === 2 && own ? { icon: <TargetIcon />, text: <>{t.goal()}<own.HowPics mine={cornerOf(save).look} rival={level.rival.look} /></>, say: t.goal() } : { icon: <TargetIcon />, text: t.goal() },
            ...(sig ? [{ icon: <TrophyIcon />, text: t.goalBoss(sig.sig[locale], sig.sigAbout[locale]) }] : []),
            { icon: <ClockIcon />, text: t.goalLength(limitOf(level.par)) },
          ]}
          stars={starRules}
          best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
          extra={<Corners own={own} t={t} locale={locale} save={save} level={level} onCamp={openCamp} />}
          onStart={start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} news={news?.line} boss={level.boss} best={bestScore} still={game.still} goal={null} who="tup"
          lost={{
            heading: t.lost[cause].title,
            hint: `${t.lost[cause].hint} ${support > 0 ? t.lostMore.support(support, lends(save, level.stage)) : ''} ${campWaits(save) ? t.lostMore.camp(pointsLeft(save)) : ''}`.replace(/\s+/g, ' ').trim(), tell: `arena.${cause}`, advice: t.lost[cause].hint,
            icon: cause === 'flag' ? <Flag aria-hidden /> : cause === 'call' ? <Megaphone aria-hidden /> : <Waves aria-hidden />, pose: 'cheer',
            // (with something waiting there, the camp opens right here; its key stays once it has been used, as the focus comes back to it)
            more: campWaits(save) || campSeen ? { label: t.intro.camp, leading: <Tent aria-hidden />, onPress: openCamp } : undefined,
          }}
          extra={news?.tile ?? { label: t.stats.coins, value: `+${gave.coins}`, icon: <Coins aria-hidden />, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
      {campSeen && (
        <Suspense fallback={null}>
          <CampDialog mode={camp ?? 'camp'} open={camp !== null} onOpenChange={(open) => { if (!open) setCamp(null); }} locale={locale}
            title={camp === 'maker' ? t.maker.title : t.intro.camp} about={camp === 'maker' ? t.maker.about : t.intro.campAbout} done={t.maker.done}
            onDone={() => { setCamp(null); go(); }} />
        </Suspense>
      )}
    </GameStage>
  );
}
