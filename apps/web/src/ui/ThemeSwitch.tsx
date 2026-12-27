import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { themeChosen, type ThemeSetting } from '@/platform/settings/theme';
import { ChoiceGrid } from './ChoiceGrid';
import type { IconName } from './icons/Icon';

/** The look offered in Settings (D-114: high contrast is no longer offered; a saved one still applies). */
const OPTIONS: ThemeSetting[] = ['system', 'light', 'dark'];

/** The look of the shell; game scenes keep their painted colours (doc 20 §3, doc 22 §7.7). */
export function ThemeSwitch({ helper, labelHidden }: { helper?: string; labelHidden?: boolean }) {
  const { t } = useTranslation(['common', 'shell']);
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  const choose = (v: ThemeSetting) => { themeChosen(); set('theme', v); };
  return <ChoiceGrid indicator={false} columns={1} showLabel={!labelHidden} helper={helper} label={t('shell:settings.theme')} value={theme} onChange={choose}
    options={OPTIONS.map((o) => ({ value: o, label: t(`theme.${o}`), icon: GLYPH[o] }))} />;
}

/** The landing's glyphs on the Settings choice (D-102): auto, sun, moon and the contrast eye. */
const GLYPH: Record<ThemeSetting, IconName> = { system: 'auto', light: 'sun', dark: 'moon', contrast: 'contrast' };
