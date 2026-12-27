import { HowTitle, Then } from '../../kit/how';
import type { Locale } from '../../kit/types';
import type { Look } from '../engine/types';
import { drawContestant, newRig, setPose } from '../render/art';
import { Art } from '../ui/Art';
import { flower, medal } from './pad';
import { OWN_SAY, OWN_WORDS } from './words';

const RIG = newRig();
/**
 * What you do, and what comes (D-285), in three small pictures and a line: a nudge that lands, three flowers, one's own
 * move. On the level that teaches it (`first`) the pictures stand on the short card of a first start as well.
 */
export function HowOwn({ locale, mine, rival, first }: { locale: Locale; mine: Look; rival: Look; first: boolean }) {
  const name = OWN_WORDS[mine.animal]!.name[locale];
  const chip = 'rounded-xl bg-info-soft';
  const size = window.innerWidth < 360 ? 48 : 64;
  return (
    <div className="grid gap-1.5" data-how-own data-lesson={first ? '' : undefined}>
      {/* (the whole card of a phone is long already, and its line says the name) */}
      <HowTitle className="max-sm:hidden max-sm:in-data-first:block">{OWN_SAY[locale].title(name)}</HowTitle>
      <span aria-hidden className="flex items-center gap-1.5" data-how-pics>
        <Art size={size} className={chip} draw={(ctx, s, pal) => {
          const u = s / 5.4;
          drawContestant(ctx, rival, setPose(RIG, 'wobble', 0.12, 0), s * 0.2, s * 0.42, u, -1, pal, 0);
          drawContestant(ctx, mine, setPose(RIG, 'push', 0.5, 0), -s * 0.21, s * 0.42, u, 1, pal, 0);
        }} />
        <Then />
        <Art size={size} className={chip} draw={(ctx, s, pal) => {
          ctx.fillStyle = pal.lily.edge; ctx.beginPath(); ctx.ellipse(0, s * 0.27, s * 0.45, s * 0.1, 0, 0, 7); ctx.fill();
          ctx.fillStyle = pal.lily.face; ctx.beginPath(); ctx.ellipse(0, s * 0.24, s * 0.45, s * 0.1, 0, 0, 7); ctx.fill();
          for (const i of [-1, 1, 0]) flower(ctx, i * s * 0.27, s * (i ? 0.22 : 0.28), s * 0.44, 1, pal);
        }} />
        <Then />
        <Art size={size} draw={(ctx, s, pal) => medal(ctx, mine, 0, 0, s * 0.45, pal, 0)} />
      </span>
      <p className="text-small font-bold text-muted-foreground max-sm:text-caption in-data-first:sr-only">{OWN_SAY[locale].how(name)}</p>
    </div>
  );
}
