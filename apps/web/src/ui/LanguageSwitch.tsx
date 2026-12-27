import { useTranslation } from 'react-i18next';
import { LOCALES, type Locale } from '@poiana/shared';
import { useSettings } from '@/platform/settings/settingsStore';
import { changeLocale } from '@/platform/i18n/init';
import { useLocale } from '@/platform/i18n/useLocale';
import { ChoiceGrid } from './ChoiceGrid';
import { Flag } from './Flag';

/** Each language name is written in its own language, with `lang` (doc 22 §7.6). Changing never reloads. */
export function LanguageSwitch({ labelHidden }: { labelHidden?: boolean }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const set = useSettings((s) => s.set);
  const choose = (l: Locale) => { set('locale', l); void changeLocale(l); };
  return <ChoiceGrid indicator={false} columns={2} showLabel={!labelHidden} label={t('language.label')} value={locale} onChange={choose}
    options={LOCALES.map((l) => ({ value: l, label: t(`language.${l}`), lang: l, icon: <Flag code={l} /> }))} />;
}
