import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'motion/react';
import { useSettings } from '@/platform/settings/settingsStore';
import { Icon } from './icons/Icon';
import css from './ScenePill.module.css';

/**
 * The landing's „Oprește mișcarea” pill (WCAG 2.2.2, R4 QA S4): one press stops every animation on the page and a
 * second starts them again. It drives the app's own reduced-motion setting, so html[data-reduced-motion] (providers)
 * stills every section at once, and the choice is remembered like the one in Settings. Pressed = the motion is stopped,
 * whether by this button, by Settings or by the system's preference.
 */
export function MotionSwitch() {
  const { t } = useTranslation('shell');
  const pref = useSettings((s) => s.reducedMotion);
  const set = useSettings((s) => s.set);
  const system = useReducedMotion() ?? false;
  const stopped = pref === 'on' || (pref === 'system' && system);
  const label = t('welcome.motionStop');
  // Restarting goes back to following the system where that means motion, and overrides it only where it must.
  const toggle = () => set('reducedMotion', stopped ? (system ? 'off' : 'system') : 'on');
  return (
    <div className={css.pill}>
      <button type="button" className={css.icon} aria-pressed={stopped} aria-label={label} title={label} onClick={toggle}>
        <Icon name="pause" size={24} />
      </button>
    </div>
  );
}
