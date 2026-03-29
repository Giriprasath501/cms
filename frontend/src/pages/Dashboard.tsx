import { useState, useEffect, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  LogOut,
  Plus,
  ShieldAlert,
  User,
  Edit2,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import api from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
interface Complaint {
  id: string;
  reference_number: string;
  title: string;
  description: string;
  status: 'submitted' | 'in_progress' | 'resolved' | 'closed';
  priority: string;
  created_at: string;
  department_name: string;
  assigned_to_name: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'my-complaints' | 'profile'>('dashboard');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Submit Dialog State
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newComplaint, setNewComplaint] = useState({ title: '', description: '', department: '', priority: 'medium' });

  // Edit Dialog State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingComplaint, setEditingComplaint] = useState<Complaint | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete Dialog State
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchComplaints = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/api/complaints/');
      setComplaints(data);
    } catch (error) {
      console.error('Failed to fetch complaints:', error);
      toast.error('Failed to load complaints');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleCreateComplaint = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post('/api/complaints/', newComplaint);
      toast.success('Complaint submitted successfully');
      setIsSubmitOpen(false);
      setNewComplaint({ title: '', description: '', department: '', priority: 'medium' });
      fetchComplaints();
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to submit complaint';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }

  };

  const handleUpdateComplaint = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingComplaint) return;
    setIsUpdating(true);
    try {
      const token = getAccessToken();
      const response = await fetch(`http://127.0.0.1:8000/api/complaints/${editingComplaint.id}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: editingComplaint.title,
          description: editingComplaint.description,
          priority: editingComplaint.priority
        })
      });
      if (response.ok) {
        toast.success('Complaint updated successfully');
        setIsEditOpen(false);
        fetchComplaints();
      } else {
        toast.error('Failed to update complaint');
      }
    } catch (error) {
      toast.error('Connection error');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteComplaint = async () => {
    if (!deletingId) return;
    setIsDeleting(true);
    try {
      const token = getAccessToken();
      const response = await fetch(`http://127.0.0.1:8000/api/complaints/${deletingId}/`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        toast.success('Complaint deleted successfully');
        setIsDeleteOpen(false);
        fetchComplaints();
      } else {
        toast.error('Failed to delete complaint');
      }
    } catch (error) {
      toast.error('Connection error');
    } finally {
      setIsDeleting(false);
    }
  };

  const ongoingComplaints = complaints.filter(c => c.status === 'submitted' || c.status === 'in_progress');
  const resolvedCount = complaints.filter(c => c.status === 'resolved' || c.status === 'closed').length;

  const renderDashboard = () => (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Hello, {user?.full_name.split(' ')[0] || 'User'}!</h2>
          <p className="text-muted-foreground">Here is a summary of your complaint activity.</p>
        </div>

        <Button onClick={() => setIsSubmitOpen(true)} className="shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5">
          <Plus className="mr-2 h-4 w-4" /> New Complaint
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-border/60 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Submitted</CardTitle>
            <BriefcaseBusiness className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{complaints.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Total complaints in record</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{ongoingComplaints.length}</div>
            <p className="text-xs text-blue-500/80 mt-1 font-medium">Currently being handled</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Resolved</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{resolvedCount}</div>
            <p className="text-xs text-emerald-500/80 mt-1 font-medium">Successfully closed</p>
          </CardContent>
        </Card>
      </div>

      {/* Ongoing Complaints */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle>Ongoing Complaints</CardTitle>
          <CardDescription>Manage your active reported issues.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-12 flex justify-center italic text-muted-foreground">Loading complaints...</div>
          ) : ongoingComplaints.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
              <div className="h-16 w-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 border border-dashed border-slate-300 dark:border-slate-700">
                <ShieldAlert className="h-8 w-8 text-slate-400 opacity-50" />
              </div>
              <p className="font-medium">No active complaints</p>
              <p className="text-sm mt-1">Submit a new one to see it here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {ongoingComplaints.map(complaint => (
                <div key={complaint.id} className="flex items-center justify-between p-4 border rounded-lg bg-white dark:bg-slate-900 shadow-sm">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded uppercase">{complaint.reference_number}</span>
                      <h4 className="font-semibold">{complaint.title}</h4>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${complaint.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                        {complaint.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-1">{complaint.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => { setEditingComplaint(complaint); setIsEditOpen(true); }}>
                      <Edit2 className="h-4 w-4 text-slate-500" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => { setDeletingId(complaint.id); setIsDeleteOpen(true); }}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const renderMyComplaints = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Full History</h2>
        <span className="text-sm text-muted-foreground">Total: {complaints.length} records</span>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-800 border-b">
              <tr>
                <th className="px-6 py-4 font-semibold">Ref</th>
                <th className="px-6 py-4 font-semibold">Title</th>
                <th className="px-6 py-4 font-semibold">Dept</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {complaints.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">No complaints found.</td>
                </tr>
              ) : (
                complaints.map(complaint => (
                  <tr key={complaint.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 font-mono font-medium">{complaint.reference_number}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium">{complaint.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1 max-w-[200px]">{complaint.description}</div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{complaint.department_name || 'Unassigned'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${complaint.status === 'resolved' || complaint.status === 'closed' ? 'bg-emerald-100 text-emerald-700' :
                        complaint.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                        {complaint.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {new Date(complaint.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  const renderProfile = () => (
    <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold tracking-tight">Your Profile</h2>
      <Card className="overflow-hidden border-none shadow-lg">
        <div className="h-32 bg-gradient-to-r from-primary/80 to-blue-600"></div>
        <CardContent className="relative pt-16">
          <div className="absolute -top-12 left-8 h-24 w-24 rounded-2xl bg-white dark:bg-slate-900 border-4 border-white dark:border-slate-900 shadow-xl flex items-center justify-center overflow-hidden">
            <User className="h-12 w-12 text-primary/40" />
          </div>
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-bold">{user?.full_name}</h3>
              <p className="text-muted-foreground">@{user?.organization_name}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase">Email Address</span>
                <p className="font-medium text-lg">{user?.email}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase">Role</span>
                <p className="font-medium text-lg text-primary">{user?.role.toUpperCase()}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase">Department</span>
                <p className="font-medium text-lg">General</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase">Account Status</span>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                  <p className="font-medium text-lg">Active</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex transition-colors duration-300">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-border flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center mr-3 shadow-md">
            <ShieldAlert className="text-primary-foreground h-5 w-5" />
          </div>
          <span className="font-bold text-lg tracking-tight">SmartResolve AI</span>
        </div>

        <div className="flex-1 py-6 px-4 space-y-2">
          <Button
            variant={activeTab === 'dashboard' ? 'secondary' : 'ghost'}
            className={`w-full justify-start ${activeTab === 'dashboard' ? 'shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard className="mr-3 h-5 w-5 opacity-80" />
            Dashboard
          </Button>
          <Button
            variant={activeTab === 'my-complaints' ? 'secondary' : 'ghost'}
            className={`w-full justify-start ${activeTab === 'my-complaints' ? 'shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => setActiveTab('my-complaints')}
          >
            <BriefcaseBusiness className="mr-3 h-5 w-5 opacity-80" />
            My Complaints
          </Button>
          <Button
            variant={activeTab === 'profile' ? 'secondary' : 'ghost'}
            className={`w-full justify-start ${activeTab === 'profile' ? 'shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => setActiveTab('profile')}
          >
            <User className="mr-3 h-5 w-5 opacity-80" />
            Profile
          </Button>
        </div>

        <div className="p-4 border-t border-border">
          <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
            <LogOut className="mr-3 h-5 w-5" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-border flex items-center justify-between px-8 shrink-0">
          <h1 className="text-xl font-semibold tracking-tight capitalize">{activeTab.replace('-', ' ')}</h1>

          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium">{user?.full_name || 'Guest'}</span>
              <span className="text-xs text-muted-foreground">{user?.organization_name || 'Individual'}</span>
            </div>
            <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center border border-border cursor-pointer hover:bg-slate-300 transition-colors" onClick={() => setActiveTab('profile')}>
              <User className="h-5 w-5 text-slate-500" />
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'my-complaints' && renderMyComplaints()}
            {activeTab === 'profile' && renderProfile()}
          </div>
        </div>
      </main>

      {/* NEW COMPLAINT DIALOG */}
      <Dialog open={isSubmitOpen} onOpenChange={setIsSubmitOpen}>
        <DialogContent className="sm:max-w-[525px]">
          <form onSubmit={handleCreateComplaint}>
            <DialogHeader>
              <DialogTitle>Submit a Complaint</DialogTitle>
              <DialogDescription>
                Describe the issue in detail. Our AI will automatically categorize and route it to the correct department.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-sm font-semibold">Title</Label>
                <Input
                  id="title"
                  placeholder="E.g., Wi-Fi is down on the 3rd floor"
                  required
                  value={newComplaint.title}
                  onChange={e => setNewComplaint({ ...newComplaint, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-semibold">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Please provide as much context as possible..."
                  className="min-h-[120px] resize-none"
                  required
                  value={newComplaint.description}
                  onChange={e => setNewComplaint({ ...newComplaint, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">Priority</Label>
                  <Select value={newComplaint.priority} onValueChange={v => setNewComplaint({ ...newComplaint, priority: v })}>
                    <SelectTrigger>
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
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setIsSubmitOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Processing..." : "Submit Complaint"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* EDIT COMPLAINT DIALOG */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[525px]">
          <form onSubmit={handleUpdateComplaint}>
            <DialogHeader>
              <DialogTitle>Edit Complaint</DialogTitle>
              <DialogDescription>
                Update the details of your ongoing complaint.
              </DialogDescription>
            </DialogHeader>
            {editingComplaint && (
              <div className="grid gap-6 py-6">
                <div className="space-y-2">
                  <Label htmlFor="edit-title" className="text-sm font-semibold">Title</Label>
                  <Input
                    id="edit-title"
                    required
                    value={editingComplaint.title}
                    onChange={e => setEditingComplaint({ ...editingComplaint, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-description" className="text-sm font-semibold">Description</Label>
                  <Textarea
                    id="edit-description"
                    className="min-h-[120px] resize-none"
                    required
                    value={editingComplaint.description}
                    onChange={e => setEditingComplaint({ ...editingComplaint, description: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">Priority</Label>
                  <Select value={editingComplaint.priority} onValueChange={v => setEditingComplaint({ ...editingComplaint, priority: v })}>
                    <SelectTrigger>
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
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isUpdating}>
                {isUpdating ? "Updating..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION DIALOG */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <div className="mx-auto h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <DialogTitle className="text-center">Delete Complaint?</DialogTitle>
            <DialogDescription className="text-center">
              Are you sure you want to delete this complaint? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center flex-col sm:flex-row gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)} className="w-full sm:w-auto">Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteComplaint} disabled={isDeleting} className="w-full sm:w-auto">
              {isDeleting ? "Deleting..." : "Delete Permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
