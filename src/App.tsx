import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Client pages
import ClientDashboard from './pages/client/Dashboard';
import ClientProfile from './pages/client/Profile';
import Packages from './pages/client/Packages';
import Questionnaire from './pages/client/Questionnaire';
import ClientResults from './pages/client/Results';
import ClientAppointments from './pages/client/Appointments';

// Staff pages
import StaffDashboard from './pages/staff/Dashboard';
import ClientList from './pages/staff/ClientList';
import ClientDetails from './pages/staff/ClientDetails';
import ResultsEntry from './pages/staff/ResultsEntry';
import InterpretationForm from './pages/staff/InterpretationForm';

// Admin pages
import AdminDashboard from './pages/admin/Dashboard';
import UserManagement from './pages/admin/UserManagement';
import PackageManagement from './pages/admin/PackageManagement';
import Analytics from './pages/admin/Analytics';
import Settings from './pages/admin/Settings';

// Shared pages
import NotFound from './pages/NotFound';
import Unauthorized from './pages/Unauthorized';

function App() {
  const { initializeAuth, isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={
          !isAuthenticated ? <Login /> : <Navigate to={getRoleBasedRedirect(user?.role)} />
        } />
        <Route path="/register" element={
          !isAuthenticated ? <Register /> : <Navigate to={getRoleBasedRedirect(user?.role)} />
        } />

        {/* Client routes */}
        <Route path="/client" element={
          <ProtectedRoute role="CLIENT" />
        }>
          <Route index element={<ClientDashboard />} />
          <Route path="profile" element={<ClientProfile />} />
          <Route path="packages" element={<Packages />} />
          <Route path="questionnaire" element={<Questionnaire />} />
          <Route path="results" element={<ClientResults />} />
          <Route path="appointments" element={<ClientAppointments />} />
        </Route>

        {/* Staff routes */}
        <Route path="/staff" element={
          <ProtectedRoute role="STAFF" />
        }>
          <Route index element={<StaffDashboard />} />
          <Route path="clients" element={<ClientList />} />
          <Route path="clients/:id" element={<ClientDetails />} />
          <Route path="results/new" element={<ResultsEntry />} />
          <Route path="interpretations/new" element={<InterpretationForm />} />
          <Route path="interpretations/:id" element={<InterpretationForm />} />
        </Route>

        {/* Admin routes */}
        <Route path="/admin" element={
          <ProtectedRoute role="ADMIN" />
        }>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="packages" element={<PackageManagement />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        {/* Default and error routes */}
        <Route path="/" element={
          <Navigate to={isAuthenticated ? getRoleBasedRedirect(user?.role) : '/login'} />
        } />
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

function ProtectedRoute({ role }: { role: 'CLIENT' | 'STAFF' | 'ADMIN' }) {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (user?.role !== role) {
    return <Navigate to="/unauthorized" />;
  }

  return <div>Protected Route Content</div>;
}

function getRoleBasedRedirect(role?: string) {
  switch (role) {
    case 'CLIENT':
      return '/client';
    case 'STAFF':
      return '/staff';
    case 'ADMIN':
      return '/admin';
    default:
      return '/login';
  }
}

export default App;
