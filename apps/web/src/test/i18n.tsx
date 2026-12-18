import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { render } from '@testing-library/react';
import { initI18n, getI18n } from '@/platform/i18n/init';

export async function renderWithI18n(ui: ReactNode, locale: 'ro' | 'en' = 'ro') {
  await initI18n(locale, { all: true });
  return render(<I18nextProvider i18n={getI18n()}>{ui}</I18nextProvider>);
}
