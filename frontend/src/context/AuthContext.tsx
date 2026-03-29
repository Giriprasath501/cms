import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../lib/api';
import { saveTokens, clearTokens, getAccessToken } from '../lib/auth';

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: 'super_admin' | 'admin' | 'staff' | 'technician' | 'complainant';
  organization: string | null;
  organization_name: string | null;
  department: string | null;
  department_name: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const token = getAccessToken();

    // If no token → user is definitely logged out
    if (!token) {
      setLoading(false);
      return;
    }

    // If token exists but user missing → fetch user
    if (token && !user) {
      api.defaults.headers.Authorization = `Bearer ${token}`;

      api.get('/api/auth/me/')
        .then(({ data }) => {
          setUser(data);
          
        })
        .catch(() => {
          clearTokens();
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/api/auth/login/', { email, password });

    saveTokens(data.access, data.refresh, data.user.id);
    

    // immediately attach token
    api.defaults.headers.Authorization = `Bearer ${data.access}`;

    setUser(data.user);
  };

  const logout = () => {
    clearTokens();
    setUser(null);
    delete api.defaults.headers.Authorization;
  };
  

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout}}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}