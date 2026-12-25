import { Link } from 'react-router';
import { Lock, Users } from 'lucide-react';
import { Button, Character } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { family } from '@/platform/storage/family';
import { several, who } from '@/platform/storage/who';
import { CINE_PATH, CONT_PATH, NAMES, WHO_WORDS } from './words';

/** One quiet row under the games' pages: who plays (where there are several), and the grown-ups' corner. Not in class mode. */
export function Foot({ className }: { className?: string }) {
  const t = WHO_WORDS[useSettings((s) => s.locale)];
  if (useSettings((s) => s.classroomMode)) return null;
  const key = 'h-auto min-h-11 whitespace-normal text-muted-foreground';
  return (
    <div data-slot="foot" className={className}>
      {several() && <Button asChild variant="ghost" size="sm" className={key} leading={<Users aria-hidden />}><Link to={CINE_PATH}>{t.title}</Link></Button>}
      <Button asChild variant="ghost" size="sm" className={key} leading={<Lock aria-hidden />}><Link to={CONT_PATH}>{t.adults}</Link></Button>
    </div>
  );
}

/** The face of who plays, in the bar. Not in class mode, and not on the narrowest screens, where the row under the games leads there. */
export function WhoKey() {
  const t = WHO_WORDS[useSettings((s) => s.locale)];
  const classroom = useSettings((s) => s.classroomMode);
  const face = family().kids.find((k) => k.id === who)?.face;
  if (!face || classroom) return null;
  return (
    <Button asChild variant="quiet" size="icon-sm" className="max-[23rem]:hidden max-lg:short:hidden">
      <Link to={CINE_PATH} aria-label={t.key(NAMES[face])} title={t.title} data-testid="who-key"><Character who={face} pose="idle" size={30} motion={false} shadow={false} className="pointer-events-none" /></Link>
    </Button>
  );
}
