import { api } from '@/lib/api';
import { SearchParams, SearchResponse, SearchHistoryEntry, MultiSearchParams, MultiDrugSearchResponse, AutocompleteResult } from '@/types';

export const searchService = {
  /**
   * Full intelligent search — returns up to 20 ranked results with parsed query
   * info, fallback suggestions, and out-of-stock counts.
   */
  search: async (params: SearchParams): Promise<SearchResponse> => {
    const res = await api.get<SearchResponse>('/search', { params });
    return res.data;
  },

  /**
   * Multi-drug search — finds pharmacies stocking multiple drugs at once.
   * Results sorted by match count DESC then distance ASC.
   */
  searchMulti: async (params: MultiSearchParams): Promise<MultiDrugSearchResponse> => {
    const res = await api.post<MultiDrugSearchResponse>('/search/multi', params);
    return res.data;
  },

  /** Get the authenticated user's recent search history (up to 50 entries). */
  getHistory: async (limit = 20): Promise<SearchHistoryEntry[]> => {
    const res = await api.get<SearchHistoryEntry[]>('/users/me/history', {
      params: { limit },
    });
    return res.data;
  },

  /** Delete a single history entry by ID. */
  deleteHistoryEntry: async (id: string): Promise<void> => {
    await api.delete(`/users/me/history/${id}`);
  },

  /** Clear all search history for the authenticated user. */
  clearHistory: async (): Promise<{ deleted: number }> => {
    const res = await api.delete<{ deleted: number }>('/users/me/history');
    return res.data;
  },

  /**
   * Drug-name autocomplete — returns matching drug names and brand aliases.
   * Fires for queries of 2+ characters; no location required.
   */
  autocomplete: async (q: string, limit = 8): Promise<AutocompleteResult[]> => {
    const res = await api.get<AutocompleteResult[]>('/search/autocomplete', {
      params: { q, limit },
    });
    return res.data;
  },
};
