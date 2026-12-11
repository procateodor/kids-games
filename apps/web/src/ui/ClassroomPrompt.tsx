import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { setClassroomMode, shouldOfferClassroom } from '@/platform/settings/classroom';
import { LazyModal } from './lazy';
import { Button } from './Button';

/** „Ești la o tablă interactivă?”: offered once on the library on a wide touch screen (doc 04 §10.1). */
export function ClassroomPrompt() {
  const { t } = useTranslation('shell');
  const [open, setOpen] = useState(shouldOfferClassroom);
  const answer = (on: boolean) => {
    useSettings.getState().set('classroomPromptSeen', true);
    if (on) setClassroomMode(true);
    setOpen(false);
  };
  return (
    <LazyModal open={open} onClose={() => answer(false)} title={t('classroomPrompt.title')}
      footer={<>
        <Button variant="quiet" onClick={() => answer(false)}>{t('classroomPrompt.later')}</Button>
        <Button onClick={() => answer(true)} data-testid="classroom-accept">{t('classroomPrompt.accept')}</Button>
      </>}>
      <p>{t('classroomPrompt.body')}</p>
    </LazyModal>
  );
}
