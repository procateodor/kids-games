import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/forms/TextField';
import { Modal } from '@/ui/overlays/Modal';
import css from './components.module.css';

/**
 * `DangerZone` (doc 22 §7): one irreversible action, set apart, explained before it is offered, and confirmed by
 * typing the account's own address so that a stray click cannot start it. The parent says what happens on confirm.
 */
export function DangerZone({ email, disabled, onConfirm }: { email: string; disabled?: boolean; onConfirm: (typed: string) => Promise<boolean> }) {
  const { t } = useTranslation('account');
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const close = () => { setOpen(false); setTyped(''); setError(undefined); };
  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (typed.trim().toLowerCase() !== email.toLowerCase()) { setError(t('privacy.delete.mismatch')); return; }
    setBusy(true);
    const ok = await onConfirm(typed.trim());
    setBusy(false);
    if (ok) close();
  };
  return (
    <section className={css.danger} aria-labelledby="danger-title" data-testid="danger-zone">
      <h2 id="danger-title">{t('privacy.delete.title')}</h2>
      <p>{t('privacy.delete.explain')}</p>
      <ul>
        <li>{t('privacy.delete.what1')}</li>
        <li>{t('privacy.delete.what2')}</li>
        <li>{t('privacy.delete.what3')}</li>
      </ul>
      <div><Button variant="destructive" disabled={disabled} onClick={() => setOpen(true)}>{t('privacy.delete.start')}</Button></div>
      <Modal open={open} onClose={close} role="alertdialog" title={t('privacy.delete.confirmTitle')}
        footer={<><Button variant="quiet" autoFocus onClick={close}>{t('classes.cancel')}</Button>
          <Button variant="destructive" disabled={busy} onClick={() => void submit()} data-testid="confirm-delete">{t('privacy.delete.confirm')}</Button></>}>
        <form onSubmit={(e) => void submit(e)} noValidate>
          <p>{t('privacy.delete.confirmBody')}</p>
          <TextField label={t('privacy.delete.typeEmail', { email })} value={typed} onChange={setTyped} autoComplete="off" error={error} maxLength={254} />
        </form>
      </Modal>
    </section>
  );
}
