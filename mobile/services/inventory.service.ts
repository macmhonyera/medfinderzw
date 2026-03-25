import { api } from '@/lib/api';
import { InventoryItemFull, MyPharmacy, DrugCatalogItem } from '@/types';

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface UpsertInventoryDto {
  drugId:        string;
  brandName?:    string;
  form:          string;
  strength:      string;
  packSize:      number;
  unit?:         string;
  pricePerPack:  number;
  quantityPacks: number;
  inStock?:      boolean;
  expiryYear?:   number;
  expiryMonth?:  number;
  reason?:       string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const inventoryService = {
  /** GET /pharmacies/my — pharmacies + branches where I am staff */
  myPharmacies: async (): Promise<MyPharmacy[]> => {
    const res = await api.get<MyPharmacy[]>('/pharmacies/my');
    return res.data;
  },

  /** GET /pharmacies/:pharmacyId/branches/:branchId/inventory?all=true */
  list: async (pharmacyId: string, branchId: string): Promise<InventoryItemFull[]> => {
    const res = await api.get<InventoryItemFull[]>(
      `/pharmacies/${pharmacyId}/branches/${branchId}/inventory`,
      { params: { all: true } },
    );
    return res.data;
  },

  /** PUT /pharmacies/:pharmacyId/branches/:branchId/inventory — upsert */
  upsert: async (
    pharmacyId: string,
    branchId: string,
    dto: UpsertInventoryDto,
  ): Promise<InventoryItemFull> => {
    const res = await api.put<InventoryItemFull>(
      `/pharmacies/${pharmacyId}/branches/${branchId}/inventory`,
      dto,
    );
    return res.data;
  },

  /** PATCH /pharmacies/:pharmacyId/branches/:branchId/inventory/:itemId/stock */
  toggleStock: async (
    pharmacyId: string,
    branchId: string,
    itemId: string,
    inStock: boolean,
    reason?: string,
  ): Promise<InventoryItemFull> => {
    const res = await api.patch<InventoryItemFull>(
      `/pharmacies/${pharmacyId}/branches/${branchId}/inventory/${itemId}/stock`,
      { inStock, ...(reason ? { reason } : {}) },
    );
    return res.data;
  },

  /** DELETE /pharmacies/:pharmacyId/branches/:branchId/inventory/:itemId (soft delete) */
  remove: async (pharmacyId: string, branchId: string, itemId: string): Promise<void> => {
    await api.delete(
      `/pharmacies/${pharmacyId}/branches/${branchId}/inventory/${itemId}`,
    );
  },

  /** GET /drugs?q=... → { items: DrugCatalogItem[] } */
  searchDrugs: async (q: string): Promise<DrugCatalogItem[]> => {
    const res = await api.get<{ items: DrugCatalogItem[] }>('/drugs', {
      params: { q, limit: 20 },
    });
    return res.data.items;
  },
};
