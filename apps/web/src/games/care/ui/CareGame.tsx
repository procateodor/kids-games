import { useEffect, useMemo, useRef, type PointerEvent, type ReactNode } from 'react';
import { Carrot, Droplets, Sunset } from 'lucide-react';
import { TargetIcon, cn } from '@poiana/ui';
import { Fingers } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, onButton, useGameSession, useRenderer, useStill, type Session } from '../../kit/session';
import type { PadButton } from '../../kit/gamepad';
import type { GameProps } from '../../kit/types';
import { useVoice } from '../../kit/voice';
import { botMove } from '../engine/bot';
import { configFromLevel } from '../engine/config';
import { COMBO_STEP, MAX_MULT, STEP_MS, act, createGame, cycleTool, feed, holdRing, leave, moveRing, multiplier, needOf, pickTool, pointAt, press, spotsSeen, standing, tick, trayTools } from '../engine/game';
import { LEVELS, levelById, planSpots } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { STAGE, type Dirt, type Fluff, type GameEvent, type GameState, type Tool } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from '../render/palette';
import { CareRenderer } from '../render/renderer';
import { STRINGS, type CareStrings } from '../strings';
import { CareSound } from './sound';

export type CareGameProps = GameProps;

/** The keys that pick a tool, move the ring and work, as the start panel shows them. */
const KEY_CAPS = [['1', '2', '3', '4'], ['←', '↑', '↓', '→'], ['Space']] as const;

/** A wash place's small picture on its key in the start panel: its wall, its floor and its tub. */
const SWATCH: Record<LookId, { wall: string; floor: string; tub: string; rim: string; extra: ReactNode }> = {
  wood: { wall: '#FFE9C7', floor: '#D9A066', tub: '#B9722D', rim: '#8A4F17', extra: <path d="M13 19v8M18 19v8M23 19v8" stroke="#8A4F17" strokeWidth="1.2" /> },
  tiles: { wall: '#D6F1FF', floor: '#8ED8FB', tub: '#FFFFFF', rim: '#1CB0F6', extra: <path d="M3 9h30M3 15h30M12 3v14M24 3v14" stroke="#8ED8FB" strokeWidth="1" /> },
  pond: { wall: '#C9F2C7', floor: '#58CC02', tub: '#6FD3F7', rim: '#1CB0F6', extra: <><circle cx="12" cy="23" r="2.6" fill="#58CC02" /><circle cx="24" cy="24.5" r="2" fill="#FF86D0" /></> },
  gold: { wall: '#2B2D6E', floor: '#4B4FA8', tub: '#FFC800', rim: '#CD7900', extra: <><circle cx="9" cy="8" r="1.2" fill="#FFE98A" /><circle cx="27" cy="6" r="1.5" fill="#FFE98A" /><circle cx="19" cy="11" r="1" fill="#FFE98A" /></> },
};
function Swatch({ id }: { id: LookId }) {
  const c = SWATCH[id];
  return (
    <svg viewBox="0 0 36 36" aria-hidden>
      <clipPath id={`baia-${id}`}><rect x="3" y="3" width="30" height="30" rx="8" /></clipPath>
      <g clipPath={`url(#baia-${id})`}>
        <rect x="3" y="3" width="30" height="30" fill={c.wall} />
        <rect x="3" y="26" width="30" height="7" fill={c.floor} />
        {id === 'pond'
          ? <ellipse cx="18" cy="24" rx="12" ry="6" fill={c.tub} stroke={c.rim} strokeWidth="1.6" />
          : <><path d="M8 18h20l-2 11H10z" fill={c.tub} stroke={c.rim} strokeWidth="1.6" strokeLinejoin="round" /><rect x="6.5" y="16.5" width="23" height="3.4" rx="1.7" fill={c.rim} /></>}
        {c.extra}
      </g>
    </svg>
  );
}

function readHud(s: GameState, t: CareStrings): StandardHudState {
  const g = goalProgress(s);
  return {
    score: s.score,
    goal: { ...g, label: t.goalShort[s.cfg.goal] },
    // the sun is on the picture, as a sun that sinks: a small child reads that, and no number hurries anyone
    timeLeft: null,
    combo: s.combo > 1 ? multiplier(s) : 0,
    lives: null,
    spare: 0,
    powers: [],
  };
}

/** What the tool in hand takes off this friend, where it is not plain mud or leaves. */
const whatFor = (s: GameState, tool: Tool): Dirt | Fluff | undefined =>
  (tool === 'brush' ? s.friend.fluff : tool === 'sponge' ? s.friend.spots.find((sp) => sp.kind === 'mud' && !sp.hidden && needOf(sp) === tool)?.dirt : undefined);

/** The way a key or a gamepad's direction sends the ring. */
const KEY_AXIS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};
const PAD_AXIS: Partial<Record<PadButton, readonly [number, number]>> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/**
 * Bath Time („Baia”, D-191): the kit's session (kit/session.ts) run on this game's engine, picture, words and sounds.
 * A game of levels only, and a gentle one: no level of it can be lost. The tray of tools and of treats is part of the
 * picture, so a tap is asked of the renderer what it fell on (`hit`): a tool is taken, a treat is given, and anywhere
 * else the tool in hand goes to the finger and works while the finger rubs. Keys and a gamepad move a ring from spot
 * to spot instead.
 */
export function CareGame(props: CareGameProps) {
  const { levelId, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const level = levelById(levelId ?? '') ?? LEVELS[0]!;
  const title = level.title[locale];
  const plan = useMemo(() => configFromLevel(level), [level]);

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new CareSound(lvl));
  const looks = useLook('baia', LOOKS);
  const session = useRef<Session<GameState, StandardHudState> | null>(null);
  /** A key or a gamepad's A is kept down on the ring's spot. */
  const keyHold = useRef(false);

  const still = useStill();
  const look = looks.look as LookId;
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new CareRenderer(cv, pal), readPalette, (r) => { r.setLook(look); r.setUnit(level.unit); });
  useEffect(() => { renderer.current?.setLook(look); renderer.current?.setUnit(level.unit); }, [renderer, look, level.unit]);

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(configFromLevel(level, seed)),
    stepMs: STEP_MS,
    unhurried: true,
    tick,
    before: (s, pad) => {
      const held = session.current?.held;
      const on = !!(held && (held(' ') || held('Enter'))) || !!pad?.a;
      if (on) holdRing(s, true);
      else if (keyHold.current) holdRing(s, false);
      keyHold.current = on;
    },
    bot: botMove,
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    describe: (s, paused) => t.boardLabel({
      who: s.friend.who, left: spotsSeen(s), tool: s.tool, wants: s.phase === 'feed' ? s.friend.wants[s.friend.fed] ?? null : null,
      friend: s.index + 1, friends: s.cfg.friends.length, score: s.score, glad: s.phase === 'glad', how: standing(s), early: s.friend.early, paused,
    }),
    onRun: () => { renderer.current?.reset(); keyHold.current = false; },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, s, now);
      for (const e of events) {
        switch (e.type) {
          case 'arrive':
            sound.arrive();
            if (e.party) io.shout(t.short.party, 'super');
            else if (e.again) io.shout(t.short.again, 'info');
            io.say(t.arrives(e.who, e.spots, e.party, e.what, e.again), true);
            break;
          case 'tool':
            sound.pick();
            if (e.auto) { io.shout(t.short.take(e.tool), 'info'); io.say(t.nowTake(e.tool), true); }
            else io.say(t.took(e.tool));
            break;
          case 'work': sound.work(e.tool); break;
          case 'stage':
            if (e.done) sound.clean(e.combo); else sound.stage(e.combo);
            if (e.combo % COMBO_STEP === 0 && e.combo / COMBO_STEP < MAX_MULT) io.cheer();
            break;
          case 'reveal': sound.reveal(); io.shout(t.short.more, 'info'); io.say(t.revealed(e.count), true); break;
          case 'nope': sound.nope(); io.say(t.needs(e.need)); break;
          case 'elsewhere': sound.here(); io.say(t.isFor(e.tool, whatFor(s, e.tool))); break;
          case 'under': sound.reveal(); io.shout(t.short.under, 'info'); io.say(t.under); break;
          case 'crumbs': sound.reveal(); io.shout(t.short.jam, 'info'); io.say(t.crumbs(e.count), true); break;
          case 'ask': sound.ask(); io.say(t.asks(e.who, e.food, e.early), true); break;
          case 'fed': sound.munch(); if (e.next) io.say(t.asksNext(e.next), true); break;
          case 'refuse': sound.nope(); io.say(t.refuses(e.want)); break;
          case 'friend': sound.friend(); io.shout(s.cfg.last === STAGE.clean ? t.short.clean : t.short.done, 'super'); io.say(t.friendDone(e.who, e.last, standing(s)), true); io.cheer(); break;
          case 'pop': sound.pop(e.gem); if (e.gem) { io.shout(t.short.golden, 'gold'); io.say(t.golden); } break;
          case 'sunset': sound.sunset(); io.shout(t.short.sunset, 'info'); io.say(t.sunset, true); break;
          case 'won': sound.win(); break;
          case 'bubble': break;
        }
      }
    },
    draw: (s, alpha, now) => renderer.current?.draw(s, alpha, now),
    onKeyDown: (e, s) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const axis = KEY_AXIS[k];
      if (axis) { moveRing(s, axis[0], axis[1]); return true; }
      if (k.length === 1 && k >= '1' && k <= '4') {
        const i = Number(k) - 1;
        if (s.phase === 'feed') feed(s, i);
        else { const tool = trayTools(s)[i]; if (tool) pickTool(s, tool); }
        return true;
      }
      if (k === ' ' || k === 'Enter') {
        if (onButton(e)) return false;
        if (!e.repeat) act(s);
        return true;
      }
      return false;
    },
    onPad: (button, s) => {
      const axis = PAD_AXIS[button];
      if (axis) moveRing(s, axis[0], axis[1]);
      else if (button === 'a') act(s);
      else if (button === 'b') cycleTool(s, 1);
    },
    spaceActs: true,
    // who comes, where the spots lie and what each friend asks for are dealt anew on every try
    freshLevels: true,
  });
  session.current = game;

  const { phase, hud, outcome } = game;
  // a pause lifts the tool: nothing goes on being rubbed under the menu
  useEffect(() => {
    const s = session.current?.state();
    if (s && phase !== 'playing' && phase !== 'countdown') { leave(s); holdRing(s, false); }
  }, [phase]);

  // A finger or the mouse: a tap on the tray takes a tool or gives a treat; anywhere else the tool goes to the
  // pointer, and works while it is pressed. A tool may also be dragged off the tray straight onto the friend.
  const fingers = useRef(new Fingers());
  const aim = (e: PointerEvent<HTMLDivElement>, start: boolean, down: boolean) => {
    const s = game.state();
    const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    r.setTouch(e.pointerType !== 'mouse');
    const p = boardPoint(e);
    const h = r.hit(p.x, p.y, s);
    if (h.kind === 'board') {
      pointAt(s, h.x, h.y);
      press(s, down);
      return;
    }
    // over the tray: the tool in hand is put down, and a press takes what is under it
    leave(s);
    if (!start) return;
    if (h.kind === 'tool') { const tool = trayTools(s)[h.i]; if (tool) pickTool(s, tool); }
    else if (h.kind === 'food') feed(s, h.i);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    capture(e);
    if (!fingers.current.press(e)) return;
    sound.unlock();
    aim(e, true, true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const mine = fingers.current.move(e) !== null;
    if (mine || (e.pointerType === 'mouse' && (e.target === e.currentTarget || e.target === canvas.current))) aim(e, false, mine);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!fingers.current.lift(e)) return;
    const s = game.state();
    if (!s) return;
    press(s, false);
    // a finger lifted takes the tool with it; the mouse's tool stays under the mouse
    if (e.pointerType !== 'mouse') leave(s);
  };

  const spots = level.friends.reduce((n, f) => n + planSpots(f), 0);
  const treats = level.friends.some((f) => (f.wants ?? 0) > 0);
  // for those who cannot read yet, the lines a screen reader is given are said aloud (D-207)
  useVoice(game.said, phase === 'playing' || phase === 'over', locale);
  // what each star asks: on the start panel, and on the result's card for the first one missed
  const starRules = [t.starFinish, plan.sunSec ? t.starSun : t.starScore(plan.par.score), t.starMisses(plan.par.misses)];
  return (
    <GameStage gameId="baia" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won }}
          combo={t.combo}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} aloud
          goals={[
            { icon: <TargetIcon />, text: level.friends.length > 1 ? t.goalFriends(level.friends.length, spots) : t.goalSpots(spots) },
            ...(treats ? [{ icon: <Carrot aria-hidden />, text: t.treats }] : []),
            ...(plan.sunSec ? [{ icon: <Sunset aria-hidden />, text: t.sun(plan.sunSec) }] : []),
          ]}
          stars={starRules}
          coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
          extra={(
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <Swatch id={id as LookId} />} locked={t.looks.locked} onPick={looks.pick} />
          )}
          onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} boss={level.boss} best={bestScore} still={game.still} goal={hud.goal}
          lost={{ heading: t.never.title, hint: t.never.hint, icon: <Droplets aria-hidden /> }}
          extra={{ label: t.stats.combo, value: outcome.maxCombo ?? 0, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
