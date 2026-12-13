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
import { AdultProviders } from './AdultProviders';
import { AdultScope } from './AdultScope';
import { SyncStatusView } from '../SyncStatusBadge';
import { ChildProfileEditor } from './ChildProfileEditor';
import { ChoiceList } from './ChoiceList';
import { DeviceList } from './DeviceList';
import { InviteDialog } from './InviteDialog';
import { MemberTable } from './MemberTable';
import { PairingCode } from './PairingCode';
import { PLAN_IDS, PLANS } from '@poiana/shared';
import { PlanCard } from '@/screens/account/components/PlanCard';
import { OfflinePackButton } from '@/screens/account/components/OfflinePackButton';
import cards from '@/screens/account/components/components.module.css';
import { Classes, CLASSES_KEY } from '@/screens/account/Classes';
import { queryClient } from '@/platform/api/queryClient';
import { useSession } from '@/platform/session/sessionStore';
import { ME_KEY } from '@/platform/session/useMe';
import { Subscription } from '@/screens/account/Subscription';
import { SUBSCRIPTION_KEY } from '@/screens/account/Plans';
import { SchoolRequests } from '@/screens/admin/SchoolRequests';
import { Webhooks } from '@/screens/admin/Webhooks';
import { DangerZone } from '@/screens/account/components/DangerZone';
import type { SubscriptionView, SchoolRequestView, WebhookEventView } from '@poiana/shared';

/**
 * The adult area's components (doc 22 §7), inside an AdultScope as in the adult area (paper buttons, D-105). The
 * workbench has no platform build, so the `account` catalogue is added here; nothing in these stories calls the API.
 */
function WithAccountCatalogue({ children }: { children: ReactNode }) {
  const i18n = getI18n();
  if (!i18n.hasResourceBundle('ro', 'account')) {
    i18n.addResourceBundle('ro', 'account', roAccount);
    i18n.addResourceBundle('en', 'account', enAccount);
  }
  // As in the adult area: an AdultScope, so every button is paper (D-105).
  return <MemoryRouter><AdultScope>{children}</AdultScope></MemoryRouter>;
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

/** The three sync states of the header badge (doc 10 §7.2), each with an icon and words. */
export const SyncStatus: StoryObj = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      <SyncStatusView state="synced" /><SyncStatusView state="waiting" /><SyncStatusView state="unreachable" />
    </div>
  ),
};

/** The classes screen with two classes, one archived; the list is seeded, so nothing is fetched. */
function ClassList() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    useSession.setState({ profile: { id: 'u1', name: 'Ana Pop', locale: 'ro', emailVerified: true, twoFactorEnabled: false } });
    queryClient.setQueryDefaults(CLASSES_KEY, { staleTime: Infinity });
    queryClient.setQueryData(CLASSES_KEY, {
      capabilities: { multiple: false },
      classes: [
        { id: '0190a3b4-0000-7000-8000-000000000001', name: 'Grupa mare', archived: false, createdAt: '2026-09-01T08:00:00.000Z', levelsCompleted: 7, lastActivityAt: '2026-12-01T10:00:00.000Z', org: null, manage: true },
        { id: '0190a3b4-0000-7000-8000-000000000002', name: 'Clasa a II-a B', archived: true, createdAt: '2025-09-01T08:00:00.000Z', levelsCompleted: 0, lastActivityAt: null, org: null, manage: true },
      ],
    });
    setReady(true);
  }, []);
  return ready ? <AdultProviders><main style={{ display: 'grid', gap: 24, maxWidth: 640 }}><Classes /></main></AdultProviders> : null;
}
export const ClassListStory: StoryObj = { name: 'Class list', render: () => <ClassList /> };

/** Phase 16: the board's code as read across a classroom, with the QR code of the approval address. */
export const Pairing: StoryObj = { render: () => <PairingCode code="K7M2QX" url="https://app.poiana.test/cont/asociaza?cod=K7M2QX" label="Codul tablei" /> };

function Choices() {
  const [v, setV] = useState<'a' | 'b' | 'c'>('a');
  return <ChoiceList legend="Joacă pentru" value={v} onChange={setV}
    choices={[{ value: 'a', label: 'Clasa a II-a B' }, { value: 'b', label: 'Grupa mare', detail: 'Școala Gimnazială nr. 1' }, { value: 'c', label: 'Albinuța', detail: 'profilul unui copil' }]} />;
}
export const Choice: StoryObj = { render: () => <Choices /> };

const fmt = (d: string) => new Intl.DateTimeFormat('ro-RO', { dateStyle: 'medium' }).format(new Date(d));
export const Devices: StoryObj = {
  render: () => (
    <DeviceList format={fmt} onRevoke={() => {}} devices={[
      { id: 'd1', name: 'Tabla din clasă', classId: 'c1', className: 'Clasa a II-a B', createdAt: '2027-02-01T08:00:00Z', lastSeenAt: '2027-03-01T09:30:00Z' },
      { id: 'd2', name: 'Tableta 1', classId: 'c2', className: 'Grupa mare', createdAt: '2027-02-10T08:00:00Z', lastSeenAt: '2027-02-28T12:00:00Z' },
    ]} />
  ),
};

const members = [
  { id: 'm1', userId: 'u1', name: 'Maria Pop', email: 'maria@scoala.test', role: 'owner' as const, joinedAt: '2027-01-01T08:00:00Z' },
  { id: 'm2', userId: 'u2', name: 'Dan Ionescu', email: 'dan@scoala.test', role: 'admin' as const, joinedAt: '2027-01-02T08:00:00Z' },
  { id: 'm3', userId: 'u3', name: 'Ioana Rus', email: 'ioana@scoala.test', role: 'teacher' as const, joinedAt: '2027-01-03T08:00:00Z' },
];
/** As the owner sees the school (addresses, actions) and as a teacher sees it (names only). */
export const Members: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 32 }}>
      <MemberTable members={members} manage selfId="u1" onRole={() => {}} onRemove={() => {}} />
      <MemberTable members={members.map((m) => ({ ...m, email: null }))} manage={false} selfId="u3" onRole={() => {}} onRemove={() => {}} />
    </div>
  ),
};

export const Invite: StoryObj = { render: () => <InviteDialog open onClose={() => {}} onInvite={() => Promise.resolve(true)} /> };

export const ChildProfile: StoryObj = {
  name: 'Child profile',
  render: () => <ChildProfileEditor submitLabel="Creează profilul" onSubmit={() => Promise.resolve(true)} />,
};

/** `/planuri`'s cards (doc 22 §7): proposals, „Preț de stabilit”, no way to buy. */
export const PlanCards: StoryObj = {
  name: 'Plan cards',
  render: () => <div className={cards.cards}>{PLAN_IDS.map((id) => <PlanCard key={id} plan={PLANS[id]} current={id === 'family'} />)}</div>,
};

/** „Descarcă pentru offline”, before anything is saved (doc 18 §6). */
export const OfflinePack: StoryObj = {
  name: 'Offline pack',
  render: () => <OfflinePackButton format={(at) => new Date(at).toISOString().slice(0, 10)} />,
};

/**
 * Phase 18: a card that can be bought shows the total, the renewal period and how to cancel before the button. The
 * amounts are placeholders for the workbench only; real prices come from the provider.
 */
export const PlanCardsPriced: StoryObj = {
  name: 'Plan cards with a price',
  render: () => (
    <div className={cards.cards}>
      <PlanCard plan={PLANS.free} current />
      <PlanCard plan={PLANS.family} price={{ amount: 1234, currency: 'ron', interval: 'month' }} />
      <PlanCard plan={PLANS.teacher} price={{ amount: 12340, currency: 'ron', interval: 'year' }} />
      <PlanCard plan={PLANS.school} />
    </div>
  ),
};

const signedIn = (staff = false) => {
  useSession.setState({ profile: { id: 'u1', name: 'Ana Pop', locale: 'ro', emailVerified: true, twoFactorEnabled: staff } });
  queryClient.setQueryDefaults(ME_KEY, { staleTime: Infinity });
  queryClient.setQueryData(ME_KEY, { id: 'u1', name: 'Ana Pop', email: 'ana@poiana.test', emailVerified: true, locale: 'ro', twoFactorEnabled: staff, staff, createdAt: '2026-09-01T08:00:00.000Z' });
};

/** „Abonamentul meu” in each state our record can hold; the record is seeded, so nothing is fetched. */
function SubscriptionIn({ state }: { state: SubscriptionView['state'] }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    signedIn();
    queryClient.setQueryDefaults(SUBSCRIPTION_KEY, { staleTime: Infinity });
    queryClient.setQueryData(SUBSCRIPTION_KEY, { subscription: {
      plan: 'family', interval: 'month', state, currentPeriodEnd: '2027-01-10T08:00:00.000Z',
      accessUntil: state === 'pending' ? null : state === 'past_due' ? '2027-01-17T08:00:00.000Z' : '2027-01-10T08:00:00.000Z', portal: true,
    } satisfies SubscriptionView });
    setReady(true);
  }, [state]);
  return ready ? <AdultProviders><main style={{ display: 'grid', gap: 24, maxWidth: 640 }}><Subscription /></main></AdultProviders> : null;
}
export const SubscriptionActive: StoryObj = { name: 'Subscription: active', render: () => <SubscriptionIn state="active" /> };
export const SubscriptionPastDue: StoryObj = { name: 'Subscription: payment failed', render: () => <SubscriptionIn state="past_due" /> };
export const SubscriptionCanceling: StoryObj = { name: 'Subscription: cancelled, until the period ends', render: () => <SubscriptionIn state="canceling" /> };

/** The back office's school requests as staff with a second factor see them (doc 22 §10). */
function Requests() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    signedIn(true);
    const key = ['admin', 'requests', 'new'];
    queryClient.setQueryDefaults(key, { staleTime: Infinity });
    queryClient.setQueryData(key, { requests: [
      { id: 'r1', school: 'Școala Gimnazială nr. 1', city: 'Cluj-Napoca', contactName: 'Maria Pop', email: 'maria@scoala.test', role: 'director', teachers: 12, message: 'Pentru clasele primare.', status: 'new', createdAt: '2026-12-01T08:00:00.000Z' },
    ] satisfies SchoolRequestView[] });
    setReady(true);
  }, []);
  return ready ? <AdultProviders><main style={{ display: 'grid', gap: 24, maxWidth: 720 }}><SchoolRequests /></main></AdultProviders> : null;
}
export const BackOfficeRequests: StoryObj = { name: 'Back office: school requests', render: () => <Requests /> };

/** The back office's payment events: id, type and whether each was processed; never a payload (doc 22 §10). */
function WebhookLog() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    signedIn(true);
    const key = ['admin', 'webhooks', 'all'];
    queryClient.setQueryDefaults(key, { staleTime: Infinity });
    queryClient.setQueryData(key, { events: [
      { id: 'evt_2', type: 'invoice.payment_failed', receivedAt: '2026-12-02T09:30:00.000Z', processedAt: null },
      { id: 'evt_1', type: 'customer.subscription.created', receivedAt: '2026-12-01T08:00:00.000Z', processedAt: '2026-12-01T08:00:01.000Z' },
    ] satisfies WebhookEventView[], next: null });
    setReady(true);
  }, []);
  return ready ? <AdultProviders><main style={{ display: 'grid', gap: 24, maxWidth: 880 }}><Webhooks /></main></AdultProviders> : null;
}
export const BackOfficeWebhooks: StoryObj = { name: 'Back office: payment events', render: () => <WebhookLog /> };

/** `DangerZone` (doc 22 §7): explained first, confirmed by typing the account's own address. */
export const DangerZoneStory: StoryObj = {
  name: 'Danger zone',
  render: () => <main style={{ maxWidth: 640 }}><DangerZone email="ana@example.test" onConfirm={async () => true} /></main>,
};
