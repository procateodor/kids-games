import { lazy, Suspense } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useSession } from '@/platform/session/sessionStore';
import { useDevice } from '@/platform/session/deviceStore';
import { getI18n } from '@/platform/i18n/init';

/** Platform build only (doc 15 §3): the sync badge and its words come with the `account` catalogue. */
const SyncStatusBadge = import.meta.env.VITE_PLATFORM === 'on'
  ? lazy(async () => { await getI18n().loadNamespaces('account'); return import('./SyncStatusBadge'); })
  : null;

/**
 * The sync badge in a top bar (the shell's header and the games pages' bar): shown to a signed-in adult or a paired
 * device whose class is synced, hidden in classroom mode. Renders nothing in the build without accounts.
 */
export function SyncBadgeSlot() {
  const adult = useSession((s) => !!s.profile);
  const paired = useDevice((s) => !!s.device);
  const synced = useSettings((s) => s.activeClassId !== 'local' && !s.classroomMode);
  return (adult || paired) && synced && SyncStatusBadge ? <Suspense fallback={null}><SyncStatusBadge /></Suspense> : null;
}
