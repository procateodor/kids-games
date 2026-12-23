import { useTranslation } from 'react-i18next';
import { deleteProgress } from './deleteProgress';
import { Modal } from './overlays/Modal';
import { Button } from './Button';
import { showToast } from './toastStore';

/** The one reset confirmation, used in Settings and on the Progress page (doc 04 §8.2). */
export function ResetDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('shell');
  const reset = () => { deleteProgress(); onClose(); showToast({ text: t('reset.done'), tone: 'success' }); };
  return (
    <Modal open={open} onClose={onClose} role="alertdialog" title={t('reset.title')}
      footer={<><Button variant="quiet" autoFocus onClick={onClose}>{t('reset.cancel')}</Button><Button variant="destructive" onClick={reset}>{t('reset.confirm')}</Button></>}>
      <p>{t('reset.body')}</p>
    </Modal>
  );
}
