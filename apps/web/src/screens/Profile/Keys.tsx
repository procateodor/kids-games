import { memo, useMemo, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Ban, BookHeart, Check, Lock, Play } from 'lucide-react';
import { Button, GemIcon, GoalBar, Popover, PopoverContent, PopoverTrigger, StarIcon, cn, formatCount } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type { Colour, DrawerId, Look, Piece } from '@/avatar/types';
import { pieceKey, type Way } from '@/avatar/unlock';
import type { Closet } from '@/avatar/useCloset';
import { FaceMark } from '@/games/Face';
import { GAMES_PATH, QUESTS_PATH, gamePath } from '@/games/paths';
import { GAMES } from '@/games/registry';
import type { ProfileStrings } from './strings';

/** A key of the wardrobe: a square slab with the thing itself on it. */
const KEY = 'relative grid aspect-square w-full cursor-pointer place-items-center rounded-2xl border-2 slab-key mb-0 [&_svg]:pointer-events-none';
const REST = 'bg-card hover:bg-muted';
const CHOSEN = '[--rim:var(--color-blue-300)] bg-info-soft';
/** The things of a drawer, as many to a row as there is room for. */
export const SHELF = 'grid grid-cols-[repeat(auto-fill,minmax(min(4.5rem,100%),1fr))] gap-2 lg:grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] lg:gap-2.5';

/** The tick on what is chosen (not told by colour alone). */
const Tick = () => <span aria-hidden className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-blue-500 text-white ring-2 ring-background [&_svg]:size-3.5"><Check strokeWidth={4} /></span>;

/** Keys of which one is chosen: Tab comes to that one, the arrows go to the next in any direction and choose it (`onArrows`). */
export const Choice = ({ label, className, children }: { label: string; className?: string; children: ReactNode }) => (
  <div role="radiogroup" aria-label={label} className={className}>{children}</div>
);
function onArrows(e: KeyboardEvent<HTMLButtonElement>) {
  const keys = [...(e.currentTarget.closest('[role="radiogroup"]')?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])];
  const at = keys.indexOf(e.currentTarget);
  const n = keys.length;
  if (at < 0) return;
  const tops = keys.map((k) => Math.round(k.getBoundingClientRect().top));
  const across = tops.filter((t) => t === tops[0]).length;
  const to: number | undefined = { ArrowRight: (at + 1) % n, ArrowLeft: (at - 1 + n) % n, ArrowDown: Math.min(n - 1, at + across), ArrowUp: at - across < 0 ? at : at - across, Home: 0, End: n - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  if (to === at) return;
  keys[to]!.focus();
  keys[to]!.click();
}

interface KeyProps { id: string; name: string; on: boolean; onPick(id: string): void }

/**
 * Any key of a group: a stance, a set, a piece. `first` takes the Tab when nothing in the group is chosen; `toggle` is
 * for things of many drawers side by side, where a hat and a cape can both be on.
 */
export function PickKey({ id, name, on, onPick, first = false, toggle = false, fresh, children }: KeyProps & { first?: boolean; toggle?: boolean; fresh?: string; children: ReactNode }) {
  const role = toggle ? { 'aria-pressed': on } : { role: 'radio', 'aria-checked': on, tabIndex: on || first ? 0 : -1, onKeyDown: onArrows };
  return (
    <button type="button" {...role} aria-label={fresh ? `${name}. ${fresh}` : name} title={name} data-key={id} onClick={() => onPick(id)} className={cn(KEY, on ? CHOSEN : REST)}>
      {children}
      {on && <Tick />}
      {fresh && <span aria-hidden className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-super-soft px-1.5 py-1 text-[0.6875rem] leading-none font-black text-super-text ring-2 ring-background">{fresh}</span>}
    </button>
  );
}

/** Nothing in this drawer: the first key, so what is worn is never taken off by a second tap on it. */
export const NoneKey = memo(function NoneKey(p: KeyProps) {
  return <PickKey {...p}><Ban aria-hidden strokeWidth={2.500} className="size-8 text-muted-foreground" /></PickKey>;
});

/** A piece the child may wear. `body`: a kind is shown in the colour it would come in. */
export const PieceKey = memo(function PieceKey({ closet, drawer, piece, shown, body, locale, fresh, ...p }: Omit<KeyProps, 'id' | 'name'> & {
  closet: Closet; drawer: DrawerId; piece: Piece; shown: Look; body?: string; locale: Locale; fresh?: string; toggle?: boolean;
}) {
  const look = useMemo(() => (body ? { ...shown, tints: { ...shown.tints, body } } : shown), [shown, body]);
  return (
    <PickKey id={pieceKey(drawer, piece.id)} name={piece.name[locale]} fresh={fresh} {...p}>
      <closet.PieceArt drawer={drawer} id={piece.id} look={look} className={drawer === 'scene' ? 'size-[86%] rounded-xl' : 'size-[84%]'} />
    </PickKey>
  );
});

/**
 * A piece still to be won: in its own colours on a dashed key, with the sign of its game and the stars it asks for. A
 * tap says the way, how far the child is and leads there; it is not tried on, because taking it off again would hurt.
 */
export const LockedKey = memo(function LockedKey({ closet, drawer, piece, shown, have, of, game, pages, locale, s }: {
  closet: Closet; drawer: DrawerId; piece: Piece; shown: Look; locale: Locale; s: ProfileStrings;
} & Way) {
  const way: Way = { have, of, game, pages };
  const sign = pages ? <BookHeart className="text-purple-500" /> : <StarIcon />;
  const from = GAMES.find((g) => g.id === game);
  const title = from?.title[locale] ?? '';
  const name = piece.name[locale];
  const asks = s.asks(way, title);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" data-locked={piece.id} aria-label={`${name}. ${asks}. ${s.have(way)}`} title={name} className={cn(KEY, 'border-dashed bg-muted hover:bg-track')}>
          <closet.PieceArt drawer={drawer} id={piece.id} look={shown} className="mb-2 size-[72%]" />
          <span aria-hidden className="absolute inset-x-0 -bottom-2 mx-auto flex w-max items-center gap-0.5 rounded-full bg-card px-1.5 py-0.5 text-[0.75rem] leading-none font-black text-heading shadow-[0_0_0_2px_var(--border)] [&_svg]:size-3.5">
            {from ? <FaceMark game={from} className="size-4" /> : pages ? null : <Lock className="stroke-[3] text-muted-foreground" />}{of}{sign}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent aria-label={name} collisionPadding={12} data-way={piece.id} className="grid w-64 gap-3">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-20 shrink-0 place-items-center rounded-2xl bg-muted"><closet.PieceArt drawer={drawer} id={piece.id} look={shown} size={68} /></span>
          <div className="grid min-w-0 gap-1">
            <p className="text-body leading-tight font-black text-heading">{name}</p>
            <p className="text-small leading-snug font-bold text-foreground">{asks}</p>
          </div>
        </div>
        <GoalBar value={have} max={of} label={s.have(way)} end={pages ? <BookHeart className="relative -ml-1 size-7 text-purple-500" /> : <StarIcon className="relative -ml-1 size-7" />} />
        <Button asChild block leading={pages ? <BookHeart aria-hidden /> : from ? <FaceMark game={from} className="size-7" /> : <Play aria-hidden />}>
          <Link to={pages ? `${QUESTS_PATH}#album` : from ? gamePath(from.slug) : GAMES_PATH}>{pages ? s.album : from ? s.goThere(title) : s.play}</Link>
        </Button>
      </PopoverContent>
    </Popover>
  );
});

/** A piece for gems, its price on it before anything is tapped: a tap tries it on, free, and the price stands at the character's feet. */
export const GemKey = memo(function GemKey({ closet, drawer, piece, shown, locale, price, on, onTry }: { closet: Closet; drawer: DrawerId; piece: Piece; shown: Look; locale: Locale; /** Read out: „60 de pietre prețioase”. */ price: string; on: boolean; onTry(key: string, byKeys: boolean): void }) {
  const name = piece.name[locale];
  return (
    <button type="button" aria-pressed={on} data-gems={piece.id} aria-label={`${name}. ${price}`} title={name} onClick={(e) => onTry(pieceKey(drawer, piece.id), e.detail === 0)}
      className={cn(KEY, 'border-dashed', on ? '[--rim:var(--color-purple-500)] bg-super-soft' : 'bg-muted hover:bg-track')}>
      <closet.PieceArt drawer={drawer} id={piece.id} look={shown} className={cn('mb-2', drawer === 'scene' ? 'size-[74%] rounded-xl' : 'size-[72%]')} />
      <span aria-hidden className="absolute inset-x-0 -bottom-2 mx-auto flex w-max items-center gap-0.5 rounded-full bg-card px-1.5 py-0.5 text-[0.75rem] leading-none font-black text-heading tabular-nums shadow-[0_0_0_2px_var(--border)] [&_svg]:size-3.5">
        <GemIcon />{piece.need && 'gems' in piece.need && piece.need.gems}
      </span>
    </button>
  );
});

/** A long wish: a key as wide as its shelf, with the price and how much of it the child has. A tap tries it on, as any piece for gems. */
export const WishKey = memo(function WishKey({ closet, drawer, piece, shown, locale, s, have, of, price, on, onTry }: { closet: Closet; drawer: DrawerId; piece: Piece; shown: Look; locale: Locale; s: ProfileStrings; price: string; on: boolean; onTry(key: string, byKeys: boolean): void } & Way) {
  const name = piece.name[locale];
  return (
    <button type="button" aria-pressed={on} data-gems={piece.id} aria-label={`${name}. ${price}. ${s.have({ have, of })}`} onClick={(e) => onTry(pieceKey(drawer, piece.id), e.detail === 0)}
      className={cn('relative mb-0 flex w-full max-w-md cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed p-2.5 text-left slab-key max-[19rem]:flex-wrap [&_svg]:pointer-events-none', on ? '[--rim:var(--color-purple-500)] bg-super-soft' : 'bg-muted hover:bg-track')}>
      <closet.PieceArt drawer={drawer} id={piece.id} look={shown} size={84} className={cn('shrink-0', drawer === 'scene' && 'rounded-xl')} />
      <WishWay name={name} have={have} of={of} locale={locale} s={s} />
    </button>
  );
});

/** The name of a long wish, its price, and the way to it: what the child has already, never what is missing. */
export const WishWay = ({ name, have, of, locale, s }: { name: string; locale: Locale; s: ProfileStrings } & Way) => (
  <span aria-hidden className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-1 max-[19rem]:basis-full [overflow-wrap:anywhere]">
    <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-body leading-tight font-black text-heading">{name}
      <span className="flex items-center gap-1 whitespace-nowrap tabular-nums [&_svg]:size-5"><GemIcon />{formatCount(of, locale)}</span></span>
    <GoalBar size="sm" value={have} max={of} label="" />
    <span className="text-small leading-snug font-bold text-foreground">{have > 0 && s.have({ have, of })}</span>
  </span>
);

/** The colours of what a drawer holds, as drops of paint in one row; asleep while what is worn takes none, so nothing moves under a finger. */
export function Colours({ label, colours, chosen, locale, asleep, onPaint }: { label: string; colours: readonly Colour[]; chosen: string; locale: Locale; asleep: boolean; onPaint(id: string): void }) {
  return (
    <Choice label={label} className={cn('-mx-4 flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] split:mx-0 split:px-1 lg:flex-wrap', asleep && 'pointer-events-none opacity-35')}>
      {colours.map((c) => (
        <button key={c.id} type="button" role="radio" aria-checked={!asleep && c.id === chosen} aria-disabled={asleep || undefined} aria-label={c.name[locale]} title={c.name[locale]} tabIndex={!asleep && c.id === chosen ? 0 : -1} data-colour={c.id} onKeyDown={onArrows}
          onClick={() => { if (!asleep) onPaint(c.id); }}
          className={cn('grid size-12 shrink-0 cursor-pointer place-items-center rounded-full border-4 border-card shadow-[0_0_0_2px_var(--neutral-edge)] transition-[scale] duration-150 active:scale-90', !asleep && c.id === chosen && 'shadow-[0_0_0_4px_var(--color-blue-500)]')} style={{ background: c.swatch }}>
          {!asleep && c.id === chosen && <span aria-hidden className="grid size-5 place-items-center rounded-full bg-blue-500 text-white ring-2 ring-white [&_svg]:size-3.5"><Check strokeWidth={4} /></span>}
        </button>
      ))}
    </Choice>
  );
}
