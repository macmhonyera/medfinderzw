import { useQuery } from '@tanstack/react-query';
import { searchService } from '@/services/search.service';
import { SearchParams, SearchResponse } from '@/types';

/**
 * React Query hook for the drug search endpoint.
 *
 * Only fires when `params` is non-null and the query string is at least 2 chars.
 * Results are cached for 30 seconds — fast enough for sequential filter changes.
 */
export function useSearch(params: SearchParams | null) {
  return useQuery<SearchResponse, Error>({
    queryKey: ['search', params],
    queryFn: () => searchService.search(params!),
    enabled: !!params && params.query.trim().length >= 2,
    staleTime: 30_000,
    // Don't show stale results while refetching; show spinner instead
    placeholderData: undefined,
  });
}
