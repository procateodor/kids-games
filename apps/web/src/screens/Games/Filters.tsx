import { useSearchParams } from 'react-router';
import { useState, type ReactNode } from 'react';
import { BookOpen, Brain, Calculator, CircleCheck, CircleDashed, CirclePlay, Infinity as InfinityIcon, LayoutGrid, Leaf, ListOrdered, SlidersHorizontal } from 'lucide-react';
import {
  Button, Character, RadioGroup, RadioGroupItem, Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, ToggleGroup, ToggleGroupItem, cn,
} from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { GAMES_STRINGS } from './strings';

export type AgeBand = '3-6' | '7-10';
export type Domain = 'logic' | 'math' | 'reading' | 'nature';
/** How far the child is in a game: not started, started, every level done. */
export type Status = 'new' | 'progress' | 'done';
/** How a game is played: a path of levels, an endless run. */
export type Mode = 'levels' | 'endless';
export interface GameFilters { age: AgeBand | null; domain: Domain | null; status: Status | null; mode: Mode | null }
/** What the hub knows of a game, to filter it (the bar's search finds games by name). */
export interface GameMeta { ages: AgeBand[]; domains: Domain[]; modes: Mode[]; status: Status }

/** No filters at all. */
export const NO_FILTERS: GameFilters = { age: null, domain: null, status: null, mode: null };
/** How many filters are on (the key's badge). */
export const filtersOn = (f: GameFilters) => [f.age, f.domain, f.status, f.mode].filter(Boolean).length;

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

/** The filters live in the address (`?varsta=3-6&domeniu=logica&stare=in-curs&mod=fara-sfarsit`): a filtered page can be bookmarked and Back keeps it. */
const SLUG = {
  domain: { logic: 'logica', math: 'matematica', reading: 'citit', nature: 'natura' } as Record<Domain, string>,
  status: { new: 'neinceput', progress: 'in-curs', done: 'terminat' } as Record<Status, string>,
  mode: { levels: 'niveluri', endless: 'fara-sfarsit' } as Record<Mode, string>,
};
const fromSlug = <K extends string>(all: K[], slugs: Record<K, string>, v: string | null) => all.find((k) => slugs[k] === v) ?? null;

export function useGameFilters(): [GameFilters, (f: GameFilters) => void] {
  const [params, setParams] = useSearchParams();
  const age = params.get('varsta');
  const filters: GameFilters = {
    age: AGES.includes(age as AgeBand) ? (age as AgeBand) : null,
    domain: fromSlug(DOMAINS, SLUG.domain, params.get('domeniu')),
    status: fromSlug(STATUSES, SLUG.status, params.get('stare')),
    mode: fromSlug(MODES, SLUG.mode, params.get('mod')),
  };
  const set = (f: GameFilters) => {
    const next = new URLSearchParams();
    if (f.age) next.set('varsta', f.age);
    if (f.domain) next.set('domeniu', SLUG.domain[f.domain]);
    if (f.status) next.set('stare', SLUG.status[f.status]);
    if (f.mode) next.set('mod', SLUG.mode[f.mode]);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  return [filters, set];
}

/** Whether a game passes the filters: every one that is on must hold (AND across them). */
export function matches(meta: GameMeta, f: GameFilters): boolean {
  return (!f.age || meta.ages.includes(f.age)) && (!f.domain || meta.domains.includes(f.domain))
    && (!f.status || meta.status === f.status) && (!f.mode || meta.modes.includes(f.mode));
}

/** The face on an age choice: Țup for 3–6, Martinel for 7–10. */
function AgeFace({ age, size }: { age: AgeBand; size: number }) {
  return <Character who={age === '3-6' ? 'tup' : 'martinel'} size={size} motion={false} shadow={false} className="pointer-events-none shrink-0" style={{ width: size, height: size }} />;
}

/** One group of the drawer: its name, then a card of rows (its sign, its name, a radio at the end), „any” first. */
function Group<K extends Domain | Status | Mode>({ label, any, value, options, names, onChange }: {
  label: string; any: string; value: K | null; options: K[]; names: Record<K, string>; onChange(v: K | null): void;
}) {
  const id = `filter-${label.replace(/\W+/g, '-').toLowerCase()}`;
  const row = (key: string, name: string, icon: ReactNode, disc: string) => (
    <RadioGroupItem key={key} value={key} rowClassName="min-h-14 flex-row-reverse items-center justify-between gap-3 px-4 py-2"
      label={<span className="flex items-center gap-3"><span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full [&_svg]:size-5', disc)}>{icon}</span>{name}</span>} />
  );
  return (
    <section className="grid gap-2">
      <h3 id={id} className="px-1 text-small font-extrabold uppercase tracking-[0.08em] text-muted-foreground">{label}</h3>
      <RadioGroup aria-labelledby={id} value={value ?? 'any'} onValueChange={(v) => onChange(v === 'any' ? null : (v as K))}
        className="gap-0 divide-y-2 divide-border overflow-hidden rounded-2xl border-2 border-border">
        {row('any', any, <LayoutGrid />, 'bg-muted text-muted-foreground')}
        {options.map((k) => row(k, names[k], LOOK[k].icon, LOOK[k].disc))}
      </RadioGroup>
    </section>
  );
}

/**
 * Narrow the games (D-128): the age in one row of chips (all, 3–6 with Țup, 7–10 with Martinel; it scrolls sideways on
 * a narrow screen), and „Filtre” with a badge of how many are on, opening a drawer made to grow: the domain, the
 * progress (not started, in progress, finished: each game's own) and the way it is played (levels, endless), each a
 * card of rows with a radio (any first). Its footer clears them all and says how many games the choice leaves. Changes
 * apply at once.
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
    <div className="flex min-w-0 items-center gap-2">
      <div className="-mx-1 min-w-0 flex-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ToggleGroup type="single" size="md" aria-label={s.age} value={value.age ?? 'all'} className="flex-nowrap" onValueChange={setAge}>
          <ToggleGroupItem value="all">{s.allAges}</ToggleGroupItem>
          {AGES.map((a) => (
            <ToggleGroupItem key={a} value={a} icon={<span className="-my-2 -ml-1"><AgeFace age={a} size={36} /></span>}>{s.ages[a]}</ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <Button variant="quiet" aria-haspopup="dialog" className="relative mb-1 shrink-0 max-sm:px-3" leading={<SlidersHorizontal aria-hidden />} onClick={() => setOpen(true)}>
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
            <Group label={s.domain} any={s.anyDomain} value={value.domain} options={DOMAINS} names={s.domains} onChange={(domain) => onChange({ ...value, domain })} />
            <Group label={s.status} any={s.anyStatus} value={value.status} options={STATUSES} names={s.statuses} onChange={(status) => onChange({ ...value, status })} />
            <Group label={s.mode} any={s.anyMode} value={value.mode} options={MODES} names={s.modes} onChange={(mode) => onChange({ ...value, mode })} />
          </SheetBody>
          {/* the way out: how many games the choice leaves, and clearing it all beside it */}
          <SheetFooter className="grid grid-cols-[auto_1fr] gap-2">
            <Button variant="quiet" disabled={on === 0} onClick={() => onChange(NO_FILTERS)}>{s.clearAll}</Button>
            <Button block onClick={() => setOpen(false)}>{s.show(results)}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
