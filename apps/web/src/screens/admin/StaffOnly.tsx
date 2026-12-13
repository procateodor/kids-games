import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';
import { useSession } from '@/platform/session/sessionStore';
import { useMe } from '@/platform/session/useMe';
import { Loader } from '@/ui/Loader';
import { TextLink } from '@/ui/TextLink';
import css from '../account/account.module.css';
import admin from './admin.module.css';

/**
 * The back office's sections. Text links, not the frosted pill: nine sections do not fit one capsule on the paper
 * sheet, and the frost is the material of controls over scenery (D-102). The current one is marked `aria-current` and
 * drawn as the violet chip (D-105).
 */
const NAV = [
  ['/admin/cereri', 'requests'], ['/admin/licente', 'licences'], ['/admin/acces', 'grants'], ['/admin/utilizatori', 'users'],
  ['/admin/scoli', 'schools'], ['/admin/date', 'privacy'], ['/admin/jurnal', 'audit'], ['/admin/evenimente', 'webhooks'],
  ['/admin/comutatoare', 'switches'],
] as const;

/**
 * The back office's frame (doc 22 §10): staff with a second factor only. The server refuses everyone else on every
 * route (`requireStaff`); this frame only says why instead of showing empty pages.
 */
export function StaffOnly({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const me = useMe(signedIn);
  const { pathname } = useLocation();
  if (!signedIn) return <Navigate to="/cont/autentificare" replace />;
  if (!me.data) return <Loader text={t('classes.loading')} />;
  if (!me.data.staff) return <><h1 className={css.title}>{t('admin.title')}</h1><p data-testid="not-staff">{t('admin.notStaff')}</p></>;
  if (!me.data.twoFactorEnabled) {
    return <><h1 className={css.title}>{t('admin.title')}</h1><p>{t('admin.needsTwoFactor')}</p><TextLink to="/cont/securitate">{t('home.securityLink')}</TextLink></>;
  }
  return (
    <>
      <nav aria-label={t('admin.title')} className={admin.nav}>
        {NAV.map(([to, key]) => (
          <TextLink key={to} to={to} aria-current={pathname === to || pathname.startsWith(`${to}/`) ? 'page' : undefined}>{t(`admin.nav.${key}`)}</TextLink>
        ))}
      </nav>
      <h1 className={css.title}>{title}</h1>
      {children}
    </>
  );
}

export const isoDay = /^\d{4}-\d{2}-\d{2}$/;
export const validDay = (s: string) => isoDay.test(s) && !Number.isNaN(new Date(`${s}T00:00:00Z`).getTime()) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
