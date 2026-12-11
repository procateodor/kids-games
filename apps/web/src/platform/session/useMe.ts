import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import type { MeResponse } from '@poiana/shared';
import { ApiError, fetchMe } from '@/platform/api/client';
import { useSettings } from '@/platform/settings/settingsStore';
import { useSession } from './sessionStore';

export const ME_KEY = ['accounts', 'me'] as const;

/** Stores the public profile; on the first sign-in the device takes the account's language (doc 10 §4, doc 19 §6). */
export function establish(me: MeResponse) {
  const wasSignedIn = useSession.getState().profile?.id === me.id;
  useSession.getState().setProfile({ id: me.id, name: me.name, locale: me.locale, emailVerified: me.emailVerified, twoFactorEnabled: me.twoFactorEnabled });
  if (!wasSignedIn && useSettings.getState().locale !== me.locale) useSettings.getState().set('locale', me.locale);
}

/**
 * `GET /api/v1/me` on adult screens (doc 16 §1.4: 30 s fresh). A session that ended elsewhere (`auth.required`) clears
 * the stored profile; offline, the stored profile stays and the screen says so.
 */
export function useMe(enabled = true) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, enabled, retry: (n, e) => n < 1 && !(e instanceof ApiError) });
  useEffect(() => {
    if (q.data) establish(q.data);
    if (q.error instanceof ApiError && q.error.code === 'auth.required') {
      if (useSession.getState().profile) useSession.getState().clear(false);
      qc.removeQueries({ queryKey: ME_KEY });
    }
  }, [q.data, q.error, qc]);
  return q;
}
