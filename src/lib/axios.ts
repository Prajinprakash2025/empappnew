import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { CapacitorHttp } from '@capacitor/core';
import { toast } from 'sonner';
import {
  clearNativeCookies,
  getApiBaseUrl,
  getApiOrigin,
  isCapacitorAppBuild,
  isNativePlatform,
  notifyAuthStateChanged,
} from './capacitorBridge';

function buildFullUrl(baseURL: string | undefined, url: string | undefined): string {
  const cleanUrl = url || '';
  if (/^https?:\/\//i.test(cleanUrl)) {
    return cleanUrl;
  }
  const cleanBase = (baseURL || '').replace(/\/$/, '');
  const cleanPath = cleanUrl.startsWith('/') ? cleanUrl : `/${cleanUrl}`;
  return `${cleanBase}${cleanPath}`;
}

function serializeParams(params: Record<string, unknown> | undefined): Record<string, string> | undefined {
  if (!params) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) {
      out[k] = String(v);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Native CapacitorHttp adapter for Android/iOS.
 * Calls Android's native HttpURLConnection directly (preserving HttpOnly cookies via CapacitorCookies
 * and sending trusted Origin/Referer headers for Django CSRF protection) without monkey-patching
 * window.fetch/XHR for Next.js local navigation.
 */
async function nativeCapacitorAdapter(
  config: InternalAxiosRequestConfig
): Promise<AxiosResponse> {
  const fullUrl = buildFullUrl(config.baseURL, config.url);
  const origin = getApiOrigin();
  const method = (config.method || 'GET').toUpperCase();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Origin: origin,
    Referer: `${origin}/`,
  };

  if (config.headers) {
    const rawHeaders =
      config.headers instanceof AxiosHeaders
        ? config.headers.toJSON()
        : (config.headers as Record<string, unknown>);
    for (const [key, val] of Object.entries(rawHeaders)) {
      if (val !== undefined && val !== null && typeof val !== 'object') {
        headers[key] = String(val);
      }
    }
  }

  let parsedData = config.data;
  if (typeof parsedData === 'string') {
    try {
      parsedData = JSON.parse(parsedData);
    } catch {
      // Keep string payload as-is
    }
  }

  try {
    const nativeRes = await CapacitorHttp.request({
      url: fullUrl,
      method,
      headers,
      data: method === 'GET' || method === 'HEAD' ? undefined : parsedData,
      params: serializeParams(config.params as Record<string, unknown> | undefined),
      connectTimeout: config.timeout || 15000,
      readTimeout: config.timeout || 15000,
    });

    let responseData = nativeRes.data;
    if (typeof responseData === 'string') {
      const trimmed = responseData.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          responseData = JSON.parse(trimmed);
        } catch {
          // Leave string as-is
        }
      }
    }

    const axiosResponse: AxiosResponse = {
      data: responseData,
      status: nativeRes.status,
      statusText: String(nativeRes.status),
      headers: nativeRes.headers || {},
      config,
      request: null,
    };

    const validateStatus = config.validateStatus || ((status: number) => status >= 200 && status < 300);
    if (!validateStatus(nativeRes.status)) {
      throw new AxiosError(
        `Request failed with status code ${nativeRes.status}`,
        nativeRes.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
        config,
        null,
        axiosResponse
      );
    }

    return axiosResponse;
  } catch (err) {
    if (err instanceof AxiosError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Network error';
    throw new AxiosError(message, AxiosError.ERR_NETWORK, config, {});
  }
}

const axiosInstance = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Route API requests through native CapacitorHttp on Android APK,
// and keep standard '/api' Next.js proxy in Web mode.
axiosInstance.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
  if (isNativePlatform()) {
    config.adapter = nativeCapacitorAdapter;
  }
  return config;
});

let isRefreshing = false;
let isRedirectingToLogin = false;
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

function redirectToLogin(reasonToast?: string) {
  if (typeof window === 'undefined' || isRedirectingToLogin) return;
  const hadSession = Boolean(localStorage.getItem('user_role'));

  isRedirectingToLogin = true;
  localStorage.clear();
  clearNativeCookies().catch(() => {});

  if (reasonToast && hadSession) {
    toast.error(reasonToast);
  }

  if (isCapacitorAppBuild()) {
    notifyAuthStateChanged();
    setTimeout(() => {
      isRedirectingToLogin = false;
    }, 800);
    return;
  }

  const pathname = window.location.pathname;
  const alreadyOnLogin = pathname === '/login' || pathname === '/login/';
  if (alreadyOnLogin) {
    isRedirectingToLogin = false;
    return;
  }

  window.location.replace('/login');
}

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (typeof window !== 'undefined' && sessionStorage.getItem('is_logging_out') === 'true') {
      return Promise.reject(error);
    }

    if (error.response?.status === 403) {
      const errorDetail = error.response.data?.detail;
      if (errorDetail === 'Your account has been blocked by the admin. You are logged out.') {
        redirectToLogin('Your account has been blocked by the admin.');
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
        redirectToLogin('Session expired. Please sign in again.');
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;