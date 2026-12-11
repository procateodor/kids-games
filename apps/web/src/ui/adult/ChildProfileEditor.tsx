import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { AGE_BANDS, AVATARS, NICKNAME_MAX, type ChildCreate } from '@poiana/shared';
import { Button } from '../Button';
import { Sticker } from '../Sticker';
import { ChoiceList } from './ChoiceList';
import { FormTextField } from './formBindings';
import css from './adult.module.css';

const profileForm = z.object({
  nickname: z.string().trim().min(1, 'errors.required').max(NICKNAME_MAX, 'errors.nicknameLong').regex(/^\p{L}+(?:[ '’-]\p{L}+)*$/u, 'errors.nicknameChars'),
  avatar: z.enum(AVATARS),
  ageBand: z.enum(AGE_BANDS),
});

/**
 * A child profile has three fields and nothing else (doc 17 §6): a nickname (not a full name), an avatar from the
 * sticker art (never an upload) and an age band.
 */
export function ChildProfileEditor({ initial, submitLabel, onSubmit, onCancel }: {
  initial?: ChildCreate; submitLabel: string; onSubmit: (v: ChildCreate) => Promise<boolean>; onCancel?: () => void;
}) {
  const { t } = useTranslation('account');
  const form = useForm<ChildCreate>({ resolver: zodResolver(profileForm), defaultValues: initial ?? { nickname: '', avatar: AVATARS[0], ageBand: '5-6' } });
  const [avatar, ageBand] = useWatch({ control: form.control, name: ['avatar', 'ageBand'] });
  const submit = form.handleSubmit(async (v) => { if (await onSubmit(v) && !initial) form.reset(); });
  return (
    <form className={css.choices} onSubmit={(e) => void submit(e)} noValidate data-testid="child-editor">
      <FormTextField control={form.control} name="nickname" label={t('children.nickname')} helper={t('children.nicknameHelper')} maxLength={NICKNAME_MAX} autoComplete="off" />
      <ChoiceList legend={t('children.avatar')} value={avatar} onChange={(v) => form.setValue('avatar', v)} columns
        choices={AVATARS.map((a) => ({ value: a, label: t(`children.avatars.${a.split('/')[0]!}` as 'children.avatars.apple'), media: <Sticker id={a} size={40} /> }))} />
      <ChoiceList legend={t('children.ageBand')} value={ageBand} onChange={(v) => form.setValue('ageBand', v)} columns
        choices={AGE_BANDS.map((b) => ({ value: b, label: t('children.years', { band: b.replace('-', '–') }) }))} />
      <div className={css.actions}>
        {onCancel && <Button variant="quiet" onClick={onCancel}>{t('classes.cancel')}</Button>}
        <Button type="submit" disabled={form.formState.isSubmitting}>{submitLabel}</Button>
      </div>
    </form>
  );
}
