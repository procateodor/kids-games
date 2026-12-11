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

export const accountRoutes: RouteObject = {
  path: '/cont',
  lazy: async () => ({ Component: (await area()).AdultArea }),
  children: [
    { index: true, lazy: async () => ({ Component: (await area()).AccountHome }) },
    { path: 'autentificare', lazy: async () => ({ Component: (await area()).SignIn }) },
    { path: 'creare', lazy: async () => ({ Component: (await area()).CreateAccount }) },
    { path: 'verificare', lazy: async () => ({ Component: (await area()).CheckEmail }) },
    { path: 'resetare', lazy: async () => ({ Component: (await area()).ResetRequest }) },
    { path: 'parola-noua', lazy: async () => ({ Component: (await area()).NewPassword }) },
    { path: 'clase', lazy: async () => ({ Component: (await area()).Classes }) },
    { path: 'securitate', lazy: async () => ({ Component: (await area()).Security }) },
  ],
};
