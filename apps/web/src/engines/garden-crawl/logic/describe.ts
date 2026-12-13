import type { Locale } from '@/engine-kit/types';
import type { CrawlConfig } from '../schema';
import { currentLeaf } from './reducer';
import type { CrawlState } from './types';

/** The board in words, for screen readers (doc 22 §7.3), after every step that settles. */
export function describe(state: CrawlState, config: CrawlConfig, locale: Locale): string {
  const head = state.body[0]!;
  const next = currentLeaf(state, config)?.label;
  const left = config.endless ? null : config.targets.length - state.next;
  const done = config.endless && state.next >= config.endless.goal && state.status !== 'won';
  if (locale === 'en') {
    return [
      state.status === 'won' ? 'Ilinca ate every leaf.' : `Ilinca is in column ${head.col + 1}, row ${head.row + 1}, going ${state.dir}.`,
      next ? `Next leaf: ${next}.${left === null ? '' : ` ${left} left.`}` : '',
      done ? 'You can stop with „Done” and take the sticker, or keep counting.' : '',
      `Hearts: ${state.hearts}.`,
      state.status === 'ready' || state.status === 'stopped' ? 'Press an arrow to crawl.' : '',
    ].filter(Boolean).join(' ');
  }
  const dirRo = { up: 'în sus', down: 'în jos', left: 'spre stânga', right: 'spre dreapta' }[state.dir];
  return [
    state.status === 'won' ? 'Ilinca a mâncat toate frunzele.' : `Ilinca e pe coloana ${head.col + 1}, rândul ${head.row + 1}, merge ${dirRo}.`,
    next ? `Următoarea frunză: ${next}.${left === null ? '' : ` Mai sunt ${left}.`}` : '',
    done ? 'Poți să te oprești cu „Gata” și să iei abțibildul sau să numeri mai departe.' : '',
    `Inimi: ${state.hearts}.`,
    state.status === 'ready' || state.status === 'stopped' ? 'Apasă o săgeată ca să pornească.' : '',
  ].filter(Boolean).join(' ');
}
