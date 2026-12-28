import { useEffect, useState } from 'react';
import { ChestArt, GoalBar, TargetIcon, cn } from '@poiana/ui';

/** The day's XP as a goal bar last showed them, in this visit to the app; nothing is stored. */
let seen = { day: '', xp: 0 };

/**
 * The day's XP for a goal bar on the page of games: back from a run, the bar stands where it was last seen and then goes
 * on to where the run brought it, so a child sees what their level did. On a page just opened it is simply there.
 */
export function useSeenXp(day: string, xp: number): number {
  const [shown, setShown] = useState(() => (seen.day === day ? Math.min(seen.xp, xp) : xp));
  useEffect(() => {
    seen = { day, xp };
    const id = window.setTimeout(() => setShown(xp), 500);
    return () => window.clearTimeout(id);
  }, [day, xp]);
  return shown;
}

/** The day's goal in one line: its sign, how far it has come, and the chest it leads to, open once it is reached. */
export function GoalLine({ value, goal, label, className }: { value: number; goal: number; label: string; className?: string }) {
  return (
    <div data-goal-line="" className={cn('flex w-full items-center gap-2', className)}>
      <span aria-hidden className="shrink-0 [&>svg]:size-7"><TargetIcon /></span>
      <GoalBar className="flex-1" value={value} max={goal} label={label} end={<ChestArt fit size={26} state={value >= goal ? 'open' : 'closed'} />} />
    </div>
  );
}

/** The same on the card of a run: from where the day stood to where the run brought it, once the card's numbers have come. */
export function GoalStep({ from, to, goal, label, still }: { from: number; to: number; goal: number; label: string; still: boolean }) {
  const [value, setValue] = useState(still ? to : from);
  useEffect(() => {
    const id = window.setTimeout(() => setValue(to), 1100);
    return () => window.clearTimeout(id);
  }, [to]);
  return <GoalLine value={value} goal={goal} label={label} />;
}
