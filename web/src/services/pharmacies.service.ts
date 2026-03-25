import { api } from '@/lib/api';
import type { MyPharmacy, PendingPharmacy } from '@/types';

export const pharmaciesService = {
  getPharmacy: async (id: string): Promise<MyPharmacy> => {
    const res = await api.get<MyPharmacy>(`/pharmacies/${id}`);
    return res.data;
  },

  updatePharmacy: async (
    id: string,
    payload: { name?: string; legalName?: string; description?: string; website?: string; logoUrl?: string },
  ): Promise<MyPharmacy> => {
    const res = await api.patch<MyPharmacy>(`/pharmacies/${id}`, payload);
    return res.data;
  },

  updateBranch: async (
    pharmacyId: string,
    branchId:   string,
    payload: {
      phone?: string; whatsapp?: string; email?: string;
      openingTime?: string; closingTime?: string; isOpen24h?: boolean;
      paymentMethods?: string[]; acceptedMedicalAids?: string[];
      latitude?: number; longitude?: number;
      address?: string; suburb?: string; city?: string;
    },
  ) => {
    const res = await api.patch(`/pharmacies/${pharmacyId}/branches/${branchId}`, payload);
    return res.data;
  },

  regenerateWebhookKey: async (pharmacyId: string, branchId: string) => {
    const res = await api.post<{ id: string; name: string; webhookKey: string }>(
      `/pharmacies/${pharmacyId}/branches/${branchId}/webhook-key`,
    );
    return res.data;
  },

  getPending: async (): Promise<PendingPharmacy[]> => {
    const res = await api.get<PendingPharmacy[]>('/pharmacies/pending');
    return res.data;
  },

  approve: async (id: string) => {
    const res = await api.patch(`/pharmacies/${id}/approve`);
    return res.data;
  },

  reject: async (id: string) => {
    const res = await api.patch(`/pharmacies/${id}/reject`);
    return res.data;
  },

  onboard: async (payload: {
    user: { email: string; firstName: string; lastName: string; password: string; phone?: string };
    pharmacy: {
      name: string; legalName?: string; description?: string;
      address: string; suburb?: string; city: string;
      phone: string; whatsapp?: string; email?: string;
      latitude: number; longitude: number; registrationNote?: string;
    };
  }) => {
    const res = await api.post('/auth/pharmacy-onboard', payload);
    return res.data;
  },

  importCsv: async (pharmacyId: string, branchId: string, csv: string) => {
    const res = await api.post<{ imported: number; skipped: string[]; errors: string[] }>(
      `/pharmacies/${pharmacyId}/branches/${branchId}/inventory/import`,
      { csv },
    );
    return res.data;
  },
};
