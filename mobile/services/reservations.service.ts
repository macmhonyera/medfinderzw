import { api } from '@/lib/api';
import { Reservation } from '@/types';

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface CreateReservationDto {
  branchId:        string;   // Required — backend validates item belongs to branch
  inventoryItemId: string;
  quantityPacks:   number;
  notes?:          string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const reservationsService = {
  create: async (dto: CreateReservationDto): Promise<Reservation> => {
    const res = await api.post<Reservation>('/reservations', dto);
    return res.data;
  },

  /** GET /reservations/my — all statuses, newest first */
  listMine: async (): Promise<Reservation[]> => {
    const res = await api.get<Reservation[]>('/reservations/my');
    return res.data;
  },

  /** GET /reservations/my/:id */
  findMine: async (id: string): Promise<Reservation> => {
    const res = await api.get<Reservation>(`/reservations/my/${id}`);
    return res.data;
  },

  /** PATCH /reservations/my/:id/cancel */
  cancel: async (id: string): Promise<Reservation> => {
    const res = await api.patch<Reservation>(`/reservations/my/${id}/cancel`);
    return res.data;
  },
};
