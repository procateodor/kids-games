import type { Locale } from '@poiana/shared';
import { LookPicker } from '@/games/kit/LookPicker';
import { useLook } from '@/games/kit/looks';
import type { Prizes } from '@/games/prizes';
import { GAMES_STRINGS } from './strings';

/** The looks a game's stars win (D-183), on the game's page: the ones won, to put on in a tap, and how far the next one is. */
export function PrizeCard({ gameId, prizes, locale }: { gameId: string; prizes: Prizes; locale: Locale }) {
  const { look, stars, pick } = useLook(gameId, prizes.looks);
  return (
    <section data-prizes="" className="slab-border rounded-2xl bg-card p-4 max-[19rem]:p-3">
      <LookPicker title={GAMES_STRINGS[locale].game.prizes} locale={locale} looks={prizes.looks} look={look} stars={stars} swatch={prizes.swatch} onPick={pick} className="" />
    </section>
  );
}
