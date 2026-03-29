import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, UserCircle2, ArrowRight, ArrowLeft, CheckCircle2, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { saveTokens } from '@/lib/auth';
import { useAuth } from '@/context/AuthContext';

export default function CreateOrg() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    // Org Details
    name: '',
    email: '',
    phone: '',
    address: '',
    // Admin Details
    full_name: '',
    admin_email: '',
    password: '',
  });

  // Field-level errors
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
    // Clear the specific field error on change
    if (fieldErrors[e.target.id]) {
      setFieldErrors(prev => { const n = { ...prev }; delete n[e.target.id]; return n; });
    }
  };

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = 'Organization name is required.';
    } else if (formData.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }

    if (!formData.email.trim()) {
      errors.email = 'Organization email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Enter a valid email address.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.full_name.trim()) {
      errors.full_name = 'Full name is required.';
    }

    if (!formData.admin_email.trim()) {
      errors.admin_email = 'Admin email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.admin_email)) {
      errors.admin_email = 'Enter a valid email address.';
    }

    if (!formData.password) {
      errors.password = 'Password is required.';
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep2()) return;

    setIsLoading(true);
    setError(null);

    try {
      // Step 1: Create Organization
      const orgResponse = await api.post('/api/org/register/', {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
      });

      const orgId = orgResponse.data.id;

      // Step 2: Create Admin User
      const authResponse = await api.post('/api/auth/register/', {
        email: formData.admin_email,
        password: formData.password,
        full_name: formData.full_name,
        role: 'admin',
        organization: orgId,
      });
      console.log(authResponse.data);
      const { access, refresh } = authResponse.data;

      if (access && refresh) {
        saveTokens(access, refresh, authResponse.data.user.id);
        api.defaults.headers.common['Authorization'] = `Bearer ${access}`;

        const me = await api.get('/api/auth/me/');
        setUser(me.data);

        setStep(3);

        setTimeout(() => navigate('/org-admin-dashboard'), 1500);
      } else {
        setError("Registration successful, but couldn't log you in automatically. Please log in manually.");
        setTimeout(() => navigate('/login'), 3000);
      }

    } catch (err: any) {
      console.error("Registration Error:", err.response?.data);
      const errorData = err.response?.data;
      // Try to extract field-level errors from the API
      if (errorData && typeof errorData === 'object') {
        const apiFieldErrors: Record<string, string> = {};
        for (const [key, value] of Object.entries(errorData)) {
          if (Array.isArray(value)) {
            apiFieldErrors[key] = value.join(' ');
          }
        }
        if (Object.keys(apiFieldErrors).length > 0) {
          setFieldErrors(apiFieldErrors);
        }
      }
      setError(errorData?.detail || errorData?.error || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const FieldError = ({ field }: { field: string }) => {
    if (!fieldErrors[field]) return null;
    return (
      <p className="text-xs text-red-500 flex items-center gap-1 mt-1 animate-in fade-in slide-in-from-top-1">
        <AlertCircle size={12} /> {fieldErrors[field]}
      </p>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-2xl mb-4">
            <Building2 className="text-primary w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Setup Your Organization</h1>
          <p className="text-slate-500 mt-2">Get started with SmartResolve AI in minutes</p>
        </div>

        {/* Progress Tracker */}
        <div className="flex items-center justify-center mb-8 gap-4 px-4">
          <div className={`flex items-center gap-2 ${step >= 1 ? 'text-primary' : 'text-slate-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= 1 ? 'border-primary bg-primary/5 font-bold' : 'border-slate-200'}`}>1</div>
            <span className="text-sm font-medium hidden sm:inline">Organization</span>
          </div>
          <div className="w-12 h-px bg-slate-200" />
          <div className={`flex items-center gap-2 ${step >= 2 ? 'text-primary' : 'text-slate-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= 2 ? 'border-primary bg-primary/5 font-bold' : 'border-slate-200'}`}>2</div>
            <span className="text-sm font-medium hidden sm:inline">Admin Account</span>
          </div>
          <div className="w-12 h-px bg-slate-200" />
          <div className={`flex items-center gap-2 ${step >= 3 ? 'text-emerald-600' : 'text-slate-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= 3 ? 'border-emerald-500 bg-emerald-50 font-bold' : 'border-slate-200'}`}>
              <CheckCircle2 size={16} />
            </div>
            <span className="text-sm font-medium hidden sm:inline">Complete</span>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium animate-in fade-in slide-in-from-top-2 flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Card className="border-border/50 shadow-xl shadow-slate-200/50 overflow-hidden ring-1 ring-slate-200/50">
          <form onSubmit={handleSubmit} noValidate>
            {step === 1 && (
              <div className="animate-in fade-in slide-in-from-right-8 duration-500">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-primary" />
                    Organization Profile
                  </CardTitle>
                  <CardDescription>Tell us about your organization or business.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Organization Name <span className="text-red-400">*</span></Label>
                    <Input id="name" placeholder="Acme Corp" value={formData.name} onChange={handleChange} className={`bg-slate-50/50 ${fieldErrors.name ? 'border-red-400' : ''}`} />
                    <FieldError field="name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Organization Support Email <span className="text-red-400">*</span></Label>
                    <Input id="email" type="email" placeholder="support@acme.com" value={formData.email} onChange={handleChange} className={`bg-slate-50/50 ${fieldErrors.email ? 'border-red-400' : ''}`} />
                    <FieldError field="email" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input id="phone" placeholder="+1 (555) 000-0000" value={formData.phone} onChange={handleChange} className="bg-slate-50/50" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address</Label>
                      <Input id="address" placeholder="123 Business Way" value={formData.address} onChange={handleChange} className="bg-slate-50/50" />
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="bg-slate-50/50 border-t border-slate-100 py-4 flex justify-end">
                  <Button type="button" onClick={handleNextStep} className="group">
                    Next: Admin Details
                    <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </CardFooter>
              </div>
            )}

            {step === 2 && (
              <div className="animate-in fade-in slide-in-from-right-8 duration-500">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <UserCircle2 className="w-5 h-5 text-primary" />
                    System Administrator
                  </CardTitle>
                  <CardDescription>Setup the primary admin account for this organization.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name <span className="text-red-400">*</span></Label>
                    <Input id="full_name" placeholder="John Doe" value={formData.full_name} onChange={handleChange} className={`bg-slate-50/50 ${fieldErrors.full_name ? 'border-red-400' : ''}`} />
                    <FieldError field="full_name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admin_email">Admin Email (Login) <span className="text-red-400">*</span></Label>
                    <Input id="admin_email" type="email" placeholder="john.doe@acme.com" value={formData.admin_email} onChange={handleChange} className={`bg-slate-50/50 ${fieldErrors.admin_email ? 'border-red-400' : ''}`} />
                    <FieldError field="admin_email" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Secure Password <span className="text-red-400">*</span></Label>
                    <div className="relative">
                      <Input id="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={formData.password} onChange={handleChange} className={`bg-slate-50/50 pr-10 ${fieldErrors.password ? 'border-red-400' : ''}`} />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    <FieldError field="password" />
                  </div>
                </CardContent>
                <CardFooter className="bg-slate-50/50 border-t border-slate-100 py-4 flex justify-between">
                  <Button type="button" variant="outline" onClick={() => setStep(1)} disabled={isLoading}>
                    <ArrowLeft className="mr-2 w-4 h-4" />
                    Back
                  </Button>
                  <Button type="submit" disabled={isLoading} className="min-w-[140px]">
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Creating...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        Create Organization
                        <CheckCircle2 size={16} />
                      </span>
                    )}
                  </Button>
                </CardFooter>
              </div>
            )}

            {step === 3 && (
              <div className="py-12 flex flex-col items-center justify-center animate-in zoom-in duration-500">
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 size={40} />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Registration Successful!</h2>
                <p className="text-slate-500 text-center max-w-xs mb-8">
                  Your organization and admin account have been created. Redirecting to your dashboard...
                </p>
                <Loader2 className="w-6 h-6 text-primary animate-spin" />
              </div>
            )}
          </form>
        </Card>

        <p className="text-center text-xs text-slate-400 mt-8">
          By creating an organization, you agree to our Terms of Service and Privacy Policy.
          SmartResolve AI — Enterprise Edition.
        </p>
      </div>
    </div>
  );
}
