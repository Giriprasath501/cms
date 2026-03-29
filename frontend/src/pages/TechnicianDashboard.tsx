import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import {
  LayoutDashboard, CheckCircle2, User as UserIcon,
  Wrench, Clock, AlertTriangle, ShieldAlert, LogOut,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Complaint {
  id: string;
  reference_number: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  department_name: string;
  submitted_by_name: string;
  created_at: string;
}

type Tab = 'dashboard' | 'completed' | 'profile';

const statusColors: Record<string, string> = {
  submitted:   'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  in_progress: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  resolved:    'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  closed:      'bg-slate-600/60 text-slate-400 border border-slate-600/30',
};

const priorityDot: Record<string, string> = {
  low:      'bg-slate-400',
  medium:   'bg-yellow-400',
  high:     'bg-orange-400',
  critical: 'bg-red-500',
};

export default function TechnicianDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    api.get('/api/complaints/')
      .then(({ data }) => setComplaints(data))
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id: string, newStatus: string) => {
    setUpdating(id);
    try {
      await api.patch(`/api/complaints/${id}/`, { status: newStatus });
      setComplaints((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
      );
    } finally {
      setUpdating(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Derived data
  const inProgressComplaints = complaints.filter((c) => c.status === 'in_progress' || c.status === 'submitted');
  const completedComplaints  = complaints.filter((c) => c.status === 'resolved' || c.status === 'closed');

  const counts = {
    total:       complaints.length,
    in_progress: complaints.filter((c) => c.status === 'in_progress').length,
    critical:    complaints.filter((c) => c.priority === 'critical').length,
    resolved:    completedComplaints.length,
  };

  const nextStatus: Record<string, string> = {
    submitted:   'in_progress',
    in_progress: 'resolved',
    resolved:    'closed',
  };
  const nextLabel: Record<string, string> = {
    submitted:   '▶ Start',
    in_progress: '✓ Resolve',
    resolved:    '✕ Close',
  };

  const gradient = 'from-amber-500 to-orange-600';

  // ── Sidebar nav items ────────────────────────────────────────────────────
  const navItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard',  icon: <LayoutDashboard size={18} /> },
    { id: 'completed', label: 'Completed',  icon: <CheckCircle2 size={18} /> },
    { id: 'profile',   label: 'Profile',    icon: <UserIcon size={18} /> },
  ];

  // ── Render helpers ────────────────────────────────────────────────────────
  const renderDashboard = () => (
    <div className="space-y-8 animate-in fade-in duration-400">
      {/* Greeting */}
      <div>
        <h2 className="text-2xl font-bold text-white">Hello, {user?.full_name?.split(' ')[0]}! 👋</h2>
        <p className="text-slate-400 mt-1 text-sm">Here's an overview of your assigned complaints.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Assigned',    value: counts.total,       icon: Wrench,        color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20' },
          { label: 'In Progress', value: counts.in_progress, icon: Clock,         color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20' },
          { label: 'Resolved',    value: counts.resolved,    icon: CheckCircle2,  color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
          { label: 'Critical',    value: counts.critical,    icon: AlertTriangle, color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20' },
        ].map((s) => (
          <div key={s.label} className={`rounded-xl ${s.bg} border ${s.border} p-4 flex items-start justify-between`}>
            <div>
              <p className="text-xs text-slate-400 font-medium mb-1">{s.label}</p>
              <p className="text-3xl font-bold text-white">{loading ? '—' : s.value}</p>
            </div>
            <div className={`h-9 w-9 rounded-lg ${s.bg} border ${s.border} flex items-center justify-center shrink-0`}>
              <s.icon size={18} className={s.color} />
            </div>
          </div>
        ))}
      </div>

      {/* In-Progress Complaints */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Clock size={16} className="text-blue-400" />
          <h3 className="text-lg font-semibold text-white">In Progress</h3>
          <span className="ml-1 text-xs bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-full font-medium">
            {inProgressComplaints.length}
          </span>
        </div>

        {loading ? (
          <div className="text-slate-500 animate-pulse text-sm">Loading…</div>
        ) : inProgressComplaints.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-600">
            <CheckCircle2 size={40} className="mb-3 opacity-30" />
            <p className="text-sm">No active complaints. All clear!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {inProgressComplaints.map((c) => (
              <div
                key={c.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4 hover:border-slate-600 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-mono text-[10px] text-slate-500">{c.reference_number}</span>
                    <div className={`h-1.5 w-1.5 rounded-full ${priorityDot[c.priority] ?? 'bg-slate-500'}`} />
                    <span className="text-[10px] text-slate-400 capitalize">{c.priority}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-200 truncate">{c.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {c.department_name ? `${c.department_name} · ` : ''}by {c.submitted_by_name}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`text-[10px] px-2 py-1 rounded-full font-medium ${statusColors[c.status]}`}>
                    {c.status.replace('_', ' ')}
                  </span>
                  {c.status !== 'closed' && (
                    <button
                      onClick={() => updateStatus(c.id, nextStatus[c.status])}
                      disabled={updating === c.id}
                      className="text-xs px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-lg transition-colors disabled:opacity-50 font-medium"
                    >
                      {updating === c.id ? '…' : nextLabel[c.status]}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderCompleted = () => (
    <div className="space-y-6 animate-in fade-in duration-400">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">All Complaints</h2>
          <p className="text-slate-400 text-sm mt-1">Full history of every complaint assigned to you.</p>
        </div>
        <span className="text-xs bg-slate-800 border border-slate-700 text-slate-300 px-3 py-1.5 rounded-full font-medium">
          {complaints.length} total
        </span>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase bg-slate-800/80 border-b border-slate-700">
              <tr>
                <th className="px-5 py-3.5 font-semibold text-slate-400">Ref</th>
                <th className="px-5 py-3.5 font-semibold text-slate-400">Title</th>
                <th className="px-5 py-3.5 font-semibold text-slate-400">Priority</th>
                <th className="px-5 py-3.5 font-semibold text-slate-400">Status</th>
                <th className="px-5 py-3.5 font-semibold text-slate-400">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500 animate-pulse">Loading…</td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center text-slate-600">No complaints found.</td>
                </tr>
              ) : (
                complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-400">{c.reference_number}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-200 truncate max-w-[220px]">{c.title}</p>
                      <p className="text-xs text-slate-500 truncate max-w-[220px]">{c.description}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <div className={`h-1.5 w-1.5 rounded-full ${priorityDot[c.priority] ?? 'bg-slate-500'}`} />
                        <span className="text-xs text-slate-400 capitalize">{c.priority}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[10px] px-2 py-1 rounded-full font-medium ${statusColors[c.status] ?? 'bg-slate-700 text-slate-300'}`}>
                        {c.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderProfile = () => (
    <div className="max-w-xl mx-auto space-y-6 animate-in fade-in duration-400">
      <h2 className="text-2xl font-bold text-white">Profile</h2>

      {/* Profile Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        {/* Banner */}
        <div className={`h-28 bg-gradient-to-r ${gradient} relative`}>
          <div className="absolute inset-0 bg-black/10" />
        </div>

        {/* Avatar + Info */}
        <div className="px-6 pb-6 relative">
          <div className={`-mt-10 h-20 w-20 rounded-2xl bg-gradient-to-br ${gradient} border-4 border-slate-900 flex items-center justify-center shadow-xl mb-4`}>
            <UserIcon size={32} className="text-white" />
          </div>

          <div className="flex items-start justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-white">{user?.full_name}</h3>
              <p className="text-slate-400 text-sm">{user?.email}</p>
            </div>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full bg-gradient-to-r ${gradient} text-white shadow-sm`}>
              Technician
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-5">
            <div className="space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Organization</span>
              <p className="text-sm font-medium text-slate-200">{user?.organization_name ?? 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Role</span>
              <p className="text-sm font-medium text-slate-200">Technician</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Account Status</span>
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-emerald-500" />
                <p className="text-sm font-medium text-slate-200">Active</p>
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Complaints Handled</span>
              <p className="text-sm font-medium text-slate-200">{loading ? '—' : counts.total}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ── Layout ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex bg-slate-950">
      {/* Sidebar */}
      <aside className="w-64 flex flex-col hidden md:flex bg-slate-900 border-r border-slate-800">
        {/* Brand */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-800 shrink-0">
          <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0 shadow-lg`}>
            <ShieldAlert size={18} className="text-white" />
          </div>
          <span className="font-bold text-white tracking-tight text-sm leading-tight">SmartResolve AI</span>
        </div>

        {/* User Profile Card */}
        <div className="mx-3 mt-4 mb-2 p-3 rounded-xl bg-slate-800/60 border border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className={`h-9 w-9 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0`}>
              <UserIcon size={16} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-100 truncate">{user?.full_name}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <div className="mt-2">
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gradient-to-r ${gradient} text-white`}>
              Technician
            </span>
          </div>
          {user?.organization_name && (
            <p className="text-[10px] text-slate-500 mt-1 truncate">🏥 {user.organization_name}</p>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === item.id
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all text-sm font-medium"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-8 shrink-0">
          <div>
            <h1 className="text-lg font-bold text-white capitalize">
              {activeTab === 'dashboard' ? 'Technician Dashboard' : activeTab === 'completed' ? 'Completed' : 'Profile'}
            </h1>
            <p className="text-xs text-slate-400">
              {activeTab === 'dashboard'
                ? 'Overview & in-progress complaints assigned to you'
                : activeTab === 'completed'
                ? 'Full history of all complaints'
                : 'Your account information'}
            </p>
          </div>
          <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1 rounded-full font-medium">
            🔧 Technician
          </span>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-5xl mx-auto">
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'completed' && renderCompleted()}
            {activeTab === 'profile'   && renderProfile()}
          </div>
        </div>
      </main>
    </div>
  );
}
