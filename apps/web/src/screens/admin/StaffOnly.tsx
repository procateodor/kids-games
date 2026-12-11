import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Navigate } from 'react-router';
import { useSession } from '@/platform/session/sessionStore';
import { useMe } from '@/platform/session/useMe';
import { Loader } from '@/ui/Loader';
import css from '../account/account.module.css';
import admin from './admin.module.css';

/**
 * The back office's frame (doc 22 §10): staff with a second factor only. The server refuses everyone else on every
 * route (`requireStaff`); this frame only says why instead of showing empty pages.
 */
export function StaffOnly({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const me = useMe(signedIn);
  if (!signedIn) return <Navigate to="/cont/autentificare" replace />;
  if (!me.data) return <Loader text={t('classes.loading')} />;
  if (!me.data.staff) return <><h1 className={css.title}>{t('admin.title')}</h1><p data-testid="not-staff">{t('admin.notStaff')}</p></>;
  if (!me.data.twoFactorEnabled) {
    return <><h1 className={css.title}>{t('admin.title')}</h1><p>{t('admin.needsTwoFactor')}</p><Link className={css.link} to="/cont/securitate">{t('home.securityLink')}</Link></>;
  }
  return (
    <>
      <nav aria-label={t('admin.title')} className={admin.nav}>
        <NavLink className={css.link} to="/admin/cereri">{t('admin.nav.requests')}</NavLink>
        <NavLink className={css.link} to="/admin/licente">{t('admin.nav.licences')}</NavLink>
        <NavLink className={css.link} to="/admin/acces">{t('admin.nav.grants')}</NavLink>
        <NavLink className={css.link} to="/admin/utilizatori">{t('admin.nav.users')}</NavLink>
        <NavLink className={css.link} to="/admin/scoli">{t('admin.nav.schools')}</NavLink>
        <NavLink className={css.link} to="/admin/date">{t('admin.nav.privacy')}</NavLink>
        <NavLink className={css.link} to="/admin/jurnal">{t('admin.nav.audit')}</NavLink>
        <NavLink className={css.link} to="/admin/evenimente">{t('admin.nav.webhooks')}</NavLink>
        <NavLink className={css.link} to="/admin/comutatoare">{t('admin.nav.switches')}</NavLink>
      </nav>
      <h1 className={css.title}>{title}</h1>
      {children}
    </>
  );
}

export const isoDay = /^\d{4}-\d{2}-\d{2}$/;
export const validDay = (s: string) => isoDay.test(s) && !Number.isNaN(new Date(`${s}T00:00:00Z`).getTime()) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
