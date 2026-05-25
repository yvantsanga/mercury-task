// Service API centralisé pour MERCURY TASK
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

// Injecter le token Sanctum à chaque requête
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mercury_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Rediriger vers /login si 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('mercury_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
