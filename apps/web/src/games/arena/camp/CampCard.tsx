import { Suspense, lazy, useId, useState } from 'react';
import { ChevronDown, ChevronsUp, Coins } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { shutOnEscape } from '../../kit/keepFocus';
import { useQuietly } from '../../kit/quiet';
import { useGameSave } from '../../kit/save';
import type { Locale } from '../../kit/types';
import { nickname } from '../engine/names';
import { campWaits, cornerOf, levelOfSave, pointsLeft, readSave } from '../engine/save';
import { drawPortrait } from '../render/art';
import { STRINGS } from '../strings';
import { Art } from '../ui/Art';
import { newsOf } from '../ui/news';

const fetchCamp = () => import('./Camp');
const Camp = lazy(() => fetchCamp().then((m) => ({ default: m.Camp })));

const OPEN = { ro: 'Deschide tabăra', en: 'Open the camp' } as const;
const WAITS = { ro: 'Ai destui bănuți pentru echipament mai bun!', en: 'You have enough coins for better gear!' } as const;
const SHUT = { ro: 'Închide tabăra', en: 'Close the camp' } as const;

/** How far the path was when the camp was last looked into: the sign that something waits there rests until the next stage is won. */
let looked = -1;

/**
 * The camp's card on the game's page (D-199): the child's champion, its level and the coins kept, and a key that
 * opens the camp's screens right there. The screens' file comes in a quiet moment after the page.
 */
export function CampCard({ locale }: { locale: Locale }) {
  const t = STRINGS[locale];
  const [save] = useGameSave('turnirul', readSave);
  const [open, setOpen] = useState(false);
  const waits = !open && !!campWaits(save) && looked !== save.cleared;
  const titleId = useId();
  const bodyId = useId();
  useQuietly(fetchCamp);
  const points = pointsLeft(save);
  // closed, with nothing waiting in it, it says what the path brings next, as the card of a win does
  const next = open || waits || points > 0 || !save.cleared ? undefined : newsOf(save, save, { coins: 0, xp: 0, levels: 0, points: 0, first: false }, locale)?.line;
  return (
    // (Escape from any key inside; the key that opened the camp shuts it as well)
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section aria-labelledby={titleId} className="slab-border overflow-hidden rounded-2xl bg-card" data-camp-card data-pad-step="" onKeyDown={shutOnEscape(open, () => setOpen(false))}>
      <div className="flex items-center justify-between gap-3 bg-info-soft py-3 pr-3 pl-5">
        <div className="grid gap-1.5">
          <h2 id={titleId} className="text-h3 font-black text-info-text">{t.intro.camp}</h2>
          <span className="inline-flex items-center gap-1.5 justify-self-start rounded-full bg-card px-2.5 py-0.5 text-small font-extrabold tabular-nums text-heading [&_svg]:size-4 [&_svg]:text-gold-600 dark:[&_svg]:text-gold-500">
            <Coins aria-hidden /> {t.intro.coins(save.coins)}
          </span>
        </div>
        <div className="relative shrink-0">
          <Art size={64} draw={(ctx, size, pal) => drawPortrait(ctx, cornerOf(save).look, size, pal)} />
          {waits && <span aria-hidden data-waits className="absolute -top-1 -right-1 grid size-7 place-items-center rounded-full bg-green-700 text-white [&_svg]:size-5 [&_svg]:stroke-[3]"><ChevronsUp /></span>}
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 p-5">
        <p className="text-small font-bold text-muted-foreground">
          {t.intro.champion}: <b className="text-foreground">{nickname(save.nick[0], save.nick[1])[locale]}</b> · {t.intro.level(levelOfSave(save))}. {!next && `${t.intro.campAbout}.`}
          {next && <b data-camp-next="" className="block text-foreground">{next}</b>}
          {(points > 0 || waits) && <b className="block text-success-text">{points > 0 ? `${t.intro.points(points)}!` : WAITS[locale]}</b>}
        </p>
        <Button type="button" block size="lg" variant="secondary" className="max-[359px]:px-3 max-[359px]:tracking-normal" aria-expanded={open} aria-controls={bodyId} data-pad-back={open ? '' : undefined}
          trailing={<ChevronDown aria-hidden className={cn('transition-transform', open && 'rotate-180')} />} onClick={() => { looked = save.cleared; setOpen((o) => !o); }}>
          {open ? SHUT[locale] : OPEN[locale]}
        </Button>
        <div id={bodyId}>
          {open && <Suspense fallback={null}><div className="animate-in fade-in-0 slide-in-from-top-2 duration-200"><Camp locale={locale} purse={false} /></div></Suspense>}
        </div>
      </div>
    </section>
  );
}
