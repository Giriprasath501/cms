import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquareWarning, ArrowRight, ShieldCheck, Zap, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';


export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Field-level validation errors
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    // No longer need to fetch organizations for the login page as registration is moved
  }, []);

  const redirectByRole = (role: string) => {
    switch (role) {
      case 'admin':
        navigate('/org-admin-dashboard');
        break;
      case 'technician':
        navigate('/technician-dashboard');
        break;
      case 'complainant':
      default:
        navigate('/dashboard');
        break;
    }
  };

  const validateForm = (): boolean => {
    const errors: { email?: string; password?: string } = {};

    if (!loginEmail.trim()) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!loginPassword) {
      errors.password = 'Password is required.';
    } else if (loginPassword.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) return;

    setIsLoading(true);
    try {
      await login(loginEmail, loginPassword);
      const userRes = await api.get('/api/auth/me/');
      redirectByRole(userRes.data.role);
    } catch (err: any) {
      console.error('Login error:', err.response?.data);
      const data = err.response?.data;
      const msg = data?.non_field_errors?.[0] || data?.detail || data?.error || 'Login failed. Please check your credentials.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      {/* Left Side: Hero Information */}
      <div className="w-full md:w-1/2 bg-slate-950 text-slate-50 p-8 md:p-16 flex flex-col justify-between relative overflow-hidden">
        {/* Decorative background shapes */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary/20 rounded-full blur-3xl opacity-50"></div>
          <div className="absolute top-1/2 -right-20 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl opacity-40"></div>
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-16">
            <div className="h-10 w-10 bg-primary rounded-xl flex items-center justify-center">
              <MessageSquareWarning className="text-primary-foreground" size={24} />
            </div>
            <span className="text-xl font-bold tracking-tight">SmartResolve AI</span>
          </div>

          <div className="max-w-md">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6 leading-tight">
              Smarter Complaint Management.
            </h1>
            <p className="text-slate-400 text-lg mb-10 leading-relaxed drop-shadow-sm">
              Powered by advanced AI to automatically categorize, route, and resolve issues faster than ever before. Experience enterprise-grade support.
            </p>

            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="h-10 w-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                  <Zap className="text-blue-400" size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-200">AI-Powered Routing</h3>
                  <p className="text-sm text-slate-500">Instantly categorized and assigned to the right technician.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="h-10 w-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                  <ShieldCheck className="text-emerald-400" size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-200">Secure & Anonymous</h3>
                  <p className="text-sm text-slate-500">Enterprise isolation with optional anonymous reporting.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-16 md:mt-0">
          <p className="text-sm text-slate-600 font-medium tracking-wide">
            © {new Date().getFullYear()} SmartResolve AI. Built for modern organizations.
          </p>
        </div>
      </div>

      {/* Right Side: Auth Forms */}
      <div className="w-full md:w-1/2 p-8 md:p-16 flex items-center justify-center">
        <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="mb-8 text-center md:text-left">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">Welcome back</h2>
            <p className="text-muted-foreground mt-2">Enter your credentials to access your account</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} noValidate>
            <Card className="border-border/50 shadow-sm">
              <CardHeader>
                <CardTitle>Login</CardTitle>
                <CardDescription>Sign in to your account.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john.doe@company.com"
                    className={`bg-muted/30 focus-visible:ring-primary/50 ${fieldErrors.email ? 'border-red-500 focus-visible:ring-red-500/50' : ''}`}
                    value={loginEmail}
                    onChange={(e) => { setLoginEmail(e.target.value); setFieldErrors(p => ({ ...p, email: undefined })); }}
                  />
                  {fieldErrors.email && (
                    <p className="text-xs text-red-500 flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                      <AlertCircle size={12} /> {fieldErrors.email}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <a href="#" className="text-xs text-primary hover:underline font-medium">Forgot password?</a>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      className={`bg-muted/30 focus-visible:ring-primary/50 pr-10 ${fieldErrors.password ? 'border-red-500 focus-visible:ring-red-500/50' : ''}`}
                      value={loginPassword}
                      onChange={(e) => { setLoginPassword(e.target.value); setFieldErrors(p => ({ ...p, password: undefined })); }}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="text-xs text-red-500 flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                      <AlertCircle size={12} /> {fieldErrors.password}
                    </p>
                  )}
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full group shadow-md" disabled={isLoading}>
                  {isLoading ? "Signing in..." : "Sign In"}
                  {!isLoading && <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />}
                </Button>
              </CardFooter>
            </Card>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground">
              Want to use SmartResolve for your company?{' '}
              <button
                onClick={() => navigate('/create-org')}
                className="text-primary font-semibold hover:underline"
              >
                Click here to create ur own organization cms
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
