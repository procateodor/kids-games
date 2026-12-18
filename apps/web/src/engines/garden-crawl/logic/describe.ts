import type { Locale } from '@/engine-kit/types';
import type { CrawlConfig } from '../schema';
import { bugCell, currentLeaf, leafLabel } from './reducer';
import type { Cell, CrawlState } from './types';

/** The label of the leaf a bud waits for (its `after`-th leaf). */
const budLeaf = (config: CrawlConfig, after: number) => (config.endless ? leafLabel(config, after - 1) : config.targets[after - 1]!.label);

/** The board in words, for screen readers (doc 22 §7.3), after every step that settles. */
export function describe(state: CrawlState, config: CrawlConfig, locale: Locale): string {
  const head = state.body[0]!;
  const next = currentLeaf(state, config)?.label;
  const left = config.endless ? null : config.targets.length - state.next;
  const done = config.endless && state.next >= config.endless.goal && state.status !== 'won';
  const bugs = (config.bugs ?? []).map((b, i) => bugCell(b, state.bugs[i]!));
  const buds = (config.buds ?? []).filter((b) => state.next < b.after);
  const burrows = config.burrows ?? [];
  if (locale === 'en') {
    const at = (c: Cell) => `column ${c.col + 1}, row ${c.row + 1}`;
    return [
      state.status === 'won' ? 'Ilinca ate every leaf.' : `Ilinca is in ${at(head)}, going ${state.dir}.`,
      next ? `Next leaf: ${next}.${left === null ? '' : ` ${left} left.`}` : '',
      done ? 'You can stop with „Done” and take the sticker, or keep counting.' : '',
      ...bugs.map((c) => `A ladybug is in ${at(c)}.`),
      ...buds.map((b) => `A closed flower in ${at(b)} opens after leaf ${budLeaf(config, b.after)}.`),
      ...burrows.map((b) => `A burrow joins ${at(b.a)} and ${at(b.b)}.`),
      `Hearts: ${state.hearts}.`,
      state.status === 'ready' || state.status === 'stopped' ? 'Press an arrow to crawl.' : '',
    ].filter(Boolean).join(' ');
  }
  const at = (c: Cell) => `coloana ${c.col + 1}, rândul ${c.row + 1}`;
  const dirRo = { up: 'în sus', down: 'în jos', left: 'spre stânga', right: 'spre dreapta' }[state.dir];
  return [
    state.status === 'won' ? 'Ilinca a mâncat toate frunzele.' : `Ilinca e pe ${at(head)}, merge ${dirRo}.`,
    next ? `Următoarea frunză: ${next}.${left === null ? '' : ` Mai sunt ${left}.`}` : '',
    done ? 'Poți să te oprești cu „Gata” și să iei abțibildul sau să numeri mai departe.' : '',
    ...bugs.map((c) => `O buburuză e pe ${at(c)}.`),
    ...buds.map((b) => `O floare închisă, pe ${at(b)}, se deschide după frunza ${budLeaf(config, b.after)}.`),
    ...burrows.map((b) => `O vizuină leagă ${at(b.a)} de ${at(b.b)}.`),
    `Inimi: ${state.hearts}.`,
    state.status === 'ready' || state.status === 'stopped' ? 'Apasă o săgeată ca să pornească.' : '',
  ].filter(Boolean).join(' ');
}
