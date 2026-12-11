import { useTranslation } from 'react-i18next';
import { LOCALES, type Locale } from '@poiana/shared';
import { useSettings } from '@/platform/settings/settingsStore';
import { changeLocale } from '@/platform/i18n/init';
import { useLocale } from '@/platform/i18n/useLocale';
import { SegmentedControl } from './SegmentedControl';
import { Icon } from './icons/Icon';
import { LazyMenu } from './lazy';
import pill from './ScenePill.module.css';

/** Each language name is written in its own language, with `lang` (doc 22 §7.6). Changing never reloads. */
export function LanguageSwitch({ variant }: { variant: 'menu' | 'segmented' | 'pill' }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const set = useSettings((s) => s.set);
  const choose = (l: Locale) => { set('locale', l); void changeLocale(l); };
  const name = (l: Locale) => t(`language.${l}`);

  if (variant === 'segmented')
    return <SegmentedControl showLabel label={t('language.label')} value={locale} onChange={choose} options={LOCALES.map((l) => ({ value: l, label: name(l), lang: l }))} />;
  // The landing's compact pill (D-098): the same choice, named „Limbă / Language” for screen readers.
  if (variant === 'pill')
    return (
      <div className={pill.pill} role="group" aria-label={t('language.label')}>
        <Icon name="globe" size={22} className={pill.lead} />
        {LOCALES.map((l) => (
          <button key={l} type="button" lang={l} className={pill.text} aria-pressed={l === locale} aria-label={`${l.toUpperCase()} · ${name(l)}`} title={name(l)} onClick={() => choose(l)}>{l.toUpperCase()}</button>
        ))}
      </div>
    );
  return (
    <LazyMenu label={name(locale)} ariaLabel={t('language.menuName', { language: name(locale) })} icon="globe" onAction={(id) => choose(id as Locale)}
      items={LOCALES.map((l) => ({ id: l, label: name(l), lang: l, selected: l === locale }))} />
  );
}
