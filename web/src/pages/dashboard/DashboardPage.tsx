import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/auth.context';
import { inventoryService } from '@/services/inventory.service';
import { reservationsService } from '@/services/reservations.service';
import type { MyPharmacy, Reservation } from '@/types';
import { STATUS_LABELS, STATUS_COLORS } from '@/types';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent: string;       // bg colour of icon circle
  iconColor: string;    // icon stroke/text colour
  icon: React.ReactNode;
  border: string;       // left border colour
}

function StatCard({ label, value, sub, accent, iconColor, icon, border }: StatCardProps) {
  return (
    <div className={`bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-start justify-between gap-4 border-l-4 ${border}`}>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">{label}</p>
        <p className="text-4xl font-extrabold text-gray-900 leading-none">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-2 font-medium">{sub}</p>}
      </div>
      <div className={`w-12 h-12 rounded-2xl ${accent} flex items-center justify-center shrink-0`}>
        <span className={iconColor}>{icon}</span>
      </div>
    </div>
  );
}

function ReservationRow({ r }: { r: Reservation }) {
  return (
    <tr className="hover:bg-gray-50/80 transition-colors">
      <td className="px-5 py-3.5 text-sm font-semibold text-gray-800">
        {r.inventoryItem.drug.name}
        <span className="ml-1.5 text-gray-400 font-normal text-xs">{r.inventoryItem.strength}</span>
      </td>
      <td className="px-5 py-3.5 text-sm text-gray-600">
        {r.user.firstName} {r.user.lastName}
      </td>
      <td className="px-5 py-3.5 text-sm text-gray-400 font-medium">
        {r.user.phone ?? r.user.email}
      </td>
      <td className="px-5 py-3.5">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[r.status]}`}>
          {STATUS_LABELS[r.status]}
        </span>
      </td>
      <td className="px-5 py-3.5 text-xs text-gray-400">
        {new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
      </td>
    </tr>
  );
}

export function DashboardPage() {
  const { user } = useAuth();

  const { data: pharmacies } = useQuery<MyPharmacy[]>({
    queryKey: ['my-pharmacies'],
    queryFn:  inventoryService.myPharmacies,
    staleTime: 60_000,
  });

  const [selectedBranchIdx] = useState(0);
  const branch = useMemo(() => {
    if (!pharmacies) return null;
    const pharm = pharmacies[0];
    if (!pharm) return null;
    const b = pharm.branches[selectedBranchIdx];
    return b ? { ...b, pharmacyId: pharm.id, pharmacyName: pharm.name } : null;
  }, [pharmacies, selectedBranchIdx]);

  const { data: statsData } = useQuery({
    queryKey: ['inventory-stats', branch?.id],
    queryFn:  () => inventoryService.dashboardStats(branch!.pharmacyId, branch!.id),
    enabled:  !!branch,
  });

  const { data: recentReservations } = useQuery<Reservation[]>({
    queryKey: ['reservations-recent', branch?.id],
    queryFn:  () => reservationsService.list(branch!.pharmacyId, branch!.id),
    enabled:  !!branch,
    select:   (data) => data.slice(0, 8),
  });

  const pendingCount = recentReservations?.filter((r) => r.status === 'PENDING').length ?? 0;
  const lowStock     = statsData?.items.filter((i) => i.inStock && i.quantityPacks <= 5) ?? [];
  const stockPct     = statsData ? Math.round((statsData.inStock / statsData.total) * 100) : 0;

  return (
    <div className="p-8 space-y-8 w-full">

      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-primary-700 to-primary-600 rounded-2xl px-7 py-6 flex items-center justify-between shadow-lg shadow-primary-900/20">
        <div>
          <p className="text-primary-200 text-sm font-medium mb-1">Good {getGreeting()}</p>
          <h2 className="text-white text-2xl font-extrabold tracking-tight">
            {user?.firstName} {user?.lastName}
          </h2>
          {branch && (
            <p className="text-primary-300 text-sm mt-1 font-medium">
              {branch.pharmacyName} · {branch.name}
            </p>
          )}
        </div>
        <div className="hidden sm:flex flex-col items-end gap-1">
          <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Total Items"
          value={statsData?.total ?? '—'}
          sub="In catalogue"
          accent="bg-blue-50"
          iconColor="text-blue-500"
          border="border-l-blue-500"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
          }
        />
        <StatCard
          label="In Stock"
          value={statsData?.inStock ?? '—'}
          sub={statsData?.total ? `${stockPct}% of inventory` : ''}
          accent="bg-emerald-50"
          iconColor="text-emerald-500"
          border="border-l-emerald-500"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          label="Out of Stock"
          value={statsData?.outStock ?? '—'}
          sub="Need restocking"
          accent="bg-red-50"
          iconColor="text-red-500"
          border="border-l-red-500"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          }
        />
        <StatCard
          label="Pending"
          value={pendingCount}
          sub={pendingCount > 0 ? 'Need your action' : 'All clear'}
          accent={pendingCount > 0 ? 'bg-amber-50' : 'bg-gray-50'}
          iconColor={pendingCount > 0 ? 'text-amber-500' : 'text-gray-400'}
          border={pendingCount > 0 ? 'border-l-amber-500' : 'border-l-gray-300'}
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>

      {/* Lower panels */}
      <div className="grid lg:grid-cols-3 gap-6">

        {/* Recent reservations */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
              <h2 className="font-bold text-gray-900 text-sm">Recent Reservations</h2>
            </div>
            <Link
              to="/reservations"
              className="text-xs text-primary-700 font-semibold hover:text-primary-900 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition"
            >
              View all →
            </Link>
          </div>
          {!recentReservations || recentReservations.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-gray-500">No reservations yet</p>
              <p className="text-xs text-gray-400 mt-1">They'll appear here when patients make bookings</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/70">
                    <th className="px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-widest">Medicine</th>
                    <th className="px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-widest">Patient</th>
                    <th className="px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-widest">Contact</th>
                    <th className="px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-widest">Status</th>
                    <th className="px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-widest">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {recentReservations.map((r) => <ReservationRow key={r.id} r={r} />)}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low stock panel */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              <h2 className="font-bold text-gray-900 text-sm">Low Stock Alert</h2>
              {lowStock.length > 0 && (
                <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-0.5 rounded-full">
                  {lowStock.length}
                </span>
              )}
            </div>
            <Link
              to="/inventory"
              className="text-xs text-primary-700 font-semibold hover:text-primary-900 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition"
            >
              Manage →
            </Link>
          </div>

          {lowStock.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-gray-600">All levels good</p>
              <p className="text-xs text-gray-400 mt-1">No medicines running low</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {lowStock.slice(0, 6).map((item) => (
                <li key={item.id} className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-gray-50 transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{item.drug.name}</p>
                    <p className="text-xs text-gray-400 font-medium mt-0.5">{item.strength}</p>
                  </div>
                  <span className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${
                    item.quantityPacks <= 2
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-orange-50 text-orange-700 border-orange-200'
                  }`}>
                    {item.quantityPacks} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
