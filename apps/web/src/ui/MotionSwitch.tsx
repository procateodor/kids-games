import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'motion/react';
import { useSettings } from '@/platform/settings/settingsStore';
import { PlayPauseButton } from './PlayPause';

/**
 * The landing's motion switch (WCAG 2.2.2, R4 QA S4): one press stops every animation on the page and a second starts
 * them again. It drives the app's own reduced-motion setting, so html[data-reduced-motion] (providers) stills every
 * section at once, and the choice is remembered like the one in Settings. It shows „pause” („Oprește mișcarea”) while
 * the motion runs and „play” („Pornește mișcarea”) once it is stopped, whether by this button, by Settings or by the
 * system's preference; it stays on screen then, since it is the way to start the motion again. The same disc as the
 * sticker band's pause (PlayPause).
 */
export function MotionSwitch() {
  const { t } = useTranslation('shell');
  const pref = useSettings((s) => s.reducedMotion);
  const set = useSettings((s) => s.set);
  const system = useReducedMotion() ?? false;
  const stopped = pref === 'on' || (pref === 'system' && system);
  // Restarting goes back to following the system where that means motion, and overrides it only where it must.
  const toggle = () => set('reducedMotion', stopped ? (system ? 'off' : 'system') : 'on');
  return <PlayPauseButton stopped={stopped} label={t(stopped ? 'welcome.motionStart' : 'welcome.motionStop')} onClick={toggle} />;
}
