import { api } from '@/lib/api';
import type { DrugCatalogItem, InventoryItem, MyPharmacy, UpsertInventoryPayload } from '@/types';

export const inventoryService = {
  myPharmacies: async (): Promise<MyPharmacy[]> => {
    const res = await api.get<MyPharmacy[]>('/pharmacies/my');
    return res.data;
  },

  // ?all=true returns both in-stock and out-of-stock (pharmacist view)
  list: async (pharmacyId: string, branchId: string): Promise<InventoryItem[]> => {
    const res = await api.get<InventoryItem[]>(
      `/pharmacies/${pharmacyId}/branches/${branchId}/inventory`,
      { params: { all: true } },
    );
    return res.data;
  },

  // Backend uses PUT for upsert
  upsert: async (
    pharmacyId: string,
    branchId:   string,
    payload:    UpsertInventoryPayload,
  ): Promise<InventoryItem> => {
    const res = await api.put<InventoryItem>(
      `/pharmacies/${pharmacyId}/branches/${branchId}/inventory`,
      payload,
    );
    return res.data;
  },

  // Toggle endpoint is /:itemId/stock
  toggleStock: async (
    pharmacyId: string,
    branchId:   string,
    itemId:     string,
    inStock:    boolean,
  ): Promise<void> => {
    await api.patch(
      `/pharmacies/${pharmacyId}/branches/${branchId}/inventory/${itemId}/stock`,
      { inStock },
    );
  },

  remove: async (pharmacyId: string, branchId: string, itemId: string): Promise<void> => {
    await api.delete(`/pharmacies/${pharmacyId}/branches/${branchId}/inventory/${itemId}`);
  },

  // Drug catalogue search — param is 'q', endpoint is GET /drugs
  searchDrugs: async (query: string): Promise<DrugCatalogItem[]> => {
    const res = await api.get<{ items: DrugCatalogItem[]; total: number } | DrugCatalogItem[]>(
      '/drugs',
      { params: { q: query, limit: 20 } },
    );
    // Handle both paginated { items: [] } and plain array responses
    const data = res.data as any;
    return Array.isArray(data) ? data : (data.items ?? []);
  },

  dashboardStats: async (pharmacyId: string, branchId: string) => {
    const items = await inventoryService.list(pharmacyId, branchId);
    const total    = items.length;
    const inStock  = items.filter((i) => i.inStock).length;
    const outStock = items.filter((i) => !i.inStock).length;
    const lowStock = items.filter((i) => i.inStock && i.quantityPacks <= 5).length;
    return { total, inStock, outStock, lowStock, items };
  },
};
