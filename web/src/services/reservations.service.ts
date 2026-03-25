import { api } from '@/lib/api';
import type { Reservation } from '@/types';

export const reservationsService = {
  // GET /reservations/all — all active reservations across all managed branches
  listAll: async (): Promise<Reservation[]> => {
    const res = await api.get<Reservation[]>('/reservations/all');
    return res.data;
  },

  // GET /reservations/branch/:branchId
  list: async (
    _pharmacyId: string,
    branchId:    string,
  ): Promise<Reservation[]> => {
    const res = await api.get<Reservation[]>(`/reservations/branch/${branchId}`);
    return res.data;
  },

  // POST /reservations/:id/respond  { action: 'CONFIRMED'|'DECLINED'|'INFO', message? }
  respond: async (
    _pharmacyId:   string,
    _branchId:     string,
    reservationId: string,
    action:        'CONFIRMED' | 'DECLINED' | 'INFO',
    message?:      string,
  ): Promise<void> => {
    await api.post(`/reservations/${reservationId}/respond`, { action, message });
  },

  // PATCH /reservations/:id/ready
  markReady: async (
    _pharmacyId:   string,
    _branchId:     string,
    reservationId: string,
  ): Promise<void> => {
    await api.patch(`/reservations/${reservationId}/ready`);
  },

  // PATCH /reservations/:id/collected
  markCollected: async (
    _pharmacyId:   string,
    _branchId:     string,
    reservationId: string,
  ): Promise<void> => {
    await api.patch(`/reservations/${reservationId}/collected`);
  },
};
