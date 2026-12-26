import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { themeChosen, type ThemeSetting } from '@/platform/settings/theme';
import { ChoiceGrid } from './ChoiceGrid';
import type { IconName } from './icons/Icon';
import { PillButton, PillGroup, type PillSize } from './Pill';

/** The look offered in Settings (D-114: high contrast is no longer offered; a saved one still applies). */
const OPTIONS: ThemeSetting[] = ['system', 'light', 'dark'];

/** The look of the shell; game scenes keep their painted colours (doc 20 §3, doc 22 §7.7). */
export function ThemeSwitch({ helper, variant = 'segmented', size, labelHidden }: { helper?: string; variant?: 'segmented' | 'pill'; size?: PillSize; labelHidden?: boolean }) {
  const { t } = useTranslation(['common', 'shell']);
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  const choose = (v: ThemeSetting) => { themeChosen(); set('theme', v); };
  if (variant === 'pill') return <ThemePill size={size} value={theme} onChange={choose} label={t('shell:settings.theme')} name={(o) => t(`theme.${o}`)} />;
  return <ChoiceGrid indicator={false} columns={1} showLabel={!labelHidden} helper={helper} label={t('shell:settings.theme')} value={theme} onChange={choose}
    options={OPTIONS.map((o) => ({ value: o, label: t(`theme.${o}`), icon: GLYPH[o] }))} />;
}

/** The landing's glyphs on the Settings choice (D-102): auto, sun, moon and the contrast eye. */
const GLYPH: Record<ThemeSetting, IconName> = { system: 'auto', light: 'sun', dark: 'moon', contrast: 'contrast' };

const PILL: Array<[ThemeSetting, IconName]> = [['system', 'auto'], ['light', 'sun'], ['dark', 'moon']];

/** The landing's compact picker over the scene (D-098): auto, light, dark; „Contrast mare” stays in Settings. */
function ThemePill({ value, onChange, label, name, size }: { value: ThemeSetting; onChange(v: ThemeSetting): void; label: string; name(o: ThemeSetting): string; size?: PillSize }) {
  return (
    <PillGroup label={label} size={size}>
      {PILL.map(([o, icon]) => <PillButton key={o} icon={icon} pressed={value === o} aria-label={name(o)} title={name(o)} onClick={() => onChange(o)} />)}
    </PillGroup>
  );
}
