import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pharmaciesService } from '@/services/pharmacies.service';
import type { PendingPharmacy } from '@/types';
import toast from 'react-hot-toast';

export function AdminPage() {
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data: pending = [], isLoading, refetch } = useQuery<PendingPharmacy[]>({
    queryKey: ['pending-pharmacies'],
    queryFn:  pharmaciesService.getPending,
    staleTime: 30_000,
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => pharmaciesService.approve(id),
    onSuccess: () => {
      toast.success('Pharmacy approved — they can now log in');
      qc.invalidateQueries({ queryKey: ['pending-pharmacies'] });
    },
    onError: () => toast.error('Failed to approve'),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => pharmaciesService.reject(id),
    onSuccess: () => {
      toast.success('Pharmacy rejected');
      qc.invalidateQueries({ queryKey: ['pending-pharmacies'] });
    },
    onError: () => toast.error('Failed to reject'),
  });

  const acting = (id: string) =>
    approveMutation.isPending || rejectMutation.isPending;

  return (
    <div className="p-8 w-full space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-400 font-medium">
            {pending.length} application{pending.length !== 1 ? 's' : ''} awaiting review
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 text-xs text-primary-700 font-semibold bg-primary-50 hover:bg-primary-100 px-3 py-2 rounded-lg transition"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center min-h-64">
          <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : pending.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
          <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-gray-700">All caught up</p>
          <p className="text-xs text-gray-400 mt-1">No pending pharmacy applications</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map((p) => {
            const owner = p.staff.find(s => s.isOwner);
            const branch = p.branches[0];
            const isOpen = expanded === p.id;

            return (
              <div key={p.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

                {/* Row */}
                <div
                  className="px-6 py-4 flex items-center gap-4 cursor-pointer hover:bg-gray-50/60 transition"
                  onClick={() => setExpanded(isOpen ? null : p.id)}
                >
                  <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900 truncate">{p.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">
                      {branch?.city} · {owner?.user.email ?? '—'}
                    </p>
                  </div>
                  <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border bg-amber-50 text-amber-700 border-amber-200">
                    Pending
                  </span>
                  <p className="text-xs text-gray-400 shrink-0 hidden sm:block">
                    {new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                  <svg
                    className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                  </svg>
                </div>

                {/* Expanded detail */}
                {isOpen && (
                  <div className="border-t border-gray-100 px-6 py-5 space-y-5">

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      {/* Pharmacy info */}
                      <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Pharmacy</p>
                        <dl className="space-y-1.5 text-sm">
                          <div className="flex gap-2"><dt className="text-gray-400 w-24 shrink-0">Name</dt><dd className="text-gray-800 font-medium">{p.name}</dd></div>
                          {p.legalName && <div className="flex gap-2"><dt className="text-gray-400 w-24 shrink-0">Legal name</dt><dd className="text-gray-800">{p.legalName}</dd></div>}
                          {branch && <>
                            <div className="flex gap-2"><dt className="text-gray-400 w-24 shrink-0">Address</dt><dd className="text-gray-800">{branch.address}</dd></div>
                            <div className="flex gap-2"><dt className="text-gray-400 w-24 shrink-0">City</dt><dd className="text-gray-800">{branch.city}</dd></div>
                            <div className="flex gap-2"><dt className="text-gray-400 w-24 shrink-0">Phone</dt><dd className="text-gray-800">{branch.phone}</dd></div>
                          </>}
                        </dl>
                      </div>
                      {/* Applicant info */}
                      <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Applicant</p>
                        {owner && (
                          <dl className="space-y-1.5 text-sm">
                            <div className="flex gap-2"><dt className="text-gray-400 w-24 shrink-0">Name</dt><dd className="text-gray-800 font-medium">{owner.user.firstName} {owner.user.lastName}</dd></div>
                            <div className="flex gap-2"><dt className="text-gray-400 w-24 shrink-0">Email</dt><dd className="text-gray-800">{owner.user.email}</dd></div>
                          </dl>
                        )}
                      </div>
                    </div>

                    {(p.description || p.registrationNote) && (
                      <div className="space-y-3">
                        {p.description && (
                          <div>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Description</p>
                            <p className="text-sm text-gray-700 leading-relaxed">{p.description}</p>
                          </div>
                        )}
                        {p.registrationNote && (
                          <div>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Note from Applicant</p>
                            <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 rounded-xl p-3 border border-gray-200">{p.registrationNote}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-3 pt-2">
                      <button
                        onClick={() => approveMutation.mutate(p.id)}
                        disabled={acting(p.id)}
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition disabled:opacity-60"
                      >
                        {approveMutation.isPending && approveMutation.variables === p.id ? (
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                        )}
                        Approve
                      </button>
                      <button
                        onClick={() => rejectMutation.mutate(p.id)}
                        disabled={acting(p.id)}
                        className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition disabled:opacity-60"
                      >
                        {rejectMutation.isPending && rejectMutation.variables === p.id ? (
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        )}
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
