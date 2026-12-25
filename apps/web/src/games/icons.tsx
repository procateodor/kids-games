/**
 * The games' icons, by game id (D-201). Apart from the registry so that the first paint does not carry them: the
 * router and the landing's first screen read the registry for names, addresses and counts, and only the lists that
 * draw an icon (the hub, the landing's grid, the search, a game's page) import this file, each from a chunk of its
 * own. One line per game, added with its registry entry (docs/adding-a-game.md).
 */
import type { ComponentType } from 'react';
import { SnakeIcon } from './snake/Icon';
import { HighwayIcon } from './highway/Icon';
import { RocketIcon } from './rocket/Icon';
import { HillsIcon } from './hills/Icon';
import { JetIcon } from './jet/Icon';
import { CloudIcon } from './cloud/Icon';
import { PairsIcon } from './pairs/Icon';
import { RunnerIcon } from './runner/Icon';
import { BlocksIcon } from './blocks/Icon';
import { SortIcon } from './sort/Icon';
import { BricksIcon } from './bricks/Icon';
import { MolesIcon } from './moles/Icon';
import { CatchIcon } from './catch/Icon';
import { MatchIcon } from './match/Icon';
import { StackIcon } from './stack/Icon';
import { BubblesIcon } from './bubbles/Icon';
import { CareIcon } from './care/Icon';
import { TidyIcon } from './tidy/Icon';
import { QuizIcon } from './quiz/Icon';
import { GuardiansIcon } from './guardians/Icon';
import { ArenaIcon } from './arena/Icon';
import { SplashIcon } from './splash/Icon';
import { HeroesIcon } from './heroes/Icon';
import { HowManyIcon } from './howmany/Icon';
import { PiecesIcon } from './pieces/Icon';
import { SnapIcon } from './snap/Icon';
import { WordsIcon } from './words/Icon';

export const GAME_ICONS: Readonly<Record<string, ComponentType<{ className?: string }>>> = {
  sarpele: SnakeIcon,
  autostrada: HighwayIcon,
  racheta: RocketIcon,
  dealuri: HillsIcon,
  bolidul: JetIcon,
  norisor: CloudIcon,
  perechile: PairsIcon,
  goana: RunnerIcon,
  peticele: BlocksIcon,
  cosurile: SortIcon,
  zidul: BricksIcon,
  cartitele: MolesIcon,
  culesul: CatchIcon,
  livada: MatchIcon,
  turnul: StackIcon,
  bulele: BubblesIcon,
  baia: CareIcon,
  camara: TidyIcon,
  istetii: QuizIcon,
  paznicii: GuardiansIcon,
  turnirul: ArenaIcon,
  stropii: SplashIcon,
  eroii: HeroesIcon,
  'catesunt': HowManyIcon,
  bucatele: PiecesIcon,
  trosc: SnapIcon,
  cuvintel: WordsIcon,
};

/** A game's 64 × 64 icon on its white tile (D-140). Nothing is drawn for an id that has none. */
export function GameIcon({ id, className }: { id: string; className?: string }) {
  const Icon = GAME_ICONS[id];
  return Icon ? <Icon className={className} /> : null;
}
