import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings, CLASS_NAME_MAX } from '@/platform/settings/settingsStore';
import { useProgress } from '@/platform/progress/progressStore';
import { Sheet, Modal } from './overlays/Modal';
import { TextField } from './forms/TextField';
import { Switch } from './Switch';
import { Slider } from './Slider';
import { SegmentedControl } from './SegmentedControl';
import { Button } from './Button';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeSwitch } from './ThemeSwitch';
import { showToast } from './toastStore';
import { audio } from '@/platform/audio/AudioManager';
import { setClassroomMode } from '@/platform/settings/classroom';
import { useOfflineStore } from '@/platform/offline/sw-register';
import css from './SettingsSheet.module.css';

/** All device settings; every change applies and persists at once — no Save button (doc 04 §C.2). */
export default function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('shell');
  const s = useSettings();
  const [draft, setDraft] = useState(s.className);
  const [confirm, setConfirm] = useState(false);
  const iPhone = typeof navigator !== 'undefined' && /iPhone/.test(navigator.userAgent);
  const pct = (v: number) => Math.round(v * 100);
  const offline = useOfflineStore((o) => o.state);
  const noVoice = s.locale === 'en' && !audio.hasVoice('en');          // doc 09 §3.8: English text released before English audio

  return (
    <>
      <Sheet open={open} onClose={onClose} title={t('settings.title')}>
        <div className={css.groups}>
          <section aria-labelledby="set-class">
            <h3 id="set-class" className={css.heading}>{t('settings.groupClass')}</h3>
            <Switch label={t('header.classroom')} helper={t('settings.classroomHelper')} checked={s.classroomMode} onChange={setClassroomMode} />
            <TextField label={t('settings.className')} helper={t('settings.classNameHelper')} maxLength={CLASS_NAME_MAX}
              value={draft} onChange={setDraft} onBlur={() => s.set('className', draft.trim() || s.className)} />
          </section>
          <section aria-labelledby="set-look">
            <h3 id="set-look" className={css.heading}>{t('settings.groupLook')}</h3>
            <LanguageSwitch variant="segmented" />
            <ThemeSwitch />
            <p className={css.helper}>{t('settings.themeHelper')}</p>
          </section>
          <section aria-labelledby="set-sound">
            <h3 id="set-sound" className={css.heading}>{t('settings.groupSound')}</h3>
            <Switch label={t('settings.sound')} helper={t('settings.soundHelp')} checked={!s.muted} onChange={(v) => s.set('muted', !v)} />
            <Slider label={t('settings.sfxVolume')} value={pct(s.sfxVolume)} onChange={(v) => s.set('sfxVolume', v / 100)} onCommit={() => void audio.sample('sfx')} />
            <Switch label={t('settings.voice')} helper={noVoice ? t('settings.voiceUnavailable') : t('settings.voiceHelper')}
              checked={s.voiceEnabled && !noVoice} disabled={noVoice} onChange={(v) => s.set('voiceEnabled', v)} />
            <Slider label={t('settings.voiceVolume')} value={pct(s.voiceVolume)} onChange={(v) => s.set('voiceVolume', v / 100)} onCommit={() => void audio.sample('voice')} />
            <Switch label={t('settings.speakDirections')} helper={t('settings.speakDirectionsHelper')} checked={s.speakDirections} onChange={(v) => s.set('speakDirections', v)} />
          </section>
          <section aria-labelledby="set-help">
            <h3 id="set-help" className={css.heading}>{t('settings.groupHelp')}</h3>
            <SegmentedControl label={t('settings.autoHints')} value={s.autoHints} onChange={(v) => s.set('autoHints', v)}
              options={[{ value: 'auto', label: t('settings.auto') }, { value: 'on', label: t('settings.on') }, { value: 'off', label: t('settings.off') }]} />
            <p className={css.helper}>{t('settings.autoHintsHelper')}</p>
            <SegmentedControl label={t('settings.speed')} value={s.speed} onChange={(v) => s.set('speed', v)}
              options={[{ value: 'normal', label: t('settings.normal') }, { value: 'slow', label: t('settings.slow') }]} />
            <SegmentedControl label={t('settings.reducedMotion')} value={s.reducedMotion} onChange={(v) => s.set('reducedMotion', v)}
              options={[{ value: 'system', label: t('settings.system') }, { value: 'on', label: t('settings.yes') }, { value: 'off', label: t('settings.no') }]} />
          </section>
          {s.activeClassId === 'local' && (
            <section aria-labelledby="set-progress">
              <h3 id="set-progress" className={css.heading}>{t('settings.groupProgress')}</h3>
              <Button variant="destructive" icon="trash" onClick={() => setConfirm(true)}>{t('settings.reset')}</Button>
            </section>
          )}
          <section aria-labelledby="set-about">
            <h3 id="set-about" className={css.heading}>{t('settings.groupAbout')}</h3>
            <p className={css.about}>{t('settings.version', { version: __APP_BUILD__.slice(0, 10) })}</p>
            <p className={css.about}>{t('settings.privacy')}</p>
            {offline === 'ready' && <p className={css.about}>{t('offline.readyWords')}</p>}
            {offline === 'unavailable' && <p className={css.about} data-testid="offline-unavailable">{t('offline.unavailable')}</p>}
            {iPhone && <p className={css.about}>{t('settings.iphone')}</p>}
          </section>
        </div>
      </Sheet>
      <ResetDialog open={confirm} onClose={() => setConfirm(false)} />
    </>
  );
}

/** The one reset confirmation, used here and on the Progress page (doc 04 §8.2). */
export function ResetDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('shell');
  const reset = () => { useProgress.getState().resetAll(); onClose(); showToast({ text: t('reset.done'), tone: 'success' }); };
  return (
    <Modal open={open} onClose={onClose} role="alertdialog" title={t('reset.title')}
      footer={<><Button variant="quiet" autoFocus onClick={onClose}>{t('reset.cancel')}</Button><Button variant="destructive" onClick={reset}>{t('reset.confirm')}</Button></>}>
      <p>{t('reset.body')}</p>
    </Modal>
  );
}
