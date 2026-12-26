import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ComponentType, type PointerEvent } from 'react';
import { ChevronsDown, Cookie, HandHeart } from 'lucide-react';
import { Button, TargetIcon, cn } from '@poiana/ui';
import { GameStage } from '../../kit/GameStage';
import { SPACE, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, onButton, useGameSession, useRenderer, useStill } from '../../kit/session';
import { Sign } from '../../kit/signs';
import type { IntroRead } from '../../kit/voice';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { BOOSTS, applyBoosts, configForEndless } from '../engine/endless';
import { FREE, STEP_MS, configFromLevel, createGame, helped, layDown, offered, tableOf, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState } from '../engine/types';
import { readPalette } from '../render/palette';
import { artHere, fetchArt } from '../render/packs';
import { SnapRenderer } from '../render/renderer';
import { LOOKS, type LookId } from '../looks';
import { STRINGS, linesWords, ruleWords, type SnapStrings } from '../strings';
import { Hands, clickSteps, pushKey, readTriggers } from './hands';
import { SnapSound } from './sound';

export type SnapGameProps = GameProps;

/** The pictures on the keys that choose a cloth: they come after the card. */
const Swatch = lazy(async (): Promise<{ default: ComponentType<{ id: LookId }> }> => import('../Swatch').then((m) => ({ default: m.Swatch }), () => ({ default: () => null })));
/** What reads the start card to a child who cannot read yet: only the card has words to say here, so the voice comes after it too. */
const Reader = lazy(async (): Promise<{ default: ComponentType<IntroRead> }> => import('../../kit/voice').then((m) => ({ default: m.ReadIntro }), () => ({ default: () => null })));
const ReadIntro = (said: IntroRead) => <Suspense fallback={null}><Reader {...said} /></Suspense>;
/** The kit's key over the board (`PAD_KEY`, a test holds them equal), written here so that its four arrows are not fetched with it. */
export const KEY = 'touch-none size-[64px] rounded-2xl after:absolute after:-inset-[4px] md:size-[72px] [&_svg]:size-[32px] [&_svg]:stroke-[3]';
/** How long a level waits for its pictures, from when its card opens. */
const ART_WAIT_MS = 6000;
const NOTHING: readonly GameEvent[] = [];
const KEY_CAPS = [[SPACE], ['←', '→'], ['↑', '↓']] as const;

const isEndless = (s: GameState): boolean => s.cfg.mode === 'endless';
/** What may still go wrong: slips the table bears; in endless, the spoiled orders that end it (none left when it is over). */
export const leftOf = (s: GameState): number => Math.max(0, s.cfg.crumbs - s.slips + (isEndless(s) ? 1 : 0));
function readHud(s: GameState, t: SnapStrings): StandardHudState {
  const { unit } = tableOf(s);
  return {
    ...EMPTY_STANDARD_HUD, score: s.score, goal: { ...goalProgress(s), label: t.goalShort[unit - 1] ?? t.goalShort[0]! }, combo: s.streak, lives: s.cfg.crumbs < FREE ? leftOf(s) : null,
    ...(isEndless(s) ? { spare: s.spare, detail: t.table(s.wave).replace('!', '') } : {}),
  };
}
/** What lies there to choose from, by name, and what the friend who asks would like first. */
const choice = (s: GameState, t: SnapStrings): string => {
  const names = offered(s).map((i) => t.thing[s.cfg.things[i]!.kind]);
  const wished = names[s.wish];
  return wished ? `${t.choose(names)} ${t.wishes(t.friend[tableOf(s).who[s.asks]], wished)}` : t.choose(names);
};
function describe(s: GameState, t: SnapStrings, paused: boolean): string {
  const at = goalProgress(s); const on = s.phase === 'pick';
  return t.boardLabel({ table: isEndless(s) ? s.wave : 0, done: at.value, of: at.max, thing: on ? choice(s, t) : `${t.thing[s.thing.spec.kind]}.`, rule: on ? '' : ruleWords(t, s.thing.rule, s.thing.way), left: s.cfg.crumbs < FREE ? leftOf(s) : null, score: s.score, paused });
}

/** Snap!: the kit's session (kit/session.ts) run on this game's engine, picture, words, sounds and hands (hands.ts). */
export function SnapGame(props: SnapGameProps) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;
  const host = level?.who[0] ?? 'tup';
  const looks = useLook('trosc', LOOKS);
  const look = looks.look as LookId;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new SnapSound(lvl));
  const still = useStill();
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new SnapRenderer(cv, pal), readPalette, (r) => { r.say(t.word); r.setLook(look); r.heard = (kind, bite) => { if (bite) sound.bite(bite); else sound.rest(kind); }; });
  useEffect(() => { renderer.current?.say(t.word); renderer.current?.setLook(look); }, [renderer, t, look]);
  // the art of this level's goods and place (endless: of all): it comes while the card is read
  const wanted = useMemo(() => { const cfg = level ? configFromLevel(level) : configForEndless('turbo', 1); return { ...cfg, cloth: look !== 'check' }; }, [level, look]);
  const ready = useRef(artHere(wanted));
  useEffect(() => {
    let on = true;
    ready.current = artHere(wanted);
    if (ready.current) return;
    const go = () => { if (on) { ready.current = true; renderer.current?.refresh(); } };
    void fetchArt(wanted).then(go);
    // a net that neither brings it nor says no does not hold the game up: it is played plain until it comes
    const late = window.setTimeout(go, ART_WAIT_MS);
    return () => { on = false; window.clearTimeout(late); };
  }, [wanted, renderer]);
  const hands = useRef(new Hands());
  // the autopilot of the dev tools is fetched when it is asked for
  const bot = useRef<{ move(s: GameState): void; fresh(): void } | null>(null);
  const { autopilot } = props;
  useEffect(() => { if (autopilot) void import('../engine/bot').then(({ botMove, newMind }) => { let mind = newMind(); bot.current = { move: (s) => botMove(s, mind), fresh: () => { mind = newMind(); } }; }); }, [autopilot]);
  const spoken = useRef('');
  const [pushed, setPushed] = useState(false);
  /** The last slip of the run: when a level is lost, its own line says what to try. */
  const [slipped, setSlipped] = useState('');

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(level ? helped(configFromLevel(level, seed), props.help ?? 0) : configForEndless(difficulty, seed)),
    stepMs: STEP_MS,
    tick: (s) => (ready.current ? tick(s) : NOTHING),
    // (a level's help is already in its rules, `helped`: the kit only says so)
    boosts: { kinds: BOOSTS, apply: (s, kinds) => { if (isEndless(s)) applyBoosts(s, kinds); } },
    before: (s, pad) => { const r = renderer.current; hands.current.write(s.input, r?.layout.reach ?? 90, pad, pad ? readTriggers() : 0); r?.raise(hands.current.near); },
    bot: (s) => bot.current?.move(s),
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    describe: (s, paused) => describe(s, t, paused),
    onRun: () => { hands.current.clear(); bot.current?.fresh(); renderer.current?.reset(); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, s, now);
      // what a screen reader hears of this step, in one line
      let words = '';
      const tell = (text: string) => { words = words ? `${words} ${text}` : text; };
      const { kind, big, sizes } = s.thing.spec; const many = s.thing.lines.length > 1;
      for (const e of events) {
        switch (e.type) {
          case 'enter': sound.come(); break;
          case 'pick': tell(choice(s, t)); break;
          case 'eye': sound.eye(); tell(t.thing[s.cfg.things[offered(s)[e.at]!]!.kind]); break;
          case 'picked': sound.picked(e.wished); if (e.wished) { io.shout(t.chosenWish, 'gold'); io.cheer(); } break;
          case 'wave': sound.table(); io.shout(t.table(e.wave), 'super'); io.cheer(); tell(t.table(e.wave)); break;
          case 'ready': tell(`${big ? t.giant(t.thing[kind]) : t.thing[kind]}. ${many ? linesWords(t, s.thing.spec) : ''}${many && s.thing.rule !== 'plain' ? ' ' : ''}${many && s.thing.rule === 'plain' ? '' : ruleWords(t, s.thing.rule, s.thing.way)}`); break;
          case 'creak': sound.creak(kind, e.level); break;
          case 'warn': sound.warn(kind); break;
          case 'mark': sound.mark(); tell(s.thing.byPush ? t.atMarkKey : t.atMark); break;
          case 'light': if (s.thing.rule === 'heave') sound.heave(); else sound.light(); tell(t.light); break;
          case 'wear': if (s.thing.rule === 'pile') sound.stick(e.n, kind); else sound.wear(e.n, kind); break;
          case 'notyet': sound.notyet(); tell(sizes ? t.lines.other : t.notyet); break;
          case 'line': sound.snap(kind, true, s.streak, big); tell(t.lineOff(e.left)); { const n = s.thing.lines.find((q) => !q.done && q.order === Math.min(...s.thing.lines.filter((z) => !z.done).map((z) => z.order))); if (n && n.rule !== 'plain') tell(ruleWords(t, n.rule, n.way)); } break;
          case 'slip': { const why = sizes && e.kind === 'wrong' ? t.lines.other : t.slip[e.kind].line; setSlipped(why); tell(why); } sound.slip(kind, e.kind === 'swing'); io.shout(t.slip[e.kind].brief, 'danger'); if (e.spare) tell(t.shop.chanceUsed); else if (e.spoiled) tell(t.spoiled(leftOf(s))); break;
          case 'snap':
            sound.snap(kind, e.clean, e.streak, big);
            { const { value, max } = goalProgress(s); tell(t.snapped(t.thing[kind], value, max)); }
            if (e.streak >= 3) { io.shout(t.row(e.streak), 'super'); io.cheer(); }
            break;
          case 'won': sound.win(); break;
          case 'lost': sound.lose(); break;
          default: break;
        }
      }
      // the same line twice running is a new one to a screen reader only if its text differs: it ends in a space then
      if (words) { spoken.current = words === spoken.current ? `${words}\u00a0` : words; io.say(spoken.current, true); }
    },
    onRecord: (now) => renderer.current?.record(now),
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now),
    onKeyDown: (e) => {
      const key = pushKey(e);
      if (!key) return false;
      const own = e.target instanceof HTMLElement && !!e.target.closest('[data-push]');
      if (onButton(e) && !own && (e.key === ' ' || e.key === 'Enter')) return false;
      if (!e.repeat) { hands.current.keyDown(key); renderer.current?.heldBy('keys'); }
      return true;
    },
    onKeyUp: (e) => { const key = pushKey(e); if (key) hands.current.keyUp(key); },
    spaceActs: true,
    unhurried: true,
    feasted: true,
  });

  const { phase, hud, outcome } = game;
  // a pause, the end, or the window left: nothing stays held
  const open = phase === 'playing' || phase === 'countdown';
  const { state } = game;
  useEffect(() => { if (!open) { hands.current.clear(); setPushed(false); const s = state(); if (s && phase === 'paused') layDown(s); } }, [open, phase, state]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas) || !game.armed()) return;
    sound.unlock();
    const r = renderer.current;
    const { x, y } = boardPoint(e);
    // several to choose from: the one that is touched
    const s = game.state();
    if (s?.phase === 'pick') { const at = r?.offerAt(s, x, y) ?? -1; if (at >= 0) hands.current.pick(at); }
    if (!hands.current.grab(e.pointerId, x, y, r?.layout.cx ?? e.currentTarget.clientWidth / 2, e.pointerType !== 'mouse' && !!r?.overCrease(x, y))) return;
    r?.heldBy('touch');
    capture(e);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => { if (hands.current.holding) { const { x, y } = boardPoint(e); hands.current.move(e.pointerId, x, y); } };
  const letGo = (e: PointerEvent<HTMLDivElement>) => hands.current.release(e.pointerId);

  const click = () => { const s = game.state(); if (s) hands.current.click(clickSteps(s), s.thing.spent); };
  const push = (on: boolean) => { hands.current.press(on); setPushed(on); if (on) sound.unlock(); };
  const starRules = level && [t.starFinish, t.starStreak(level.streak), t.starSlips(level.slips)];
  return (
    <GameStage gameId="trosc" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp: letGo, onPointerCancel: letGo }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: host }}
          combo={t.combo} lives={{ icon: <Sign icon={Cookie} of="lives" />, label: level ? t.slipsLeft : t.ordersLeft }} spare={{ name: t.boost.chance.name }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {open && (
        // the one key: tapped it bends a little, held it bends hard, for a hand that cannot drag, a switch or a screen reader
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-[max(8px,env(safe-area-inset-bottom))] landscape:justify-end landscape:pr-[max(14px,env(safe-area-inset-right))]">
          <Button type="button" variant="neutral" size="icon-lg" data-push="" data-down={pushed || undefined} aria-label={t.push} className={cn(KEY, 'pointer-events-auto relative touch-none')}
            onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } push(true); }}
            onPointerUp={() => push(false)} onPointerCancel={() => push(false)} onLostPointerCapture={() => push(false)}
            onClick={(e) => { if (e.detail === 0) click(); }} onContextMenu={(e) => e.preventDefault()}>
            <ChevronsDown aria-hidden />
          </Button>
        </div>
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} aloud={ReadIntro}
          goals={level ? [
            { icon: <TargetIcon />, text: t.goal(level.things.length, level.unit) }, { icon: <Sign icon={Cookie} of="lives" />, text: level.crumbs < FREE ? t.slipsAllowed(level.crumbs) : t.slipsFree },
            ...(level.pick > 1 ? [{ icon: <Sign icon={HandHeart} of="help" />, text: t.pickRule }] : []),
          ] : undefined} who={host}
          about={t.difficulty[difficulty].about} best={bestScore} boosts={game.offers}
          extra={level?.unit !== 2 && (
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars} locked={t.looks.locked} onPick={looks.pick}
              swatch={(id) => <Suspense fallback={null}><Swatch id={id as LookId} /></Suspense>} />
          )}
          stars={starRules} coarse={game.coarse} controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} best={bestScore} still={game.still} goal={hud.goal}
          lost={{ heading: level ? t.lost : t.lostOrders, hint: slipped, tell: 'snap.crumbs', icon: <Cookie aria-hidden /> }}
          who={host} boss={level?.boss} subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined} extra={{ label: t.stats.row, value: outcome.maxCombo ?? 0, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
