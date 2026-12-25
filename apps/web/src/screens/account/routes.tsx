import { redirect, type RouteObject } from 'react-router';
import { loadAccounts } from '@/platform/account/load';
import { getI18n } from '@/platform/i18n/init';

/**
 * The adult area's routes (doc 04 §A: `/cont`, `/cont/*`), platform build only. Everything is lazy: the games-only
 * build has none of it, and a child playing never downloads it. The `account` catalogue loads with the area.
 */
const area = async () => {
  await getI18n().loadNamespaces('account');
  return import('./screens');
};
/** The way in, the same screens as the static site's (screens/Family), with the server behind them. */
const family = async () => (await Promise.all([import('../Family/server'), loadAccounts()]))[0];
/** The back office, a chunk of its own that the service worker never precaches (Phase 19). */
const admin = async () => {
  await getI18n().loadNamespaces('account');
  return import('../admin/admin');
};

/**
 * One layout for the whole adult area, so the gate stays passed while the adult moves between `/cont/*`, `/scoala/*`,
 * `/planuri` and `/conecteaza` (doc 04 §A, Phase 16).
 */
export const accountRoutes: RouteObject = {
  lazy: async () => ({ Component: (await area()).AdultArea }),
  children: [
    {
      path: '/cont',
      children: [
        { index: true, lazy: async () => ({ Component: (await area()).AccountHome }) },
        { path: 'autentificare', lazy: async () => ({ Component: (await family()).SignIn }) },
        { path: 'creare', lazy: async () => ({ Component: (await family()).SignUp }) },
        { path: 'verificare', lazy: async () => ({ Component: (await family()).CheckEmail }) },
        { path: 'resetare', lazy: async () => ({ Component: (await family()).Forgot }) },
        { path: 'parola-noua', lazy: async () => ({ Component: (await family()).Renew }) },
        { path: 'inapoi', lazy: async () => ({ Component: (await family()).ComeBack }) },
        { path: 'jucatori', lazy: async () => ({ Component: (await family()).Players }) },
        { path: 'progres', lazy: async () => ({ Component: (await family()).Fresh }) },
        { path: 'clase', lazy: async () => ({ Component: (await area()).Classes }) },
        { path: 'copii', lazy: async () => ({ Component: (await area()).Children }) },
        { path: 'asociaza', lazy: async () => ({ Component: (await area()).Pair }) },
        { path: 'dispozitive', lazy: async () => ({ Component: (await area()).Devices }) },
        { path: 'invitatie', lazy: async () => ({ Component: (await area()).Invitation }) },
        { path: 'abonament', lazy: async () => ({ Component: (await area()).Subscription }) },
        { path: 'date', lazy: async () => ({ Component: (await area()).MyData }) },
        { path: 'securitate', lazy: async () => ({ Component: (await area()).Security }) },
      ],
    },
    { path: '/planuri', lazy: async () => ({ Component: (await area()).Plans }) },
    { path: '/planuri/gata', lazy: async () => ({ Component: (await area()).CheckoutReturn }) },
    { path: '/planuri/scoala', lazy: async () => ({ Component: (await area()).SchoolRequest }) },
    // The back office (doc 22 §10): staff with a second factor; the server refuses everyone else.
    { path: '/admin', loader: () => redirect('/admin/cereri') },
    { path: '/admin/cereri', lazy: async () => ({ Component: (await admin()).SchoolRequests }) },
    { path: '/admin/licente', lazy: async () => ({ Component: (await admin()).Licences }) },
    { path: '/admin/acces', lazy: async () => ({ Component: (await admin()).Grants }) },
    { path: '/admin/utilizatori', lazy: async () => ({ Component: (await admin()).Users }) },
    { path: '/admin/scoli', lazy: async () => ({ Component: (await admin()).SchoolsAdmin }) },
    { path: '/admin/date', lazy: async () => ({ Component: (await admin()).DataRequests }) },
    { path: '/admin/jurnal', lazy: async () => ({ Component: (await admin()).AuditLog }) },
    { path: '/admin/evenimente', lazy: async () => ({ Component: (await admin()).Webhooks }) },
    { path: '/admin/comutatoare', lazy: async () => ({ Component: (await admin()).Switches }) },
    { path: '/conecteaza', lazy: async () => ({ Component: (await area()).Connect }) },
    { path: '/scoala', lazy: async () => ({ Component: (await area()).Schools }) },
    { path: '/scoala/:orgId', lazy: async () => ({ Component: (await area()).School }) },
  ],
};
