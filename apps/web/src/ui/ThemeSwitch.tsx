import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import type { ThemeSetting } from '@/platform/settings/theme';
import { SegmentedControl } from './SegmentedControl';

const OPTIONS: ThemeSetting[] = ['system', 'light', 'dark', 'contrast'];

/** The look of the shell; game scenes keep their painted colours (doc 20 §3, doc 22 §7.7). */
export function ThemeSwitch({ helper }: { helper?: string }) {
  const { t } = useTranslation(['common', 'shell']);
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  return <SegmentedControl showLabel helper={helper} label={t('shell:settings.theme')} value={theme} onChange={(v) => set('theme', v)}
    options={OPTIONS.map((o) => ({ value: o, label: t(`theme.${o}`) }))} />;
}
