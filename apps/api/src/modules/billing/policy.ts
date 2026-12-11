import type { SubscriptionState } from '@poiana/shared';

/**
 * The small rules of billing (doc 18 §4, §8; proposals, DECISIONS.md D-090). An adult has at most one subscription
 * that is not over, so a second checkout goes to the portal instead; prices are asked of the provider at most every
 * ten minutes; a licence's dates are whole days in UTC, from the first day's start to the last day's end.
 */
export const LIVE_STATES: readonly SubscriptionState[] = ['pending', 'active', 'canceling', 'past_due'];
export const PRICE_CACHE_MS = 10 * 60_000;

export const dayStart = (isoDate: string) => new Date(`${isoDate}T00:00:00.000Z`);
export const dayEnd = (isoDate: string) => new Date(dayStart(isoDate).getTime() + 86_400_000);
