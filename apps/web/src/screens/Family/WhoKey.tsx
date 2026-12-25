import { Link } from 'react-router';
import { Button, Character } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { family } from '@/platform/storage/family';
import { who } from '@/platform/storage/who';
import { CINE_PATH, NAMES, WHO_WORDS } from './words';

/** The key itself. Not in class mode, and not on the narrowest screens, where the row under the games leads there. */
export default function WhoKey() {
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
