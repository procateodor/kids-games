import { useSearchParams } from 'react-router';
import { forwardRef, useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import {
  ArrowDownAZ, ArrowDownUp, BookOpen, Brain, Calculator, ChevronDown, CircleCheck, CircleDashed, CirclePlay,
  Infinity as InfinityIcon, Leaf, ListOrdered, SlidersHorizontal, Sparkles,
} from 'lucide-react';
import {
  BookmarkIcon, Button, Character, Checkbox, Popover, PopoverContent, PopoverTrigger, RadioGroup, RadioGroupItem, Sheet, SheetBody, SheetContent, SheetFooter,
  SheetHeader, SheetTitle, cn, toggleItemVariants,
} from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type { AgeBand, Domain, GameFacets, PlayStyle } from '@/games/registry';
import { HUB_SORTS, useHub } from '@/platform/hub/hubStore';
import { GAMES_STRINGS } from './strings';
import type { GameSort, Status } from './progress';

// what a game says of itself (its ages, domains and ways to play) is the registry's (D-143)
export type { AgeBand, Domain } from '@/games/registry';
export type { Status } from './progress';
/** How a game is played: a path of levels, an endless run. */
export type Mode = PlayStyle;
/**
 * The filters on: any number of ages (one at most before D-168), of domains, of progress states and of ways to play
 * (D-132), and the favourites alone or not (D-168). An empty list means that group does not narrow anything.
 */
export interface GameFilters { age: AgeBand[]; domain: Domain[]; status: Status[]; mode: Mode[]; favourites: boolean }
/** What the hub knows of a game, to filter it: the registry's facets, the child's progress and whether it is a favourite. */
export interface FilterableGame extends GameFacets { status: Status; favourite: boolean }

/** No filters at all. */
export const NO_FILTERS: GameFilters = { age: [], domain: [], status: [], mode: [], favourites: false };
/** How many of the drawer's filters are on (the „Filtre” key's badge): every choice ticked. The favourites have a key of their own. */
export const filtersOn = (f: GameFilters) => f.age.length + f.domain.length + f.status.length + f.mode.length;

const AGES: AgeBand[] = ['3-6', '7-10'];
const DOMAINS: Domain[] = ['logic', 'math', 'reading', 'nature'];
const STATUSES: Status[] = ['new', 'progress', 'done'];
const MODES: Mode[] = ['levels', 'endless'];
/** Each choice's sign on a soft disc of its colour (the drawer's rows); an age wears its friend's face (Țup, Martinel). */
const LOOK: Record<AgeBand | Domain | Status | Mode, { icon: ReactNode; disc: string }> = {
  '3-6': { icon: <AgeFace age="3-6" size={40} />, disc: 'bg-muted' },
  '7-10': { icon: <AgeFace age="7-10" size={40} />, disc: 'bg-muted' },
  logic: { icon: <Brain />, disc: 'bg-purple-500/15 text-purple-500' },
  math: { icon: <Calculator />, disc: 'bg-blue-500/15 text-blue-500' },
  reading: { icon: <BookOpen />, disc: 'bg-red-500/15 text-red-500' },
  nature: { icon: <Leaf />, disc: 'bg-green-500/15 text-green-600 dark:text-green-500' },
  new: { icon: <CircleDashed />, disc: 'bg-blue-500/15 text-blue-500' },
  progress: { icon: <CirclePlay />, disc: 'bg-orange-500/15 text-orange-500' },
  done: { icon: <CircleCheck />, disc: 'bg-green-500/15 text-green-600 dark:text-green-500' },
  levels: { icon: <ListOrdered />, disc: 'bg-gold-500/15 text-gold-600 dark:text-gold-500' },
  endless: { icon: <InfinityIcon />, disc: 'bg-purple-500/15 text-purple-500' },
};
/** Each order's sign in the menu. */
const SORT_ICON: Record<GameSort, ReactNode> = { progress: <CirclePlay />, az: <ArrowDownAZ />, newest: <Sparkles /> };
const SORT_LOOK: Record<GameSort, string> = {
  progress: 'bg-orange-500/15 text-orange-500', az: 'bg-blue-500/15 text-blue-500', newest: 'bg-gold-500/15 text-gold-600 dark:text-gold-500',
};

/**
 * The filters and the order live in the address (`?varsta=3-6,7-10&domeniu=logica,matematica&stare=in-curs&mod=fara-sfarsit
 * &favorite=1&ordine=alfabetic`; several choices of a group are joined by commas): a filtered page can be bookmarked and
 * Back keeps it. The default order (by progress) is left out of it. A link from before D-168 names one age
 * (`?varsta=3-6`), which reads the same.
 */
const SLUG = {
  age: { '3-6': '3-6', '7-10': '7-10' } as Record<AgeBand, string>,
  domain: { logic: 'logica', math: 'matematica', reading: 'citit', nature: 'natura' } as Record<Domain, string>,
  status: { new: 'neinceput', progress: 'in-curs', done: 'terminat' } as Record<Status, string>,
  mode: { levels: 'niveluri', endless: 'fara-sfarsit' } as Record<Mode, string>,
  sort: { progress: 'progres', az: 'alfabetic', newest: 'noi' } as Record<GameSort, string>,
};
const FILTER_KEYS = ['varsta', 'domeniu', 'stare', 'mod', 'favorite'] as const;
const fromSlugs = <K extends string>(all: readonly K[], slugs: Record<K, string>, v: string | null): K[] => {
  const asked = new Set((v ?? '').split(','));
  return all.filter((k) => asked.has(slugs[k]));
};
const toSlugs = <K extends string>(picked: K[], slugs: Record<K, string>) => picked.map((k) => slugs[k]).join(',');

/** The filters an address asks for (unknown values are dropped). */
export function readFilters(params: URLSearchParams): GameFilters {
  return {
    age: fromSlugs(AGES, SLUG.age, params.get('varsta')),
    domain: fromSlugs(DOMAINS, SLUG.domain, params.get('domeniu')),
    status: fromSlugs(STATUSES, SLUG.status, params.get('stare')),
    mode: fromSlugs(MODES, SLUG.mode, params.get('mod')),
    favourites: params.get('favorite') === '1',
  };
}

/** The address with these filters, keeping what else it says (the order). */
export function writeFilters(params: URLSearchParams, f: GameFilters): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const k of FILTER_KEYS) next.delete(k);
  if (f.age.length) next.set('varsta', toSlugs(f.age, SLUG.age));
  if (f.domain.length) next.set('domeniu', toSlugs(f.domain, SLUG.domain));
  if (f.status.length) next.set('stare', toSlugs(f.status, SLUG.status));
  if (f.mode.length) next.set('mod', toSlugs(f.mode, SLUG.mode));
  if (f.favourites) next.set('favorite', '1');
  return next;
}

/** The order an address names, or null when it names none (or one it does not know). */
export function readSort(params: URLSearchParams): GameSort | null {
  const v = params.get('ordine');
  return HUB_SORTS.find((k) => SLUG.sort[k] === v) ?? null;
}

/** The address with this order (the default one is left out), keeping the filters. */
export function writeSort(params: URLSearchParams, sort: GameSort): URLSearchParams {
  const next = new URLSearchParams(params);
  if (sort === 'progress') next.delete('ordine');
  else next.set('ordine', SLUG.sort[sort]);
  return next;
}

/**
 * The filters as last chosen, and the address that follows them. The page draws a new address a moment after the tap, and
 * on a slow tablet a second tap came sooner: it wrote the filters of before the first, which was lost. So a choice counts
 * at once, until the address says the same (or Back asks for another).
 */
export function useGameFilters(): [GameFilters, (f: GameFilters) => void] {
  const [params, setParams] = useSearchParams();
  const [chosen, setChosen] = useState<GameFilters | null>(null);
  const inAddress = readFilters(params);
  const there = chosen !== null && sameFilters(chosen, inAddress);
  useEffect(() => { if (there) setChosen(null); }, [there]);
  useEffect(() => {
    const back = () => setChosen(null);
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  const set = (f: GameFilters) => {
    setChosen(f);
    setParams((p) => writeFilters(p, f), { replace: true, preventScrollReset: true });
  };
  return [chosen ?? inAddress, set];
}
const sameFilters = (a: GameFilters, b: GameFilters) => `${writeFilters(new URLSearchParams(), a)}` === `${writeFilters(new URLSearchParams(), b)}`;

/** The list's order: the address's if it names one, else the one last picked on this device (D-168); picking one sets both. */
export function useGameSort(): [GameSort, (s: GameSort) => void] {
  const [params, setParams] = useSearchParams();
  const remembered = useHub((h) => h.sort);
  const set = (s: GameSort) => {
    useHub.getState().setSort(s);
    setParams((p) => writeSort(p, s), { replace: true, preventScrollReset: true });
  };
  return [readSort(params) ?? remembered, set];
}

/**
 * Whether a game passes the filters. Inside a group any ticked choice is enough (logic OR maths); across groups every
 * group that has a choice must hold (that domain AND that progress, and a favourite when the favourites key is on).
 */
export function matches(meta: FilterableGame, f: GameFilters): boolean {
  const any = <K,>(picked: K[], has: (k: K) => boolean) => picked.length === 0 || picked.some(has);
  return any(f.age, (a) => meta.ages.includes(a)) && any(f.domain, (d) => meta.domains.includes(d))
    && any(f.status, (st) => meta.status === st) && any(f.mode, (m) => meta.modes.includes(m)) && (!f.favourites || meta.favourite);
}

/** The face on an age choice: Țup for 3–6, Martinel for 7–10. */
function AgeFace({ age, size }: { age: AgeBand; size: number }) {
  return <Character who={age === '3-6' ? 'tup' : 'martinel'} size={size} motion={false} shadow={false} className="pointer-events-none shrink-0" style={{ width: size, height: size }} />;
}

const groupHeading = 'px-1 text-small font-extrabold uppercase tracking-[0.08em] text-muted-foreground';
const groupCard = 'grid grid-cols-1 overflow-hidden rounded-2xl border-2 border-border py-1';
const rowLook = 'min-h-13 flex-row-reverse items-center justify-between gap-3 px-4 py-1.5';
const disc = 'grid size-9 shrink-0 place-items-center overflow-hidden rounded-full [&_svg]:size-5';

/** One group of the drawer: its name, then a card of rows (its sign, its name, a tick box at the end). Any number may be ticked; none means all. */
function Group<K extends AgeBand | Domain | Status | Mode>({ label, value, options, names, onChange }: {
  label: string; value: K[]; options: K[]; names: Record<K, string>; onChange(v: K[]): void;
}) {
  const id = `filter-${label.replace(/\W+/g, '-').toLowerCase()}`;
  // kept in the options' own order, whatever order they were ticked in (so the address is stable)
  const toggle = (k: K, on: boolean) => onChange(options.filter((o) => (o === k ? on : value.includes(o))));
  return (
    <section className="grid grid-cols-1 gap-2">
      <h3 id={id} className={groupHeading}>{label}</h3>
      <div role="group" aria-labelledby={id} className={groupCard}>
        {options.map((k) => (
          <Checkbox key={k} checked={value.includes(k)} onCheckedChange={(on) => toggle(k, on === true)} rowClassName={cn(rowLook, 'max-[19rem]:px-1.5')}
            // (letters twice as large on a small phone: the name alone, its sign left the box standing on the words)
            label={<span className="flex items-center gap-3"><span aria-hidden className={cn(disc, 'max-[19rem]:hidden', LOOK[k].disc)}>{LOOK[k].icon}</span><span className="min-w-0 [overflow-wrap:anywhere]">{names[k]}</span></span>} />
        ))}
      </div>
    </section>
  );
}

/**
 * The order (D-168): a key that says the order in use („Progres”), opening a small card with the three as a group of
 * radio rows (the drawer's look: a sign, the name, a line about it), 56 px tall as a child's targets are. A tap or Space
 * picks one and closes the card; the arrow keys move the choice and leave it open. (The library's DropdownMenu would
 * fit too, but the app does not generate its classes: design/ui.css lists the library files it scans.)
 */
function SortMenu({ locale, value, onChange }: { locale: Locale; value: GameSort; onChange(s: GameSort): void }) {
  const s = GAMES_STRINGS[locale].sort;
  const [open, setOpen] = useState(false);
  // an arrow key checks the radio it moves to with a click (Radix): that click must not close the card
  const arrowed = useRef(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {/* (on a phone its padding and gaps are a little tighter: „PROGRESS” was cut on a 320 px phone, D-176) */}
        <Button variant="quiet" className="min-w-0 max-sm:flex-1 max-sm:justify-start max-sm:gap-1.5 max-sm:px-3 max-[19rem]:order-last max-[19rem]:basis-full" leading={<ArrowDownUp aria-hidden />}
          trailing={<ChevronDown aria-hidden className="max-sm:ml-auto" />}>
          <span className="sr-only">{s.label}: </span>
          <span className="truncate">{s.short[value]}</span>
        </Button>
      </PopoverTrigger>
      {/* never taller than the room the screen has (a phone held low, 320 × 480): the card scrolls instead */}
      <PopoverContent align="start" arrow={false} collisionPadding={8} aria-labelledby="sort-title"
        className="grid max-h-(--radix-popover-content-available-height) grid-cols-[minmax(0,1fr)] w-[min(21rem,calc(100vw-2rem))] gap-2 overflow-y-auto overscroll-contain p-3">
        <h2 id="sort-title" className={cn(groupHeading, 'pt-1')}>{s.menu}</h2>
        <RadioGroup aria-labelledby="sort-title" value={value} onValueChange={(v) => onChange(v as GameSort)} className="grid-cols-[minmax(0,1fr)] gap-0"
          onKeyDown={(e) => { arrowed.current = e.key.startsWith('Arrow'); }}>
          {HUB_SORTS.map((k) => (
            <RadioGroupItem key={k} value={k} rowClassName={cn(rowLook, 'min-h-14 rounded-xl px-2 hover:bg-muted')}
              onClick={() => { if (!arrowed.current) setOpen(false); arrowed.current = false; }}
              label={<span className="flex items-center gap-3"><span aria-hidden className={cn(disc, SORT_LOOK[k])}>{SORT_ICON[k]}</span>{s.names[k]}</span>}
              description={<span className="block pl-12 max-[19rem]:pl-0">{s.about[k]}</span>} />
          ))}
        </RadioGroup>
      </PopoverContent>
    </Popover>
  );
}

/** The favourites key, first in the row: a toggle with a heart, filled red when on (its word hidden on a phone, still read out). */
const FavouritesKey = forwardRef<HTMLButtonElement, { locale: Locale; on: boolean; onChange(on: boolean): void }>(function FavouritesKey({ locale, on, onChange }, ref) {
  const s = GAMES_STRINGS[locale].filters;
  return (
    <button ref={ref} type="button" aria-pressed={on} aria-label={s.favouritesOnly} data-state={on ? 'on' : 'off'} onClick={() => onChange(!on)}
      className={cn(toggleItemVariants({ size: 'md' }), 'uppercase tracking-[0.06em] font-heading max-sm:w-12 max-sm:px-0',
        // on, the favourites' own purple (the bookmark's) instead of the blue every other chosen key has (D-168)
        'data-[state=on]:border-purple-300 data-[state=on]:[--edge:var(--color-purple-300)] data-[state=on]:[--label:var(--color-purple-700)]',
        'data-[state=on]:[--face:color-mix(in_oklab,var(--color-purple-500)_14%,var(--card))] data-[state=on]:[--face-hover:color-mix(in_oklab,var(--color-purple-500)_20%,var(--card))]',
        'dark:data-[state=on]:border-purple-500/60 dark:data-[state=on]:[--edge:color-mix(in_oklab,var(--color-purple-500)_60%,var(--card))] dark:data-[state=on]:[--label:var(--color-purple-300)]')}>
      {/* a sticker fills less of its box than a line icon does: a size up (over the key's own 20 px), so it reads as large
          as the order's and the filters'; off, it is the label's own colour, as the other keys' icons are, its star cut out */}
      <BookmarkIcon className={cn('!size-[26px]', !on && '[&_path]:fill-current [&_path]:stroke-current [&_path:last-child]:fill-(--card) [&_path:last-child]:stroke-(--card) [&_g>g:first-child]:hidden')} />
      <span className="max-sm:hidden">{s.favourites}</span>
    </button>
  );
});

/**
 * Order and narrow the games (D-168, after D-128 and D-132): one row that fits a phone, and nothing under it — the
 * favourites key, the order, and „Filtre” with a badge of how many filters are on. „Filtre” opens a drawer made to grow:
 * the ages (with the friends' faces), the progress (not started, in progress, finished), the domain and the way it is
 * played, each a card of rows with tick boxes; several of a group may be on at once, none means all. The drawer is where
 * the filters are seen and changed; changes apply at once and its key says how many games the choice leaves. On a
 * laptop the row starts with how many games are shown („4 din 10 jocuri”); a phone has no room for it beside the keys,
 * so there it is only read out.
 */
export function GameToolbar({ locale, filters, onFilters, sort, onSort, shown, total, favouritesRef }: {
  locale: Locale; filters: GameFilters; onFilters(f: GameFilters): void; sort: GameSort; onSort(s: GameSort): void;
  /** How many games the filters leave, of how many. */
  shown: number; total: number;
  /** The favourites key, for the hub to move the focus to when a card the key was showing goes. */
  favouritesRef?: Ref<HTMLButtonElement>;
}) {
  const s = GAMES_STRINGS[locale].filters;
  const [open, setOpen] = useState(false);
  const on = filtersOn(filters);
  return (
    // the keys are one control height and stand on one line (the row aligns their tops: a slab's foot is a margin under it)
    <div className="flex min-w-0 items-start gap-2 max-[19rem]:flex-wrap">
      {/* how many are shown: a polite live region, seen on a laptop only */}
      <p aria-live="polite" className="mr-auto self-center text-body font-extrabold text-muted-foreground max-sm:sr-only">{s.count(shown, total)}</p>
      <FavouritesKey ref={favouritesRef} locale={locale} on={filters.favourites} onChange={(favourites) => onFilters({ ...filters, favourites })} />
      <SortMenu locale={locale} value={sort} onChange={onSort} />
      <Button variant="quiet" aria-haspopup="dialog" className="relative shrink-0 max-sm:w-12 max-sm:px-0" leading={<SlidersHorizontal aria-hidden />} onClick={() => setOpen(true)}>
        {/* the word stays in the name on a phone (read, not shown); the count is part of it („Filtre 2”) */}
        <span className="max-sm:sr-only">{s.title}</span>
        {on > 0 && ' '}
        {on > 0 && (
          <span data-slot="filter-count" className="grid size-6 place-items-center rounded-full bg-info-text text-caption font-black text-white max-sm:absolute max-sm:-top-2 max-sm:-right-2 dark:text-night-950">{on}</span>
        )}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent closeLabel={s.close}>
          <SheetHeader>
            <SheetTitle>{s.title}</SheetTitle>
          </SheetHeader>
          <SheetBody className="grid content-start gap-5">
            <Group label={s.age} value={filters.age} options={AGES} names={s.ages} onChange={(age) => onFilters({ ...filters, age })} />
            <Group label={s.status} value={filters.status} options={STATUSES} names={s.statuses} onChange={(status) => onFilters({ ...filters, status })} />
            <Group label={s.domain} value={filters.domain} options={DOMAINS} names={s.domains} onChange={(domain) => onFilters({ ...filters, domain })} />
            <Group label={s.mode} value={filters.mode} options={MODES} names={s.modes} onChange={(mode) => onFilters({ ...filters, mode })} />
          </SheetBody>
          {/* the way out: how many games the choice leaves, and clearing the drawer's filters beside it */}
          {/* side by side where both fit; one under the other where they do not (D-153): measured by the words themselves,
              not by the screen's width („Arată 22 de jocuri” pushed „Șterge tot” past the drawer's edge at 390 px) */}
          <SheetFooter className="flex flex-wrap gap-2 [&>*]:w-auto [&>*]:flex-auto max-sm:[&>*]:px-3.5 max-[19rem]:[&>:disabled]:hidden">
            {/* as wide as its longest words („Arată 26 de jocuri”) whatever it says: on a narrow phone „Șterge tot” moved from
                its side to under it and back as the count changed, under the finger */}
            <Button className="grow-[3]! flex-col gap-0 after:invisible after:h-0 after:overflow-hidden after:content-[attr(data-widest)]" data-widest={s.show(total)} onClick={() => setOpen(false)}>{s.show(shown)}</Button>
            <Button variant="quiet" disabled={on === 0} onClick={() => onFilters({ ...NO_FILTERS, favourites: filters.favourites })}>{s.clearAll}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
