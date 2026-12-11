import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { queryClient } from '@/platform/api/queryClient';

/** What every adult screen needs around it (doc 20 §4.3): the query client. Loaded with the adult area only. */
export function AdultProviders({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
