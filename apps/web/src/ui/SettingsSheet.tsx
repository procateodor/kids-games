import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings, CLASS_NAME_MAX } from '@/platform/settings/settingsStore';
import { Sheet } from './overlays/Modal';
import { ResetDialog } from './ResetDialog';
import { TextField } from './forms/TextField';
import { Switch } from './Switch';
import { Slider } from './Slider';
import { SegmentedControl } from './SegmentedControl';
import { Button } from './Button';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeSwitch } from './ThemeSwitch';
import { audio } from '@/platform/audio/AudioManager';
import { setClassroomMode } from '@/platform/settings/classroom';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { Diagnostics } from './Diagnostics';
import { diagnosticsRequested } from '@/platform/perf/perf';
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
  // Doc 09 §3.8: English text released before English audio. The same holds for Romanian while its files are not
  // generated (D-030, D-064): the switch is disabled and says so, instead of promising instructions read aloud.
  const noVoice = !audio.hasVoice(s.locale);
  const navigate = useNavigate();
  // „Pentru adulți” (doc 04 §C.2): the way to the adult gate; platform build only, never in classroom mode (doc 21 T21).
  const adults = import.meta.env.VITE_PLATFORM === 'on' && !s.classroomMode;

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
            <ThemeSwitch helper={t('settings.themeHelper')} />
          </section>
          <section aria-labelledby="set-sound">
            <h3 id="set-sound" className={css.heading}>{t('settings.groupSound')}</h3>
            <Switch label={t('settings.sound')} helper={t('settings.soundHelp')} checked={!s.muted} onChange={(v) => s.set('muted', !v)} />
            <Slider label={t('settings.sfxVolume')} value={pct(s.sfxVolume)} onChange={(v) => s.set('sfxVolume', v / 100)} onCommit={() => void audio.sample('sfx')} />
            <Switch label={t('settings.voice')} helper={noVoice ? t(s.locale === 'en' ? 'settings.voiceUnavailable' : 'settings.voiceMissing') : t('settings.voiceHelper')}
              checked={s.voiceEnabled && !noVoice} disabled={noVoice} onChange={(v) => s.set('voiceEnabled', v)} />
            <Slider label={t('settings.voiceVolume')} value={pct(s.voiceVolume)} onChange={(v) => s.set('voiceVolume', v / 100)} onCommit={() => void audio.sample('voice')} />
            <Switch label={t('settings.speakDirections')} helper={t('settings.speakDirectionsHelper')} checked={s.speakDirections} onChange={(v) => s.set('speakDirections', v)} />
          </section>
          <section aria-labelledby="set-help">
            <h3 id="set-help" className={css.heading}>{t('settings.groupHelp')}</h3>
            <SegmentedControl showLabel helper={t('settings.autoHintsHelper')} label={t('settings.autoHints')} value={s.autoHints} onChange={(v) => s.set('autoHints', v)}
              options={[{ value: 'auto', label: t('settings.auto') }, { value: 'on', label: t('settings.on') }, { value: 'off', label: t('settings.off') }]} />
            <SegmentedControl showLabel label={t('settings.speed')} value={s.speed} onChange={(v) => s.set('speed', v)}
              options={[{ value: 'normal', label: t('settings.normal') }, { value: 'slow', label: t('settings.slow') }]} />
            <SegmentedControl showLabel label={t('settings.reducedMotion')} value={s.reducedMotion} onChange={(v) => s.set('reducedMotion', v)}
              options={[{ value: 'system', label: t('settings.system') }, { value: 'on', label: t('settings.yes') }, { value: 'off', label: t('settings.no') }]} />
          </section>
          {s.activeClassId === 'local' && (
            <section aria-labelledby="set-progress">
              <h3 id="set-progress" className={css.heading}>{t('settings.groupProgress')}</h3>
              <Button variant="destructive" icon="trash" onClick={() => setConfirm(true)}>{t('settings.reset')}</Button>
            </section>
          )}
          {adults && (
            <section aria-labelledby="set-adults">
              <h3 id="set-adults" className={css.heading}>{t('settings.adultsLabel')}</h3>
              <p className={css.about}>{t('settings.adultsHelper')}</p>
              <Button variant="secondary" icon="lock" onClick={() => { onClose(); navigate('/cont'); }}>{t('settings.adultsLabel')}</Button>
            </section>
          )}
          <section aria-labelledby="set-about">
            <h3 id="set-about" className={css.heading}>{t('settings.groupAbout')}</h3>
            <p className={css.about}>{t('settings.version', { version: __APP_BUILD__.slice(0, 10) })}</p>
            <p className={css.about}>{t(import.meta.env.VITE_PLATFORM === 'on' ? 'settings.privacyPlatform' : 'settings.privacy')}</p>
            {offline === 'ready' && <p className={css.about}>{t('offline.readyWords')}</p>}
            {offline === 'unavailable' && <p className={css.about} data-testid="offline-unavailable">{t('offline.unavailable')}</p>}
            {iPhone && <p className={css.about}>{t('settings.iphone')}</p>}
          </section>
          {diagnosticsRequested() && <Diagnostics />}
        </div>
      </Sheet>
      <ResetDialog open={confirm} onClose={() => setConfirm(false)} />
    </>
  );
}
