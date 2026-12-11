import type { RouteObject } from 'react-router';
import { getI18n } from '@/platform/i18n/init';

/**
 * The adult area's routes (doc 04 §A: `/cont`, `/cont/*`), platform build only. Everything is lazy: the games-only
 * build has none of it, and a child playing never downloads it. The `account` catalogue loads with the area.
 */
const area = async () => {
  await getI18n().loadNamespaces('account');
  return import('./screens');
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
        { path: 'autentificare', lazy: async () => ({ Component: (await area()).SignIn }) },
        { path: 'creare', lazy: async () => ({ Component: (await area()).CreateAccount }) },
        { path: 'verificare', lazy: async () => ({ Component: (await area()).CheckEmail }) },
        { path: 'resetare', lazy: async () => ({ Component: (await area()).ResetRequest }) },
        { path: 'parola-noua', lazy: async () => ({ Component: (await area()).NewPassword }) },
        { path: 'clase', lazy: async () => ({ Component: (await area()).Classes }) },
        { path: 'copii', lazy: async () => ({ Component: (await area()).Children }) },
        { path: 'asociaza', lazy: async () => ({ Component: (await area()).Pair }) },
        { path: 'dispozitive', lazy: async () => ({ Component: (await area()).Devices }) },
        { path: 'invitatie', lazy: async () => ({ Component: (await area()).Invitation }) },
        { path: 'securitate', lazy: async () => ({ Component: (await area()).Security }) },
      ],
    },
    { path: '/planuri', lazy: async () => ({ Component: (await area()).Plans }) },
    { path: '/conecteaza', lazy: async () => ({ Component: (await area()).Connect }) },
    { path: '/scoala', lazy: async () => ({ Component: (await area()).Schools }) },
    { path: '/scoala/:orgId', lazy: async () => ({ Component: (await area()).School }) },
  ],
};
