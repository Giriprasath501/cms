import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import Sidebar from '@/components/Sidebar';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FileText, Clock, CheckCircle2, AlertTriangle, Plus, Search, UserPlus, Pencil, Trash2, Eye, EyeOff, AlertCircle, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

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

interface Stats {
  total_complaints: number;
  submitted: number;
  in_progress: number;
  resolved: number;
  closed: number;
  critical: number;
  departments: { id: string; name: string; complaint_count: number }[];
}

interface UserData {
  id: string;
  email: string;
  full_name: string;
  role: string;
}

interface Department {
  id: string;
  name: string;
}

// Toast notification component
function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`fixed top-6 right-6 z-[100] max-w-sm animate-in slide-in-from-top-3 fade-in duration-300 ${
      type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
    } text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3`}>
      {type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
      <span className="text-sm font-medium flex-1">{message}</span>
      <button onClick={onClose} className="hover:opacity-70 transition-opacity"><X size={16} /></button>
    </div>
  );
}

export default function OrgAdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentView = searchParams.get('view') || 'dashboard';

  const [stats, setStats] = useState<Stats | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [users, setUsers] = useState<UserData[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [isRegisteringUser, setIsRegisteringUser] = useState(false);
  const [isCreatingDept, setIsCreatingDept] = useState(false);
  const [isCreatingComplaint, setIsCreatingComplaint] = useState(false);

  // Form controlled states
  const [memberRole, setMemberRole] = useState('complainant');
  const [memberSkills, setMemberSkills] = useState('');
  const [complaintPriority, setComplaintPriority] = useState('medium');
  const [showPassword, setShowPassword] = useState(false);

  // Edit/Delete state
  const [editingUser, setEditingUser] = useState<UserData | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editSkills, setEditSkills] = useState('');

  // Validation errors (keyed by form field name)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Toast state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  const clearErrors = () => setFieldErrors({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        api.get('/api/org/stats/'),
        api.get(`/api/complaints/${searchQuery ? `?search=${searchQuery}` : ''}`),
        api.get('/api/auth/users/'),
        api.get('/api/org/departments/'),
      ]);

      if (results[0].status === 'fulfilled') setStats(results[0].value.data || null);
      if (results[1].status === 'fulfilled') setComplaints(results[1].value.data || []);
      if (results[2].status === 'fulfilled') setUsers(results[2].value.data || []);
      if (results[3].status === 'fulfilled') setDepartments(results[3].value.data || []);

    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    fetchData();
  }, [user, authLoading, navigate, searchQuery, currentView]);

  // ── Validation helpers ──────────────────────────────────────────────────
  const validateRegisterUser = (formData: FormData): boolean => {
    const errors: Record<string, string> = {};
    const fullName = (formData.get('full_name') as string || '').trim();
    const email = (formData.get('email') as string || '').trim();
    const password = (formData.get('password') as string || '');

    if (!fullName) errors.reg_full_name = 'Full name is required.';
    if (!email) {
      errors.reg_email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.reg_email = 'Enter a valid email address.';
    }
    if (!password) {
      errors.reg_password = 'Password is required.';
    } else if (password.length < 6) {
      errors.reg_password = 'Password must be at least 6 characters.';
    }
    if (memberRole === 'technician' && !memberSkills.trim()) {
      errors.reg_skills = 'At least one skill is required for technicians.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateDept = (formData: FormData): boolean => {
    const errors: Record<string, string> = {};
    const name = (formData.get('name') as string || '').trim();
    if (!name) errors.dept_name = 'Department name is required.';
    else if (name.length < 2) errors.dept_name = 'Name must be at least 2 characters.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateComplaint = (formData: FormData): boolean => {
    const errors: Record<string, string> = {};
    const title = (formData.get('title') as string || '').trim();
    const description = (formData.get('description') as string || '').trim();
    if (!title) errors.comp_title = 'Title is required.';
    if (!description) errors.comp_description = 'Description is required.';
    else if (description.length < 10) errors.comp_description = 'Description must be at least 10 characters.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateEditUser = (): boolean => {
    const errors: Record<string, string> = {};
    if (!editName.trim()) errors.edit_name = 'Full name is required.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ── Form handlers ────────────────────────────────────────────────────────
  const handleRegisterUser = async (e: FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    if (!validateRegisterUser(formData)) return;

    const data = {
      ...Object.fromEntries(formData),
      role: memberRole,
      skills: memberRole === 'technician'
        ? memberSkills.split(',').map(s => s.trim()).filter(Boolean)
        : []
    };

    try {
      await api.post('/api/auth/register/', data);
      setIsRegisteringUser(false);
      setMemberSkills('');
      clearErrors();
      showToast('Member registered successfully!', 'success');
      fetchData();
    } catch (err: any) {
      const msg = err.response?.data?.email?.[0] || err.response?.data?.error || 'Registration failed.';
      showToast(msg, 'error');
    }
  };

  const handleCreateDept = async (e: FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    if (!validateDept(formData)) return;

    try {
      await api.post('/api/org/departments/', Object.fromEntries(formData));
      setIsCreatingDept(false);
      clearErrors();
      showToast('Department created successfully!', 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to create department.', 'error');
    }
  };

  const handleCreateComplaint = async (e: FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    if (!validateComplaint(formData)) return;

    const data = {
      ...Object.fromEntries(formData),
      priority: complaintPriority
    };

    try {
      await api.post('/api/complaints/', data);
      setIsCreatingComplaint(false);
      clearErrors();
      showToast('Complaint submitted successfully!', 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to submit complaint.', 'error');
    }
  };

  const handleUpdateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!validateEditUser()) return;

    const data = {
      full_name: editName,
      role: editRole,
      skills: editRole === 'technician'
        ? editSkills.split(',').map(s => s.trim()).filter(Boolean)
        : []
    };

    try {
      await api.patch(`/api/auth/users/${editingUser.id}/`, data);
      setIsEditDialogOpen(false);
      clearErrors();
      showToast('User updated successfully!', 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to update user.', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!editingUser) return;
    try {
      await api.delete(`/api/auth/users/${editingUser.id}/`);
      setIsDeleteDialogOpen(false);
      showToast(`${editingUser.full_name} has been deactivated.`, 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to delete user.', 'error');
    }
  };

  const openEditModal = (u: UserData) => {
    setEditingUser(u);
    setEditName(u.full_name);
    setEditRole(u.role);
    setEditSkills('');
    clearErrors();
    setIsEditDialogOpen(true);
  };

  const openDeleteModal = (u: UserData) => {
    setEditingUser(u);
    setIsDeleteDialogOpen(true);
  };

  // Field error display helper
  const FieldError = ({ field }: { field: string }) => {
    if (!fieldErrors[field]) return null;
    return (
      <p className="text-xs text-red-400 flex items-center gap-1 mt-1 animate-in fade-in slide-in-from-top-1">
        <AlertCircle size={12} /> {fieldErrors[field]}
      </p>
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-950">
      <Sidebar />

      {/* Toast notification */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-8 shrink-0">
          <div>
            <h1 className="text-lg font-bold text-white capitalize">
              {user?.organization_name ?? 'Organization'} — {currentView}
            </h1>
          </div>
          <div className="flex gap-4">
            {currentView === 'dashboard' && (
              <Button size="sm" className="bg-violet-600 hover:bg-violet-700" onClick={() => { setIsCreatingDept(true); clearErrors(); }}>
                <Plus size={16} className="mr-2" /> New Dept
              </Button>
            )}
            {currentView === 'users' && (
              <Button size="sm" className="bg-violet-600 hover:bg-violet-700" onClick={() => { setIsRegisteringUser(true); clearErrors(); }}>
                <UserPlus size={16} className="mr-2" /> Add Member
              </Button>
            )}
            {currentView === 'complaints' && (
              <Button size="sm" className="bg-violet-600 hover:bg-violet-700" onClick={() => { setIsCreatingComplaint(true); clearErrors(); }}>
                <Plus size={16} className="mr-2" /> New Complaint
              </Button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-6xl mx-auto space-y-8">

            {currentView === 'dashboard' && (
              <>
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    Hello, {user?.full_name?.split(' ')[0]}!
                  </h2>
                  <p className="text-slate-400 mt-1 text-sm">Organization-wide complaint overview.</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total', value: stats?.total_complaints, icon: FileText },
                    { label: 'In Progress', value: stats?.in_progress, icon: Clock },
                    { label: 'Resolved', value: stats?.resolved, icon: CheckCircle2 },
                    { label: 'Critical', value: stats?.critical, icon: AlertTriangle },
                  ].map((s) => (
                    <Card key={s.label} className="bg-slate-900 border-slate-800 shadow-lg">
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-xs font-medium text-slate-400 italic">
                          {s.label}
                        </CardTitle>
                        <s.icon size={16} className="text-violet-400" />
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold text-white">{loading ? '—' : s.value ?? 0}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {isCreatingDept && (
                  <Card className="bg-slate-900 border-slate-800 max-w-md mx-auto animate-in fade-in slide-in-from-top-4">
                    <CardHeader>
                      <CardTitle className="text-white">Create Department</CardTitle>
                    </CardHeader>
                    <form onSubmit={handleCreateDept} noValidate>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-slate-400">Department Name <span className="text-red-400">*</span></Label>
                          <Input
                            name="name"
                            className={`bg-slate-800 border-slate-700 text-white ${fieldErrors.dept_name ? 'border-red-500' : ''}`}
                            placeholder="e.g. IT, Maintenance"
                            onChange={() => setFieldErrors(p => { const n = {...p}; delete n.dept_name; return n; })}
                          />
                          <FieldError field="dept_name" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-slate-400">Description (Optional)</Label>
                          <Textarea name="description" className="bg-slate-800 border-slate-700 text-white" />
                        </div>
                      </CardContent>
                      <CardFooter className="flex gap-2">
                        <Button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-700">Create Department</Button>
                        <Button type="button" variant="ghost" className="text-slate-400" onClick={() => { setIsCreatingDept(false); clearErrors(); }}>Cancel</Button>
                      </CardFooter>
                    </form>
                  </Card>
                )}

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-white mb-4">Department Overview</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {stats?.departments?.length === 0 ? (
                      <p className="text-slate-500 text-sm italic py-4">No departments created yet.</p>
                    ) : (
                      stats?.departments?.map(dept => (
                        <div key={dept.id} className="p-4 rounded-lg bg-slate-800/50 border border-slate-700 group hover:border-violet-500 transition-colors">
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-medium text-slate-200">{dept.name}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20">{dept.complaint_count} issues</span>
                          </div>
                          <p className="text-[10px] text-slate-500 italic">Tracking complaints per department</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}

            {currentView === 'users' && (
              <div className="space-y-6 animate-in fade-in duration-500">
                <div className="flex justify-between items-center text-white">
                  <h2 className="text-2xl font-bold tracking-tight">Organization Members</h2>
                </div>

                {isRegisteringUser && (
                  <Card className="bg-slate-900 border-slate-800 max-w-xl mx-auto animate-in fade-in slide-in-from-top-4">
                    <CardHeader>
                      <CardTitle className="text-white">Register Member</CardTitle>
                      <CardDescription className="text-slate-500">New accounts inherit organization isolation.</CardDescription>
                    </CardHeader>
                    <form onSubmit={handleRegisterUser} noValidate>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-slate-400">Full Name <span className="text-red-400">*</span></Label>
                            <Input
                              name="full_name"
                              className={`bg-slate-800 border-slate-700 text-white ${fieldErrors.reg_full_name ? 'border-red-500' : ''}`}
                              onChange={() => setFieldErrors(p => { const n = {...p}; delete n.reg_full_name; return n; })}
                            />
                            <FieldError field="reg_full_name" />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-slate-400">Email <span className="text-red-400">*</span></Label>
                            <Input
                              name="email"
                              type="email"
                              className={`bg-slate-800 border-slate-700 text-white ${fieldErrors.reg_email ? 'border-red-500' : ''}`}
                              onChange={() => setFieldErrors(p => { const n = {...p}; delete n.reg_email; return n; })}
                            />
                            <FieldError field="reg_email" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-slate-400">Password <span className="text-red-400">*</span></Label>
                          <div className="relative">
                            <Input
                              name="password"
                              type={showPassword ? 'text' : 'password'}
                              className={`bg-slate-800 border-slate-700 text-white pr-10 ${fieldErrors.reg_password ? 'border-red-500' : ''}`}
                              onChange={() => setFieldErrors(p => { const n = {...p}; delete n.reg_password; return n; })}
                            />
                            <button
                              type="button"
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                              onClick={() => setShowPassword(!showPassword)}
                              tabIndex={-1}
                            >
                              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                          <FieldError field="reg_password" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-slate-400">Role</Label>
                          <Select value={memberRole} onValueChange={setMemberRole}>
                            <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                              <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="technician">Technician</SelectItem>
                              <SelectItem value="complainant">Complainant/User</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {memberRole === 'technician' && (
                          <div className="space-y-2 animate-in slide-in-from-top-2">
                            <Label className="text-slate-400">Technical Skills <span className="text-red-400">*</span></Label>
                            <Input
                              placeholder="e.g. Electrical, IT (comma separated)"
                              value={memberSkills}
                              onChange={(e) => { setMemberSkills(e.target.value); setFieldErrors(p => { const n = {...p}; delete n.reg_skills; return n; }); }}
                              className={`bg-slate-800 border-slate-700 text-white ${fieldErrors.reg_skills ? 'border-red-500' : ''}`}
                            />
                            <FieldError field="reg_skills" />
                          </div>
                        )}
                      </CardContent>
                      <CardFooter className="flex gap-2">
                        <Button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-700">Add Member</Button>
                        <Button type="button" variant="ghost" className="text-slate-400" onClick={() => { setIsRegisteringUser(false); clearErrors(); }}>Cancel</Button>
                      </CardFooter>
                    </form>
                  </Card>
                )}

                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase bg-slate-800/50 border-b border-slate-800">
                        <tr>
                          <th className="px-5 py-3.5 font-semibold text-slate-400">Name</th>
                          <th className="px-5 py-3.5 font-semibold text-slate-400">Email</th>
                          <th className="px-5 py-3.5 font-semibold text-slate-400">Role</th>
                          <th className="px-5 py-3.5 text-right font-semibold text-slate-400">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {users.length === 0 ? (
                          <tr><td colSpan={4} className="py-12 text-center text-slate-500">No members found.</td></tr>
                        ) : (
                          users.map(u => (
                            <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                              <td className="px-5 py-4 font-medium text-slate-200">{u.full_name}</td>
                              <td className="px-5 py-4 text-slate-400">{u.email}</td>
                              <td className="px-5 py-4">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider ${u.id === user?.id ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30' : 'bg-slate-800 text-slate-500'}`}>
                                  {u.role}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right">
                                <div className="flex justify-end gap-1">
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-white" onClick={() => openEditModal(u)}>
                                    <Pencil size={14} />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-red-400" onClick={() => openDeleteModal(u)}>
                                    <Trash2 size={14} />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {currentView === 'complaints' && (
              <div className="space-y-6 animate-in fade-in duration-500">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <h2 className="text-2xl font-bold text-white">All Reports</h2>
                  <div className="relative w-full max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    <Input
                      placeholder="Filter by title or #..."
                      className="bg-slate-900 border-slate-800 pl-10 text-white h-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                {isCreatingComplaint && (
                  <Card className="bg-slate-900 border-slate-800 max-w-xl mx-auto border-t-4 border-t-violet-500 animate-in slide-in-from-top-4">
                    <CardHeader>
                      <CardTitle className="text-white">New Complaint Record</CardTitle>
                      <CardDescription className="text-slate-500">Submit a new complaint to the system.</CardDescription>
                    </CardHeader>
                    <form onSubmit={handleCreateComplaint} noValidate>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-slate-400">Title <span className="text-red-400">*</span></Label>
                          <Input
                            name="title"
                            className={`bg-slate-800 border-slate-700 text-white ${fieldErrors.comp_title ? 'border-red-500' : ''}`}
                            onChange={() => setFieldErrors(p => { const n = {...p}; delete n.comp_title; return n; })}
                          />
                          <FieldError field="comp_title" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-slate-400">Description <span className="text-red-400">*</span></Label>
                          <Textarea
                            name="description"
                            className={`bg-slate-800 border-slate-700 text-white min-h-[100px] ${fieldErrors.comp_description ? 'border-red-500' : ''}`}
                            onChange={() => setFieldErrors(p => { const n = {...p}; delete n.comp_description; return n; })}
                          />
                          <FieldError field="comp_description" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-slate-400">Priority</Label>
                          <Select value={complaintPriority} onValueChange={setComplaintPriority}>
                            <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">Low</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="critical">Critical</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                      <CardFooter className="flex gap-2">
                        <Button type="submit" className="flex-1 bg-violet-600">Submit Record</Button>
                        <Button type="button" variant="ghost" className="text-slate-400" onClick={() => { setIsCreatingComplaint(false); clearErrors(); }}>Cancel</Button>
                      </CardFooter>
                    </form>
                  </Card>
                )}

                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase bg-slate-800/50 border-b border-slate-800">
                        <tr>
                          <th className="px-5 py-3.5 font-semibold text-slate-400">Ref #</th>
                          <th className="px-5 py-3.5 font-semibold text-slate-400">Title</th>
                          <th className="px-5 py-3.5 font-semibold text-slate-400">Priority</th>
                          <th className="px-5 py-3.5 font-semibold text-slate-400">Status</th>
                          <th className="px-5 py-3.5 text-right font-semibold text-slate-400">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {loading ? (
                          <tr><td colSpan={5} className="py-12 text-center text-slate-500 animate-pulse">Scanning records...</td></tr>
                        ) : complaints.length === 0 ? (
                          <tr><td colSpan={5} className="py-12 text-center text-slate-500">No matches found.</td></tr>
                        ) : (
                          complaints.map((c) => (
                            <tr key={c.id} className="hover:bg-slate-800/30 transition-colors">
                              <td className="px-5 py-4 text-violet-400 font-mono text-[11px] font-bold">{c.reference_number}</td>
                              <td className="px-5 py-4">
                                <p className="font-medium text-slate-200 truncate max-w-[200px]">{c.title}</p>
                                <p className="text-[10px] text-slate-500 truncate max-w-[200px]">{c.submitted_by_name}</p>
                              </td>
                              <td className="px-5 py-4">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${c.priority === 'critical' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                                    c.priority === 'high' ? 'bg-orange-500/10 text-orange-500 border border-orange-500/20' :
                                      'bg-slate-800 text-slate-400'
                                  }`}>
                                  {c.priority}
                                </span>
                              </td>
                              <td className="px-5 py-4">
                                <span className="text-[10px] font-medium text-slate-400 capitalize">{c.status.replace('_', ' ')}</span>
                              </td>
                              <td className="px-5 py-4 text-right text-slate-600 font-mono text-[10px]">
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
            )}

            {!['dashboard', 'users', 'complaints'].includes(currentView) && (
              <div className="flex flex-col items-center justify-center py-24 bg-slate-900/50 rounded-2xl border border-dashed border-slate-700">
                <AlertTriangle size={48} className="text-slate-600 mb-4 opacity-50" />
                <p className="text-slate-400 text-lg font-medium">View not found.</p>
                <Button variant="link" className="text-violet-400 mt-2" onClick={() => navigate('/org-admin-dashboard')}>
                  Reset Dashboard
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Edit User Modal */}
        {isEditDialogOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
            <Card className="bg-slate-900 border-slate-800 w-full max-w-lg shadow-2xl">
              <CardHeader>
                <CardTitle className="text-white">Edit Profile</CardTitle>
                <CardDescription className="text-slate-500">Updating settings for {editingUser?.full_name}</CardDescription>
              </CardHeader>
              <form onSubmit={handleUpdateUser} noValidate>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-slate-400">Full Name <span className="text-red-400">*</span></Label>
                    <Input
                      value={editName}
                      onChange={(e) => { setEditName(e.target.value); setFieldErrors(p => { const n = {...p}; delete n.edit_name; return n; }); }}
                      className={`bg-slate-800 border-slate-700 text-white ${fieldErrors.edit_name ? 'border-red-500' : ''}`}
                    />
                    <FieldError field="edit_name" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-400">System Role</Label>
                    <Select value={editRole} onValueChange={setEditRole}>
                      <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Org Admin</SelectItem>
                        <SelectItem value="technician">Technician</SelectItem>
                        <SelectItem value="complainant">Complainant/User</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {editRole === 'technician' && (
                    <div className="space-y-2 animate-in slide-in-from-top-2">
                      <Label className="text-slate-400">Skills</Label>
                      <Input
                        placeholder="e.g. Electrical, Plumbing"
                        value={editSkills}
                        onChange={(e) => setEditSkills(e.target.value)}
                        className="bg-slate-800 border-slate-700 text-white"
                      />
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex gap-2 bg-slate-950/20 mt-4 py-4 px-6 border-t border-slate-800">
                  <Button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-700">Commit Changes</Button>
                  <Button type="button" variant="ghost" className="text-slate-400" onClick={() => { setIsEditDialogOpen(false); clearErrors(); }}>Cancel</Button>
                </CardFooter>
              </form>
            </Card>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {isDeleteDialogOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
            <Card className="bg-slate-900 border-slate-800 w-full max-w-sm border-t-4 border-t-red-600 shadow-2xl">
              <CardHeader className="text-center pt-8">
                <div className="w-16 h-16 bg-red-600/10 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner ring-1 ring-red-500/20">
                  <AlertTriangle size={32} />
                </div>
                <CardTitle className="text-white text-xl">Deactivate User?</CardTitle>
                <CardDescription className="text-slate-500 pt-3 leading-relaxed">
                  Removing <strong>{editingUser?.full_name}</strong> will prevent system access.
                </CardDescription>
              </CardHeader>
              <CardFooter className="flex flex-col gap-2 pb-8 px-8">
                <Button onClick={handleDeleteConfirm} className="w-full bg-red-600 hover:bg-red-700 text-white font-bold h-11">Disable Account</Button>
                <Button variant="ghost" className="w-full text-slate-500 hover:text-white h-11 font-medium" onClick={() => setIsDeleteDialogOpen(false)}>Keep Active</Button>
              </CardFooter>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
