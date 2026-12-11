import { useEffect } from 'react';
import { fetchBootstrap, patchMe } from '@/platform/api/client';
import { queryClient } from '@/platform/api/queryClient';
import { checkRelease } from '@/platform/version/outdated';
import { useSettings } from '@/platform/settings/settingsStore';
import { startSync } from '@/platform/sync/scheduler';
import { startEntitlements } from '@/platform/entitlements/renew';
import { retryPendingSignOut } from './signOut';
import { useDevice } from './deviceStore';
import { useSession } from './sessionStore';

/**
 * Account mode only (`poiana.session.v1` or a paired board's `poiana.device.v1` present; loaded lazily by the platform build): finishes a sign-out made
 * offline, runs progress sync, keeps the entitlement statement fresh, and writes a language change made on this device back to the account (doc 10 §4: the person's latest
 * choice on this device wins and is kept). Signed in, it also compares this build with the API's `minClientVersion` and,
 * with the `errorReporting` switch on, starts error reporting (platform/errors). Renders nothing; never runs in the
 * games-only build.
 */
const WEB_DSN = import.meta.env.VITE_SENTRY_DSN_WEB;
export default function SessionEffects() {
  useEffect(() => { void retryPendingSignOut(); }, []);
  // Progress sync of the synced class this device plays as (doc 10 §7.2); idle while the local class is active.
  const signedIn = useSession((s) => !!s.profile);
  const paired = useDevice((s) => !!s.device);
  useEffect(() => (signedIn || paired ? startSync() : undefined), [signedIn, paired]);
  // What this adult or board may use (doc 18 §5): renewed in the background, checked when a level opens.
  useEffect(() => (signedIn || paired ? startEntitlements() : undefined), [signedIn, paired]);
  // The release check and error reporting (doc 21 §5.3, §9): only for a signed-in adult, never a board or anonymous play.
  useEffect(() => {
    if (!signedIn) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    queryClient.fetchQuery({ queryKey: ['system', 'bootstrap'], queryFn: fetchBootstrap, staleTime: 5 * 60_000 }).then(async (boot) => {
      checkRelease(boot.minClientVersion);
      if (WEB_DSN && boot.flags.errorReporting && !cancelled) {
        const { startErrorReporting } = await import('@/platform/errors/reporting');
        const s = startErrorReporting(WEB_DSN);
        if (cancelled) s(); else stop = s;
      }
    }).catch(() => { /* offline: checked at the next sign-in or start */ });
    return () => { cancelled = true; stop?.(); };
  }, [signedIn]);
  useEffect(() => useSettings.subscribe((s, prev) => {
    const profile = useSession.getState().profile;
    if (!profile || s.locale === prev.locale || s.locale === profile.locale) return;
    useSession.getState().setProfile({ ...profile, locale: s.locale });
    patchMe({ locale: s.locale }).catch(() => { /* offline: the account keeps its language until the next change */ });
  }), []);
  return null;
}
