import { Suspense, lazy, useId, useState } from 'react';
import { ChevronDown, Droplet } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { useGameSave } from '../../kit/save';
import type { Locale } from '../../kit/types';
import { HERO_NAMES, ITEM_NAMES } from '../engine/names';
import { SLOTS, readSave } from '../engine/save';
import { HERO_AT_EASE, drawHero } from '../render/art';
import { STRINGS } from '../strings';
import { Art } from '../ui/Art';

const Camp = lazy(() => import('./Camp').then((m) => ({ default: m.Camp })));

const OPEN = { ro: 'Deschide tabăra', en: 'Open the camp' } as const;
const SHUT = { ro: 'Închide tabăra', en: 'Close the camp' } as const;

/**
 * The camp's card on the game's page (D-198): who walks the trail, what it wears and how many drops are kept, and a
 * key that opens the camp's screens right there. The screens load when they are first opened.
 */
export function CampCard({ locale }: { locale: Locale }) {
  const t = STRINGS[locale];
  const [save] = useGameSave('stropii', readSave);
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const bodyId = useId();
  return (
    <section aria-labelledby={titleId} className="slab-border overflow-hidden rounded-2xl bg-card" data-camp-card>
      <div className="flex items-center justify-between gap-3 bg-info-soft py-3 pr-3 pl-5">
        <div className="grid gap-1.5">
          <h2 id={titleId} className="text-h3 font-black text-info-text">{t.intro.camp}</h2>
          <span className="inline-flex items-center gap-1.5 justify-self-start rounded-full bg-card px-2.5 py-0.5 text-small font-extrabold tabular-nums text-heading [&_svg]:size-4 [&_svg]:fill-current [&_svg]:text-blue-500">
            <Droplet aria-hidden /> {t.intro.drops(save.coins)}
          </span>
        </div>
        <Art size={64} draw={(ctx, size, pal) => { ctx.translate(0, size * 0.08); drawHero(ctx, save.hero, size * 0.26, { ...HERO_AT_EASE, hat: save.gear.hat, sprayer: save.gear.sprayer }, pal); }} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 p-5">
        <p className="text-small font-bold text-muted-foreground">
          {t.intro.hero}: <b className="text-foreground">{HERO_NAMES[save.hero][locale]}</b>. {t.intro.wears}: {SLOTS.map((slot) => ITEM_NAMES[save.gear[slot]][locale]).join(', ')}. {t.intro.campAbout}.
        </p>
        <Button type="button" block size="lg" variant="secondary" aria-expanded={open} aria-controls={bodyId}
          trailing={<ChevronDown aria-hidden className={cn('transition-transform', open && 'rotate-180')} />} onClick={() => setOpen((o) => !o)}>
          {open ? SHUT[locale] : OPEN[locale]}
        </Button>
        <div id={bodyId}>
          {open && <Suspense fallback={null}><Camp locale={locale} purse={false} /></Suspense>}
        </div>
      </div>
    </section>
  );
}
