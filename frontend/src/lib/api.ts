import axios from 'axios';
import { getAccessToken, getRefreshToken, clearTokens } from '@/lib/auth';

const api = axios.create({
  baseURL: 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    const refreshToken = getRefreshToken();

    if (error.response?.status === 401 && !original._retry && refreshToken) {
      original._retry = true;

      try {
        const { data } = await axios.post(
          'http://localhost:8000/api/auth/refresh/',
          { refresh: refreshToken }
        );

        localStorage.setItem('access_token', data.access);

        original.headers.Authorization = `Bearer ${data.access}`;

        return api(original);

      } catch (refreshError) {

        clearTokens();
        window.location.href = '/login';

        return Promise.reject(refreshError);
      }
    }

    if (error.response?.status === 401 && !refreshToken && !original.url?.includes('/api/auth/login/')) {
      clearTokens();
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
