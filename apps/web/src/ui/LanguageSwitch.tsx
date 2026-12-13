import { useTranslation } from 'react-i18next';
import { LOCALES, type Locale } from '@poiana/shared';
import { useSettings } from '@/platform/settings/settingsStore';
import { changeLocale } from '@/platform/i18n/init';
import { useLocale } from '@/platform/i18n/useLocale';
import { ChoiceGrid } from './ChoiceGrid';
import { Flag } from './Flag';
import { LazyMenu } from './lazy';
import { PillButton, PillGroup, type PillSize } from './Pill';

/** Each language name is written in its own language, with `lang` (doc 22 §7.6). Changing never reloads. */
export function LanguageSwitch({ variant, size, labelHidden }: { variant: 'menu' | 'segmented' | 'pill'; size?: PillSize; labelHidden?: boolean }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const set = useSettings((s) => s.set);
  const choose = (l: Locale) => { set('locale', l); void changeLocale(l); };
  const name = (l: Locale) => t(`language.${l}`);

  if (variant === 'segmented')
    return <ChoiceGrid indicator={false} columns={2} showLabel={!labelHidden} label={t('language.label')} value={locale} onChange={choose}
      options={LOCALES.map((l) => ({ value: l, label: name(l), lang: l, icon: <Flag code={l} /> }))} />;
  // The landing's compact pill (D-098): the same choice, named „Limbă / Language” for screen readers.
  if (variant === 'pill')
    return (
      <PillGroup label={t('language.label')} lead="globe" size={size}>
        {LOCALES.map((l) => (
          <PillButton key={l} lang={l} pressed={l === locale} aria-label={`${l.toUpperCase()} · ${name(l)}`} title={name(l)} onClick={() => choose(l)}>{l.toUpperCase()}</PillButton>
        ))}
      </PillGroup>
    );
  return (
    <LazyMenu label={name(locale)} ariaLabel={t('language.menuName', { language: name(locale) })} icon="globe" onAction={(id) => choose(id as Locale)}
      items={LOCALES.map((l) => ({ id: l, label: name(l), lang: l, selected: l === locale }))} />
  );
}
