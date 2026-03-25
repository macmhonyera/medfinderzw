import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryService } from '@/services/inventory.service';
import { reservationsService } from '@/services/reservations.service';
import type { MyPharmacy, Reservation } from '@/types';
import { STATUS_LABELS, STATUS_COLORS } from '@/types';
import toast from 'react-hot-toast';

type FilterTab = 'ALL' | 'PENDING' | 'CONFIRMED' | 'READY' | 'COLLECTED' | 'DECLINED' | 'CANCELLED';

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'ALL',       label: 'All' },
  { id: 'PENDING',   label: 'Pending' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'READY',     label: 'Ready' },
  { id: 'COLLECTED', label: 'Collected' },
  { id: 'DECLINED',  label: 'Declined' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

function ActionButton({ label, onClick, variant }: {
  label: string; onClick: () => void;
  variant: 'green' | 'blue' | 'red' | 'gray';
}) {
  const cls = {
    green: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-200',
    blue:  'bg-blue-100 text-blue-800 hover:bg-blue-200 border border-blue-200',
    red:   'bg-red-100 text-red-700 hover:bg-red-200 border border-red-200',
    gray:  'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200',
  }[variant];
  return (
    <button onClick={onClick} className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${cls}`}>
      {label}
    </button>
  );
}

export function ReservationsPage() {
  const qc = useQueryClient();

  // Load pharmacies for branch selector labels
  const { data: pharmacies } = useQuery<MyPharmacy[]>({
    queryKey: ['my-pharmacies'],
    queryFn:  inventoryService.myPharmacies,
    staleTime: 60_000,
  });

  const branches = useMemo(
    () => pharmacies?.flatMap((p) => p.branches.map((b) => ({ ...b, pharmacyId: p.id, pharmacyName: p.name }))) ?? [],
    [pharmacies],
  );

  // 'ALL_BRANCHES' means no branch filter — show everything
  const [selectedBranchId, setSelectedBranchId] = useState<string | 'ALL_BRANCHES'>('ALL_BRANCHES');
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [search,   setSearch]    = useState('');
  const [expanded, setExpanded]  = useState<string | null>(null);

  const queryKey = ['reservations-all'];

  // Single query fetching all active reservations across all managed branches
  const { data: allReservations = [], isLoading } = useQuery<Reservation[]>({
    queryKey,
    queryFn:         reservationsService.listAll,
    refetchInterval: 30_000,
  });

  const onSuccess = () => { qc.invalidateQueries({ queryKey }); toast.success('Updated'); };
  const onError   = () => toast.error('Action failed');

  const confirmMutation = useMutation({ mutationFn: (id: string) => reservationsService.respond('', '', id, 'CONFIRMED'), onSuccess, onError });
  const declineMutation = useMutation({ mutationFn: (id: string) => reservationsService.respond('', '', id, 'DECLINED'),  onSuccess, onError });
  const readyMutation   = useMutation({ mutationFn: (id: string) => reservationsService.markReady('', '', id),            onSuccess, onError });
  const collectMutation = useMutation({ mutationFn: (id: string) => reservationsService.markCollected('', '', id),        onSuccess, onError });

  const displayed = useMemo(() => {
    let list = allReservations;
    if (selectedBranchId !== 'ALL_BRANCHES') list = list.filter((r) => r.branchId === selectedBranchId);
    if (activeTab !== 'ALL') list = list.filter((r) => r.status === activeTab);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.inventoryItem.drug.name.toLowerCase().includes(q) ||
          `${r.user.firstName} ${r.user.lastName}`.toLowerCase().includes(q) ||
          (r.user.phone ?? '').toLowerCase().includes(q),
      );
    }
    return list;
  }, [allReservations, selectedBranchId, activeTab, search]);

  const counts = useMemo(() => {
    const base = selectedBranchId === 'ALL_BRANCHES'
      ? allReservations
      : allReservations.filter((r) => r.branchId === selectedBranchId);
    const map: Partial<Record<FilterTab, number>> = { ALL: base.length };
    for (const r of base) map[r.status as FilterTab] = (map[r.status as FilterTab] ?? 0) + 1;
    return map;
  }, [allReservations, selectedBranchId]);

  const pendingCount = allReservations.filter((r) => r.status === 'PENDING').length;

  function getActions(r: Reservation) {
    switch (r.status) {
      case 'PENDING':
        return (
          <>
            <ActionButton label="Confirm" variant="green" onClick={() => confirmMutation.mutate(r.id)} />
            <ActionButton label="Decline" variant="red"   onClick={() => declineMutation.mutate(r.id)} />
          </>
        );
      case 'CONFIRMED':
        return <ActionButton label="Mark Ready" variant="blue" onClick={() => readyMutation.mutate(r.id)} />;
      case 'READY':
        return <ActionButton label="Collected" variant="green" onClick={() => collectMutation.mutate(r.id)} />;
      default:
        return null;
    }
  }

  const selectedBranchLabel = selectedBranchId === 'ALL_BRANCHES'
    ? 'All branches'
    : branches.find((b) => b.id === selectedBranchId)?.name ?? '…';

  return (
    <div className="p-8 w-full space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-gray-400 font-medium">{selectedBranchLabel}</p>
        {pendingCount > 0 && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            {pendingCount} pending action{pendingCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Branch selector */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setSelectedBranchId('ALL_BRANCHES')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
            selectedBranchId === 'ALL_BRANCHES'
              ? 'bg-primary-700 text-white border-primary-700 shadow-sm'
              : 'bg-white text-gray-600 border-gray-200 hover:border-primary-400'
          }`}
        >
          All branches
          <span className="ml-1.5 text-xs opacity-70">({allReservations.length})</span>
        </button>
        {branches.map((b) => {
          const cnt = allReservations.filter((r) => r.branchId === b.id).length;
          return (
            <button
              key={b.id}
              onClick={() => setSelectedBranchId(b.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                selectedBranchId === b.id
                  ? 'bg-primary-700 text-white border-primary-700 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-primary-400'
              }`}
            >
              {b.name}
              {cnt > 0 && (
                <span className="ml-1.5 text-xs opacity-70">({cnt})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filters + search */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1 overflow-x-auto shrink-0">
          {FILTER_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeTab === t.id ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {t.label}
              {counts[t.id] !== undefined && (
                <span className={`ml-1.5 ${activeTab === t.id ? 'opacity-70' : 'text-gray-400'}`}>
                  {counts[t.id]}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="relative flex-1 w-full">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search drug or patient…"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition shadow-sm"
          />
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : displayed.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-500">No reservations found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {displayed.map((r) => (
              <div key={r.id} className="hover:bg-gray-50/60 transition-colors">
                <div className="px-6 py-4 flex items-center gap-4">
                  {/* Drug */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {r.inventoryItem.drug.name}
                      <span className="ml-1.5 font-normal text-gray-400 text-xs">{r.inventoryItem.strength}</span>
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {r.quantityPacks} pack{r.quantityPacks !== 1 ? 's' : ''} · ${parseFloat(r.priceSnapshot).toFixed(2)} each
                    </p>
                    {/* Branch label when viewing all branches */}
                    {selectedBranchId === 'ALL_BRANCHES' && (
                      <p className="text-xs text-primary-600 font-medium mt-0.5">{r.branch.name}</p>
                    )}
                  </div>

                  {/* Patient */}
                  <div className="hidden sm:block w-36 shrink-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{r.user.firstName} {r.user.lastName}</p>
                    <p className="text-xs text-gray-400 truncate">{r.user.phone ?? r.user.email}</p>
                  </div>

                  {/* Status */}
                  <span className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[r.status]}`}>
                    {STATUS_LABELS[r.status]}
                  </span>

                  {/* Date */}
                  <span className="hidden md:block text-xs text-gray-400 shrink-0 w-16 text-right">
                    {new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {getActions(r)}
                    <button
                      onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                      className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition"
                      title="Details"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d={expanded === r.id ? 'M4.5 15.75l7.5-7.5 7.5 7.5' : 'M19.5 8.25l-7.5 7.5-7.5-7.5'} />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Expanded */}
                {expanded === r.id && (
                  <div className="px-6 pb-5 pt-0 bg-gray-50/70 border-t border-gray-100">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs pt-4">
                      <div>
                        <p className="font-semibold text-gray-400 uppercase tracking-widest mb-1.5">Patient</p>
                        <p className="font-semibold text-gray-800">{r.user.firstName} {r.user.lastName}</p>
                        <p className="text-gray-500 mt-0.5">{r.user.email}</p>
                        {r.user.phone && <p className="text-gray-500">{r.user.phone}</p>}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-400 uppercase tracking-widest mb-1.5">Medicine</p>
                        <p className="font-semibold text-gray-800">{r.inventoryItem.drug.name}</p>
                        <p className="text-gray-500 mt-0.5">{r.inventoryItem.strength}</p>
                        <p className="text-gray-500">{r.inventoryItem.packSize} {r.inventoryItem.unit}s/pack</p>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-400 uppercase tracking-widest mb-1.5">Order</p>
                        <p className="font-semibold text-gray-800">{r.quantityPacks} pack{r.quantityPacks !== 1 ? 's' : ''}</p>
                        <p className="text-gray-500 mt-0.5">${(parseFloat(r.priceSnapshot) * r.quantityPacks).toFixed(2)} total</p>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-400 uppercase tracking-widest mb-1.5">Timeline</p>
                        <p className="font-semibold text-gray-800">Created {new Date(r.createdAt).toLocaleDateString()}</p>
                        <p className="text-gray-500 mt-0.5">Expires {new Date(r.expiresAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    {r.notes && (
                      <div className="mt-4 pt-3 border-t border-gray-200">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Patient notes</p>
                        <p className="text-sm text-gray-700">{r.notes}</p>
                      </div>
                    )}
                    {r.response && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Pharmacy response</p>
                        <p className="text-sm text-gray-700">{r.response.action}{r.response.message ? ` — ${r.response.message}` : ''}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 text-right font-medium">{displayed.length} of {allReservations.length} reservations</p>
    </div>
  );
}
