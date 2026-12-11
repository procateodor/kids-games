import { useEffect } from 'react';
import { patchMe } from '@/platform/api/client';
import { useSettings } from '@/platform/settings/settingsStore';
import { startSync } from '@/platform/sync/scheduler';
import { startEntitlements } from '@/platform/entitlements/renew';
import { retryPendingSignOut } from './signOut';
import { useDevice } from './deviceStore';
import { useSession } from './sessionStore';

/**
 * Account mode only (`poiana.session.v1` or a paired board's `poiana.device.v1` present; loaded lazily by the platform build): finishes a sign-out made
 * offline, runs progress sync, keeps the entitlement statement fresh, and writes a language change made on this device back to the account (doc 10 §4: the person's latest
 * choice on this device wins and is kept). Renders nothing; never runs in the games-only build.
 */
export default function SessionEffects() {
  useEffect(() => { void retryPendingSignOut(); }, []);
  // Progress sync of the synced class this device plays as (doc 10 §7.2); idle while the local class is active.
  const signedIn = useSession((s) => !!s.profile);
  const paired = useDevice((s) => !!s.device);
  useEffect(() => (signedIn || paired ? startSync() : undefined), [signedIn, paired]);
  // What this adult or board may use (doc 18 §5): renewed in the background, checked when a level opens.
  useEffect(() => (signedIn || paired ? startEntitlements() : undefined), [signedIn, paired]);
  useEffect(() => useSettings.subscribe((s, prev) => {
    const profile = useSession.getState().profile;
    if (!profile || s.locale === prev.locale || s.locale === profile.locale) return;
    useSession.getState().setProfile({ ...profile, locale: s.locale });
    patchMe({ locale: s.locale }).catch(() => { /* offline: the account keeps its language until the next change */ });
  }), []);
  return null;
}
