import { useEffect } from 'react';
import { patchMe } from '@/platform/api/client';
import { useSettings } from '@/platform/settings/settingsStore';
import { retryPendingSignOut } from './signOut';
import { useSession } from './sessionStore';

/**
 * Account mode only (`poiana.session.v1` present; loaded lazily by the platform build): finishes a sign-out made
 * offline, and writes a language change made on this device back to the account (doc 10 §4: the person's latest
 * choice on this device wins and is kept). Renders nothing; never runs in the games-only build.
 */
export default function SessionEffects() {
  useEffect(() => { void retryPendingSignOut(); }, []);
  useEffect(() => useSettings.subscribe((s, prev) => {
    const profile = useSession.getState().profile;
    if (!profile || s.locale === prev.locale || s.locale === profile.locale) return;
    useSession.getState().setProfile({ ...profile, locale: s.locale });
    patchMe({ locale: s.locale }).catch(() => { /* offline: the account keeps its language until the next change */ });
  }), []);
  return null;
}
