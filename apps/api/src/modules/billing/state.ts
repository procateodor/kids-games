import { GRACE_DAYS, type SubscriptionState } from '@poiana/shared';

/**
 * The subscription state machine (doc 18 §4, §9). Doc 18 is not in the plan received; the states and the grace period
 * are proposals (DECISIONS.md D-090). The provider's status decides the next state; our record moves only along the
 * transitions below, and `ended` is final: a new subscription is a new record.
 *
 *   pending ──► active ◄──► canceling
 *      │          ▲  │          │
 *      │          │  ▼          │
 *      │       past_due ────────┤
 *      ▼                        ▼
 *    ended ◄────────────────── (all)
 */
export const PROVIDER_STATUSES = ['incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused'] as const;
export type ProviderStatus = (typeof PROVIDER_STATUSES)[number];

export const TRANSITIONS: Readonly<Record<SubscriptionState, readonly SubscriptionState[]>> = {
  pending: ['pending', 'active', 'canceling', 'past_due', 'ended'],
  active: ['active', 'canceling', 'past_due', 'ended'],
  canceling: ['canceling', 'active', 'past_due', 'ended'],
  past_due: ['past_due', 'active', 'canceling', 'ended'],
  ended: ['ended'],
};

/** What the provider's status and its cancel-at-period-end flag mean for us. */
export function stateOf(status: ProviderStatus, cancelAtPeriodEnd: boolean): SubscriptionState {
  switch (status) {
    case 'incomplete': return 'pending';
    case 'trialing':
    case 'active': return cancelAtPeriodEnd ? 'canceling' : 'active';
    case 'past_due': return 'past_due';
    // A paused subscription gives nothing; it is not final at the provider, so it waits like an unpaid first invoice.
    case 'paused': return 'pending';
    case 'incomplete_expired':
    case 'canceled':
    case 'unpaid': return 'ended';
  }
}

/** The next state from the current one; a move the machine does not allow leaves the state as it is. */
export function transition(current: SubscriptionState | null, next: SubscriptionState): { state: SubscriptionState; allowed: boolean } {
  if (current === null) return { state: next, allowed: true };
  const allowed = TRANSITIONS[current].includes(next);
  return { state: allowed ? next : current, allowed };
}

/**
 * Until when the plan's capabilities last (doc 18 §9): the paid period's end; with a failed renewal, a grace period
 * after it; nothing before the first payment; for an ended subscription, the moment it ended, never later than the
 * period that was paid for. Never an error screen for a child: when access ends the levels simply lock again.
 */
export function accessUntil(state: SubscriptionState, periodEnd: Date, endedAt: Date | null): Date | null {
  switch (state) {
    case 'pending': return null;
    case 'active':
    case 'canceling': return periodEnd;
    case 'past_due': return new Date(periodEnd.getTime() + GRACE_DAYS * 86_400_000);
    case 'ended': return endedAt && endedAt < periodEnd ? endedAt : periodEnd;
  }
}

/**
 * Whether an event created at `eventAt` is newer than what the record holds. Events created in the same second are
 * ordered by how far along the machine they lead, so a replay in any order ends in the same state.
 */
const RANK: Record<SubscriptionState, number> = { pending: 0, active: 1, past_due: 2, canceling: 3, ended: 4 };
export function isNewer(eventAt: Date, state: SubscriptionState, record: { eventAt: Date; state: SubscriptionState } | null): boolean {
  if (!record) return true;
  if (eventAt.getTime() !== record.eventAt.getTime()) return eventAt > record.eventAt;
  return RANK[state] >= RANK[record.state];
}
