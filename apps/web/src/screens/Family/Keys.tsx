import { useState } from 'react';
import { Link } from 'react-router';
import { Lock, Users } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { useAvatar } from '@/avatar/store';
import { useSettings } from '@/platform/settings/settingsStore';
import { family } from '@/platform/storage/family';
import { several, who } from '@/platform/storage/who';
import { KidFace, nameOf } from './Faces';
import { WHO_PLACE } from './slots';
import { CINE_PATH, CONT_PATH, WHO_WORDS } from './words';

/** One quiet row under the games' pages: who plays (where there are several, and on the child's own page also where there is one: a new child is added there), and the grown-ups' corner. Not in class mode. */
export function Foot({ className, me = false }: { className?: string; me?: boolean }) {
  const t = WHO_WORDS[useSettings((s) => s.locale)];
  if (useSettings((s) => s.classroomMode)) return null;
  // (words set twice as large take two lines: in one, on a 320 px phone, they made the whole page run sideways)
  const key = 'h-auto min-h-11 max-w-full min-w-0 shrink whitespace-normal text-muted-foreground';
  return (
    <footer data-slot="foot" className={className}>
      {(me || several()) && <Button asChild variant="ghost" size="sm" className={key} leading={<Users aria-hidden />}><Link to={CINE_PATH}>{t.title}</Link></Button>}
      <Button asChild variant="ghost" size="sm" className={key} leading={<Lock aria-hidden />}><Link to={CONT_PATH}>{t.adults}</Link></Button>
    </footer>
  );
}

/** The face of who plays, in the bar. Not in class mode, and not on the narrowest screens, where the row under the games leads there. */
export function WhoKey() {
  const locale = useSettings((s) => s.locale);
  const t = WHO_WORDS[locale];
  useAvatar((s) => s.name);                            // (the name may be turned on the child's own page meanwhile)
  const classroom = useSettings((s) => s.classroomMode);
  const [kids] = useState(() => family().kids);
  const kid = kids.find((k) => k.id === who);
  if (!kid || classroom) return null;
  const name = nameOf(kid, kids, locale);
  return (
    <Button asChild variant="quiet" size="icon-sm" className={cn(WHO_PLACE, 'border-blue-300 bg-info-soft [&_svg]:size-8.5 md:max-lg:w-auto md:max-lg:gap-2 md:max-lg:pr-3 md:max-lg:pl-0.5')}>
      <Link to={CINE_PATH} aria-label={t.key(name)} title={t.title} data-testid="who-key">
        <KidFace kid={kid} size={34} />
        {/* (between a phone and a laptop the bar has room for the name too) */}
        <span aria-hidden className="max-w-40 truncate text-small font-extrabold tracking-normal normal-case max-md:hidden lg:hidden">{name}</span>
      </Link>
    </Button>
  );
}
