import type { Locale } from '@poiana/shared';
import { useNow } from '@/platform/gamification';
import { family } from '@/platform/storage/family';
import { unsure } from '@/platform/storage/turn';
import { who } from '@/platform/storage/who';
import { Face, nameOf } from '@/screens/Family/Faces';
import { WHO_WORDS } from '@/screens/Family/words';

/**
 * Whose run this is, on the pause card of a device several children share, once nobody has been here for a while
 * (platform/storage/turn.ts): the child's face and name. It says so and asks nothing: the run stays with the child who
 * began it, and whoever comes back sees whether it is theirs.
 */
export default function WhosRun({ locale }: { locale: Locale }) {
  // (the half hour may pass while the card stands there, or while the device is locked)
  useNow(1_000);
  const kids = family().kids;
  const kid = kids.find((k) => k.id === who);
  if (!kid || !unsure()) return null;
  return (
    <p data-whos-run="" className="mx-auto flex max-w-full animate-rise items-center justify-center gap-3 rounded-full bg-muted py-1.5 pr-5 pl-1.5 text-body font-extrabold text-foreground max-[19rem]:flex-col max-[19rem]:gap-1 max-[19rem]:rounded-3xl max-[19rem]:p-2 max-[19rem]:text-small">
      <Face kid={kid} size={56} className="size-14 rounded-full short:size-11 max-[19rem]:size-[44px]" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{WHO_WORDS[locale].here(nameOf(kid, kids, locale))}</span>
    </p>
  );
}
