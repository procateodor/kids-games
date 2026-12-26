import { useEffect, useRef, type PointerEvent } from 'react';
import { MoveRight, Sparkles, Tags } from 'lucide-react';
import { TargetIcon, cn } from '@poiana/ui';
import { Fingers, wobbled } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import type { PadButton } from '../../kit/gamepad';
import { ARROWS, SPACE, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, onButton, useGameSession, useRenderer, useStill } from '../../kit/session';
import { Sign } from '../../kit/signs';
import type { GameProps } from '../../kit/types';
import { ReadIntro, starLine, useVoice } from '../../kit/voice';
import { botMove } from '../engine/bot';
import { configFromLevel } from '../engine/config';
import { STEP_MS, act, createGame, dropInto, heldThing, hover, lift, moveCursor, multiplier, pickBin, pointed, putDown, rightBin, setCols, thingById, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { SWATCH } from '../Swatch';
import { readPalette } from '../render/palette';
import { TidyRenderer } from '../render/renderer';
import { STRINGS, type TidyStrings } from '../strings';
import { TidySound } from './sound';

export type TidyGameProps = GameProps;

/** The keys that move the ring, lift and let go, and put straight into a container, as the start panel shows them. */
const KEY_CAPS = [ARROWS, [SPACE], ['1', '2', '3', '4']] as const;
/** When the picture has a thing in its container, set down again, and the lid shut under a wrong one (seconds: render/renderer.ts). */
const LANDS_S = 0.29, DOWN_S = 0.18, SHUT_S = 0.1;
/** How far a press may wander and still be a tap (pixels). */
const TAP_SLOP = 10;

/** The way a key or a gamepad's direction sends the ring. */
const KEY_AXIS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};
const PAD_AXIS: Partial<Record<PadButton, readonly [number, number]>> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

function readHud(s: GameState, t: TidyStrings): StandardHudState {
  return {
    score: s.score,
    goal: { ...goalProgress(s), label: t.goalShort },
    timeLeft: null,
    combo: s.streak > 1 ? multiplier(s) : 0,
    lives: null,
    spare: 0,
    powers: [],
  };
}

/**
 * The Pantry („Cămara”, D-192): the kit's session (kit/session.ts) run on this game's engine, picture, words and
 * sounds. A game of levels only, and a gentle one: no level of it can be lost. A thing is dragged to a container, or
 * tapped and then the container is tapped; keys and a gamepad move a ring among the things, lift the ringed one and
 * choose the container it goes into.
 */
export function TidyGame(props: TidyGameProps) {
  const { levelId, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = levelById(levelId ?? '') ?? LEVELS[0]!;
  const title = level.title[locale];
  const who = level.guest ?? 'ilinca';
  const plan = configFromLevel(level);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new TidySound(lvl));
  const looks = useLook('camara', LOOKS);

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new TidyRenderer(cv, pal), readPalette, (r) => { r.setLook(look); r.setUnit(level.unit); r.setGuest(who); });
  useEffect(() => { renderer.current?.setLook(look); renderer.current?.setUnit(level.unit); renderer.current?.setGuest(who); }, [renderer, look, level.unit, who]);

  const signs = (s: GameState): string[] => s.bins.map((b) => t.sign(b.rule));

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(configFromLevel(level, seed)),
    stepMs: STEP_MS,
    unhurried: !level.rounds.some((d) => d.shelf),
    tick,
    // up and down go by the table's columns as the picture lays them out
    before: (s) => { const r = renderer.current; if (r && r.cols !== s.cols) setCols(s, r.cols); },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    ask: (s) => t.newLabels(s.round + 1, signs(s), s.shelf > 0, false),
    describe: (s, paused) => {
      // a pause puts the thing in hand back (below), so a paused board has none
      const held = paused ? null : heldThing(s);
      return t.boardLabel({
        round: s.round + 1, rounds: s.cfg.rounds.length, signs: signs(s), held: held ? t.thing(held, s.sized) : null,
        left: s.things.length, shelf: s.shelf > 0, score: s.score, paused,
      });
    },
    onRun: () => renderer.current?.reset(),
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, s, now);
      const lands = still ? 0 : LANDS_S;
      for (const e of events) {
        switch (e.type) {
          case 'lift': {
            const th = thingById(s, e.id);
            sound.lift(!!th && th.food >= 0);
            if (th) io.say(t.lifted(t.thing(th, s.sized)));
            break;
          }
          case 'down': sound.down(still ? 0 : DOWN_S, (thingById(s, e.id)?.food ?? -1) >= 0); break;
          case 'sorted':
            sound.right(e.streak, e.golden, s.bins[e.bin]?.rule.other ? 'basket' : look, lands, e.full);
            if (e.golden) io.shout(t.short.golden, 'gold');
            if (e.streak === 3 || e.streak === 5) io.cheer();
            io.say(t.sorted(s.things.length));
            break;
          case 'wrong': {
            sound.wrong(still ? 0 : SHUT_S);
            const th = thingById(s, e.id);
            const bin = s.bins[e.bin];
            if (e.twice) io.shout(t.short.twice, 'info');
            else if (e.full) io.shout(t.short.full, 'info');
            else if (e.hint) io.shout(t.short.look, 'info');
            if (th && bin) io.say(e.hint && !e.full ? `${t.wrong(t.thing(th, s.sized), t.sign(bin.rule), false, e.twice)} ${t.hinted(rightBin(s, th) + 1)}` : t.wrong(t.thing(th, s.sized), t.sign(bin.rule), e.full, e.twice), true);
            break;
          }
          case 'lap': sound.lap(); io.say(t.lap); break;
          case 'round':
            if (!e.last) { sound.round(e.clean, lands + 0.1); if (!s.cfg.rounds[e.round + 1]?.same) sound.shelve(s.bins.length, look); }
            if (e.clean) io.shout(t.short.clean, 'super');
            io.say(t.roundDone(e.clean), true);
            io.cheer();
            break;
          case 'signs':
            sound.flip();
            if (e.fresh) io.shout(t.short.labels, 'info');
            io.say(t.newLabels(e.round + 1, signs(s), s.shelf > 0, e.fresh), true);
            break;
          case 'deal': sound.deal(e.shelf); break;
          case 'won': sound.win(lands); break;
        }
      }
    },
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now),
    onKeyDown: (e, s) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const axis = KEY_AXIS[k];
      if (axis) { moveCursor(s, axis[0], axis[1]); return true; }
      if (k.length === 1 && k >= '1' && k <= '4') { if (!e.repeat) pickBin(s, Number(k) - 1); return true; }
      if (k === ' ' || k === 'Enter') {
        if (onButton(e)) return false;
        if (!e.repeat) act(s);
        return true;
      }
      if (k === 'Backspace') { putDown(s); return true; }
      return false;
    },
    onPad: (button, s) => {
      const axis = PAD_AXIS[button];
      if (axis) moveCursor(s, axis[0], axis[1]);
      else if (button === 'a') act(s);
      else if (button === 'b') putDown(s);
    },
    spaceActs: true,
    // which colours, shapes and kinds, and where things lie, are dealt anew on every try
    freshLevels: true,
  });

  const { phase, hud, outcome } = game;

  // One finger (or the mouse) at a time. A press on a thing lifts it and it follows the finger, a little above it; let
  // go over a container and it goes in, anywhere else and it goes back. A press that does not wander is a tap: the
  // thing stays lifted, and the next tap on a container puts it in (a tap elsewhere puts it back).
  const fingers = useRef(new Fingers());
  const press = useRef<{ pointer: number; id: number; x: number; y: number; moved: boolean; again: boolean } | null>(null);
  /** The other hand's finger, come down on a container while the first still rests on its thing. */
  const beside = useRef<{ pointer: number; x: number; y: number; at: number } | null>(null);
  // a pause puts the thing in hand back: nothing hangs in the air under the menu
  useEffect(() => {
    if (phase === 'playing' || phase === 'countdown') return;
    const s = game.state();
    press.current = beside.current = null;
    fingers.current.clear();
    renderer.current?.dragEnd();
    if (s) putDown(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    const p = boardPoint(e);
    if (!fingers.current.press(e)) {
      // another finger has a thing already: this one may only take the game from it on a thing of its own (below)
      if (r.thingAt(s, p.x, p.y) >= 0) capture(e); else fingers.current.lift(e);
      if (r.binAt(s, p.x, p.y) >= 0) beside.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      return;
    }
    press.current = null;
    sound.unlock();
    pointed(s);
    const bin = r.binAt(s, p.x, p.y);
    const had = s.held;
    if (had >= 0 && bin >= 0) { fingers.current.lift(e); dropInto(s, bin); return; }
    const id = r.thingAt(s, p.x, p.y);
    if (id >= 0 && lift(s, id)) {
      capture(e);
      press.current = { pointer: e.pointerId, id, x: p.x, y: p.y, moved: false, again: had === id };
      r.dragTo(p.x, p.y);
      return;
    }
    fingers.current.lift(e);
    if (had >= 0) putDown(s);
    else if (bin >= 0) r.showHand();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const f = fingers.current.move(e);
    const s = game.state();
    const r = renderer.current;
    if (!f || !s || !r) return;
    const p = boardPoint(e);
    if (press.current?.pointer !== e.pointerId) {
      // the finger that had the game only rested: this one slides, with the thing it came down on
      const x = p.x - (e.clientX - f.x);
      const y = p.y - (e.clientY - f.y);
      const id = game.armed() ? r.thingAt(s, x, y) : -1;
      if (id < 0 || !lift(s, id)) return;
      press.current = { pointer: e.pointerId, id, x, y, moved: true, again: false };
    }
    const pr = press.current;
    if (!pr.moved && Math.hypot(p.x - pr.x, p.y - pr.y) > TAP_SLOP) pr.moved = true;
    r.dragTo(p.x, p.y);
    if (s.held === pr.id) hover(s, pr.moved ? r.binUnder(s, p.x, p.y) : -1);
  };
  const release = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const f = fingers.current.lift(e);
    const pr = press.current;
    const s = game.state();
    const r = renderer.current;
    const other = beside.current;
    if (other?.pointer === e.pointerId) {
      // one hand takes the thing, the other taps its container, whichever of the two lifts first
      beside.current = null;
      if (cancelled || !wobbled(other, e) || pr?.moved || !s || !r || s.held < 0 || !game.armed()) return;
      const p = boardPoint(e);
      const bin = r.binAt(s, p.x, p.y);
      if (bin >= 0) { press.current = null; fingers.current.clear(); r.dragEnd(); dropInto(s, bin); }
      return;
    }
    if (!pr || pr.pointer !== e.pointerId) return;
    press.current = null;
    r?.dragEnd();
    if (!s || !r || s.held !== pr.id) return;
    const p = boardPoint(e);
    const bin = pr.moved && !cancelled ? r.binUnder(s, p.x, p.y) : -1;
    if (bin >= 0) dropInto(s, bin);
    // dragged and let go anywhere else, or tapped a second time: back where it was; a first tap leaves it lifted, though the finger wandered
    else if ((pr.moved && !(f && wobbled(f, e))) || pr.again || cancelled) putDown(s);
    else hover(s, -1);
  };

  const shelf = level.rounds.some((d) => d.shelf);
  const gold = level.rounds.some((d) => d.golden);
  // for those who cannot read yet, the lines a screen reader is given are said aloud (D-207)
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = [t.starFinish, t.starScore(plan.par.score), t.starMisses(plan.par.misses)];
  useVoice(starLine(game.said, outcome, starRules, t.starToWin), phase === 'playing' || phase === 'over', locale);
  return (
    <GameStage gameId="camara" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp: (e) => release(e, false), onPointerCancel: (e) => release(e, true) }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who }}
          combo={t.combo}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} aloud={ReadIntro} who={who}
          goals={[
            { icon: <TargetIcon />, text: t.goal(plan.total) },
            ...(level.rounds.length > 1 ? [{ icon: <Sign icon={Tags} of="news" />, text: t.rounds(level.rounds.length) }] : []),
            ...(shelf ? [{ icon: <Sign icon={MoveRight} of="news" />, text: t.onShelf }] : []),
            ...(gold ? [{ icon: <Sign icon={Sparkles} of="news" />, text: t.hasGold }] : []),
          ]}
          stars={starRules}
          coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
          extra={(
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <svg viewBox="0 0 36 36" aria-hidden>{SWATCH[id as LookId]}</svg>} locked={t.looks.locked} onPick={looks.pick} />
          )}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} boss={level.boss} best={bestScore} still={game.still} goal={hud.goal} who={who}
          lost={{ heading: t.never.title, hint: t.never.hint, icon: <Tags aria-hidden /> }}
          extra={{ label: t.stats.combo, value: outcome.maxCombo ?? 0, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
