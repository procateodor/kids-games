import { useSearchParams } from 'react-router';
import { useState } from 'react';
import { Brain, Calculator, Leaf, BookOpen, SlidersHorizontal } from 'lucide-react';
import { Button, Character, Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, ToggleGroup, ToggleGroupItem } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { GAMES_STRINGS } from './strings';

export type AgeBand = '3-6' | '7-10';
export type Domain = 'logic' | 'math' | 'reading' | 'nature';
export interface GameFilters { age: AgeBand | null; domain: Domain | null }
/** What the hub knows of a game, to filter it. */
export interface GameMeta { ages: AgeBand[]; domains: Domain[] }

const AGES: AgeBand[] = ['3-6', '7-10'];
const DOMAINS: Domain[] = ['logic', 'math', 'reading', 'nature'];
const DOMAIN_ICON: Record<Domain, React.ReactNode> = {
  logic: <Brain aria-hidden className="text-purple-500" />,
  math: <Calculator aria-hidden className="text-blue-500" />,
  reading: <BookOpen aria-hidden className="text-red-500" />,
  nature: <Leaf aria-hidden className="text-green-600" />,
};

/** The filters live in the address (`?varsta=3-6&domeniu=logica`), so a filtered page can be bookmarked and Back keeps it. */
const DOMAIN_SLUG: Record<Domain, string> = { logic: 'logica', math: 'matematica', reading: 'citit', nature: 'natura' };

export function useGameFilters(): [GameFilters, (f: GameFilters) => void] {
  const [params, setParams] = useSearchParams();
  const age = params.get('varsta');
  const slug = params.get('domeniu');
  const filters: GameFilters = {
    age: AGES.includes(age as AgeBand) ? (age as AgeBand) : null,
    domain: DOMAINS.find((d) => DOMAIN_SLUG[d] === slug) ?? null,
  };
  const set = (f: GameFilters) => {
    const next = new URLSearchParams();
    if (f.age) next.set('varsta', f.age);
    if (f.domain) next.set('domeniu', DOMAIN_SLUG[f.domain]);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  return [filters, set];
}

/** Whether a game passes the filters: its ages and its domains must meet the chosen ones (AND across the two). */
export function matches(meta: GameMeta, f: GameFilters): boolean {
  return (!f.age || meta.ages.includes(f.age)) && (!f.domain || meta.domains.includes(f.domain));
}

/**
 * Narrow the games (D-128, after the old library's strip): the age in view, as a choice of three (all, 3–6 with Țup,
 * 7–10 with Martinel), and „Mai multe filtre” (with how many are on) opening a drawer with the domains. Each is one
 * choice or none; changes apply at once, and the drawer's own key shows the games.
 */
export function GameFilterBar({ locale, value, onChange }: { locale: Locale; value: GameFilters; onChange(f: GameFilters): void }) {
  const s = GAMES_STRINGS[locale].filters;
  const [open, setOpen] = useState(false);
  const more = value.domain ? 1 : 0;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ToggleGroup type="single" size="md" aria-label={s.age} value={value.age ?? 'all'}
        onValueChange={(v) => v && onChange({ ...value, age: v === 'all' ? null : (v as AgeBand) })}>
        <ToggleGroupItem value="all">{s.allAges}</ToggleGroupItem>
        <ToggleGroupItem value="3-6" icon={<Character who="tup" size={36} motion={false} shadow={false} className="-my-2 -ml-1 size-9!" />}>{s.ages['3-6']}</ToggleGroupItem>
        <ToggleGroupItem value="7-10" icon={<Character who="martinel" size={36} motion={false} shadow={false} className="-my-2 -ml-1 size-9!" />}>{s.ages['7-10']}</ToggleGroupItem>
      </ToggleGroup>
      <Button variant="quiet" aria-haspopup="dialog" leading={<SlidersHorizontal aria-hidden />} onClick={() => setOpen(true)}>
        {s.more}
        {/* the count is part of the name („Mai multe filtre 1”), as it reads */}
        {more > 0 && ' '}
        {more > 0 && <span className="grid size-6 place-items-center rounded-full bg-info-text text-caption font-black text-white dark:text-night-950">{more}</span>}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent closeLabel={s.close}>
          <SheetHeader><SheetTitle>{s.title}</SheetTitle></SheetHeader>
          <SheetBody className="grid content-start gap-3">
            <h3 className="text-h3 font-black text-heading">{s.domain}</h3>
            <ToggleGroup type="single" size="md" aria-label={s.domain} value={value.domain ?? ''} className="grid grid-cols-2"
              onValueChange={(v) => onChange({ ...value, domain: (v || null) as Domain | null })}>
              {DOMAINS.map((d) => (
                <ToggleGroupItem key={d} value={d} icon={DOMAIN_ICON[d]} className="justify-start">{s.domains[d]}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          </SheetBody>
          <SheetFooter className="grid gap-2">
            <Button block onClick={() => setOpen(false)}>{s.show}</Button>
            {more > 0 && <Button block variant="ghost" onClick={() => onChange({ ...value, domain: null })}>{s.clear}</Button>}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
