import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import SetupSuperAdmin from './pages/SetupSuperAdmin';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import LeadDetail from './pages/LeadDetail';
import Agents from './pages/Agents';
import AddAgent from './pages/AddAgent';
import Settings from './pages/Settings';
import ActivityLog from './pages/ActivityLog';

function ProtectedRoute({ children, adminOnly }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-500">Loading...</div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading, hasSuperAdmin } = useAuth();
  const [setupRequired, setSetupRequired] = useState(null);

  useEffect(() => {
    hasSuperAdmin().then(setSetupRequired);
  }, [hasSuperAdmin]);

  if (loading || setupRequired === null) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-500">Loading...</div>
      </div>
    );
  }

  if (!setupRequired) {
    return (
      <Routes>
        <Route path="/" element={<SetupSuperAdmin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Layout><Dashboard /></Layout>} />
      <Route path="/leads" element={<Layout><Leads /></Layout>} />
      <Route path="/leads/:id" element={<Layout><LeadDetail /></Layout>} />
      <Route path="/agents" element={<ProtectedRoute adminOnly><Layout><Agents /></Layout></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute adminOnly><Layout><Settings /></Layout></ProtectedRoute>} />
      <Route path="/activity" element={<ProtectedRoute adminOnly><Layout><ActivityLog /></Layout></ProtectedRoute>} />
      <Route path="/agents/new" element={<ProtectedRoute adminOnly><Layout><AddAgent /></Layout></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
