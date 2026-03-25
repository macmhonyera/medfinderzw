import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { reservationsService } from '@/services/reservations.service';
import type { Reservation } from '@/types';
import { STATUS_COLORS, STATUS_LABELS } from '@/types';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins  < 1)  return 'just now';
  if (mins  < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [lastSeenCount, setLastSeenCount] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  const { data: reservations = [] } = useQuery<Reservation[]>({
    queryKey:        ['reservations-all'],
    queryFn:         reservationsService.listAll,
    refetchInterval: 30_000,
  });

  const pending   = reservations.filter((r) => r.status === 'PENDING');
  const unread    = Math.max(0, pending.length - lastSeenCount);
  const recent    = [...reservations].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  ).slice(0, 15);

  // Close panel when clicking outside
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  function handleOpen() {
    setOpen((v) => !v);
    setLastSeenCount(pending.length); // mark all as seen
  }

  function goToReservations() {
    setOpen(false);
    navigate('/reservations');
  }

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell button */}
      <button
        onClick={handleOpen}
        className="relative p-2 rounded-xl text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition"
        aria-label="Notifications"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Notifications</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                {pending.length > 0
                  ? `${pending.length} pending reservation${pending.length !== 1 ? 's' : ''} need action`
                  : 'All caught up'}
              </p>
            </div>
            {reservations.length > 0 && (
              <button
                onClick={goToReservations}
                className="text-xs font-semibold text-primary-600 hover:text-primary-700 transition"
              >
                View all →
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-50">
            {recent.length === 0 ? (
              <div className="py-12 text-center">
                <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-gray-400">No active reservations</p>
              </div>
            ) : (
              recent.map((r) => (
                <NotifRow key={r.id} r={r} onNavigate={goToReservations} />
              ))
            )}
          </div>

          {/* Footer */}
          {recent.length > 0 && (
            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
              <button
                onClick={goToReservations}
                className="w-full text-center text-xs font-semibold text-primary-600 hover:text-primary-700 transition"
              >
                Open Reservations dashboard
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Individual notification row ──────────────────────────────────────────────

function NotifRow({ r, onNavigate }: { r: Reservation; onNavigate: () => void }) {
  const isPending = r.status === 'PENDING';

  return (
    <button
      onClick={onNavigate}
      className="w-full text-left px-5 py-3.5 hover:bg-gray-50 transition flex items-start gap-3"
    >
      {/* Dot indicator */}
      <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${isPending ? 'bg-amber-400' : 'bg-gray-200'}`} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-gray-900 truncate">
            {r.inventoryItem.drug.name}
          </p>
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLORS[r.status]}`}>
            {STATUS_LABELS[r.status]}
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-0.5 truncate">
          {r.user.firstName} {r.user.lastName} · {r.branch.name}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">
          {r.quantityPacks} pack{r.quantityPacks !== 1 ? 's' : ''} · ${parseFloat(r.priceSnapshot).toFixed(2)} each
        </p>
      </div>

      <span className="text-[10px] text-gray-400 shrink-0 mt-0.5 whitespace-nowrap">
        {timeAgo(r.createdAt)}
      </span>
    </button>
  );
}
