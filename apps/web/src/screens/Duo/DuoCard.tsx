import { Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { Character, cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { useGamification } from '@/platform/gamification';
import { FROM_PAGE } from '@/screens/Play/left';
import { DUO_CARD } from './card';
import { INK, LeafPart, LilyPart } from './lily';
import { DUO_PATH, duoPath, fitsTwo, playsAtOnce } from './paths';
import { useDuo } from './store';
import { useAtOnce } from './useAtOnce';

/**
 * The card that leads to „În doi”: the two friends last chosen, each on a lily's leaf with a flower of their colour, and
 * a play sign, so that a child who cannot read knows what it is for. On a game's page (`game`) it opens that game for
 * two, and is not there when the game does not fit yet; on the hub it opens the page of all that do. Before the first run
 * of all there is one thing to press (GamesFrame), so a game's page has no such card then; the hub has it, under that
 * one thing, standing still and with no play sign: two who came together would not find it otherwise.
 */
export function DuoCard({ game, locale, still, className }: { game?: { id: string; slug: string }; locale: Locale; still: boolean; className?: string }) {
  const started = useGamification((d) => d.stats.runs > 0 || d.xp.total > 0);
  const room = useAtOnce();
  if (game && (!started || !fitsTwo(game.id))) return null;
  const s = DUO_CARD[locale];
  return (
    <section aria-label={s.title} data-duo-card="" className={cn('min-w-0', className)}>
      <Link to={game ? duoPath(game.slug) : DUO_PATH} state={game && FROM_PAGE}
        className={cn('group slab-border flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl bg-info-soft py-2 pr-3 pl-2 no-underline transition-[translate,background-color] duration-150 ease-out hover:bg-info-soft/70 active:translate-y-0.5 max-[19rem]:gap-[10px] max-[19rem]:px-[10px] sm:gap-4 sm:pr-4 sm:pl-4',
          // (in a tablet's narrow column its words stood on five lines of two)
          game && 'lg:max-xl:gap-2 lg:max-xl:pr-3 lg:max-xl:pl-2')}>
        <TwoFriends still={still || !started} className="w-[clamp(96px,33%,168px)] shrink-0 max-[19rem]:w-[clamp(72px,28%,168px)]" />
        <span className="@container grid min-w-0 flex-1 gap-0.5 [overflow-wrap:anywhere]">
          {/* (as large as its longest word has room for: „play-ers” was read on a small phone with large letters) */}
          <span className="text-[length:min(var(--text-h3),22cqi)] leading-tight font-black text-heading">{s.title}</span>
          <span className="text-small leading-snug font-bold text-foreground max-[19rem]:sr-only">{room && (!game || playsAtOnce(game.id)) ? s.both : s.about}</span>
        </span>
        {started && <span aria-hidden className="pressable face-secondary grid size-12 shrink-0 place-items-center rounded-full [--t-depth:3px] group-active:translate-y-0.5 max-[19rem]:hidden"><Play className="size-6 translate-x-px fill-current" /></span>}
      </Link>
    </section>
  );
}

const LEAF = { '--leaf': 'var(--color-green-500)', '--leaf-edge': 'var(--color-green-700)' } as CSSProperties;

/** The two friends side by side on their leaves, turned to one another. */
export function TwoFriends({ still, className }: { still: boolean; className?: string }) {
  const left = useDuo((d) => d.left);
  const right = useDuo((d) => d.right);
  return (
    <span aria-hidden className={cn('relative block aspect-[200/112]', className)} style={LEAF}>
      <svg viewBox="0 0 200 112" className="absolute inset-0 size-full overflow-visible">
        <g transform="translate(54 88) scale(1.02)"><LeafPart /></g>
        <g transform="translate(146 88) scale(1.02)"><LeafPart /></g>
      </svg>
      <span className="absolute bottom-[14%] left-[3%] w-[48%] [&>svg]:h-auto [&>svg]:w-full"><Character who={left} size={96} motion={!still} shadow={false} pose="wave" /></span>
      <span className="absolute right-[3%] bottom-[14%] w-[48%] [&>svg]:h-auto [&>svg]:w-full"><Character who={right} size={96} motion={!still} shadow={false} pose="wave" flip /></span>
      <svg viewBox="0 0 200 112" className="absolute inset-0 size-full overflow-visible">
        <g transform="translate(16 100) scale(.5)"><LilyPart {...INK.left} /></g>
        <g transform="translate(184 100) scale(.5)"><LilyPart {...INK.right} /></g>
      </svg>
    </span>
  );
}
