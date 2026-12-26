import { Link } from 'react-router';
import { TrophyIcon, cn, formatCount } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { Face, faceColours } from '@/games/Face';
import { gamePath } from '@/games/registry';
import { Pill } from './Pill';
import { GAMES_STRINGS } from './strings';
import type { threeFor } from './three';

/**
 * Three games for today (`three.ts`), as pictures: each game's face (D-278), its name, and whether
 * it is new or an old acquaintance. A child who cannot read picks by the picture, and tomorrow there are three others.
 */
export default function TodayThree({ three, locale, still, onOpen }: { three: ReturnType<typeof threeFor>; locale: Locale; still: boolean; onOpen(id: string): void }) {
  const s = GAMES_STRINGS[locale].three;
  return (
    <section aria-labelledby="three-title" data-three="" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="three-title" className="text-h3 font-black text-heading">{s.title}</h2>
        <p className="text-small font-bold text-muted-foreground">{s.lead}</p>
      </div>
      <ul className="grid grid-cols-3 gap-2 max-[19rem]:grid-cols-1 sm:gap-4">
        {three.map(({ entry: { game, title, progress }, why }) => (
          <li key={game.id} className="flex">
            <Link to={gamePath(game.slug)} data-three-game={game.id} onClick={() => onOpen(game.id)} style={faceColours(game)}
              className={cn('slab-border face-card flex w-full min-w-0 flex-col overflow-hidden rounded-2xl no-underline', !still && 'transition-[translate] duration-200 ease-(--ease-out) hover:-translate-y-0.5 active:translate-y-0.5')}>
              <Face game={game} className="h-24 short:h-16 sm:h-36" />
              <span className="flex flex-1 flex-col items-center justify-center gap-1.5 px-1 pt-0.5 pb-2 text-center">
                <span className="grid flex-1 content-center text-small max-[22.4rem]:text-caption leading-tight font-black text-balance [overflow-wrap:anywhere] sm:text-body">{title}</span>
                {/* (one they know: their record, where there is one to pass) */}
                {why === 'friend' && progress.best > 0
                  ? <Pill tone="record"><TrophyIcon aria-hidden /><span aria-hidden>{formatCount(progress.best, locale)}</span><span className="sr-only">{GAMES_STRINGS[locale].hub.best(progress.best)}</span></Pill>
                  : <Pill tone={why === 'new' ? 'new' : 'known'}>{s[why]}</Pill>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
