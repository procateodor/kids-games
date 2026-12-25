import { useState } from 'react';
import { Link } from 'react-router';
import { Lock, Users } from 'lucide-react';
import { Button } from '@poiana/ui';
import { useAvatar } from '@/avatar/store';
import { useSettings } from '@/platform/settings/settingsStore';
import { family } from '@/platform/storage/family';
import { several, who } from '@/platform/storage/who';
import { KidFace, nameOf } from './Faces';
import { CINE_PATH, CONT_PATH, WHO_WORDS } from './words';

/** One quiet row under the games' pages: who plays (where there are several), and the grown-ups' corner. Not in class mode. */
export function Foot({ className }: { className?: string }) {
  const t = WHO_WORDS[useSettings((s) => s.locale)];
  if (useSettings((s) => s.classroomMode)) return null;
  const key = 'h-auto min-h-11 max-w-full shrink whitespace-normal text-muted-foreground max-[19rem]:px-2';
  return (
    <div data-slot="foot" className={className}>
      {several() && <Button asChild variant="ghost" size="sm" className={key} leading={<Users aria-hidden />}><Link to={CINE_PATH}>{t.title}</Link></Button>}
      <Button asChild variant="ghost" size="sm" className={key} leading={<Lock aria-hidden />}><Link to={CONT_PATH}>{t.adults}</Link></Button>
    </div>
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
  return (
    <Button asChild variant="quiet" size="icon-sm" className="max-[23rem]:hidden max-lg:short:hidden">
      <Link to={CINE_PATH} aria-label={t.key(nameOf(kid, kids, locale))} title={t.title} data-testid="who-key"><KidFace kid={kid} size={30} /></Link>
    </Button>
  );
}
