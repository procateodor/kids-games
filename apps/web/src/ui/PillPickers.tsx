import { useTranslation } from 'react-i18next';
import { LOCALES, type Locale } from '@poiana/shared';
import { changeLocale } from '@/platform/i18n/init';
import { useLocale } from '@/platform/i18n/useLocale';
import { useSettings } from '@/platform/settings/settingsStore';
import { themeChosen, type ThemeSetting } from '@/platform/settings/theme';
import type { IconName } from './icons/Icon';
import { PillButton, PillGroup } from './Pill';

/* The older header's compact pickers. They stand apart from LanguageSwitch and ThemeSwitch, which the account's page shows:
   there the pill and its styles would come along for nothing. */

/** The language (D-098), named „Limbă / Language” for screen readers. */
export function LanguagePill() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const set = useSettings((s) => s.set);
  const choose = (l: Locale) => { set('locale', l); void changeLocale(l); };
  return (
    <PillGroup label={t('language.label')} lead="globe">
      {LOCALES.map((l) => (
        <PillButton key={l} lang={l} pressed={l === locale} aria-label={`${l.toUpperCase()} · ${t(`language.${l}`)}`} title={t(`language.${l}`)} onClick={() => choose(l)}>{l.toUpperCase()}</PillButton>
      ))}
    </PillGroup>
  );
}

const LOOKS: Array<[ThemeSetting, IconName]> = [['system', 'auto'], ['light', 'sun'], ['dark', 'moon']];

/** The look (D-098): auto, light, dark; „Contrast mare” stays in Settings. */
export function ThemePill() {
  const { t } = useTranslation(['common', 'shell']);
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  return (
    <PillGroup label={t('shell:settings.theme')}>
      {LOOKS.map(([o, icon]) => <PillButton key={o} icon={icon} pressed={theme === o} aria-label={t(`theme.${o}`)} title={t(`theme.${o}`)} onClick={() => { themeChosen(); set('theme', o); }} />)}
    </PillGroup>
  );
}
