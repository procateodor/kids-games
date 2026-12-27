import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type RefObject } from 'react';
import { Character, cn, type CharacterId, type Pose } from '@poiana/ui';
import { Fingers, wobbled } from '../../kit/fingers';
import type { RoomSpec } from '../../kit/rooms';
import { SayAgain } from '@/platform/audio/SayAgain';
import type { Voice } from '../../kit/voice';
import { HAND_AFTER, aim, glows, shown, targetOf, turnsLeft, pointed } from '../engine/game';
import { boxOf, keyOf, pathOf } from '../engine/shapes';
import type { Alive, GameState, Piece, Slot } from '../engine/types';
import { HOMES } from '../render/home';
import type { PiecesStrings } from '../strings';
import { Hand, PAINT, PieceArt, TurnMark } from './art';
import { Carry } from './carry';
import { HomeGround, HomeLife, OPENS, StickerEdge } from './Home';
import { GAP, layout, mid, opened, slotBox, toBoard, toPicture, type Box, type Layout } from './layout';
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
 * A piece is dragged (it rises over the finger and leans the way it is carried, ui/carry.ts) or tapped and then its
 * outline tapped: the two are equal. Let go near an outline it fits, it snaps in with a small bounce; anywhere else it
 * hops back to the tray, and nothing more happens. The level's whole picture gets a place of its own (ui/Home.tsx),
 * where a touch makes it jump again. Nothing moves behind a panel.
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
  /** The finished picture is touched, for the `n`th time: it jumps. */
  poke(n: number): void;
  /** A piece already in the picture is touched, with none in hand. */
  pat(): void;
}

/** So many pixels of a finger on a piece take it along. */
const TAKE = 4;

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
  /** The level is done and its result is not up yet: the finished picture goes on living in its place. */
  feast: boolean;
  /** A chapter's last picture: paper flags with the chapter's sign over its place, and the friends who come to see it. */
  party?: { flags: RoomSpec; friends: readonly CharacterId[] };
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
function Sparks({ at, from, reach, soon = false }: { at: number; from: { x: number; y: number }; reach: number; /** At once: they answer a touch, and wait for no piece to land. */ soon?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    [...ref.current.children].forEach((el, i) => {
      if (typeof el.animate !== 'function') return;
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const to = (k: number, scale: number) => `translate(${Math.round(Math.cos(a) * reach * k - 8)}px, ${Math.round(Math.sin(a) * reach * k - 8)}px) scale(${scale})`;
      el.animate([{ transform: to(0.5, 0.3), opacity: 1 }, { transform: to(1, 1), opacity: 1, offset: 0.6 }, { transform: to(1.15, 0.2), opacity: 0 }], { duration: 620, delay: soon ? 0 : 200, easing: EASE });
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

export function Board({ s, t, voice, host, said, cheers, still, idle, feast, party, byKeys, on }: BoardProps) {
  const [area, box] = useBox();
  const pieces = useRef(new Map<number, HTMLButtonElement>());
  const group = useRef<HTMLDivElement>(null);
  const stand = useRef<HTMLDivElement>(null);
  // a drag in progress: the piece that has left its place, and how it hangs in the hand (written straight to its element)
  const fingers = useRef(new Fingers());
  const dragging = useRef<number | null>(null);
  const skipClick = useRef(false);
  const [carry] = useState(() => new Carry());
  const inHand = useRef<HTMLSpanElement>(null);
  const [ghost, setGhost] = useState<number | null>(null);
  /** How a piece was drawn as it was let go (on the board), for it to go on from there. */
  const letGoAt = useRef<{ x: number; y: number; lean: number; scale: number } | null>(null);
  /** The touches on the finished picture: where the last one was, and how many. */
  const [poked, setPoked] = useState<{ x: number; y: number; n: number } | null>(null);

  const { picture } = s;
  const byCell = [...s.pieces].sort((a, b) => a.cell - b.cell);
  const l = layout(box, picture, byCell, s.turning);
  const alive = s.phase === 'alive' || s.status === 'won';
  const waits = s.phase === 'play' && s.status === 'playing' && !idle;
  const colour = s.outline === 'colour';
  // the level's own picture, once whole, has a place to live in (a practice picture is only shapes)
  const home = alive && s.round === 0 ? HOMES[picture.key] : undefined;
  const at = home ? opened(l, picture, home.how === 'fly') : undefined;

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
      // from the hand as it hung there, or from the tray at the tray's scale
      const a = start ?? { ...cell, lean: 0, scale: l.kt / l.k };
      el.animate([
        { transform: `translate(${a.x - end.x}px, ${a.y - end.y}px) rotate(${a.lean}rad) scale(${a.scale})` },
        { transform: 'translate(0, 0) rotate(0) scale(1.1)', offset: 0.55 }, { transform: 'translate(0, 0) rotate(0) scale(0.96)', offset: 0.8 }, { transform: 'translate(0, 0) rotate(0) scale(1)' },
      ], { duration: start ? 340 : 480, easing: EASE });
    } else if (what === 'wrong' || what === 'back') {
      // back to the tray: from where it was let go, or (a tap, a key) from the outline it was tried at, after a moment there
      const a = start ?? (to ? { ...toBoard(l, to.x, to.y), lean: 0, scale: 1 } : null);
      if (!a) return;
      const dx = a.x - cell.x;
      const dy = a.y - cell.y;
      const far = Math.hypot(dx, dy);
      const pose = (k: number, up: number, turn: number, size: string) => `translate(${dx * k}px, ${dy * k - up}px) rotate(${turn}rad) scale(${size})`;
      const big = (a.scale * l.k) / l.kt;
      const there = pose(1, 0, a.lean, `${big}`);
      // it hops off (higher from farther away), turning a little, and lands in its own place with a small give
      const hop = Math.min(70, 14 + far * 0.16);
      const wait = start ? 0 : 0.26;
      el.animate([
        { transform: there, offset: 0 }, { transform: there, offset: wait, easing: 'cubic-bezier(0.3, 0, 0.7, 1)' },
        { transform: pose(0.5, hop, dx > 0 ? -0.14 : 0.14, `${(big + 1) / 2}`), offset: wait + (1 - wait) * 0.42, easing: 'cubic-bezier(0.4, 0, 0.9, 0.6)' },
        { transform: pose(0, 0, 0, '1'), offset: wait + (1 - wait) * 0.76, easing: 'ease-out' },
        { transform: pose(0, 0, 0, '1.07, 0.9'), offset: wait + (1 - wait) * 0.87, easing: 'ease-in-out' }, { transform: pose(0, 0, 0, '1'), offset: 1 },
      ], { duration: (start ? 330 : 520) + Math.min(220, far * 0.45) });
    }
    // (played once per change: the layout is the one the change was drawn with)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.last.at]);

  /* ---- the whole picture comes alive for a moment: it draws back into its place, then moves in its own way ---- */
  const lively = alive && !still && (!idle || feast);
  useEffect(() => {
    const el = group.current;
    if (!lively || !el || typeof el.animate !== 'function') return undefined;
    const how = ALIVE[picture.alive];
    const move = el.animate(how.frames, { duration: 2000, delay: home ? OPENS.delay + OPENS.duration - 60 : 300, easing: 'ease-in-out' });
    // (stopped at once by a pause or the result: nothing moves behind a panel)
    return () => move.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lively, picture.alive]);
  const middle = { x: l.picture.x + l.picture.w / 2, y: l.picture.y + l.picture.h / 2 };
  const origin = `${middle.x}px ${ALIVE[picture.alive].low ? l.picture.y + l.picture.h : middle.y}px`;
  const placedAt = at ? `translate(${at.scene.x + at.view.x + at.view.w / 2 - middle.x}px, ${at.scene.y + at.view.y + at.view.h / 2 - middle.y}px) scale(${at.view.k / l.k})` : undefined;
  useLayoutEffect(() => {
    const el = stand.current;
    if (!placedAt || still || !el || typeof el.animate !== 'function') return;
    el.animate([{ transform: 'translate(0, 0) scale(1)' }, { transform: placedAt }], OPENS);
    // (once, as the place opens)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!home]);
  /** A touch on the finished picture or anywhere in its place: it jumps, and sparks fly from the finger. */
  const poke = (e: PointerEvent) => {
    const b = area.current?.getBoundingClientRect();
    const n = (poked?.n ?? 0) + 1;
    setPoked({ x: e.clientX - (b?.left ?? 0), y: e.clientY - (b?.top ?? 0), n });
    on.poke(n);
    if (!still && placedAt) stand.current?.animate?.([
      { transform: placedAt }, { transform: `${placedAt} scale(1.05, 0.92)`, offset: 0.16 }, { transform: `translateY(-26px) ${placedAt} scale(0.96, 1.05)`, offset: 0.46 },
      { transform: `${placedAt} scale(1.04, 0.95)`, offset: 0.78 }, { transform: placedAt },
    ], { duration: 460, easing: 'ease-out' });
  };

  // what is in the picture already is glad to be touched (heard on the way: a key that is out takes no press of its own),
  // but only with nothing in hand, and never over an outline that still waits
  const pat = (e: PointerEvent) => {
    const b = area.current?.getBoundingClientRect();
    if (!b || !waits || ghost !== null || s.pieces[s.held]?.at === -1 || (e.target as Element).closest('button:enabled')) return;
    const [x, y] = [e.clientX - b.left, e.clientY - b.top];
    // (the one that lies on top, as it is drawn)
    let at = -1;
    picture.slots.forEach((q, i) => {
      const [c, size] = [toBoard(l, q.x, q.y), boxOf(q)];
      if (s.filled[i]! >= 0 && Math.abs(x - c.x) <= (size.w * l.k) / 2 && Math.abs(y - c.y) <= (size.h * l.k) / 2) at = i;
    });
    if (at < 0) return;
    on.pat();
    if (!still) pieces.current.get(s.filled[at]!)?.animate?.([{ rotate: '0deg' }, { rotate: '-5deg', scale: '1.06' }, { rotate: '4deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 380, easing: 'ease-out' });
  };

  /* ---- dragging ---- */
  // under a finger the piece would be hidden: it hangs above it
  const over = (e: PointerEvent, p: Piece): number => (e.pointerType === 'mouse' ? 0 : Math.min(84, (boxOf(p).h * l.k) / 2 + 30));
  const finger = (e: PointerEvent): { x: number; y: number } => {
    const b = area.current?.getBoundingClientRect();
    return { x: e.clientX - (b?.left ?? 0), y: e.clientY - (b?.top ?? 0) };
  };
  /** The piece in the hand is drawn where `carry` has it: its element is moved by itself, the board is not drawn again. */
  const hang = () => {
    const { x, y, lean, scale } = carry.at;
    if (inHand.current) inHand.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${lean.toFixed(3)}rad) scale(${scale.toFixed(3)})`;
  };
  useLayoutEffect(() => {
    if (ghost === null) return undefined;
    hang();
    let last = 0;
    let frame = 0;
    const loop = (now: number) => {
      if (last && !carry.rests) { carry.step((now - last) / 1000); hang(); }
      last = now;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
    // (one loop for as long as a piece is in the hand)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghost]);
  /** What was in hand before this drag took its piece. */
  const heldBefore = useRef<number | null>(null);
  const drag = (p: Piece, tap: (id: number) => void = on.piece) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      // (a new press starts afresh: the click a drag left unanswered is forgotten)
      skipClick.current = false;
      if ((e.pointerType === 'mouse' && e.button !== 0) || !waits) return;
      fingers.current.press(e);
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      const from = fingers.current.move(e);
      if (!from || (dragging.current !== p.id && Math.hypot(e.clientX - from.x, e.clientY - from.y) < TAKE)) return;
      const f = finger(e);
      if (dragging.current !== p.id) {
        dragging.current = p.id;
        heldBefore.current = s.held;
        const cell = mid(l.cells[p.cell]!);
        carry.still = still;
        const box = boxOf(p);
        carry.hw = box.w * l.k * 0.53; carry.hh = box.h * l.k * 0.53;
        carry.take(f.x, f.y, cell.x, cell.y, over(e, p), l.kt / l.k, 1.06);
        setGhost(p.id);
        on.lift(p.id);
      } else { carry.move(f.x, f.y); hang(); }
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      const from = fingers.current.lift(e);
      if (!from || dragging.current !== p.id) return;
      dragging.current = null;
      setGhost(null);
      // let go after a drag: the piece lands where it hangs over the finger, and goes there from where it is drawn (it
      // may be rising still); the click that follows is not a tap
      skipClick.current = true;
      const f = finger(e);
      carry.move(f.x, f.y);
      letGoAt.current = { ...carry.at };
      // a small child points with the finger, not with the piece above it: the finger's own place counts where the
      // piece's fits nothing (the piece hangs up to 84 px above, past the reach of a small outline)
      const hung = toPicture(l, f.x, f.y - over(e, p));
      const tip = toPicture(l, f.x, f.y);
      const none = aim(s, p, hung.x, hung.y).fit < 0;
      const where = none && aim(s, p, tip.x, tip.y).fit >= 0 ? tip : hung;
      // (a tap may wander a little: let go over no place for it, it was one, and the piece it took stays taken)
      if (none && where === hung && (!from.moved || wobbled(from, e))) {
        letGoAt.current = null;
        if (tap !== on.piece || heldBefore.current === p.id) tap(p.id);
        return;
      }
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
  const placedAway = ghost !== null && s.pieces[ghost]?.at !== -1;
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
  const dragged = ghost === null ? undefined : s.pieces[ghost];

  return (
    <div data-board={s.outline} data-phase={s.phase} data-round={s.round} data-wide={l.wide ? '' : undefined} inert={idle} data-keys={byKeys ? '' : undefined}
      className="group/table absolute inset-0 touch-none overflow-hidden select-none">
      <div ref={area} data-area onPointerDown={pat} className="absolute top-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-1/2 w-[min(64rem,calc(100%-max(0.5rem,env(safe-area-inset-left))-max(0.5rem,env(safe-area-inset-right))))] -translate-x-1/2 sm:top-3 short:top-1.5">
        {/* the friend and the line that asks (sideways it lies on the finished picture's place) */}
        <div className="absolute flex items-center gap-2" style={{ ...rect(l.line), zIndex: home && l.wide ? 76 : undefined }}>
          <SayAgain voice={voice} line={line} label={t.sayAgain}>
            <Character who={host} pose={pose} size={l.line.h >= 60 ? 56 : 44} motion={!still && !idle} shadow={false} react={cheers} className="shrink-0" />
          </SayAgain>
          <h2 data-line className={cn('grid h-full min-w-0 flex-1 content-center rounded-2xl px-3 py-1 text-small leading-tight dense:text-[16px]! font-extrabold slab-border sm:text-lg',
            l.wide && 'text-sm sm:text-base', alive ? 'border-green-600 bg-success-soft text-success-text' : 'bg-card text-heading')}>
            {line}
          </h2>
        </div>

        {/* the picture's card and the tray */}
        <div aria-hidden data-card className="absolute rounded-3xl bg-card slab-border" style={rect(l.card)} />
        <div aria-hidden data-tray className="absolute rounded-3xl border-2 border-dashed border-border-strong bg-card/90" style={rect(l.tray)} />

        {/* the finished picture's own place, over the card and the empty tray */}
        {home && at && (
          <>
            <HomeGround home={home} at={at} l={l} still={still || (idle && !feast)} feast={party?.flags} friends={party?.friends ?? []} />
            <span aria-hidden data-poke className="absolute z-[73]" style={rect(at.scene)} onPointerDown={poke} />
          </>
        )}

        {/* the outlines still waiting */}
        {s.outline === 'shadow'
          // (a whole picture has no shadow left: moving, its pieces are one layer, and the shadow would lie over them)
          ? !alive && <ShadowArt s={s} l={l} pulse={waits && !still} />
          : picture.slots.map((slot, i) => (s.filled[i]! >= 0 ? null : <OutlineArt key={`${s.round}:${i}`} slot={slot} i={i} l={l} colour={colour} glow={glows(s, i)} pulse={waits && !still} />))}

        {/* the pieces: in the tray, or in the picture for good */}
        <div ref={stand} data-stand data-poked={poked?.n} className="pointer-events-none absolute inset-0" style={{ transform: placedAt, transformOrigin: `${middle.x}px ${middle.y}px` }}>
        <div ref={group} data-pieces data-alive={alive ? picture.alive : undefined} className="pointer-events-none absolute inset-0" style={{ transformOrigin: origin }}>
          {home && <StickerEdge picture={picture} at={l.picture} />}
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
                className={cn('pointer-events-auto absolute grid place-items-center', !done && KEY, done && 'pointer-events-none rounded-none',
                  taken && 'bg-info-soft shadow-[0_0_0_3px_var(--color-ring)]', s.phase === 'in' && !still && 'animate-pop', ghost === p.id && 'opacity-30',
                  // (it answers the finger at once, before it is dragged anywhere)
                  !done && !still && '[&>*]:transition-transform [&>*]:duration-100 active:[&>*]:scale-110')}
                {...(done ? {} : drag(p))}>
                <PieceArt shape={p.shape} w={p.w} h={p.h} hue={p.hue} k={done ? l.k : l.kt} rot={p.rot} still={still} />
              </button>
            );
          })}
          {alive && <Touches picture={picture} still={still} at={l.picture} />}
        </div>
        </div>
        {home && at && <HomeLife home={home} at={at} moving={lively} feast={!!party} />}
        {poked && home && !still && <Sparks key={poked.n} at={poked.n} from={poked} reach={46} soon />}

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

        {!still && !idle && !home && s.last.what === 'right' && picture.slots[s.last.slot] && (() => {
          const home = picture.slots[s.last.slot]!;
          const b = boxOf(home);
          return <Sparks at={s.last.at} from={toBoard(l, home.x, home.y)} reach={(Math.max(b.w, b.h) * l.k) / 2 + 14} />;
        })()}

        {/* the piece being dragged: a little raised, at the size it has in the picture */}
        {dragged && (
          <span ref={inHand} aria-hidden data-ghost className="pointer-events-none absolute top-0 left-0 z-[80] grid place-items-center will-change-transform">
            <PieceArt shape={dragged.shape} w={dragged.w} h={dragged.h} hue={dragged.hue} k={l.k} rot={dragged.rot} still style={{ filter: `drop-shadow(0 8px 0 ${PAINT[dragged.hue][1]})` }} />
          </span>
        )}
      </div>
    </div>
  );
}
