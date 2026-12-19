import { useId, useState } from 'react';
import { Infinity as InfinityIcon, Play, Trophy } from 'lucide-react';
import { Button, SegmentedControl, SegmentedControlItem, cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { SNAKE_DIFFICULTIES, SNAKE_GAME_ID, type Difficulty } from '@/games/snake';
import { selectEndlessBest, useGamification } from '@/platform/gamification';
import { SnakeIcon } from './SnakeIcon';
import { GAMES_STRINGS } from './strings';

/**
 * Endless, as a card of the right-hand panel (on a phone, over the path): a light green band with its name, the record and
 * Snake's picture beside them, then what it is, the difficulty (and what it changes) and PLAY across it.
 */
export function EndlessCard({ locale, onPlay, className }: { locale: Locale; onPlay(d: Difficulty): void; className?: string }) {
  const s = GAMES_STRINGS[locale];
  const titleId = useId();
  const [difficulty, setDifficulty] = useState<Difficulty>('classic');
  const best = useGamification((d) => selectEndlessBest(d, SNAKE_GAME_ID, difficulty));
  const about = SNAKE_DIFFICULTIES.find((d) => d.id === difficulty)?.about[locale];
  return (
    <section aria-labelledby={titleId} className={cn('slab-border overflow-hidden rounded-2xl bg-card', className)}>
      <div className="flex items-center justify-between gap-3 bg-success-soft py-3 pl-5 pr-3">
        <div className="grid gap-1.5">
          <h2 id={titleId} className="flex items-center gap-2 text-h3 font-black text-success-text [&_svg]:size-6 [&_svg]:stroke-[3]">
            <InfinityIcon aria-hidden /> {s.endless.title}
          </h2>
          <span className="inline-flex items-center gap-1.5 justify-self-start rounded-full bg-card px-2.5 py-0.5 text-small font-extrabold tabular-nums text-heading [&_svg]:size-4 [&_svg]:text-gold-600">
            <Trophy aria-hidden /> {s.endless.best(best)}
          </span>
        </div>
        <span aria-hidden className="slab-border grid size-16 shrink-0 place-items-center rounded-2xl bg-card"><SnakeIcon className="size-13" /></span>
      </div>
      <div className="grid gap-3 p-5">
        <p className="text-small font-bold text-muted-foreground">{s.endless.lead}</p>
        <SegmentedControl size="sm" block value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)} aria-label={s.endless.title}>
          {SNAKE_DIFFICULTIES.map((d) => (
            <SegmentedControlItem key={d.id} value={d.id}>{d.name[locale]}</SegmentedControlItem>
          ))}
        </SegmentedControl>
        <p className="text-small text-muted-foreground">{about}</p>
        <Button block size="lg" leading={<Play aria-hidden className="fill-current" />} onClick={() => onPlay(difficulty)}>
          {s.endless.play}
        </Button>
        <p className="text-center text-caption font-bold text-muted-foreground">{s.endless.practice}</p>
      </div>
    </section>
  );
}
