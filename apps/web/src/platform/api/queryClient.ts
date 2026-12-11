import { QueryClient } from '@tanstack/react-query';
import { ApiError, NetworkError } from './client';

/**
 * TanStack Query settings of doc 16 §1.4: retry twice for a network failure or a 502–504, never for an `ApiError`
 * with another status; offline-first, so a query waits for the network instead of failing at once.
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: 'offlineFirst',
        staleTime: 30_000,
        retry: (count, err) => count < 2 && (err instanceof NetworkError || (err instanceof ApiError && err.status >= 502 && err.status <= 504)),
      },
      mutations: { networkMode: 'offlineFirst', retry: false },
    },
  });
}
export const queryClient = createQueryClient();
