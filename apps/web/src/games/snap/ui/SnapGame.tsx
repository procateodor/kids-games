import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { ChevronsDown, Cookie } from 'lucide-react';
import { Button, TargetIcon, cn } from '@poiana/ui';
import { GameStage } from '../../kit/GameStage';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { PAD_KEY } from '../../kit/TouchPad';
import { StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, onButton, useGameSession, useRenderer, useStill } from '../../kit/session';
import type { GameProps } from '../../kit/types';
import { botMove, newMind } from '../engine/bot';
import { STEP_MS, configFromLevel, createGame, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { FOOD, type GameEvent, type GameState } from '../engine/types';
import { readPalette } from '../render/palette';
import { artHere, fetchArt } from '../render/packs';
import { SnapRenderer } from '../render/renderer';
import { STRINGS, type SnapStrings } from '../strings';
import { Hands, pushKey, readTriggers } from './hands';
import { SnapSound } from './sound';

export type SnapGameProps = GameProps;

const NOTHING: readonly GameEvent[] = [];
const KEY_CAPS = [['Space'], ['←', '→'], ['↑', '↓']] as const;

function readHud(s: GameState, t: SnapStrings): StandardHudState {
  return { ...EMPTY_STANDARD_HUD, score: s.score, goal: { ...goalProgress(s), label: t.goalShort[s.cfg.unit - 1] ?? t.goalShort[0]! }, combo: s.streak, lives: Math.max(0, s.cfg.crumbs - s.slips) };
}
const describe = (s: GameState, t: SnapStrings, paused: boolean): string => t.boardLabel({
  done: s.done, of: s.cfg.things.length, thing: t.thing[s.thing.spec.kind], rule: t.rule[s.thing.spec.rule], left: Math.max(0, s.cfg.crumbs - s.slips), score: s.score, paused,
});

/** Snap!: the kit's session (kit/session.ts) run on this game's engine, picture, words, sounds and hands (hands.ts). */
export function SnapGame(props: SnapGameProps) {
  const { levelId, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = levelById(levelId ?? '') ?? LEVELS[0]!;
  const title = level.title[locale];
  const rules = useMemo(() => configFromLevel(level), [level]);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new SnapSound(lvl));
  const still = useStill();
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new SnapRenderer(cv, pal), readPalette, (r) => r.say(t.word));
  useEffect(() => { renderer.current?.say(t.word); }, [renderer, t]);
  // the art of this level's unit: it comes while the card is read
  const kinds = useMemo(() => level.things.map((q) => q.kind), [level]);
  const ready = useRef(artHere(kinds, level.unit));
  useEffect(() => {
    let on = true;
    ready.current = artHere(kinds, level.unit);
    if (!ready.current) void fetchArt(kinds, level.unit).then(() => { if (on) { ready.current = true; renderer.current?.refresh(); } });
    return () => { on = false; };
  }, [kinds, level, renderer]);
  const hands = useRef(new Hands());
  const mind = useRef(newMind());
  const spoken = useRef('');
  const [pushed, setPushed] = useState(false);

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(configFromLevel(level, props.seed ?? seed)),
    stepMs: STEP_MS,
    tick: (s) => (ready.current ? tick(s) : NOTHING),
    boosts: { kinds: ['chance'], apply: (s, list) => { s.cfg = { ...s.cfg, crumbs: s.cfg.crumbs + list.length }; } },
    before: (s, pad) => { const r = renderer.current; hands.current.write(s.input, r?.layout.reach ?? 90, pad, pad ? readTriggers() : 0); r?.raise(hands.current.near); },
    bot: (s) => botMove(s, mind.current),
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    describe: (s, paused) => describe(s, t, paused),
    onRun: () => { hands.current.clear(); mind.current = newMind(); renderer.current?.reset(); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, s, now);
      // what a screen reader hears of this step, in one line
      let words = '';
      const tell = (text: string) => { words = words ? `${words} ${text}` : text; };
      const { kind, rule, big } = s.thing.spec;
      for (const e of events) {
        switch (e.type) {
          case 'enter': sound.come(); break;
          case 'ready': tell(`${big ? t.giant(t.thing[kind]) : t.thing[kind]}. ${t.rule[rule]}`); break;
          case 'creak': sound.creak(kind, e.level); break;
          case 'warn': sound.warn(kind); break;
          case 'mark': sound.mark(); tell(t.atMark); break;
          case 'light': sound.light(); tell(t.light); break;
          case 'wear': sound.wear(e.n, kind); break;
          case 'notyet': sound.notyet(); tell(t.notyet); break;
          case 'line': sound.snap(kind, true, s.streak + 1, big); sound.after(kind, FOOD.has(kind), !FOOD.has(kind)); tell(t.lineOff(e.left)); break;
          case 'slip': sound.slip(kind, e.kind === 'swing'); io.shout(t.slip[e.kind].brief, 'danger'); tell(t.slip[e.kind].line); break;
          case 'snap':
            sound.snap(kind, e.clean, e.streak, big);
            sound.after(kind, FOOD.has(kind), true);
            tell(t.snapped(t.thing[kind], s.done, s.cfg.things.length));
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
  });

  const { phase, hud, outcome } = game;
  // a pause, the end, or the window left: nothing stays held
  const open = phase === 'playing' || phase === 'countdown';
  useEffect(() => { if (!open) { hands.current.clear(); setPushed(false); } }, [open]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas) || !game.armed()) return;
    sound.unlock();
    const r = renderer.current;
    const { x, y } = boardPoint(e);
    if (!hands.current.grab(e.pointerId, x, y, r?.layout.cx ?? e.currentTarget.clientWidth / 2, e.pointerType !== 'mouse' && !!r?.overCrease(x, y))) return;
    r?.heldBy('touch');
    capture(e);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => { if (hands.current.holding) { const { x, y } = boardPoint(e); hands.current.move(e.pointerId, x, y); } };
  const letGo = (e: PointerEvent<HTMLDivElement>) => hands.current.release(e.pointerId);

  const push = (on: boolean) => { hands.current.press(on); setPushed(on); if (on) sound.unlock(); };
  const starRules = [t.starFinish, t.starStreak(rules.par.streak), t.starSlips(rules.par.slips)];
  return (
    <GameStage gameId="trosc" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp: letGo, onPointerCancel: letGo }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: level.who[0] }}
          combo={t.combo} lives={{ icon: <Cookie aria-hidden />, label: t.slipsLeft }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {open && (
        // the one key: tapped it bends a little, held it bends hard, for a hand that cannot drag, a switch or a screen reader
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-[max(10px,env(safe-area-inset-bottom))] landscape:justify-end landscape:pr-[max(14px,env(safe-area-inset-right))]">
          <Button type="button" variant="neutral" size="icon-lg" data-push="" data-down={pushed || undefined} aria-label={t.push} className={cn(PAD_KEY, 'pointer-events-auto relative touch-none')}
            onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } push(true); }}
            onPointerUp={() => push(false)} onPointerCancel={() => push(false)} onLostPointerCapture={() => push(false)}
            onClick={(e) => { if (e.detail === 0) hands.current.click(); }} onContextMenu={(e) => e.preventDefault()}>
            <ChevronsDown aria-hidden />
          </Button>
        </div>
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} aloud
          goals={[{ icon: <TargetIcon />, text: t.goal(level.things.length, level.unit) }, { icon: <Cookie aria-hidden />, text: t.slipsAllowed(level.crumbs) }]} who={level.who[0]}
          stars={starRules} coarse={game.coarse} controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} best={bestScore} still={game.still} goal={hud.goal}
          lost={{ heading: t.lost.title, hint: t.lost.hint, icon: <Cookie aria-hidden /> }}
          who={level.who[0]} boss={level.boss} extra={{ label: t.stats.row, value: outcome.maxCombo ?? 0, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
