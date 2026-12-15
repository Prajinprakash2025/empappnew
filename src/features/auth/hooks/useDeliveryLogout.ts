import { useState } from 'react';
import { deliveryLogoutApi } from '../api/authApi';
import { toast } from 'sonner';
import {
  clearNativeCookies,
  isCapacitorAppBuild,
  notifyAuthStateChanged,
  setNativeKeepAwake,
  stopNativeBackgroundGps,
} from '@/lib/capacitorBridge';

export const useDeliveryLogout = () => {
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearClientSession = () => {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('is_logging_out', 'true');
        localStorage.clear();
        sessionStorage.clear();
        const cookies = [
          'user_role',
          'username',
          'access_token',
          'refresh_token',
          'delivery_session_token',
          'access',
          'refresh',
        ];
        cookies.forEach((c) => {
          document.cookie = `${c}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
          document.cookie = `${c}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;`;
        });
      } catch (e) {
        console.warn('Storage clear notice:', e);
      }
    }
  };

  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setError(null);

    if (typeof window !== 'undefined') {
      sessionStorage.setItem('is_logging_out', 'true');
    }

    const toastId = toast.loading('Signing out...');

    try {
      // Stop Android background GPS foreground service and release screen wake lock
      await Promise.allSettled([stopNativeBackgroundGps(), setNativeKeepAwake(false)]);

      await Promise.race([
        deliveryLogoutApi(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3500)),
      ]);
    } catch (err: unknown) {
      console.warn('Logout API notice:', err);
    } finally {
      clearClientSession();
      await clearNativeCookies().catch(() => {});
      toast.dismiss(toastId);
      toast.success('Signed out successfully');

      if (isCapacitorAppBuild()) {
        notifyAuthStateChanged();
      } else if (typeof window !== 'undefined') {
        window.location.replace('/login');
      }
    }
  };

  return { logout, loggingOut, error, setError };
};