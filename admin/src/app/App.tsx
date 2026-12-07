import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminProvider } from './AdminContext';
import { AdminProtectedRoute } from '../components/AdminProtectedRoute';
import { ToastContainer } from '../components/ToastContainer';
import { AdminLayout } from '../layouts/AdminLayout';
import { AdminLoginPage } from '../modules/auth/AdminLoginPage';
import { AdminDashboardPage } from '../modules/dashboard/AdminDashboardPage';
import { UsersPage } from '../modules/users/UsersPage';
import { CustomersPage } from '../modules/customers/CustomersPage';
import { AdvertisementsPage } from '../modules/advertisements/AdvertisementsPage';
import { SubscriptionsPage } from '../modules/subscriptions/SubscriptionsPage';
import { AnalyticsPage } from '../modules/analytics/AnalyticsPage';
import { ActivityLogsPage } from '../modules/activity-logs/ActivityLogsPage';
import { ReportsPage } from '../modules/reports/ReportsPage';
import { RolesPermissionsPage } from '../modules/roles-permissions/RolesPermissionsPage';
import { SettingsPage } from '../modules/settings/SettingsPage';

export default function App() {
  return (
    <AdminProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AdminLoginPage />} />
          <Route
            path="/"
            element={
              <AdminProtectedRoute>
                <AdminLayout />
              </AdminProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="advertisements" element={<AdvertisementsPage />} />
            <Route path="subscriptions" element={<SubscriptionsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="activity-logs" element={<ActivityLogsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="roles-permissions" element={<RolesPermissionsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AdminProvider>
  );
}
