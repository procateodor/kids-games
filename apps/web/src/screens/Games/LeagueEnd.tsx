import { Clock3 } from 'lucide-react';
import { cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { GAMES_STRINGS } from './strings';

/** The hour of Sunday from which the hours left are no longer counted: nobody should stay up for a league. */
const BEDTIME = 20;

const TONES = {
  calm: { chip: 'bg-muted text-muted-foreground', day: 'bg-muted-foreground' },
  soon: { chip: 'bg-warning-soft text-warning-text', day: 'bg-orange-500' },
  last: { chip: 'bg-danger-soft text-danger-text', day: 'bg-red-500' },
} as const;

/** How near the league's end is: from Friday `soon`, on Sunday `last`. `day` counts the week's days from Monday (0). */
export function leagueEnd(now: number, locale: Locale) {
  const s = GAMES_STRINGS[locale].league;
  const at = new Date(now);
  const day = (at.getDay() + 6) % 7;
  const tone: keyof typeof TONES = day === 6 ? 'last' : day >= 4 ? 'soon' : 'calm';
  const text = day === 6 ? s.endsToday : day === 5 ? s.endsTomorrow : day === 4 ? s.endsInTwo : s.ends;
  return { day, tone, text, hours: day === 6 && at.getHours() < BEDTIME ? s.hoursLeft(24 - at.getHours()) : '' };
}

/**
 * When the week's league ends (D-240, the owner's wish): a chip that is grey at the week's start, orange from Friday and
 * red on Sunday, its words saying the same, so nothing hangs on the colour. Under it (`week`) the seven days, the ones
 * gone and today filled. It is the true end and stands still: no ticking seconds, no blinking, and in the evening no hours.
 */
export function LeagueEnd({ now, locale, week = false }: { now: number; locale: Locale; week?: boolean }) {
  const { day, tone, text, hours } = leagueEnd(now, locale);
  return (
    <div data-league-end={tone} className={cn('grid max-w-full grid-cols-[minmax(0,auto)] gap-2', week ? 'justify-items-center' : 'justify-items-start')}>
      <p className={cn('inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-small font-extrabold max-[359px]:px-2.5 max-[359px]:text-caption', TONES[tone].chip)}>
        <Clock3 aria-hidden className="size-4 shrink-0 stroke-3" />
        <span className="min-w-0">{text}{hours && ` · ${hours}`}</span>
      </p>
      {week && (
        <span aria-hidden className="flex w-44 max-w-full gap-1">
          {Array.from({ length: 7 }, (_, i) => <span key={i} className={cn('h-1.5 flex-1 rounded-full', i <= day ? TONES[tone].day : 'bg-track')} />)}
        </span>
      )}
    </div>
  );
}
