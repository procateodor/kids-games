import { useState } from 'react';
import { WandSparkles } from 'lucide-react';
import { Button, Character, type CharacterId } from '@poiana/ui';
import type { Closet } from '@/avatar/useCloset';
import { NAMES } from '@/screens/Family/words';
import type { ProfileStrings } from './strings';

/**
 * The child's page until they have a character: the friend who stands in for them, the same as on „Cine se joacă?” and
 * in the bar, whether they play here alone or with others, and one key to make their own. (A fox stood here that was nobody.)
 */
export function Standin({ friend, closet, titleId, s, still, onMake }: { friend: CharacterId; closet: Closet | null; titleId: string; s: ProfileStrings; still: boolean; onMake(): void }) {
  const [hops, setHops] = useState(0);
  return (
    <section aria-labelledby={titleId} data-standin={friend} className="mx-auto grid w-full max-w-2xl grid-cols-[minmax(0,1fr)] gap-4 pt-2 short:grid-cols-2 short:items-center">
      <div className="relative isolate h-[clamp(172px,calc(100svh-24rem),416px)] overflow-hidden rounded-3xl border-2 border-border bg-info-soft short:h-[calc(100svh-6rem)]">
        {closet && <div aria-hidden className="absolute inset-0 -z-10"><closet.Scene look={closet.WARDROBE.first} /></div>}
        <button type="button" data-poke="" aria-label={NAMES[friend]} onClick={() => setHops((n) => n + 1)} className="absolute inset-x-0 bottom-4 mx-auto grid h-[86%] max-w-full cursor-pointer place-items-center rounded-3xl focus-visible:outline-3 focus-visible:outline-ring [aspect-ratio:1]">
          <Character who={friend} pose="wave" motion={!still} react={hops} className="pointer-events-none size-full" />
        </button>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] justify-items-center gap-3 text-center">
        <h1 id={titleId} tabIndex={-1} className="text-h2 leading-tight font-black wrap-anywhere text-heading outline-none"><span className="sr-only">{s.title}: </span>{NAMES[friend]}</h1>
        <p className="text-body text-balance text-foreground">{s.holding(NAMES[friend])}</p>
        {/* (text twice as large on a small phone: the words need all the room the wand would take) */}
        <Button variant="gold" size="lg" data-pad-main="" data-pad-start="" className="h-auto min-h-14 max-w-full py-2 whitespace-normal max-[15rem]:px-3 max-[15rem]:[&_svg]:hidden" leading={<WandSparkles aria-hidden />} onClick={onMake}>{s.make}</Button>
      </div>
    </section>
  );
}
