import { useEffect, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { useSettings } from '@/platform/settings/settingsStore';
import { applyTheme, watchSystemTheme } from '@/platform/settings/theme';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { changeLocale, getI18n } from '@/platform/i18n/init';
import { useProgress } from '@/platform/progress/progressStore';

/** The one place where settings become side effects on the document (doc 10 §4). */
export function SettingsEffects({ children }: { children: ReactNode }) {
  const classroom = useSettings((s) => s.classroomMode);
  const theme = useSettings((s) => s.theme);
  const locale = useSettings((s) => s.locale);
  const reducedPref = useSettings((s) => s.reducedMotion);
  const className = useSettings((s) => s.className);
  const reduced = useReducedMotionSetting(reducedPref);

  useEffect(() => {
    if (classroom) document.documentElement.setAttribute('data-classroom', 'true');
    else document.documentElement.removeAttribute('data-classroom');
  }, [classroom]);
  useEffect(() => { applyTheme(theme); return watchSystemTheme(theme); }, [theme]);
  useEffect(() => { if (getI18n().language !== locale) void changeLocale(locale); }, [locale]);
  useEffect(() => { document.documentElement.setAttribute('data-reduced-motion', String(reduced)); }, [reduced]);
  useEffect(() => { useProgress.getState().setProfileName(className); }, [className]);

  return (
    <MotionConfig reducedMotion={reducedPref === 'on' ? 'always' : reducedPref === 'off' ? 'never' : 'user'}>
      {children}
    </MotionConfig>
  );
}
