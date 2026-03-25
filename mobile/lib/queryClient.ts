import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Stale after 2 minutes — good balance for ZW network conditions
      staleTime: 2 * 60 * 1000,
      // Retry once on failure (connectivity may be intermittent)
      retry: 1,
      retryDelay: 2000,
    },
  },
});
