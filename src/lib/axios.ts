import axios from 'axios';
import { toast } from 'sonner';
import { getApiBaseUrl, getApiOrigin, isNativePlatform } from './capacitorBridge';

const axiosInstance = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Dynamically route to https://delivery.empireplazakochi.com/api on native Android APK
// and attach trusted Origin/Referer headers required by Django CSRF enforcement.
axiosInstance.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
  if (isNativePlatform()) {
    const origin = getApiOrigin();
    config.headers = config.headers || {};
    config.headers['Origin'] = origin;
    config.headers['Referer'] = `${origin}/`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const loginRedirect = '/login';

    if (typeof window !== 'undefined' && sessionStorage.getItem('is_logging_out') === 'true') {
      return Promise.reject(error);
    }

    if (error.response?.status === 403) {
      const errorDetail = error.response.data?.detail;
      if (errorDetail === 'Your account has been blocked by the admin. You are logged out.') {
        if (typeof window !== 'undefined') {
          localStorage.clear();
          toast.error('Your account has been blocked by the admin.');
          setTimeout(() => {
            window.location.href = loginRedirect;
          }, 1500);
        }
        return Promise.reject(error);
      }
    }

    const skipUrls = [
      'accounts/delivery-boy/login',
      'accounts/token/refresh',
      'accounts/logout',
    ];
    const isSkippedUrl = skipUrls.some((url) => originalRequest?.url?.includes(url));

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isSkippedUrl) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => axiosInstance(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await axiosInstance.post('/accounts/token/refresh');
        isRefreshing = false;
        processQueue(null);
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        processQueue(refreshError, null);

        if (typeof window !== 'undefined') {
          localStorage.clear();
          toast.error('Session expired. Please sign in again.');
          setTimeout(() => {
            window.location.href = loginRedirect;
          }, 1500);
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;