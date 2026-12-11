import { hc } from 'hono/client';
import { markOutdated } from '@/platform/version/outdated';
import type { AppType } from '@poiana/api';
import {
  problemDetails, type ChildCreate, type FeatureFlags, type PrivacyRequestStatus, type ProblemDetails, type SchoolRequestInput, type SchoolRequestStatus, type SyncRequest,
} from '@poiana/shared';

/**
 * The typed client of doc 16 §1.4: the only file that calls `hc`. The web imports the API's **type** only, so no
 * server code reaches the bundle (doc 15 §2), and none of `platform/api` is in the `off` build: it is reached only
 * through imports guarded by `import.meta.env.VITE_PLATFORM === 'on'` (doc 15 §3).
 */
export const api = hc<AppType>('/api/v1', {
  // Same origin: the session cookie travels by itself. Content-Type on every call: the origin guard refuses a non-GET
  // without it, a body-less DELETE included (doc 21 §2.3).
  headers: () => ({ 'X-Client-Version': __APP_RELEASE__, 'Content-Type': 'application/json' }),
  init: { credentials: 'same-origin' },
});

export class ApiError extends Error {
  constructor(readonly problem: ProblemDetails) { super(problem.code); }
  get code() { return this.problem.code; }
  get status() { return this.problem.status; }
}
/** The request never reached the API, or the answer was not ours (offline, captive portal, proxy error page). */
export class NetworkError extends Error {}

/** Turns a typed client call into data or a typed error. Query hooks use nothing else. */
export async function unwrap<R extends { ok: boolean; status: number; json(): Promise<unknown> }>(
  call: Promise<R>,
): Promise<R extends { ok: true; json(): Promise<infer T> } ? T : never> {
  let res: R;
  try { res = await call; } catch { throw new NetworkError('network'); }
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as never;
  const parsed = problemDetails.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw new NetworkError(`unexpected ${res.status}`);
  if (parsed.data.code === 'client.outdated') markOutdated();
  throw new ApiError(parsed.data);
}

export const fetchBootstrap = () => unwrap(api.bootstrap.$get({ query: {} }));

export const fetchMe = () => unwrap(api.me.$get());
export const patchMe = (json: { name?: string; locale?: 'ro' | 'en' }) => unwrap(api.me.$patch({ json }));

// Classes and sync (doc 13 Phase 15, doc 10 §7). Only `platform/sync` and the classes screen call these.
export const fetchClasses = () => unwrap(api.classes.$get());
export const createClass = (name: string) => unwrap(api.classes.$post({ json: { name } }));
export const patchClass = (id: string, json: { name?: string; archived?: boolean }) =>
  unwrap(api.classes[':id'].$patch({ param: { id }, json }));
export const fetchClassProgress = (id: string) => unwrap(api.classes[':id'].progress.$get({ param: { id } }));
export const postSync = (json: SyncRequest) => unwrap(api.sync.$post({ json }));

// Schools, child profiles and devices (doc 13 Phase 16).
export const fetchOrgs = () => unwrap(api.orgs.$get());
export const fetchOrg = (id: string) => unwrap(api.orgs[':id'].$get({ param: { id } }));
export const createOrgClass = (id: string, name: string) => unwrap(api.orgs[':id'].classes.$post({ param: { id }, json: { name } }));
export const fetchChildren = () => unwrap(api.children.$get());
export const createChild = (json: ChildCreate) => unwrap(api.children.$post({ json }));
export const patchChild = (id: string, json: Partial<ChildCreate>) => unwrap(api.children[':id'].$patch({ param: { id }, json }));
export const deleteChild = (id: string) => unwrap(api.children[':id'].$delete({ param: { id } }));
export const startPairing = () => unwrap(api.devices.pairings.$post());
export const claimPairing = (id: string, secret: string) => unwrap(api.devices.pairings[':id'].claim.$post({ param: { id }, json: { secret } }));
export const approvePairing = (json: { code: string; classId: string; name: string }) => unwrap(api.devices.$post({ json }));
export const fetchDevices = () => unwrap(api.devices.$get());
export const revokeDevice = (id: string) => unwrap(api.devices[':id'].$delete({ param: { id } }));
export const fetchDeviceSelf = () => unwrap(api.devices.self.$get());
export const unpairSelf = () => unwrap(api.devices.self.$delete());

// Phase 17: entitlements (doc 18 §2, §5, §9).
export const fetchEntitlements = () => unwrap(api.me.entitlements.$get());
export const fetchEntitlementKeys = () => unwrap(api.entitlements.keys.$get());
export const startTrialCall = () => unwrap(api.me.trial.$post());

// Phase 18: billing (doc 18 §4, §8) and the back office (doc 22 §10).
export const fetchBillingPlans = () => unwrap(api.billing.plans.$get());
export const startCheckoutCall = (lookupKey: string) => unwrap(api.billing.checkout.$post({ json: { lookupKey } }));
export const openPortalCall = () => unwrap(api.billing.portal.$post());
export const fetchSubscription = () => unwrap(api.me.subscription.$get());
export const sendSchoolRequest = (json: SchoolRequestInput) => unwrap(api.billing['school-requests'].$post({ json }));
export const adminRequests = (status?: SchoolRequestStatus) => unwrap(api.admin['school-requests'].$get({ query: status ? { status } : {} }));
export const adminSetRequest = (id: string, status: SchoolRequestStatus) => unwrap(api.admin['school-requests'][':id'].$patch({ param: { id }, json: { status } }));
export const adminOrgs = (q: string) => unwrap(api.admin.orgs.$get({ query: { q } }));
export const adminLicences = () => unwrap(api.admin.licences.$get());
export const adminCreateLicence = (json: { orgId: string; startsOn: string; endsOn: string; reference: string; requestId?: string }) => unwrap(api.admin.licences.$post({ json }));
export const adminChangeLicence = (id: string, json: { endsOn?: string; revoke?: true }) => unwrap(api.admin.licences[':id'].$patch({ param: { id }, json }));
export const adminGrants = () => unwrap(api.admin.grants.$get());
export const adminCreateGrant = (json: { email: string; plan: 'family' | 'teacher'; endsOn: string; reason: string }) => unwrap(api.admin.grants.$post({ json }));
export const adminRevokeGrant = (id: string) => unwrap(api.admin.grants[':id'].$delete({ param: { id } }));

// Phase 19: consents, the adult's own privacy requests, and the back office's second part (doc 22 §10).
export const fetchConsents = () => unwrap(api.me.consents.$get());
export const acceptConsentCall = (document: 'terms' | 'privacy') => unwrap(api.me.consents.$post({ json: { document } }));
export const fetchPrivacyRequests = () => unwrap(api.privacy.requests.$get());
export const requestExportCall = () => unwrap(api.privacy.export.$post());
export const requestDeletionCall = (email: string) => unwrap(api.privacy.delete.$post({ json: { email } }));
export const cancelDeletionCall = () => unwrap(api.privacy.delete.cancel.$post());
/** The export's address: a plain link, so the browser downloads the file itself with the session cookie. */
export const exportDownloadUrl = (id: string) => `/api/v1/privacy/requests/${encodeURIComponent(id)}/download`;
export const adminUsers = (q: string) => unwrap(api.admin.users.$get({ query: { q } }));
export const adminUser = (id: string) => unwrap(api.admin.users[':id'].$get({ param: { id } }));
export const adminEndSessions = (id: string) => unwrap(api.admin.users[':id'].sessions.end.$post({ param: { id } }));
export const adminReveal = (type: 'user' | 'school_request', id: string) => unwrap(api.admin.reveal.$post({ json: { type, id } }));
export const adminSchools = (q: string) => unwrap(api.admin.schools.$get({ query: q ? { q } : {} }));
export const adminSchool = (id: string) => unwrap(api.admin.schools[':id'].$get({ param: { id } }));
export const adminPrivacyRequests = (status?: PrivacyRequestStatus) => unwrap(api.admin['privacy-requests'].$get({ query: status ? { status } : {} }));
export const adminAudit = (query: { targetType?: string; targetId?: string; action?: string; before?: string }) => unwrap(api.admin.audit.$get({ query }));
export const adminWebhooks = (query: { before?: string; unprocessed?: '1' }) => unwrap(api.admin.webhooks.$get({ query }));
export const adminSwitches = () => unwrap(api.admin.switches.$get());
export const adminSetSwitches = (json: Partial<FeatureFlags>) => unwrap(api.admin.switches.$patch({ json }));
