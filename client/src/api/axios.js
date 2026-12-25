import axios from 'axios';

// Same origin everywhere: Vite proxies /api in development, Express serves both in production.
const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(undefined, (error) => {
    // An expired session signs the user out; a wrong password on the form does not.
    if (error.response?.status === 401 && !error.config.url.startsWith('/auth/')) {
        window.dispatchEvent(new Event('session-expired'));
    }
    return Promise.reject(error);
});

export const errorMessage = (error) =>
    error.response?.data?.message || 'Can’t reach the library server. Check that it is running and try again.';

export default api;
