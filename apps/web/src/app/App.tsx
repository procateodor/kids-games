import { RouterProvider } from 'react-router/dom';
import { I18nextProvider } from 'react-i18next';
import { getI18n } from '@/platform/i18n/init';
import { createRouter } from './router';

const router = createRouter();

export function App() {
  return (
    <I18nextProvider i18n={getI18n()}>
      <RouterProvider router={router} />
    </I18nextProvider>
  );
}
