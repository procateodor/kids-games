import { useContext, useId, type ReactNode } from 'react';
import type { CharacterId } from '@poiana/ui';
import { BoostShop, ShopGame, useShopStart, type BoostOffer } from './BoostShop';
import { GoalTile, IntroButtons, IntroFrame, IntroHeader, IntroTip, KeysHint, StarRows, wordsIn, type IntroLine, type KeyCaps } from './Overlays';
import type { ShellStrings } from './strings';

/* The start card of the games that bring their own words to it (the others have `StandardIntro` in panels.tsx and do not load this one). */

export interface GameIntroProps {
  t: ShellStrings;
  /** The small line over the name: the unit and the level, or the mode. */
  eyebrow: ReactNode;
  /** A challenge's badge beside it. */
  badge?: string;
  title: string;
  /** What to do, a line each with its sign. */
  goals: IntroLine[];
  /** What is new in this level. */
  tip?: string;
  /** What each star asks (adventure). */
  stars?: string[];
  coarse: boolean;
  /** How to steer: by touch, by keys, and the keys' caps in groups. */
  controls: { touch: string; keys: string; caps: readonly KeyCaps[] };
  /** The friend who greets: Țup, unless the game is another friend's. */
  who?: CharacterId;
  /** Endless: the boosts the run offers, shown as the shop over the keys (D-174) when the play screen opens one. */
  boosts?: readonly BoostOffer[];
  /** What else the game shows here, after what to do (as `StandardIntro`'s): its picture of what you do and what comes. */
  extra?: ReactNode;
  onStart(): void;
  onExit(): void;
}

/**
 * Before the start (redrawn in D-132): Țup beside the level's name, then the goal as one clear line with its own sign,
 * the three stars one line each (a star, then what it asks), a hint if the level has one, in endless the shop of
 * boosts (D-174), how to steer in one quiet line, and START.
 */
export function GameIntro({ t, eyebrow, badge, title, goals, tip, stars, coarse, controls, who, boosts, extra, onStart, onExit }: GameIntroProps) {
  const id = useId();
  const start = useShopStart(boosts, onStart);
  const shop = useContext(ShopGame) !== null && !!boosts?.length;
  return (
    <IntroFrame labelledBy={id} describedBy={`${id}goal`} read={{ title, goals: wordsIn(goals).slice(0, eyebrow === t.modes.endless ? 1 : undefined), tip }} shop={shop} foot={<IntroButtons t={t} onStart={start} onExit={onExit} />}>
      {/* what the level is, then what it asks and how it is steered: one under the other, side by side on a short, wide screen */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 max-sm:gap-3 low:gap-2 short:gap-2">
        <IntroHeader id={id} eyebrow={eyebrow} badge={badge} title={title} who={who} />
        <GoalTile id={`${id}goal`} lines={goals} />
        {tip && <IntroTip>{tip}</IntroTip>}
        {shop && extra}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 max-sm:gap-3 low:gap-2 short:gap-2">
        {!shop && extra}
        {stars && <StarRows title={t.starsTitle} lines={stars} />}
        {shop && <BoostShop t={t} offers={boosts!} />}
        <KeysHint coarse={coarse} {...controls} />
      </div>
    </IntroFrame>
  );
}
