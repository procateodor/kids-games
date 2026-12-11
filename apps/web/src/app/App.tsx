import { RouterProvider } from 'react-router/dom';
import { I18nextProvider } from 'react-i18next';
import { getI18n } from '@/platform/i18n/init';
import { createRouter } from './router';

/**
 * Made on first render, not at import: creating it starts the first navigation, whose lazy routes (the adult area
 * loads its catalogue) need i18n, which main.tsx initialises after the imports.
 */
let router: ReturnType<typeof createRouter> | undefined;

export function App() {
  router ??= createRouter();
  return (
    <I18nextProvider i18n={getI18n()}>
      <RouterProvider router={router} />
    </I18nextProvider>
  );
}
