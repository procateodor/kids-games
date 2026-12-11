import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import roAccount from '@poiana/i18n/locales/ro/platform/account.json';
import enAccount from '@poiana/i18n/locales/en/platform/account.json';
import { getI18n } from '@/platform/i18n/init';
import { AdultGate } from '@/screens/account/AdultGate';
import { AccountMenu } from './AccountMenu';
import { ConsentCheckbox } from './ConsentCheckbox';
import { ErrorBanner, StatusBanner } from './ErrorBanner';
import { FormTextField } from './formBindings';

/**
 * The adult area's components (doc 22 §7). The workbench has no platform build, so the `account` catalogue is added
 * here; nothing in these stories calls the API.
 */
function WithAccountCatalogue({ children }: { children: ReactNode }) {
  const i18n = getI18n();
  if (!i18n.hasResourceBundle('ro', 'account')) {
    i18n.addResourceBundle('ro', 'account', roAccount);
    i18n.addResourceBundle('en', 'account', enAccount);
  }
  return <MemoryRouter>{children}</MemoryRouter>;
}
const withAccount: Decorator = (Story) => <WithAccountCatalogue><Story /></WithAccountCatalogue>;

const meta: Meta = { title: 'Adult/Components', decorators: [withAccount] };
export default meta;

export const Gate: StoryObj = { render: () => <main><AdultGate /></main> };

export const Banners: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 640 }}>
      <ErrorBanner failure="invalidCredentials" />
      <ErrorBanner failure="locked" />
      <ErrorBanner failure="network" />
      <StatusBanner>Salvat.</StatusBanner>
      <StatusBanner tone="info">Ești offline.</StatusBanner>
    </div>
  ),
};

function Fields() {
  const { t } = useTranslation('account');
  const form = useForm({ defaultValues: { email: 'ana@', password: '' } });
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(true);
  useEffect(() => { form.setError('email', { message: 'errors.email' }); }, [form]);   // the invalid state
  return (
    <form style={{ display: 'grid', gap: 20, maxWidth: 480 }} noValidate>
      <FormTextField control={form.control} name="email" label={t('fields.email')} type="email" autoComplete="email" />
      <FormTextField control={form.control} name="password" label={t('fields.password')} helper={t('fields.passwordHelper')} type="password" autoComplete="new-password" />
      <ConsentCheckbox name="terms" label={t('create.acceptTerms')} note={t('create.documentPending')} checked={terms} onChange={setTerms} error={t('errors.accept')} />
      <ConsentCheckbox name="privacy" label={t('create.acceptPrivacy')} checked={privacy} onChange={setPrivacy} />
    </form>
  );
}
export const FormFields: StoryObj = { render: () => <Fields /> };

export const Menu: StoryObj = { render: () => <div style={{ display: 'flex', justifyContent: 'end' }}><AccountMenu name="Ana Pop" onAction={() => {}} /></div> };
