import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { setClassroomMode } from '@/platform/settings/classroom';
import { Icon } from './icons/Icon';
import css from './ClassroomSwitch.module.css';

/** „Mod clasă”: writes the setting at once; never enters fullscreen by itself (doc 04 §C.1). */
export function ClassroomSwitch({ compact }: { compact?: boolean }) {
  const { t } = useTranslation('shell');
  const on = useSettings((s) => s.classroomMode);
  return (
    <button type="button" role="switch" aria-checked={on} className={css.switch} onClick={() => setClassroomMode(!on)}
      aria-label={compact ? t('header.classroom') : undefined}>
      {!compact && <span className={css.label}>{t('header.classroom')}</span>}
      <span className={css.track} aria-hidden="true"><span className={css.thumb}><Icon name="check" size={16} /></span></span>
    </button>
  );
}
