import { memo, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { cn } from '@poiana/ui';
import { cellOf, cutsLong, type Grid } from '../engine/layout';
import { friendOf, isFriend, type BoardSpec, type FaceId } from '../engine/types';
import type { Place } from '../../kit/place';
import type { PairsStrings } from '../strings';
import { Back, Lantern, Sparks, backOf } from './Back';
import { FRIEND_COLOR, Face } from './faces';

/*
 * The cards on the meadow (D-163), as DOM: each card is a real button, so it has a name, takes the keyboard's focus
 * and is pressed by a screen reader as any button is. The board is not a canvas because nothing on it moves by itself:
 * a card turns, slides to another place, hops. All of that is a change of `transform`, which the browser animates on
 * its compositor at the screen's own rate (60 or 120 a second) without this code running a line per frame.
 *
 * A card is three boxes: the button, which sits at its place (`translate`) and slides when two cards trade places;
 * inside it the lift, which a pair's hop, a wrong try's shake and the trade's rocking move (Web Animations, so a still
 * setting simply plays none); inside that the flip, turned half way round when the card is up, with the back and the
 * face on its two sides.
 */

/** One card as the picture needs it: who is on it, where it lies, how it lies. */
export interface CardView {
  id: number;
  face: FaceId;
  slot: number;
  up: boolean;
  matched: boolean;
  /** Its pair carries the lantern; and a lantern's light is on it now: it shows its face, though it lies face down. */
  lantern: boolean;
  lit: boolean;
  /** Raised when its pair is found (it hops) and when a try with it differs (it shakes its head). */
  cheer: number;
  wrong: number;
}

/**
 * A card's turn. A transition shows its first value on the first frame after the press, so a turn starting there would
 * be seen a frame late; it starts two hundredths of a second in instead, already a third of the way round (D-163).
 */
const FLIP = 'transform 280ms cubic-bezier(0.2, 0.8, 0.3, 1) -20ms';
/** A trade of places is slow on purpose: it has to be followed. */
export const SLIDE_MS = 900;
const SLIDE = `transform ${SLIDE_MS}ms cubic-bezier(0.45, 0, 0.25, 1)`;

const play = (el: HTMLElement | null, frames: Keyframe[], options: KeyframeAnimationOptions): Animation | null =>
  (el && typeof el.animate === 'function' ? el.animate(frames, options) : null);

interface CardProps {
  card: CardView;
  /** Shown face up now (a card that is up lies down while the board is covered: before the start, in a pause). */
  shown: boolean;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** A friend and their thing make the pair here: the stripe and the small friend on a thing's card say whose it is. */
  belong: boolean;
  /** One of the two about to trade places; and on its way to the other's. */
  marked: boolean;
  sliding: boolean;
  /** The keyboard's cursor is on it. */
  cursor: boolean;
  tabbable: boolean;
  still: boolean;
  /** Which chapter's back it has. */
  place: Place;
  party: boolean;
  /** The board is finished: how long after the last pair this card hops, in milliseconds (null while it is not). */
  wave: number | null;
  /** Its turn in the deal, for the cards' arrival one after another. */
  order: number;
  /** `click`: the press came as a click with no pointer behind it (a screen reader, a switch), not as a pointer going down. */
  onPress(id: number, click: boolean): void;
}

/** How long the friends on a pair just found stay lively: a hop and a cheer, then they keep still again. */
const PARTY_MS = 1500;

const Card = memo(function Card({ card, shown, label, x, y, w, h, belong, marked, sliding, cursor, tabbable, still, place: where, party: feast, wave, order, onPress }: CardProps) {
  const lift = useRef<HTMLSpanElement>(null);
  const seen = useRef({ cheer: card.cheer, wrong: card.wrong });
  const [party, setParty] = useState(false);

  // the deal: the cards arrive one after another
  useEffect(() => {
    if (still) return;
    play(lift.current, [{ transform: 'scale(0.55)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 240, delay: order * 16, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)', fill: 'backwards' });
    // once, when the card is laid
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a pair found: both cards hop once the second has turned; a try that differs: both shake their heads
  useEffect(() => {
    const was = seen.current;
    seen.current = { cheer: card.cheer, wrong: card.wrong };
    if (still) return;
    if (card.cheer !== was.cheer) {
      setParty(true);
      const done = window.setTimeout(() => setParty(false), PARTY_MS);
      play(lift.current, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(0.97)' }, { transform: 'scale(1)' }], { duration: 420, delay: 180, easing: 'ease-out' });
      return () => window.clearTimeout(done);
    }
    if (card.wrong !== was.wrong) play(lift.current, [{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }], { duration: 380, delay: 260, easing: 'ease-in-out' });
  }, [card.cheer, card.wrong, still]);

  // the last pair found: a hop goes through the whole board, out from that pair, and every friend it reaches cheers
  useEffect(() => {
    if (wave === null || still) return;
    const up = window.setTimeout(() => setParty(true), wave);
    const down = window.setTimeout(() => setParty(false), wave + PARTY_MS);
    const hop = play(lift.current, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-14%) scale(1.04)' }, { transform: 'translateY(0) scale(0.98)' }, { transform: 'translateY(0) scale(1)' }], { duration: 440, delay: wave, easing: 'ease-out' });
    return () => { hop?.cancel(); window.clearTimeout(up); window.clearTimeout(down); };
  }, [wave, still]);

  // about to trade places: the card lifts and rocks until it goes
  useEffect(() => {
    if (!marked || sliding || still) return;
    const rock = play(lift.current, [{ transform: 'scale(1.08) rotate(-3deg)' }, { transform: 'scale(1.08) rotate(3deg)' }], { duration: 320, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
    return () => rock?.cancel();
  }, [marked, sliding, still]);

  // On its way the card swings out to one side of the straight line, lifted, and the other card (going the opposite
  // way) to the other side: two backs that look the same pass each other and never lie one over the other (D-163).
  const from = useRef({ x, y });
  useEffect(() => {
    const was = from.current;
    from.current = { x, y };
    if (!sliding || still || (was.x === x && was.y === y)) return;
    const dx = x - was.x;
    const dy = y - was.y;
    // a fifth of the way, and never more than half a card, so a card at the board's edge stays on the screen
    const k = Math.min(0.22, (w * 0.45) / Math.max(1, Math.hypot(dx, dy)));
    // (widest where the slide is half way, which its easing reaches at about a third of its time)
    const swing = play(lift.current, [
      { transform: 'translate(0, 0) scale(1.08)', easing: 'ease-out' },
      { transform: `translate(${Math.round(-dy * k)}px, ${Math.round(dx * k)}px) scale(1.12)`, offset: 0.36, easing: 'ease-in-out' },
      { transform: 'translate(0, 0) scale(1)' },
    ], { duration: SLIDE_MS });
    return () => swing?.cancel();
  }, [x, y, w, sliding, still]);

  // A press turns the card at once, on the way down. The click that follows a pointer's press is let go here; a click
  // with no pointer behind it is a screen reader's or a switch's and counts (the game lets go the one a key press makes).
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    onPress(card.id, false);
  };
  const click = (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) onPress(card.id, true); };

  const who = friendOf(card.face);
  // (a friend stands inside its drawing with room round it for its moves: drawn a little larger, it fills the card as a thing does)
  const art = Math.round(w * (isFriend(card.face) ? 0.98 : 0.84));
  const place: CSSProperties = {
    width: w, height: h,
    transform: `translate3d(${x}px, ${y}px, 0)`,
    transition: sliding && !still ? SLIDE : 'none',
    zIndex: marked || sliding ? 3 : cursor ? 2 : 1,
    perspective: Math.round(w * 5),
  };
  return (
    <button type="button" data-card={card.id} data-slot={card.slot} data-up={shown || undefined} data-matched={card.matched || undefined}
      aria-label={label} aria-disabled={card.matched || undefined} tabIndex={tabbable ? 0 : -1}
      className="absolute top-0 left-0 block touch-none appearance-none rounded-[18%] border-0 bg-transparent p-0 select-none [-webkit-tap-highlight-color:transparent]"
      style={place} onPointerDown={down} onClick={click} onContextMenu={(e) => e.preventDefault()}>
      <Sparks fire={card.cheer} still={still} size={w} />
      <span ref={lift} className="block size-full" style={{ transformStyle: 'preserve-3d' }}>
        <span className="relative block size-full" style={{ transformStyle: 'preserve-3d', transform: shown ? 'rotateY(180deg)' : 'rotateY(0deg)', transition: still ? 'none' : FLIP }}>
          <span className={cn('absolute inset-0 grid place-items-center rounded-[18%]', backOf(where, feast))} style={{ backfaceVisibility: 'hidden' }}>
            <Back place={where} party={feast} />
          </span>
          <span
            className={cn('absolute inset-0 grid place-items-center overflow-hidden rounded-[18%] border-[3px] bg-card',
              card.matched ? 'border-gold-500 shadow-[0_5px_0_var(--color-gold-600)]' : card.lit && !card.up ? 'border-dashed border-orange-500 shadow-[0_5px_0_var(--color-gold-600)]' : 'border-card-edge shadow-[0_5px_0_var(--card-edge)]')}
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <Face face={card.face} size={art} lively={party && !still} cheer={card.cheer} />
            {card.lantern && <span aria-hidden className={cn('absolute top-[4%] right-[4%] block', card.matched && 'opacity-60')}><Lantern size={Math.max(16, Math.round(w * 0.24))} lively={card.up && !card.matched && !still} /></span>}
            {belong && <span aria-hidden className="absolute inset-x-0 bottom-0 h-[9%]" style={{ background: FRIEND_COLOR[who] }} />}
            {belong && !isFriend(card.face) && (
              <span aria-hidden className="absolute top-[3%] left-[3%] block"><Face face={who} size={Math.max(18, Math.round(w * 0.3))} /></span>
            )}
          </span>
        </span>
      </span>
      {(cursor || marked) && (
        <span aria-hidden data-frame={cursor ? 'cursor' : 'trade'}
          className={cn('pointer-events-none absolute -inset-[5px] -bottom-[10px] rounded-[20%] border-4', marked ? 'border-blue-500' : 'border-gold-500')} />
      )}
    </button>
  );
});

export interface BoardProps {
  t: PairsStrings;
  place: Place;
  /** The party table: its cards have a back of their own. */
  party: boolean;
  spec: BoardSpec;
  cards: readonly CardView[];
  grid: Grid;
  /** Before the start and in a pause: every card that has not found its pair lies face down. */
  covered: boolean;
  /** Not in play (a panel lies over the table, or the countdown runs): the cards take no press, no focus, and are not read out. */
  idle: boolean;
  still: boolean;
  /** The two cards about to trade places, or trading now. */
  trade: { a: number; b: number; sliding: boolean } | null;
  /** The slot the keyboard's cursor is on (null while the pointer is in use: no frame is drawn), and the slot that takes the Tab key. */
  cursor: number | null;
  tabSlot: number;
  onPress(id: number, click: boolean): void;
}

/** Where a board's rule is about its two halves: a dashed line between them, under the cards. */
function Middle({ pairs, grid }: { pairs: number; grid: Grid }) {
  // (the halves lie side by side when the cut goes across the side that lies across)
  const beside = cutsLong(pairs) === grid.across;
  const w = grid.cols * (grid.cardW + grid.gap) - grid.gap;
  const h = grid.rows * (grid.cardH + grid.gap) - grid.gap;
  // (the cards' lip reaches a little into the gap under them)
  const style: CSSProperties = beside ? { left: grid.x0 + w / 2 - 2, top: grid.y0, height: h } : { left: grid.x0, top: grid.y0 + h / 2, width: w };
  return <span aria-hidden data-middle className={cn('absolute border-0 border-dashed border-foreground/60', beside ? 'border-l-4' : 'border-t-4')} style={style} />;
}

/** The table: every card at its place, as a group of buttons. */
export function Board({ t, place, party, spec, cards, grid, covered, idle, still, trade, cursor, tabSlot, onPress }: BoardProps) {
  const { pairs, kind } = spec;
  // the pair found last is the one the hop starts from, once every card has found its own
  const last = useRef<number[]>([]);
  const seen = useRef<Record<number, number>>({});
  const now = cards.filter((c) => c.matched && !seen.current[c.id]).map((c) => c.slot);
  if (now.length) last.current = now;
  for (const card of cards) {
    seen.current[card.id] = card.matched ? 1 : 0;
  }
  const done = cards.length > 0 && cards.every((c) => c.matched);
  const from = cellOf(last.current[last.current.length - 1] ?? 0, pairs, grid);
  return (
    <div role="group" aria-label={t.table} data-board inert={idle} className="absolute inset-0">
      {spec.lay && spec.lay !== 'near' && <Middle pairs={pairs} grid={grid} />}
      {cards.map((card) => {
        const { col, row } = cellOf(card.slot, pairs, grid);
        const shown = card.matched || ((card.up || card.lit) && !covered);
        const marked = !!trade && (trade.a === card.id || trade.b === card.id);
        return (
          <Card key={card.id} card={card} shown={shown}
            label={t.card({ row: row + 1, col: col + 1, face: shown ? t.face[card.face] : null, matched: card.matched, lantern: card.lantern })}
            x={grid.x0 + col * (grid.cardW + grid.gap)} y={grid.y0 + row * (grid.cardH + grid.gap)} w={grid.cardW} h={grid.cardH}
            belong={kind === 'belong'} marked={marked} sliding={marked && !!trade?.sliding}
            cursor={cursor === card.slot} tabbable={tabSlot === card.slot} still={still} place={place} party={party}
            wave={done && !last.current.includes(card.slot) ? 260 + Math.round(Math.hypot(col - from.col, row - from.row) * 50) : null} order={card.slot} onPress={onPress} />
        );
      })}
    </div>
  );
}
