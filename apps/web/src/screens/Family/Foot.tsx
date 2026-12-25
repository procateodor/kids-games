import { Link } from 'react-router';
import { Lock, Users } from 'lucide-react';
import { Button } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { several } from '@/platform/storage/who';
import { CINE_PATH, CONT_PATH, WHO_WORDS } from './words';

/** One quiet row under the games' pages: who plays (where there are several), and the grown-ups' corner. Not in class mode. */
export default function Foot({ className }: { className?: string }) {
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
