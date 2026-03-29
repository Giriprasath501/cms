import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { User } from '../context/AuthContext';
import {
  LayoutDashboard, FileText, Users, LogOut,
  ShieldAlert, Building2, User as UserIcon,
} from 'lucide-react';

type NavItem = { label: string; path: string; icon: React.ReactNode };

function getNavItems(role: User['role']): NavItem[] {
  const base = `/dashboard/${role}`;
  const common: NavItem[] = [
    { label: 'Dashboard', path: base, icon: <LayoutDashboard size={18} /> },
  ];
  if (role === 'super_admin') return [
    ...common,
    { label: 'Organizations', path: `${base}/orgs`, icon: <Building2 size={18} /> },
  ];
  if (role === 'admin') return [
    { label: 'Dashboard', path: '/org-admin-dashboard', icon: <LayoutDashboard size={18} /> },
    { label: 'Users', path: '/org-admin-dashboard?view=users', icon: <Users size={18} /> },
    { label: 'Complaints', path: '/org-admin-dashboard?view=complaints', icon: <FileText size={18} /> },
  ];
  if (role === 'staff') return [
    ...common,
    { label: 'Dept. Complaints', path: `${base}/complaints`, icon: <FileText size={18} /> },
  ];

  return [
    ...common,
    { label: 'My Complaints', path: `${base}/my`, icon: <FileText size={18} /> },
  ];
}

const roleColors: Record<User['role'], string> = {
  super_admin:  'from-rose-500 to-pink-600',
  admin:         'from-violet-500 to-indigo-600',
  staff:        'from-cyan-500 to-blue-600',
  technician:   'from-amber-500 to-orange-600',
  complainant:  'from-emerald-500 to-teal-600',
};

const roleLabels: Record<User['role'], string> = {
  super_admin:  'Super Admin',
  admin:         'Org Admin',
  staff:        'Staff',
  technician:   'Technician',
  complainant:  'Patient / User',
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const navItems = getNavItems(user.role);
  const gradient = roleColors[user.role];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-64 flex flex-col hidden md:flex bg-slate-900 border-r border-slate-800">
      {/* Brand */}
      <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-800">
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
            <p className="text-sm font-semibold text-slate-100 truncate">{user.full_name}</p>
            <p className="text-xs text-slate-400 truncate">{user.email}</p>
          </div>
        </div>
        <div className="mt-2 flex gap-2 flex-wrap">
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gradient-to-r ${gradient} text-white`}>
            {roleLabels[user.role]}
          </span>
          {user.department_name && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">
              {user.department_name}
            </span>
          )}
        </div>
        {user.organization_name && (
          <p className="text-[10px] text-slate-500 mt-1 truncate">🏥 {user.organization_name}</p>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all text-sm font-medium"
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
  );
}
