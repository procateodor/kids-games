import { useTranslation } from 'react-i18next';
import { LOCALES, type Locale } from '@poiana/shared';
import { useSettings } from '@/platform/settings/settingsStore';
import { changeLocale } from '@/platform/i18n/init';
import { useLocale } from '@/platform/i18n/useLocale';
import { SegmentedControl } from './SegmentedControl';
import { LazyMenu } from './lazy';
import css from './LanguageSwitch.module.css';

/** Each language name is written in its own language, with `lang` (doc 22 §7.6). Changing never reloads. */
export function LanguageSwitch({ variant }: { variant: 'menu' | 'segmented' | 'welcome' }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const set = useSettings((s) => s.set);
  const choose = (l: Locale) => { set('locale', l); void changeLocale(l); };
  const name = (l: Locale) => t(`language.${l}`);

  if (variant === 'segmented')
    return <SegmentedControl showLabel label={t('language.label')} value={locale} onChange={choose} options={LOCALES.map((l) => ({ value: l, label: name(l), lang: l }))} />;
  if (variant === 'welcome')
    return (
      <div className={css.welcome} role="group" aria-labelledby="lang-label">
        <span id="lang-label" className={css.label}>{t('language.label')}</span>
        <div className={css.buttons}>
          {LOCALES.map((l) => (
            <button key={l} type="button" lang={l} className={css.big} aria-pressed={l === locale} onClick={() => choose(l)}>{name(l)}</button>
          ))}
        </div>
      </div>
    );
  return (
    <LazyMenu label={name(locale)} ariaLabel={t('language.menuName', { language: name(locale) })} icon="globe" onAction={(id) => choose(id as Locale)}
      items={LOCALES.map((l) => ({ id: l, label: name(l), lang: l, selected: l === locale }))} />
  );
}
