import { api } from '@/lib/api';
import { DrugSuggestionResult } from '@/types';

export const aiService = {
  /**
   * Sends symptoms (and optional category context) to the backend AI endpoint
   * which calls GPT-4o-mini via OpenRouter and returns relevant drug names.
   */
  suggestDrugs: async (
    symptoms: string,
    category?: string,
  ): Promise<DrugSuggestionResult> => {
    const res = await api.post<DrugSuggestionResult>('/ai/suggest', {
      symptoms,
      ...(category ? { category } : {}),
    });
    return res.data;
  },
};
