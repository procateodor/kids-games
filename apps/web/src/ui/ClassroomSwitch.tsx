import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { setClassroomMode } from '@/platform/settings/classroom';
import { Icon } from './icons/Icon';
import glass from './scenery/glass.module.css';
import css from './ClassroomSwitch.module.css';

/**
 * „Mod clasă”: writes the setting at once; never enters fullscreen by itself (doc 04 §C.1). `glass` is the header's
 * frosted pill (D-102); `compact` keeps only the board icon and the track, the words stay its accessible name.
 */
export function ClassroomSwitch({ compact, variant = 'plain' }: { compact?: boolean; variant?: 'plain' | 'glass' }) {
  const { t } = useTranslation('shell');
  const on = useSettings((s) => s.classroomMode);
  return (
    <button type="button" role="switch" aria-checked={on} className={clsx(css.switch, variant === 'glass' && [glass.glass, css.glass])} onClick={() => setClassroomMode(!on)}
      aria-label={compact ? t('header.classroom') : undefined}>
      {variant === 'glass' && <Icon name="teacher" size={22} className={css.icon} />}
      {!compact && <span className={css.label}>{t('header.classroom')}</span>}
      <span className={css.track} aria-hidden="true"><span className={css.thumb}><Icon name="check" size={16} /></span></span>
    </button>
  );
}
