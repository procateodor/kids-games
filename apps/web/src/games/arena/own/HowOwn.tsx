import { ChevronRight } from 'lucide-react';
import type { Locale } from '../../kit/types';
import type { Look } from '../engine/types';
import { drawContestant, newRig, setPose } from '../render/art';
import { Art } from '../ui/Art';
import { flower, medal } from './pad';
import { OWN_SAY, OWN_WORDS } from './words';

const RIG = newRig();
/** What you do, and what comes (D-285), in three small pictures: a nudge that lands, three flowers, one's own move. */
export function HowPics({ mine, rival }: { mine: Look; rival: Look }) {
  const chip = 'rounded-xl bg-info-soft';
  const size = window.innerWidth < 360 ? 48 : 64;
  return (
    <span aria-hidden className="flex items-center gap-1 text-muted-foreground" data-how-pics>
      <Art size={size} className={chip} draw={(ctx, s, pal) => {
        const u = s / 5.4;
        drawContestant(ctx, rival, setPose(RIG, 'wobble', 0.12, 0), s * 0.2, s * 0.42, u, -1, pal, 0);
        drawContestant(ctx, mine, setPose(RIG, 'push', 0.5, 0), -s * 0.21, s * 0.42, u, 1, pal, 0);
      }} />
      <ChevronRight className="size-5! shrink-0" />
      <Art size={size} className={chip} draw={(ctx, s, pal) => {
        ctx.fillStyle = pal.lily.edge; ctx.beginPath(); ctx.ellipse(0, s * 0.27, s * 0.45, s * 0.1, 0, 0, 7); ctx.fill();
        ctx.fillStyle = pal.lily.face; ctx.beginPath(); ctx.ellipse(0, s * 0.24, s * 0.45, s * 0.1, 0, 0, 7); ctx.fill();
        for (const i of [-1, 1, 0]) flower(ctx, i * s * 0.27, s * (i ? 0.22 : 0.28), s * 0.44, 1, pal);
      }} />
      <ChevronRight className="size-5! shrink-0" />
      <Art size={size} draw={(ctx, s, pal) => medal(ctx, mine, 0, 0, s * 0.45, pal, 0)} />
    </span>
  );
}
/** The three pictures (where the goal has not shown them already) and what they say in a line. */
export function HowOwn({ locale, mine, rival, pics }: { locale: Locale; mine: Look; rival: Look; pics: boolean }) {
  return (
    <div className="grid gap-1.5" data-how-own>
      {pics && <HowPics mine={mine} rival={rival} />}
      <p className="text-small font-bold text-muted-foreground max-sm:text-caption">{OWN_SAY[locale].how(OWN_WORDS[mine.animal]!.name[locale])}</p>
    </div>
  );
}
