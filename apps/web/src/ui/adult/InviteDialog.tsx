import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Button } from '../Button';
import { Modal } from '../overlays/Modal';
import { ChoiceList } from './ChoiceList';
import { FormTextField } from './formBindings';
import css from './adult.module.css';

const inviteForm = z.object({
  email: z.string().trim().min(1, 'errors.required').max(254, 'errors.email').pipe(z.email('errors.email')),
  role: z.enum(['teacher', 'admin']),
});
export type InviteValues = z.infer<typeof inviteForm>;

/** Invite a colleague into the school (doc 22 §6): an address and a role; the invitation goes by e-mail. */
export function InviteDialog({ open, onClose, onInvite }: { open: boolean; onClose: () => void; onInvite: (v: InviteValues) => Promise<boolean> }) {
  const { t } = useTranslation('account');
  const form = useForm<InviteValues>({ resolver: zodResolver(inviteForm), defaultValues: { email: '', role: 'teacher' } });
  const role = useWatch({ control: form.control, name: 'role' });
  const submit = form.handleSubmit(async (v) => { if (await onInvite(v)) { form.reset(); onClose(); } });
  return (
    <Modal open={open} onClose={onClose} title={t('school.inviteTitle')}
      footer={<><Button variant="quiet" onClick={onClose}>{t('classes.cancel')}</Button><Button type="submit" form="invite-form" disabled={form.formState.isSubmitting}>{t('school.inviteSend')}</Button></>}>
      <form id="invite-form" className={css.choices} onSubmit={(e) => void submit(e)} noValidate>
        <FormTextField control={form.control} name="email" type="email" label={t('fields.email')} helper={t('school.inviteHelper')} autoComplete="off" maxLength={254} />
        <ChoiceList legend={t('school.role')} value={role} onChange={(v) => form.setValue('role', v)}
          choices={[{ value: 'teacher', label: t('school.roles.teacher'), detail: t('school.roleHelp.teacher') }, { value: 'admin', label: t('school.roles.admin'), detail: t('school.roleHelp.admin') }]} />
      </form>
    </Modal>
  );
}
