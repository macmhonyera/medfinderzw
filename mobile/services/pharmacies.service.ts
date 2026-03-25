import { api } from '@/lib/api';
import { Pharmacy, InventoryItemFull } from '@/types';

export const pharmaciesService = {
  getById: async (id: string): Promise<Pharmacy & { reviews: any[]; _count: { reviews: number } }> => {
    const res = await api.get(`/pharmacies/${id}`);
    return res.data;
  },

  getInventory: async (pharmacyId: string): Promise<InventoryItemFull[]> => {
    const res = await api.get(`/pharmacies/${pharmacyId}/inventory`);
    return res.data;
  },
};
