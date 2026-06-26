import axios from 'axios';
import { useAuthStore } from '../store/auth-store';
import { globalToast } from '../components/shared/toast';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // required to send session cookie
});

// Attach access token to headers
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh token on authorization failure and show global alerts
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const res = await axios.post(`${API_URL}/auth/refresh`, {}, { withCredentials: true });
        const { accessToken } = res.data;
        useAuthStore.getState().setAccessToken(accessToken);
        
        // Retry the original request
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        useAuthStore.getState().logoutStore();
        globalToast.error('Session Expired', 'Please log in again.');
        return Promise.reject(refreshError);
      }
    }

    // Show error toast for all other errors
    const message = error.response?.data?.message || error.message || 'An error occurred';
    globalToast.error('Action Failed', message);
    
    return Promise.reject(error);
  }
);

export default api;
