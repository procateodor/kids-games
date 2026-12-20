import { useSearchParams } from 'react-router';
import { useState, type ReactNode } from 'react';
import { BookOpen, Brain, Calculator, CircleCheck, CircleDashed, CirclePlay, Infinity as InfinityIcon, Leaf, ListOrdered, SlidersHorizontal } from 'lucide-react';
import {
  Button, Character, Checkbox, Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, ToggleGroup, ToggleGroupItem, cn,
} from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type { AgeBand, Domain, GameFacets, PlayStyle } from '@/games/registry';
import { GAMES_STRINGS } from './strings';

// what a game says of itself (its ages, domains and ways to play) is the registry's (D-143)
export type { AgeBand, Domain } from '@/games/registry';
/** How far the child is in a game: not started, started, every level done. */
export type Status = 'new' | 'progress' | 'done';
/** How a game is played: a path of levels, an endless run. */
export type Mode = PlayStyle;
/**
 * The filters on: one age or none, and any number of domains, of progress states and of ways to play (D-132). An empty
 * list means that group does not narrow anything.
 */
export interface GameFilters { age: AgeBand | null; domain: Domain[]; status: Status[]; mode: Mode[] }
/** What the hub knows of a game, to filter it (the bar's search finds games by name): the registry's facets and the child's progress. */
export interface FilterableGame extends GameFacets { status: Status }

/** No filters at all. */
export const NO_FILTERS: GameFilters = { age: null, domain: [], status: [], mode: [] };
/** How many filters are on (the key's badge): the age, and every choice ticked in the drawer. */
export const filtersOn = (f: GameFilters) => (f.age ? 1 : 0) + f.domain.length + f.status.length + f.mode.length;

const AGES: AgeBand[] = ['3-6', '7-10'];
const DOMAINS: Domain[] = ['logic', 'math', 'reading', 'nature'];
const STATUSES: Status[] = ['new', 'progress', 'done'];
const MODES: Mode[] = ['levels', 'endless'];
/** Each choice's sign on a soft disc of its colour (the drawer's tiles). */
const LOOK: Record<Domain | Status | Mode, { icon: ReactNode; disc: string }> = {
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

/**
 * The filters live in the address (`?varsta=3-6&domeniu=logica,matematica&stare=in-curs&mod=fara-sfarsit`; several
 * choices of a group are joined by commas): a filtered page can be bookmarked and Back keeps it.
 */
const SLUG = {
  domain: { logic: 'logica', math: 'matematica', reading: 'citit', nature: 'natura' } as Record<Domain, string>,
  status: { new: 'neinceput', progress: 'in-curs', done: 'terminat' } as Record<Status, string>,
  mode: { levels: 'niveluri', endless: 'fara-sfarsit' } as Record<Mode, string>,
};
const fromSlugs = <K extends string>(all: K[], slugs: Record<K, string>, v: string | null): K[] => {
  const asked = new Set((v ?? '').split(','));
  return all.filter((k) => asked.has(slugs[k]));
};
const toSlugs = <K extends string>(picked: K[], slugs: Record<K, string>) => picked.map((k) => slugs[k]).join(',');

export function useGameFilters(): [GameFilters, (f: GameFilters) => void] {
  const [params, setParams] = useSearchParams();
  const age = params.get('varsta');
  const filters: GameFilters = {
    age: AGES.includes(age as AgeBand) ? (age as AgeBand) : null,
    domain: fromSlugs(DOMAINS, SLUG.domain, params.get('domeniu')),
    status: fromSlugs(STATUSES, SLUG.status, params.get('stare')),
    mode: fromSlugs(MODES, SLUG.mode, params.get('mod')),
  };
  const set = (f: GameFilters) => {
    const next = new URLSearchParams();
    if (f.age) next.set('varsta', f.age);
    if (f.domain.length) next.set('domeniu', toSlugs(f.domain, SLUG.domain));
    if (f.status.length) next.set('stare', toSlugs(f.status, SLUG.status));
    if (f.mode.length) next.set('mod', toSlugs(f.mode, SLUG.mode));
    setParams(next, { replace: true, preventScrollReset: true });
  };
  return [filters, set];
}

/**
 * Whether a game passes the filters. Inside a group any ticked choice is enough (logic OR maths); across groups every
 * group that has a choice must hold (that domain AND that progress).
 */
export function matches(meta: FilterableGame, f: GameFilters): boolean {
  const any = <K,>(picked: K[], has: (k: K) => boolean) => picked.length === 0 || picked.some(has);
  return (!f.age || meta.ages.includes(f.age)) && any(f.domain, (d) => meta.domains.includes(d))
    && any(f.status, (st) => meta.status === st) && any(f.mode, (m) => meta.modes.includes(m));
}

/** The face on an age choice: Țup for 3–6, Martinel for 7–10. */
function AgeFace({ age, size }: { age: AgeBand; size: number }) {
  return <Character who={age === '3-6' ? 'tup' : 'martinel'} size={size} motion={false} shadow={false} className="pointer-events-none shrink-0" style={{ width: size, height: size }} />;
}

/** One group of the drawer: its name, then a card of rows (its sign, its name, a tick box at the end). Any number may be ticked; none means all. */
function Group<K extends Domain | Status | Mode>({ label, value, options, names, onChange }: {
  label: string; value: K[]; options: K[]; names: Record<K, string>; onChange(v: K[]): void;
}) {
  const id = `filter-${label.replace(/\W+/g, '-').toLowerCase()}`;
  // kept in the options' own order, whatever order they were ticked in (so the address is stable)
  const toggle = (k: K, on: boolean) => onChange(options.filter((o) => (o === k ? on : value.includes(o))));
  return (
    <section className="grid gap-2">
      <h3 id={id} className="px-1 text-small font-extrabold uppercase tracking-[0.08em] text-muted-foreground">{label}</h3>
      <div role="group" aria-labelledby={id} className="grid overflow-hidden rounded-2xl border-2 border-border py-1">
        {options.map((k) => (
          <Checkbox key={k} checked={value.includes(k)} onCheckedChange={(on) => toggle(k, on === true)}
            rowClassName="min-h-13 flex-row-reverse items-center justify-between gap-3 px-4 py-1.5"
            label={<span className="flex items-center gap-3"><span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full [&_svg]:size-5', LOOK[k].disc)}>{LOOK[k].icon}</span>{names[k]}</span>} />
        ))}
      </div>
    </section>
  );
}

/**
 * Narrow the games (D-128): the age in one row of chips (all, 3–6 with Țup, 7–10 with Martinel; on a phone the three
 * share the row with short words and no faces, so none is cut off), and „Filtre” with a badge of how many are on, opening a drawer made to grow: the domain, the
 * progress (not started, in progress, finished: each game's own) and the way it is played (levels, endless), each a
 * card of rows with a tick box: several of a group may be on at once (logic and maths), none means all (D-132). Its
 * footer clears them all and says how many games the choice leaves. Changes apply at once.
 */
export function GameFilterBar({ locale, value, onChange, results }: {
  locale: Locale; value: GameFilters; onChange(f: GameFilters): void;
  /** How many games the current filters leave (the drawer's key says it). */
  results: number;
}) {
  const s = GAMES_STRINGS[locale].filters;
  const [open, setOpen] = useState(false);
  const on = filtersOn(value);
  const setAge = (v: string) => v && onChange({ ...value, age: v === 'all' ? null : (v as AgeBand) });
  return (
    // the chips and the key are the same control height and stand on one line (the row aligns their tops: a slab's foot is a margin under it)
    <div className="flex min-w-0 items-start gap-2">
      <ToggleGroup type="single" size="md" aria-label={s.age} value={value.age ?? 'all'} className="min-w-0 flex-1 flex-nowrap" onValueChange={setAge}>
        {/* on a phone the three share the row with short words and no faces, so none is cut off; the full words are still read out */}
        <ToggleGroupItem value="all" aria-label={s.allAges} className="max-sm:min-w-0 max-sm:flex-1 max-sm:px-2">
          <span className="sm:hidden">{s.allShort}</span><span className="max-sm:hidden">{s.allAges}</span>
        </ToggleGroupItem>
        {AGES.map((a) => (
          <ToggleGroupItem key={a} value={a} aria-label={s.ages[a]} className="max-sm:min-w-0 max-sm:flex-1 max-sm:px-2"
            icon={<span className="-my-2 -ml-1.5 -mr-1 grid place-items-center max-sm:hidden"><AgeFace age={a} size={36} /></span>}>
            <span className="sm:hidden">{s.agesShort[a]}</span><span className="max-sm:hidden">{s.ages[a]}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Button variant="quiet" aria-haspopup="dialog" className="relative shrink-0 max-sm:w-12 max-sm:px-0" leading={<SlidersHorizontal aria-hidden />} onClick={() => setOpen(true)}>
        {/* the word stays in the name on a phone (read, not shown); the count is part of it („Filtre 2”) */}
        <span className="max-sm:sr-only">{s.title}</span>
        {on > 0 && ' '}
        {on > 0 && (
          <span className="grid size-6 place-items-center rounded-full bg-info-text text-caption font-black text-white max-sm:absolute max-sm:-top-2 max-sm:-right-2 dark:text-night-950">{on}</span>
        )}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent closeLabel={s.close}>
          <SheetHeader>
            <SheetTitle>{s.title}</SheetTitle>
          </SheetHeader>
          <SheetBody className="grid content-start gap-5">
            <Group label={s.domain} value={value.domain} options={DOMAINS} names={s.domains} onChange={(domain) => onChange({ ...value, domain })} />
            <Group label={s.status} value={value.status} options={STATUSES} names={s.statuses} onChange={(status) => onChange({ ...value, status })} />
            <Group label={s.mode} value={value.mode} options={MODES} names={s.modes} onChange={(mode) => onChange({ ...value, mode })} />
          </SheetBody>
          {/* the way out: how many games the choice leaves, and clearing it all beside it */}
          {/* side by side where both fit; one under the other on the narrowest phones (D-153) */}
          <SheetFooter className="grid gap-2 min-[360px]:grid-cols-[1fr_auto]">
            <Button block onClick={() => setOpen(false)}>{s.show(results)}</Button>
            <Button variant="quiet" disabled={on === 0} onClick={() => onChange(NO_FILTERS)}>{s.clearAll}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
