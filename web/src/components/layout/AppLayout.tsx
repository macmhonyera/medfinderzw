import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/auth.context';
import { Sidebar } from './Sidebar';
import { NotificationBell } from '@/components/NotificationBell';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard':    'Dashboard',
  '/inventory':    'Inventory',
  '/reservations': 'Reservations',
  '/settings':     'Settings',
  '/admin':        'Pending Approvals',
};

export function AppLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'Dashboard';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-3 border-primary-600 border-t-transparent rounded-full animate-spin" style={{ borderWidth: 3 }} />
          <p className="text-sm text-gray-400 font-medium">Loading…</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const isStaff = user.role === 'PHARMACIST' || user.role === 'ADMIN';
  if (!isStaff) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between shrink-0">
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">{pageTitle}</h1>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-gray-400 bg-gray-100 px-3 py-1.5 rounded-full">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
            {isStaff && <NotificationBell />}
          </div>
        </header>
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
