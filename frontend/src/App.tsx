import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CreateOrg from './pages/createorg';
import OrgAdminDashboard from './pages/OrgAdminDashboard';
import TechnicianDashboard from './pages/TechnicianDashboard';

function App() {
  return (
    <Router>
      <Toaster richColors position="top-right" />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/create-org" element={<CreateOrg />} />
        <Route path="/org-admin-dashboard" element={<OrgAdminDashboard />} />
        <Route path="/technician-dashboard" element={<TechnicianDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
