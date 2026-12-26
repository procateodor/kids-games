import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { GemIcon, STICKER_BORDER, cn, formatCount } from '@poiana/ui';
import { gamificationActions, selectBoostShop, useGamification, useNow } from '@/platform/gamification';
import { PILL_IN, PILL_OUT } from './pills';
import type { ShellStrings } from './strings';
import type { BoostKind } from './types';

/*
 * The shop of boosts (D-174): on an endless run's start panel, a few helps the child may buy with gems for that one run
 * (a power-up from the start, one more chance, more time…). Each is a card with its own token, its name, a line on what
 * it does and its price. The first tap asks („Atinge iar ca să cumperi”), the second buys: a child taps about the panel
 * without meaning to, and gems take days to earn. A card bought says it is ready; one the child cannot afford yet says
 * how many gems are missing. The run that starts from the panel takes what is ready; leaving the panel keeps it.
 */

/**
 * The game whose shop this is: the play screen provides its id for an endless run (and nothing for a level or a dev
 * page, where no shop shows). The kit reads it here, so a game need not pass it along.
 */
export const ShopGame = createContext<string | null>(null);

/** A boost as a game offers it: its kind and the game's words for it. */
export interface BoostOffer { kind: BoostKind; name: string; about: string }

/** A game's offer for a run, in its own words (`t.boost`, the kit's words where the game has none of its own). */
export const boostOffers = (t: Pick<ShellStrings, 'boost'>, kinds: readonly BoostKind[]): BoostOffer[] =>
  kinds.map((kind) => ({ kind, ...t.boost[kind] }));

/**
 * The start key's action on a panel with a shop: the game starts (it reads the boosts it was handed and puts them in
 * its run), then the boosts of the kinds offered are spent. Without a shop (adventure, a dev page) it is `onStart`.
 */
export function useShopStart(offers: readonly BoostOffer[] | undefined, onStart: () => void): () => void {
  const gameId = useContext(ShopGame);
  if (!gameId || !offers?.length) return onStart;
  return () => {
    onStart();
    gamificationActions().takeBoosts(gameId, offers.map((o) => o.kind));
  };
}

/* ---------------- the tokens ---------------- */

/**
 * Each kind's token colour: its face, its lip, and the lip's colour as text (for the sign's own lip, drawn in
 * `currentColor`), as the boards draw the power-ups (kit/token.ts, D-179).
 */
const TOKEN: Record<BoostKind, { face: string; lip: string; ink: string }> = {
  shield: { face: 'fill-blue-500', lip: 'fill-blue-700', ink: 'text-blue-700' },
  magnet: { face: 'fill-red-500', lip: 'fill-red-700', ink: 'text-red-700' },
  slow: { face: 'fill-purple-500', lip: 'fill-purple-700', ink: 'text-purple-700' },
  double: { face: 'fill-gold-600', lip: 'fill-gold-700', ink: 'text-gold-700' },
  chance: { face: 'fill-pink-500', lip: 'fill-pink-600', ink: 'text-pink-600' },
  peek: { face: 'fill-blue-500', lip: 'fill-blue-700', ink: 'text-blue-700' },
  time: { face: 'fill-purple-500', lip: 'fill-purple-700', ink: 'text-purple-700' },
  mistakes: { face: 'fill-pink-500', lip: 'fill-pink-600', ink: 'text-pink-600' },
  moves: { face: 'fill-green-500', lip: 'fill-green-700', ink: 'text-green-700' },
  hints: { face: 'fill-gold-600', lip: 'fill-gold-700', ink: 'text-gold-700' },
  seedling: { face: 'fill-green-500', lip: 'fill-green-700', ink: 'text-green-700' },
  clearing: { face: 'fill-orange-500', lip: 'fill-orange-700', ink: 'text-orange-700' },
};

/** The heart of one more chance (and of the mistakes allowed): white, round, on a token of 48. */
const HEART = 'M24 35.5C15.5 30 12.5 25.6 12.5 21.2c0-3.6 2.7-6.2 6-6.2 2.3 0 4.2 1.2 5.5 3.1 1.3-1.9 3.2-3.1 5.5-3.1 3.3 0 6 2.6 6 6.2 0 4.4-3 8.8-11.5 14.3Z';

/** The sign on each token in `currentColor` (white, over its lip), drawn on a 48 box as the boards draw theirs (kit/token.ts, a token of radius 20). */
function Sign({ kind }: { kind: BoostKind }) {
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  switch (kind) {
    case 'shield':
      return <path fill="currentColor" d="M24 12.8Q30 16 33.6 16Q34 30 24 36Q14 30 14.4 16Q18 16 24 12.8Z" />;
    case 'magnet':
      return <path {...line} strokeWidth={6} strokeLinecap="butt" d="M17.2 15.6v9.6a6.8 6.8 0 0 0 13.6 0v-9.6" />;
    case 'slow':
      return <><circle {...line} strokeWidth={3.4} cx="21.6" cy="22.6" r="7.2" /><circle fill="currentColor" cx="21.6" cy="22.6" r="2.6" /><path {...line} strokeWidth={3.4} d="M11.6 33.2H30q6 0 6-6v-6.8m-3.2-4.8 3.2 4.8 2.8-4.8" /></>;
    case 'double':
      return <text x="24" y="25.5" fill="currentColor" fontSize="20" fontWeight="900" textAnchor="middle" dominantBaseline="middle" fontFamily="var(--font-heading), system-ui, sans-serif">×2</text>;
    case 'chance':
    case 'mistakes':
      return <path fill="currentColor" d={HEART} />;
    case 'peek':
      return <><path {...line} d="M12 24q12-12 24 0q-12 12-24 0Z" /><circle fill="currentColor" cx="24" cy="24" r="3.6" /></>;
    case 'time':
      // an hourglass
      return <><path {...line} d="M17 13.5h14M17 34.5h14" /><path fill="currentColor" d="M18.5 14.5h11q0 6-5.5 9.5q5.5 3.5 5.5 9.5h-11q0-6 5.5-9.5q-5.5-3.5-5.5-9.5Z" /></>;
    case 'moves':
      // a run of things lifted over to the next basket
      return <><path {...line} d="M14 30q2-13 16-12" /><path {...line} d="M26 13.5l5 4.5-5 4.5" /><circle fill="currentColor" cx="14" cy="32" r="3" /></>;
    case 'hints':
      // a light bulb
      return <><path fill="currentColor" d="M24 11.5a8.5 8.5 0 0 1 5 15.4V30h-10v-3.1a8.5 8.5 0 0 1 5-15.4Z" /><path {...line} strokeWidth={3} d="M20 33.5h8M21.5 37h5" /></>;
    case 'seedling':
      return <><path {...line} d="M24 36V22" /><path fill="currentColor" d="M24 23c-1-6-5.5-8.5-11-8 .5 5.5 4.5 8.5 11 8Zm0-2c.5-5 4.5-8 10-7.5-.2 5-4 7.8-10 7.5Z" /></>;
    case 'clearing':
      // a broom over a swept row
      return <><path {...line} d="M30.5 11.5 24 23" /><path fill="currentColor" d="M19 21.5l9.5 5.5-4 8.5c-4.5.5-9-2-11-6.5Z" /></>;
  }
}

/**
 * The light sheen along a token's upper left (kit/token.ts): an arc at 0.78 of the radius from 194° to 256°, white at
 * 38 %, which over the face is the face lifted towards white as the boards draw it.
 */
const SHEEN = (() => {
  const r = 21 * 0.78;
  const at = (t: number) => `${(24 + Math.cos(t * Math.PI) * r).toFixed(2)} ${(23.5 + Math.sin(t * Math.PI) * r).toFixed(2)}`;
  return `M${at(1.08)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${at(1.42)}`;
})();

/**
 * A boost's token: a round slab in its colour with a darker lip, a light sheen and a white sign over a lip of its own,
 * as the boards draw their power-ups (kit/token.ts, D-179).
 */
export function BoostIcon({ kind, className }: { kind: BoostKind; className?: string }) {
  const c = TOKEN[kind];
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      <circle cx="24" cy="26.5" r="21" className={c.lip} />
      <circle cx="24" cy="23.5" r="21" className={c.face} />
      <path d={SHEEN} fill="none" stroke="white" strokeOpacity={0.38} strokeWidth={2.5} strokeLinecap="round" />
      <g transform="translate(0 1)" className={c.ink}><Sign kind={kind} /></g>
      <g transform="translate(0 -0.5)" className="text-white"><Sign kind={kind} /></g>
    </svg>
  );
}

/* ---------------- the shop ---------------- */

/** Two taps closer than this are one double tap, in ms. */
const DOUBLE_MS = 400;

/** The gems a child has: the gem and the number, as the counters show them. */
function Balance({ n, label }: { n: number; label: string }) {
  return (
    <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3 text-body font-black text-heading tabular-nums">
      <GemIcon aria-hidden className={cn('size-5', STICKER_BORDER)} />
      {/* short from ten thousand up („12,5 K”, D-176, D-216); the label read out has the whole number */}
      <span aria-hidden>{formatCount(n)}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/**
 * The shop on an endless start panel: its title and the gems, then a card per boost, two side by side where the shop
 * itself is at least 448 px wide and one under another where it is narrower (a phone; a column of a panel's two). The
 * shop's own width decides, not the screen's (D-176): in a panel of 512 px on a tablet the two cards left a name some
 * 70 px, and „Încetinire” ran into its price. Needs `ShopGame`.
 */
export function BoostShop({ t, offers }: { t: ShellStrings; offers: readonly BoostOffer[] }) {
  const gameId = useContext(ShopGame);
  const now = useNow(60_000);
  const view = useGamification((d) => (gameId ? selectBoostShop(d, gameId, offers.map((o) => o.kind), now) : null));
  // the card waiting for its second tap
  const [asking, setAsking] = useState<BoostKind | null>(null);
  const [said, setSaid] = useState('');
  const titleId = useId();
  // a question left unanswered goes away by itself, so a tap much later is a first tap again
  const timer = useRef(0);
  // (and the second half of a double tap is no answer: nothing was read yet)
  const fresh = useRef(0);
  useEffect(() => () => { window.clearTimeout(timer.current); window.clearTimeout(fresh.current); }, []);
  if (!gameId || !view) return null;

  const tap = (o: BoostOffer) => {
    const item = view.items.find((i) => i.kind === o.kind);
    if (!item || item.ready || (asking === o.kind && fresh.current)) return;
    window.clearTimeout(timer.current);
    // (out of reach, the tap is answered with how many gems are missing)
    if (asking !== o.kind || !item.canBuy) {
      setAsking(o.kind);
      window.clearTimeout(fresh.current);
      fresh.current = window.setTimeout(() => { fresh.current = 0; }, DOUBLE_MS);
      // (the card's own words change under a screen reader that has just read them, and it does not read them again)
      setSaid(`${o.name}. ${item.canBuy ? t.shop.confirm : t.shop.short(item.short)}.`);
      timer.current = window.setTimeout(() => setAsking(null), 5000);
      return;
    }
    setAsking(null);
    const r = gamificationActions().buyBoost(gameId, o.kind);
    if (r.ok) setSaid(t.shop.bought(o.name, view.gems - item.price));
  };

  return (
    <section aria-labelledby={titleId} className="@container grid gap-2">
      {/* (the title takes two lines before the gems go under it: on the smallest phone they had a line to themselves) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={titleId} className="min-w-[min(100%,7rem)] flex-1 text-caption font-extrabold tracking-[0.06em] text-balance text-muted-foreground uppercase">{t.shop.title}</h3>
        <Balance n={view.gems} label={t.shop.gems(view.gems)} />
      </div>
      <ul className="grid grid-cols-1 gap-2 @md:grid-cols-[repeat(2,minmax(0,1fr))]">
        {offers.map((o) => {
          const item = view.items.find((i) => i.kind === o.kind);
          if (!item) return null;
          return <li key={o.kind} className="grid min-w-0"><BoostCard t={t} offer={o} price={item.price} ready={item.ready} canBuy={item.canBuy} short={item.short} asking={asking === o.kind} onTap={() => tap(o)} /></li>;
        })}
      </ul>
      <p aria-live="polite" className="sr-only">{said}</p>
    </section>
  );
}

interface BoostCardProps {
  t: ShellStrings;
  offer: BoostOffer;
  price: number;
  ready: boolean;
  canBuy: boolean;
  short: number;
  asking: boolean;
  onTap(): void;
}

/**
 * One boost: its token, its name with the price (or „Gata”) at the end of the line, and under them what it does, or the
 * question before it is bought, or what is missing. A slab that sinks when pressed, as the answer cards do; at least 64
 * px tall. Bought or out of reach, it stays in the order of the keys (focusable, `aria-disabled`), so it is read out.
 */
function BoostCard({ t, offer, price, ready, canBuy, short, asking, onTap }: BoostCardProps) {
  const off = !ready && !canBuy;
  // Nothing in a card changes its size as it is tapped or bought (the owner: the shop shifted on a touch). The badge has
  // one slot, as wide as a price, whether it shows the price or the check; the two lines it may say (what it does, the
  // ask) lie in one cell, the one shown and the other hidden, so the cell is always as tall as the taller of them. The
  // icon stands at the top, beside the name
  const tone = ready ? 'text-success-text' : asking ? 'text-info-text' : 'text-muted-foreground';
  const layer = (shown: boolean) => cn('col-start-1 row-start-1 transition-opacity duration-150', shown ? 'opacity-100' : 'invisible opacity-0');
  return (
    // (Enter held down clicks again and again: only the press itself is an answer)
    <button type="button" onClick={onTap} onKeyDown={(e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); }} aria-disabled={ready || off || undefined} aria-pressed={ready}
      aria-label={`${offer.name}. ${offer.about} ${ready ? t.shop.readyLong : `${t.shop.price(price)}.${asking && !off ? ` ${t.shop.confirm}.` : ''}${off ? ` ${t.shop.short(short)}.` : ''}`}`}
      className={cn(
        'flex h-full min-h-16 w-full min-w-0 items-start gap-3 rounded-2xl border-2 border-b-4 px-3 py-2 text-left transition-[background-color,border,margin,translate] duration-150 ease-out select-none',
        ready ? 'cursor-default border-green-500 bg-success-soft'
          : off ? 'cursor-default border-border bg-card'
            : asking ? 'cursor-pointer border-blue-500 bg-info-soft active:mb-0.5 active:translate-y-0.5 active:border-b-2'
              : 'cursor-pointer border-border-strong bg-card hover:bg-muted active:mb-0.5 active:translate-y-0.5 active:border-b-2',
      )}>
      <BoostIcon kind={offer.kind} className={cn('size-[44px] shrink-0', off && 'opacity-45 grayscale')} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {/* (the price goes under the name where enlarged text leaves them no room side by side) */}
        <span className="flex flex-wrap items-start justify-between gap-x-2">
          <span className={cn('min-w-[min(100%,3.75rem)] flex-1 pt-0.5 text-body leading-tight font-black', off ? 'text-muted-foreground' : 'text-heading')}>{offer.name}</span>
          {/* one slot for the price and the check alike: the name wraps the same way whatever it shows */}
          <span className="grid w-16 shrink-0 justify-items-end">
            {ready ? (
              <span title={t.shop.ready} className="grid size-7 place-items-center rounded-full bg-green-500 text-white [&_svg]:size-4 [&_svg]:stroke-[3.5]">
                <Check aria-hidden />
              </span>
            ) : (
              <Price n={price} tone={off ? 'off' : asking ? 'asking' : 'plain'} />
            )}
          </span>
        </span>
        <span className={cn('grid text-small leading-snug font-bold', tone)}>
          {/* (how many gems are missing is said once the child taps; until then the grey card and its price say it, D-174) */}
          <span className={layer(!asking)}>{offer.about}</span>
          <span className={layer(asking)}>{off ? t.shop.short(short) : t.shop.confirm}</span>
        </span>
      </span>
    </button>
  );
}

/** The price: the gem and the number on a small pill; solid blue while the card asks, grey out of reach. */
function Price({ n, tone }: { n: number; tone: 'plain' | 'asking' | 'off' }): ReactNode {
  return (
    <span className={cn('inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2 text-small font-black tabular-nums',
      tone === 'asking' ? 'bg-blue-500 text-white' : tone === 'off' ? 'bg-muted text-muted-foreground' : 'bg-info-soft text-info-text')}>
      <GemIcon aria-hidden className={cn('size-4', tone === 'off' && 'opacity-50 grayscale')} />
      {/* (the card's own label reads the whole price out) */}
      <span aria-hidden>{formatCount(n)}</span>
    </span>
  );
}

/* ---------------- in the run ---------------- */

/**
 * A boost held for later in the run (one more chance, a rescue of Peticele) while it is held: its token and its name in
 * a pill in the band under the bar, with how many where there are more (D-206), gone once used. One more chance is pink, as its heart; the rest grey.
 */
export function SpareChip({ name, still, kind = 'chance', count = 1 }: { name: string; still: boolean; kind?: BoostKind; count?: number }) {
  const pink = kind === 'chance';
  return (
    <motion.span layout={still ? false : 'position'} initial={still ? { opacity: 0 } : { scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, scale: still ? 1 : 0.5, transition: PILL_OUT }}
      transition={still ? { duration: 0.15 } : PILL_IN(500, 18)}
      className={cn('group/band inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full py-0.5 pr-3 pl-0.5 whitespace-nowrap', count > 1 ? 'group-data-signs/band:pr-2.5' : 'group-data-signs/band:pr-0.5', pink ? 'bg-pink-50 dark:bg-pink-500/15' : 'bg-muted')}>
      <BoostIcon kind={kind} className="size-9" />
      <span className={cn('text-small font-extrabold', pink ? 'text-pink-600 dark:text-pink-500' : 'text-heading')}><span className="group-data-signs/band:sr-only">{name}</span>{count > 1 && ` ×${count}`}</span>
    </motion.span>
  );
}
