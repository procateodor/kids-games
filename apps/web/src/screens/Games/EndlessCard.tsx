import { useId, useState } from 'react';
import { Infinity as InfinityIcon, Play } from 'lucide-react';
import { Button, SegmentedControl, SegmentedControlItem, TrophyIcon, cn, formatCount } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type { Difficulty } from '@/games/kit/types';
import type { GameMeta, GameModule } from '@/games/registry';
import { FaceSign } from '@/games/Face';
import { DEFAULT_PRACTICE_MIN_SCORE, MAX_HEARTS, selectEndlessBest, useGamification } from '@/platform/gamification';
import { ownPace } from './progress';
import { GAMES_STRINGS } from './strings';
import { whole } from './whole';

/**
 * A game's endless mode, as a card of the right-hand panel (on a phone, over the path): a light green band with its name,
 * the record and the game's picture beside them, then what it is, the difficulty (and what it changes) and PLAY across it.
 */
export function EndlessCard({ game, endless, locale, onPlay, pace, className }: {
  game: GameMeta; endless: NonNullable<GameModule['endless']>; locale: Locale; onPlay(d: Difficulty): void;
  /** The pace it opens with: the one just played, on the way back from a run; else the child's own (`ownPace`). */
  pace?: Difficulty; className?: string;
}) {
  const s = GAMES_STRINGS[locale];
  const titleId = useId();
  const [difficulty, setDifficulty] = useState<Difficulty>(useGamification((d) => pace ?? ownPace(d, game.id)));
  const best = useGamification((d) => selectEndlessBest(d, game.id, difficulty));
  // under the key: a heart to win while some are missing, else the child's own record to pass
  const missing = useGamification((d) => d.hearts.count < MAX_HEARTS);
  const line = missing ? s.endless.practice(DEFAULT_PRACTICE_MIN_SCORE) : best > 0 ? s.endless.beat(best) : null;
  const about = endless.difficulties.find((d) => d.id === difficulty)?.about[locale];
  return (
    <section aria-labelledby={titleId} data-endless-card="" className={cn('slab-border overflow-hidden rounded-2xl bg-card', className)}>
      <div className="flex items-center justify-between gap-3 bg-success-soft py-3 pl-5 pr-3">
        <div className="grid min-w-0 gap-1.5">
          <h2 id={titleId} className="flex items-center gap-2 text-h3 font-black text-success-text [&_svg]:size-6 [&_svg]:stroke-[3]">
            <InfinityIcon aria-hidden /> {s.endless.title}
          </h2>
          <span className="inline-flex items-center gap-1.5 justify-self-start rounded-full bg-card px-2.5 py-0.5 text-small font-extrabold tabular-nums text-heading [&_svg]:size-4">
            {/* short from a thousand up („Record: 146 K”, D-176); the whole number for screen readers */}
            <TrophyIcon /> <span aria-hidden>{s.game.best}: {formatCount(best, locale)}</span><span className="sr-only">{s.endless.best(best)}</span>
          </span>
        </div>
        <FaceSign game={game} className="size-16 rounded-xl max-[19rem]:size-10 max-[19rem]:rounded-lg" />
      </div>
      <div className="grid gap-3 p-5">
        <p className="text-small font-bold text-muted-foreground">{whole(endless.about[locale])}</p>
        {/* a child picks the difficulty: the control is a child's target, 56 px tall (D-176; the small one was 40) */}
        <SegmentedControl size="lg" block className="max-[19rem]:flex-col" value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)} aria-label={s.endless.title}>
          {endless.difficulties.map((d) => (
            // (the segments share the width: a narrow padding, so three names fit a 320 px phone's card side by side)
            <SegmentedControlItem key={d.id} value={d.id} className="px-2 max-[19rem]:flex-none">{d.name[locale]}</SegmentedControlItem>
          ))}
        </SegmentedControl>
        <p className="text-small text-muted-foreground">{about && whole(about)}</p>
        <Button block size="lg" data-endless-play="" leading={<Play aria-hidden className="fill-current" />} onClick={() => onPlay(difficulty)}>
          {s.endless.play}
        </Button>
        {line && <p className="text-center text-small font-bold text-heading">{line}</p>}
      </div>
    </section>
  );
}
