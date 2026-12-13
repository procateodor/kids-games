import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import type { ThemeSetting } from '@/platform/settings/theme';
import { SegmentedControl } from './SegmentedControl';
import { Icon, type IconName } from './icons/Icon';
import css from './ScenePill.module.css';

const OPTIONS: ThemeSetting[] = ['system', 'light', 'dark', 'contrast'];

/** The look of the shell; game scenes keep their painted colours (doc 20 §3, doc 22 §7.7). */
export function ThemeSwitch({ helper, variant = 'segmented' }: { helper?: string; variant?: 'segmented' | 'pill' }) {
  const { t } = useTranslation(['common', 'shell']);
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  if (variant === 'pill') return <ThemePill value={theme} onChange={(v) => set('theme', v)} label={t('shell:settings.theme')} name={(o) => t(`theme.${o}`)} />;
  return <SegmentedControl showLabel helper={helper} label={t('shell:settings.theme')} value={theme} onChange={(v) => set('theme', v)}
    options={OPTIONS.map((o) => ({ value: o, label: t(`theme.${o}`), icon: <Icon name={GLYPH[o]} size={20} /> }))} />;
}

/** The landing's glyphs on the Settings choice (D-102): auto, sun, moon and the contrast eye. */
const GLYPH: Record<ThemeSetting, IconName> = { system: 'auto', light: 'sun', dark: 'moon', contrast: 'contrast' };

const PILL: Array<[ThemeSetting, IconName]> = [['system', 'auto'], ['light', 'sun'], ['dark', 'moon']];

/** The landing's compact picker over the scene (D-098): auto, light, dark; „Contrast mare” stays in Settings. */
function ThemePill({ value, onChange, label, name }: { value: ThemeSetting; onChange(v: ThemeSetting): void; label: string; name(o: ThemeSetting): string }) {
  return (
    <div className={css.pill} role="group" aria-label={label}>
      {PILL.map(([o, icon]) => (
        <button key={o} type="button" className={css.icon} aria-pressed={value === o} aria-label={name(o)} title={name(o)} onClick={() => onChange(o)}>
          <Icon name={icon} size={24} />
        </button>
      ))}
    </div>
  );
}
