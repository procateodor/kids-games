import { Suspense, lazy, useId, useState } from 'react';
import { ChevronDown, Coins } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { useGameSave } from '../../kit/save';
import type { Locale } from '../../kit/types';
import { nickname } from '../engine/names';
import { cornerOf, levelOfSave, pointsLeft, readSave } from '../engine/save';
import { drawPortrait } from '../render/art';
import { STRINGS } from '../strings';
import { Art } from '../ui/Art';

const Camp = lazy(() => import('./Camp').then((m) => ({ default: m.Camp })));

const OPEN = { ro: 'Deschide tabăra', en: 'Open the camp' } as const;
const SHUT = { ro: 'Închide tabăra', en: 'Close the camp' } as const;

/**
 * The camp's card on the game's page (D-199): the child's champion, its level and the coins kept, and a key that
 * opens the camp's screens right there. The screens load when they are first opened.
 */
export function CampCard({ locale }: { locale: Locale }) {
  const t = STRINGS[locale];
  const [save] = useGameSave('turnirul', readSave);
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const bodyId = useId();
  const points = pointsLeft(save);
  return (
    <section aria-labelledby={titleId} className="slab-border overflow-hidden rounded-2xl bg-card" data-camp-card>
      <div className="flex items-center justify-between gap-3 bg-info-soft py-3 pr-3 pl-5">
        <div className="grid gap-1.5">
          <h2 id={titleId} className="text-h3 font-black text-info-text">{t.intro.camp}</h2>
          <span className="inline-flex items-center gap-1.5 justify-self-start rounded-full bg-card px-2.5 py-0.5 text-small font-extrabold tabular-nums text-heading [&_svg]:size-4 [&_svg]:text-gold-500">
            <Coins aria-hidden /> {t.intro.coins(save.coins)}
          </span>
        </div>
        <Art size={72} draw={(ctx, size, pal) => drawPortrait(ctx, cornerOf(save).look, size, pal)} />
      </div>
      <div className="grid gap-3 p-5">
        <p className="text-small font-bold text-muted-foreground">
          {t.intro.champion}: <b className="text-foreground">{nickname(save.nick[0], save.nick[1])[locale]}</b> · {t.intro.level(levelOfSave(save))}. {t.intro.campAbout}
          {points > 0 && <b className="text-success-text"> {t.intro.points(points)}</b>}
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
