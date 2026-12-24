import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type RefObject } from 'react';
import { Character, cn, type CharacterId, type Pose } from '@poiana/ui';
import { Fingers } from '../../kit/fingers';
import { SayAgain, type Voice } from '../../kit/voice';
import { HAND_AFTER, aim, glows, shown, targetOf, turnsLeft, pointed } from '../engine/game';
import { boxOf, keyOf, pathOf } from '../engine/shapes';
import type { Alive, GameState, Piece, Slot } from '../engine/types';
import type { PiecesStrings } from '../strings';
import { Hand, PAINT, PieceArt, TurnMark } from './art';
import { GAP, layout, mid, slotBox, toBoard, toPicture, type Box, type Layout } from './layout';
import { Touches } from './touches';

/**
 * The board of Bits and Pieces (D-203), in the page's own elements: every piece and every outline is a real
 * button, so a finger, a pen, a mouse, a keyboard, a gamepad and a screen reader all meet the same thing. It is
 * drawn from the run's state as it stands and keeps nothing of its own but a drag in progress.
 *
 * Three parts, placed by one pure rule (ui/layout.ts) for the box at hand: the friend with the short line that asks
 * (for a grown-up to read aloud), the picture as outlines on its card, and the tray where the pieces wait. Upright
 * the tray is under the picture; sideways it is beside it.
 *
 * A piece is dragged (it rises a little and is shown above the finger) or tapped and then its outline tapped: the
 * two are equal. Let go near an outline it fits, it snaps in with a small bounce; anywhere else it glides back to
 * the tray, and nothing more happens. Nothing moves once the level is over or the game is paused.
 */

export interface BoardActions {
  /** A tap on a piece of the tray: it is taken; tapped again it turns (where pieces turn) or is put down. */
  piece(id: number): void;
  /** A drag begins; the piece is let go at a point of the picture; the drag is lost. */
  lift(id: number): void;
  drop(id: number, x: number, y: number): void;
  cancel(): void;
  /** A tap on an outline: the piece taken goes there. */
  slot(i: number): void;
  turn(id: number): void;
}

export interface BoardProps {
  s: GameState;
  t: PiecesStrings;
  host: CharacterId;
  /** What says the friend's line aloud, where it can. */
  voice: Voice;
  /** What the friend says once the level's picture is whole („E o căsuță!”). */
  said: string;
  /** Rises with every cheer: the friend hops. */
  cheers: number;
  /** Reduced motion: nothing pops, glides or bounces. */
  still: boolean;
  /** Not being played now (the countdown, a pause, the result): nothing takes a press or the focus, nothing moves. */
  idle: boolean;
  /** The focus is moved with the arrows or a gamepad: the key in focus wears a ring. */
  byKeys: boolean;
  on: BoardActions;
}

/** The ring round the key in focus while the arrows or a gamepad move it (a shadow: the app keeps outlines for Tab). */
const RING = 'group-data-[keys]/table:focus:shadow-[0_0_0_3px_var(--color-background),0_0_0_7px_var(--color-ring)]';
const KEY = cn('cursor-pointer touch-none rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring', RING);
const GOLD = '#FFC800';
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** The box an element has on the page (360 × 560 where the page is not laid out, as in a test). */
function useBox(): [RefObject<HTMLDivElement | null>, { w: number; h: number }] {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 360, h: 560 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    };
    read();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, box];
}

const rect = (b: Box): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h });

/** How a finished picture moves for a moment, each in its own way: a boat bobs, a butterfly flaps, a cart rolls. */
const ALIVE: Record<Alive, { frames: Keyframe[]; low?: boolean }> = {
  bob: { frames: [{ transform: 'translateY(0) rotate(0deg)' }, { transform: 'translateY(-7px) rotate(-3deg)' }, { transform: 'translateY(2px) rotate(0deg)' }, { transform: 'translateY(-7px) rotate(3deg)' }, { transform: 'translateY(0) rotate(0deg)' }], low: true },
  flap: { frames: [1, 0.7, 1, 0.7, 1, 0.7, 1].map((x) => ({ transform: `scaleX(${x})` })) },
  hop: { frames: [{ transform: 'translateY(0) scale(1, 1)' }, { transform: 'translateY(-22px) scale(0.97, 1.04)' }, { transform: 'translateY(0) scale(1.05, 0.94)' }, { transform: 'translateY(-14px) scale(0.98, 1.03)' }, { transform: 'translateY(0) scale(1, 1)' }], low: true },
  sway: { frames: [0, -5, 4, -3, 2, 0].map((a) => ({ transform: `rotate(${a}deg)` })), low: true },
  roll: { frames: [0, 22, 30, -8, 0].map((x) => ({ transform: `translateX(${x}px)` })) },
  spin: { frames: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }] },
  grow: { frames: [1, 1.08, 1, 1.05, 1].map((k) => ({ transform: `scale(${k})` })), low: true },
  swim: { frames: [{ transform: 'translateX(0) rotate(0deg)' }, { transform: 'translateX(-18px) rotate(-4deg)' }, { transform: 'translateX(-26px) rotate(3deg)' }, { transform: 'translateX(8px) rotate(-2deg)' }, { transform: 'translateX(0) rotate(0deg)' }] },
  wiggle: { frames: [0, -7, 7, -5, 5, -2, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${x / 3}deg)` })), low: true },
};

/** An outline's path in the picture's own units, where it stands. */
const placed = (slot: Slot): string => `translate(${slot.x} ${slot.y}) rotate(${slot.rot * 90})`;

/** One outline waiting for its piece: a soft bed in the piece's colour (or in one colour for all), its edge dashed; gold when the game points it out. */
function OutlineArt({ slot, i, l, colour, glow, pulse }: { slot: Slot; i: number; l: Layout; colour: boolean; glow: boolean; pulse: boolean }) {
  const b = boxOf(slot);
  const c = toBoard(l, slot.x, slot.y);
  const pad = 6 / l.k;
  const d = pathOf(slot.shape, slot.w, slot.h);
  const [body, lip] = PAINT[slot.hue];
  // (cream on a white card is next to nothing: its outline takes the piece's own darker edge and a fuller bed)
  const pale = slot.hue === 'cream';
  return (
    <svg aria-hidden data-outline={i} data-glow={glow ? '' : undefined} viewBox={`${-b.w / 2 - pad} ${-b.h / 2 - pad} ${b.w + 2 * pad} ${b.h + 2 * pad}`}
      className="pointer-events-none absolute overflow-visible" style={{ left: c.x - (b.w * l.k) / 2 - 6, top: c.y - (b.h * l.k) / 2 - 6, width: b.w * l.k + 12, height: b.h * l.k + 12, zIndex: 10 + 2 * i }}>
      <g transform={`rotate(${slot.rot * 90})`} strokeLinejoin="round">
        {/* (an outline that lies on a piece already placed, a window on a wall, needs a bed of its own to be seen) */}
        <path d={d} fill="var(--color-card)" opacity={0.8} />
        {/* pointed out: a gold ring round the outline, under its own colour and dashes, which are what the piece is matched to */}
        {glow && <path d={d} fill={colour ? 'none' : GOLD} fillOpacity={0.3} stroke={GOLD} strokeWidth={13} strokeOpacity={0.85} vectorEffect="non-scaling-stroke" className={cn(pulse && 'animate-pulse')} />}
        <path d={d} fill={colour ? body : 'var(--color-muted)'} fillOpacity={colour ? (pale ? 0.55 : 0.22) : glow ? 0.4 : 1} stroke={colour ? (pale ? lip : body) : 'var(--color-muted-foreground)'} strokeOpacity={colour ? 1 : 0.7}
          strokeWidth={3} strokeDasharray="8 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
}

/** A picture's shadow: all its outlines as one dark shape. An outline whose piece missed its place shows faintly in it; gold when the game points it out. */
function ShadowArt({ s, l, pulse }: { s: GameState; l: Layout; pulse: boolean }) {
  const { picture } = s;
  return (
    <svg aria-hidden data-shadow viewBox={`0 0 ${picture.w} ${picture.h}`} className="pointer-events-none absolute overflow-visible text-foreground" style={{ ...rect(l.picture), zIndex: 5 }}>
      {/* (one group, one opacity: where two pieces meet the shadow shows no seam) */}
      <g opacity={0.42} fill="currentColor" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round">
        {picture.slots.map((slot, i) => <path key={i} d={pathOf(slot.shape, slot.w, slot.h)} transform={placed(slot)} vectorEffect="non-scaling-stroke" />)}
      </g>
      {picture.slots.map((slot, i) => {
        if (s.filled[i]! >= 0 || !shown(s, i)) return null;
        const glow = glows(s, i);
        return (
          <path key={i} data-outline={i} data-glow={glow ? '' : undefined} d={pathOf(slot.shape, slot.w, slot.h)} transform={placed(slot)} fill={glow ? GOLD : 'none'} fillOpacity={0.3}
            stroke={glow ? GOLD : 'var(--color-card)'} strokeWidth={glow ? 5 : 3} strokeDasharray={glow ? undefined : '8 6'} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
            className={cn(glow && pulse && 'animate-pulse')} />
        );
      })}
    </svg>
  );
}

/** The hand that shows the way: it nods on a piece that must be turned, and glides from a piece to its outline otherwise. */
function Guide({ from, to, glide, still }: { from: { x: number; y: number }; to: { x: number; y: number }; glide: boolean; still: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const at = glide ? to : from;
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  useEffect(() => {
    const el = ref.current;
    if (!glide || still || !el || typeof el.animate !== 'function') return undefined;
    const move = el.animate([
      { transform: `translate(${dx}px, ${dy}px)`, opacity: 0, offset: 0 }, { transform: `translate(${dx}px, ${dy}px)`, opacity: 1, offset: 0.15 },
      { transform: 'translate(0, 0)', opacity: 1, offset: 0.7 }, { transform: 'translate(0, 0)', opacity: 1, offset: 0.9 }, { transform: 'translate(0, 0)', opacity: 0, offset: 1 },
    ], { duration: 2000, iterations: Infinity, easing: 'ease-in-out' });
    return () => move.cancel();
  }, [glide, still, dx, dy]);
  return (
    <span ref={ref} aria-hidden data-guide={glide ? 'outline' : 'piece'} className="pointer-events-none absolute z-[90]" style={{ left: at.x - 8, top: at.y - 4 }}>
      <Hand className={cn('size-11 -rotate-12', !glide && !still && 'animate-nod')} />
    </span>
  );
}

/** The sparks that fly from a piece that has found its place: a short way out from its middle, once, and gone in half a second. */
function Sparks({ at, from, reach }: { at: number; from: { x: number; y: number }; reach: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    [...ref.current.children].forEach((el, i) => {
      if (typeof el.animate !== 'function') return;
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const to = (k: number, scale: number) => `translate(${Math.round(Math.cos(a) * reach * k - 8)}px, ${Math.round(Math.sin(a) * reach * k - 8)}px) scale(${scale})`;
      el.animate([{ transform: to(0.5, 0.3), opacity: 1 }, { transform: to(1, 1), opacity: 1, offset: 0.6 }, { transform: to(1.15, 0.2), opacity: 0 }], { duration: 620, delay: 200, easing: EASE });
    });
    // (once for each piece that comes home: `at` is the moment it did)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  return (
    <span ref={ref} aria-hidden data-sparks className="pointer-events-none absolute z-[75]" style={{ left: from.x, top: from.y }}>
      {Array.from({ length: 8 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className="absolute top-0 left-0 size-4 opacity-0">
          <path d="M12 1.5c1.6 6.6 3.9 8.9 10.5 10.5-6.6 1.600-8.900 3.900-10.500 10.500C10.400 15.900 8.100 13.600 1.500 12 8.100 10.400 10.400 8.100 12 1.500Z" fill={i % 2 ? GOLD : 'var(--color-pink-500)'} />
        </svg>
      ))}
    </span>
  );
}

export function Board({ s, t, voice, host, said, cheers, still, idle, byKeys, on }: BoardProps) {
  const [area, box] = useBox();
  const pieces = useRef(new Map<number, HTMLButtonElement>());
  const group = useRef<HTMLDivElement>(null);
  // a drag in progress: the piece that has left its place, and as it follows the finger
  const fingers = useRef(new Fingers());
  const dragging = useRef<number | null>(null);
  const skipClick = useRef(false);
  const [ghost, setGhost] = useState<{ id: number; x: number; y: number } | null>(null);
  /** Where a piece was let go (on the board), for it to glide on from there. */
  const letGoAt = useRef<{ x: number; y: number } | null>(null);

  const { picture } = s;
  const byCell = [...s.pieces].sort((a, b) => a.cell - b.cell);
  const l = layout(box, picture, byCell, s.turning);
  const alive = s.phase === 'alive' || s.status === 'won';
  const waits = s.phase === 'play' && s.status === 'playing' && !idle;
  const colour = s.outline === 'colour';

  /* ---- what just happened, played once: a piece snaps in with a small bounce, or glides back to the tray ---- */
  const seen = useRef(s.last.at);
  useLayoutEffect(() => {
    if (s.last.at === seen.current) return;
    seen.current = s.last.at;
    const { what, piece, slot } = s.last;
    const start = letGoAt.current;
    letGoAt.current = null;
    const el = pieces.current.get(piece);
    const p = s.pieces[piece];
    if (still || !p || !el || typeof el.animate !== 'function') return;
    const cell = mid(l.cells[p.cell]!);
    const to = picture.slots[slot];
    if (what === 'right' && to) {
      const end = toBoard(l, to.x, to.y);
      // from under the finger at the picture's scale, or from the tray at the tray's
      const a = start ?? cell;
      const k = start ? 1 : l.kt / l.k;
      el.animate([
        { transform: `translate(${a.x - end.x}px, ${a.y - end.y}px) scale(${k})` },
        { transform: 'translate(0, 0) scale(1.1)', offset: 0.55 }, { transform: 'translate(0, 0) scale(0.96)', offset: 0.8 }, { transform: 'translate(0, 0) scale(1)' },
      ], { duration: start ? 340 : 480, easing: EASE });
    } else if (what === 'wrong' || what === 'back') {
      // back to the tray: from where it was let go, or (a tap, a key) from the outline it was tried at, after a moment there
      const a = start ?? (to ? toBoard(l, to.x, to.y) : null);
      if (!a) return;
      const there = `translate(${a.x - cell.x}px, ${a.y - cell.y}px) scale(${l.k / l.kt})`;
      el.animate([{ transform: there, offset: 0 }, { transform: there, offset: start ? 0 : 0.3 }, { transform: 'translate(0, 0) scale(1)', offset: 1 }], { duration: start ? 420 : 640, easing: EASE });
    }
    // (played once per change: the layout is the one the change was drawn with)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.last.at]);

  /* ---- the whole picture comes alive for a moment ---- */
  const lively = alive && !idle && !still;
  useEffect(() => {
    const el = group.current;
    if (!lively || !el || typeof el.animate !== 'function') return undefined;
    const how = ALIVE[picture.alive];
    const move = el.animate(how.frames, { duration: 2000, delay: 300, easing: 'ease-in-out' });
    // (stopped at once by a pause or the result: nothing moves behind a panel)
    return () => move.cancel();
  }, [lively, picture.alive]);
  const origin = `${l.picture.x + l.picture.w / 2}px ${l.picture.y + (ALIVE[picture.alive].low ? l.picture.h : l.picture.h / 2)}px`;

  /* ---- dragging ---- */
  const lifted = (e: PointerEvent, p: Piece): { x: number; y: number } => {
    const b = area.current?.getBoundingClientRect();
    // under a finger the piece would be hidden: it is shown above it
    const up = e.pointerType === 'mouse' ? 0 : Math.min(84, (boxOf(p).h * l.k) / 2 + 30);
    return { x: e.clientX - (b?.left ?? 0), y: e.clientY - (b?.top ?? 0) - up };
  };
  const drag = (p: Piece, tap: (id: number) => void = on.piece) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      // (a new press starts afresh: the click a drag left unanswered is forgotten)
      skipClick.current = false;
      if ((e.pointerType === 'mouse' && e.button !== 0) || !waits) return;
      fingers.current.press(e);
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      if (!fingers.current.move(e)?.moved) return;
      if (dragging.current !== p.id) {
        dragging.current = p.id;
        on.lift(p.id);
      }
      setGhost({ id: p.id, ...lifted(e, p) });
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      if (!fingers.current.lift(e) || dragging.current !== p.id) return;
      dragging.current = null;
      setGhost(null);
      // let go after a drag: the piece lands where it was shown; the click that follows is not a tap
      skipClick.current = true;
      const at = lifted(e, p);
      letGoAt.current = at;
      // a small child points with the finger, not with the piece above it: the finger's own place counts where the
      // piece's fits nothing (the piece hangs up to 84 px above, past the reach of a small outline)
      const b = area.current?.getBoundingClientRect();
      const shown = toPicture(l, at.x, at.y);
      const finger = toPicture(l, e.clientX - (b?.left ?? 0), e.clientY - (b?.top ?? 0));
      const where = aim(s, p, shown.x, shown.y).fit < 0 && aim(s, p, finger.x, finger.y).fit >= 0 ? finger : shown;
      on.drop(p.id, where.x, where.y);
    },
    onPointerCancel: (e: PointerEvent<HTMLButtonElement>) => {
      if (!fingers.current.lift(e) || dragging.current !== p.id) return;
      dragging.current = null;
      setGhost(null);
      on.cancel();
    },
    onClick: (e: MouseEvent) => {
      // the click that ends a drag is not a tap; a press from the keys or a gamepad (no pointer: `detail` 0) always is
      const skip = skipClick.current && e.detail !== 0;
      skipClick.current = false;
      if (!skip) tap(p.id);
    },
  });

  // a pause, or the piece put in its place some other way, ends the drag: its finger may lift where nothing hears it
  const placedAway = ghost !== null && s.pieces[ghost.id]?.at !== -1;
  useEffect(() => {
    if (waits && !placedAway) return;
    fingers.current.clear();
    dragging.current = null;
    setGhost(null);
  }, [waits, placedAway]);

  /** The outline a press on outline `i`'s place is for: by the finger's own point; the keys and a gamepad (no pointer: `detail` 0) press just that one. */
  const slotAt = (e: MouseEvent, i: number): number => {
    const b = area.current?.getBoundingClientRect();
    if (e.detail === 0 || !b) return i;
    const at = toPicture(l, e.clientX - b.left, e.clientY - b.top);
    const to = pointed(s, at.x, at.y);
    return to < 0 ? i : to;
  };

  /* ---- the friend's line ---- */
  const lastPiece = s.pieces[s.last.piece];
  const line = alive ? (s.round === 0 ? said : t.practiceDone)
    : s.last.what === 'wrong' && lastPiece && lastPiece.at < 0 ? (lastPiece.wrongs >= HAND_AFTER ? t.handShows : t.help(s.last.slip ?? 'shape'))
    : s.last.what === 'nope' ? t.pick
    : s.round > 0 ? t.practice
    : t.ask(s.outline, s.turning);
  const pose: Pose = alive ? 'cheer' : s.last.what === 'wrong' ? 'talk' : s.outline === 'shadow' ? 'think' : 'point';

  /* ---- the names a screen reader gives the pieces and the outlines ---- */
  const sizeOf = (it: { shape: Piece['shape']; w: number; h: number }): string => {
    const sizes = [...new Set(picture.slots.filter((q) => q.shape === it.shape).map((q) => q.w * q.h))].sort((a, b) => a - b);
    return sizes.length > 1 ? t.label.size(sizes.indexOf(it.w * it.h) + 1, sizes.length) : '';
  };
  const nameOf = (p: Piece): string => t.label.piece(t.shape(p.shape), t.hue(p.hue), sizeOf(p));

  /* ---- the hand ---- */
  const shownTo = waits && s.hand >= 0 ? s.pieces[s.hand] : undefined;
  const guide = shownTo && shownTo.at < 0 ? shownTo : undefined;
  const guideTo = guide ? picture.slots[targetOf(s, guide)] : undefined;
  const guideTurns = !!guide && turnsLeft(s, guide) > 0;
  /** The piece that wears the turn key: the one taken, or the one the hand asks to turn. */
  const turner = !s.turning || !waits ? undefined : s.pieces[s.held]?.at === -1 ? s.pieces[s.held] : guideTurns ? guide : undefined;
  const dragged = ghost ? s.pieces[ghost.id] : undefined;

  return (
    <div data-board={s.outline} data-phase={s.phase} data-round={s.round} data-wide={l.wide ? '' : undefined} inert={idle} data-keys={byKeys ? '' : undefined}
      className="group/table absolute inset-0 touch-none overflow-hidden select-none">
      <div ref={area} data-area className="absolute top-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-1/2 w-[min(64rem,calc(100%-max(0.5rem,env(safe-area-inset-left))-max(0.5rem,env(safe-area-inset-right))))] -translate-x-1/2 sm:top-3 short:top-1.5">
        {/* the friend and the line that asks */}
        <div className="absolute flex items-center gap-2" style={rect(l.line)}>
          <SayAgain voice={voice} line={line} label={t.sayAgain}>
            <Character who={host} pose={pose} size={l.line.h >= 60 ? 56 : 44} motion={!still && !idle} shadow={false} react={cheers} className="shrink-0" />
          </SayAgain>
          <h2 data-line className={cn('grid h-full min-w-0 flex-1 content-center rounded-2xl px-3 py-1 text-[0.9375rem] leading-tight font-extrabold slab-border sm:text-lg',
            l.wide && 'text-sm sm:text-base', alive ? 'border-green-600 bg-success-soft text-success-text' : 'bg-card text-heading')}>
            {line}
          </h2>
        </div>

        {/* the picture's card and the tray */}
        <div aria-hidden data-card className="absolute rounded-3xl bg-card slab-border" style={rect(l.card)} />
        <div aria-hidden data-tray className="absolute rounded-3xl border-2 border-dashed border-border-strong bg-card/90" style={rect(l.tray)} />

        {/* the outlines still waiting */}
        {s.outline === 'shadow'
          // (a whole picture has no shadow left: moving, its pieces are one layer, and the shadow would lie over them)
          ? !alive && <ShadowArt s={s} l={l} pulse={waits && !still} />
          : picture.slots.map((slot, i) => (s.filled[i]! >= 0 ? null : <OutlineArt key={`${s.round}:${i}`} slot={slot} i={i} l={l} colour={colour} glow={glows(s, i)} pulse={waits && !still} />))}

        {/* the pieces: in the tray, or in the picture for good */}
        <div ref={group} data-pieces data-alive={alive ? picture.alive : undefined} className="pointer-events-none absolute inset-0" style={{ transformOrigin: origin }}>
          {byCell.map((p) => {
            const done = p.at >= 0;
            const slot = done ? picture.slots[p.at]! : undefined;
            const cell = l.cells[p.cell]!;
            let at: CSSProperties;
            if (slot) {
              const b = boxOf(slot);
              const c = toBoard(l, slot.x, slot.y);
              at = { left: c.x - (b.w * l.k) / 2, top: c.y - (b.h * l.k) / 2, width: b.w * l.k, height: b.h * l.k, zIndex: 11 + 2 * p.at };
            } else at = { ...rect(cell), zIndex: 60 };
            const taken = !done && s.held === p.id;
            const name = nameOf(p);
            return (
              <button key={`${s.round}:${p.id}`} type="button" ref={(el) => { if (el) pieces.current.set(p.id, el); else pieces.current.delete(p.id); }}
                data-piece={p.id} data-shape={p.shape} data-key={keyOf(p)} data-at={p.at} data-held={taken ? '' : undefined} data-nav={done ? undefined : ''} disabled={done}
                aria-label={done ? t.label.placed(name) : taken ? t.label.held(name) : name} aria-pressed={done ? undefined : taken}
                style={{ ...at, animationDelay: s.phase === 'in' && !still ? `${p.cell * 45}ms` : undefined }}
                className={cn('pointer-events-auto absolute grid place-items-center', !done && KEY, done && 'cursor-default rounded-none',
                  taken && 'bg-info-soft shadow-[0_0_0_3px_var(--color-ring)]', s.phase === 'in' && !still && 'animate-pop', ghost?.id === p.id && 'opacity-30')}
                {...(done ? {} : drag(p))}>
                <PieceArt shape={p.shape} w={p.w} h={p.h} hue={p.hue} k={done ? l.k : l.kt} rot={p.rot} still={still} />
              </button>
            );
          })}
          {alive && <Touches picture={picture} still={still} at={l.picture} />}
        </div>

        {/* the places to put a piece: one over each outline still empty (a window's lies over its wall's) */}
        {!alive && picture.slots.map((slot, i) => {
          if (s.filled[i]! >= 0) return null;
          const size = sizeOf(slot);
          const open = s.outline !== 'shadow' || shown(s, i);
          return (
            <button key={`${s.round}:${i}`} type="button" data-slot={i} data-key={keyOf(slot)} data-nav="" onClick={(e) => on.slot(slotAt(e, i))}
              aria-label={!open ? t.label.shadowSlot(i + 1) : colour ? t.label.colourSlot(t.shape(slot.shape), t.hue(slot.hue), size) : t.label.slot(t.shape(slot.shape), size)}
              style={{ ...rect(slotBox(l, slot)), zIndex: 40 + i }} className={cn('absolute', KEY)} />
          );
        })}

        {/* the key that turns the piece taken */}
        {turner && (() => {
          const cell = l.cells[turner.cell]!;
          return (
            // (it lies over a corner of its piece, and reaches no neighbour: a drag that begins on it is the piece's)
            <button type="button" data-turn={turner.id} aria-label={t.label.turn} {...drag(turner, on.turn)}
              style={{ left: Math.min(box.w - 44, cell.x + cell.w + GAP - 44), top: Math.max(0, cell.y - GAP), zIndex: 70 }}
              className={cn('absolute grid size-11 place-items-center rounded-full border-2 border-b-4 border-blue-700 bg-blue-500 text-white', KEY, 'rounded-full', guideTurns && !still && 'animate-nod')}>
              <TurnMark className="size-6" />
            </button>
          );
        })()}

        {guide && guideTo && <Guide key={`${guide.id}:${guideTurns}`} from={mid(l.cells[guide.cell]!)} to={toBoard(l, guideTo.x, guideTo.y)} glide={!guideTurns} still={still} />}

        {!still && !idle && s.last.what === 'right' && picture.slots[s.last.slot] && (() => {
          const home = picture.slots[s.last.slot]!;
          const b = boxOf(home);
          return <Sparks at={s.last.at} from={toBoard(l, home.x, home.y)} reach={(Math.max(b.w, b.h) * l.k) / 2 + 14} />;
        })()}

        {/* the piece being dragged: a little raised, at the size it has in the picture */}
        {ghost && dragged && (
          <span aria-hidden data-ghost className="pointer-events-none absolute z-[80] grid -translate-1/2 scale-105 place-items-center" style={{ left: ghost.x, top: ghost.y }}>
            <PieceArt shape={dragged.shape} w={dragged.w} h={dragged.h} hue={dragged.hue} k={l.k} rot={dragged.rot} still style={{ filter: `drop-shadow(0 8px 0 ${PAINT[dragged.hue][1]})` }} />
          </span>
        )}
      </div>
    </div>
  );
}
