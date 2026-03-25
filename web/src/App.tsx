import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { queryClient } from '@/lib/queryClient';
import { AuthProvider } from '@/context/auth.context';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/register/RegisterPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { InventoryPage } from '@/pages/inventory/InventoryPage';
import { ReservationsPage } from '@/pages/reservations/ReservationsPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';
import { AdminPage } from '@/pages/admin/AdminPage';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/login"    element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected — pharmacy dashboard */}
            <Route element={<AppLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"    element={<DashboardPage />} />
              <Route path="/inventory"    element={<InventoryPage />} />
              <Route path="/reservations" element={<ReservationsPage />} />
              <Route path="/settings"     element={<SettingsPage />} />
              <Route path="/admin"        element={<AdminPage />} />
              <Route path="*"             element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { fontSize: '0.875rem' },
            success: { iconTheme: { primary: '#0f766e', secondary: '#fff' } },
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
