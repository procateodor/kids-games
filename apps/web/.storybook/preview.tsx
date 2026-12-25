import type { Decorator, Preview } from '@storybook/react-vite';
import { useEffect, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import type { I18n } from '@poiana/i18n';
import '../src/design/fonts.css';
import '../src/design/tokens.css';
import '../src/design/global.css';
import { initI18n, changeLocale, getI18n } from '../src/platform/i18n/init';

function Frame({ theme, locale, classroom, children }: { theme: string; locale: 'ro' | 'en'; classroom: boolean; children: ReactNode }) {
  const [i18n, setI18n] = useState<I18n | null>(null);
  useEffect(() => { void initI18n(locale).then(setI18n); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (i18n) void changeLocale(locale); }, [locale, i18n]);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    // (as the app's own `applyTheme`: the library's parts, which some stories draw, read the class)
    document.documentElement.classList.toggle('dark', theme === 'dark');
    if (classroom) document.documentElement.setAttribute('data-classroom', 'true');
    else document.documentElement.removeAttribute('data-classroom');
  }, [theme, classroom]);
  if (!i18n) return null;
  return <I18nextProvider i18n={getI18n()}><div style={{ padding: 24 }}>{children}</div></I18nextProvider>;
}

const withFrame: Decorator = (Story, ctx) => (
  <Frame theme={ctx.globals.theme ?? 'light'} locale={ctx.globals.locale ?? 'ro'} classroom={ctx.globals.classroom === 'on'}>
    <Story />
  </Frame>
);

const preview: Preview = {
  decorators: [withFrame],
  globalTypes: {
    theme: { description: 'Theme', toolbar: { title: 'Theme', items: ['light', 'dark', 'contrast'], dynamicTitle: true } },
    locale: { description: 'Language', toolbar: { title: 'Language', items: ['ro', 'en'], dynamicTitle: true } },
    classroom: { description: 'Classroom mode', toolbar: { title: 'Classroom', items: ['off', 'on'], dynamicTitle: true } },
  },
  initialGlobals: { theme: 'light', locale: 'ro', classroom: 'off' },
  parameters: { a11y: { test: 'error' }, layout: 'fullscreen' },
};
export default preview;
