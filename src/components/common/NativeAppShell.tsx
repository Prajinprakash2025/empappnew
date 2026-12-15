'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import DeliveryHeader from '@/components/common/DeliveryHeader';
import DeliveryBottomNav from '@/components/common/DeliveryBottomNav';
import OfflineIndicator from '@/components/common/OfflineIndicator';
import DeliveryLoginForm from '@/features/auth/components/DeliveryLoginForm';
import DeliveryMainPage from '@/features/delivery/DeliveryMainPage';
import ProfileMainPage from '@/features/profile/ProfileMainPage';
import { unlockDeliveryAudio } from '@/features/delivery/utils/deliveryAudio';
import {
  AUTH_STATE_CHANGED_EVENT,
  configureNativeStatusBar,
  minimizeAndroidApp,
  registerAndroidBackButton,
} from '@/lib/capacitorBridge';

export type NativeAppTab = 'deliveries' | 'profile';
type AuthState = 'checking' | 'unauthenticated' | 'authenticated';

/**
 * Single-page Android APK shell.
 * Runs entirely inside `/` (index.html) so Capacitor WebViewLocalServer's html5mode
 * never causes full-page reload loops or white/green flicker between Login, Dashboard, and Profile.
 */
export default function NativeAppShell() {
  const [authState, setAuthState] = useState<AuthState>('checking');
  const [activeTab, setActiveTab] = useState<NativeAppTab>('deliveries');

  const syncAuthFromStorage = useCallback(() => {
    if (typeof window === 'undefined') return;
    const isAuthed = localStorage.getItem('user_role') === 'delivery_boy';
    setAuthState(isAuthed ? 'authenticated' : 'unauthenticated');
    if (!isAuthed) {
      setActiveTab('deliveries');
    }
  }, []);

  // Check session immediately on mount & subscribe to login/logout/401 events
  useEffect(() => {
    syncAuthFromStorage();

    // Ensure no stale browser service workers run inside Android WebView
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => r.unregister()))
        .catch(() => {});
    }

    const handleAuthChange = () => {
      syncAuthFromStorage();
    };

    const handleFirstGesture = () => {
      unlockDeliveryAudio();
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('pointerdown', handleFirstGesture);
    };

    window.addEventListener(AUTH_STATE_CHANGED_EVENT, handleAuthChange);
    window.addEventListener('touchstart', handleFirstGesture, { passive: true });
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });

    return () => {
      window.removeEventListener(AUTH_STATE_CHANGED_EVENT, handleAuthChange);
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('pointerdown', handleFirstGesture);
    };
  }, [syncAuthFromStorage]);

  // Sync Android native status bar & hardware back button with current screen
  useEffect(() => {
    const isAuthScreen = authState !== 'authenticated';
    configureNativeStatusBar(isAuthScreen).catch(() => {});

    let cleanupBack = () => {};
    registerAndroidBackButton(() => {
      if (authState === 'authenticated' && activeTab === 'profile') {
        setActiveTab('deliveries');
      } else {
        minimizeAndroidApp().catch(() => {});
      }
    }).then((unsubscribe) => {
      cleanupBack = unsubscribe;
    });

    return () => {
      cleanupBack();
    };
  }, [authState, activeTab]);

  // Brief splash matching Android's #093432 launch screen while reading localStorage (<10ms)
  if (authState === 'checking') {
    return (
      <div className="min-h-[100dvh] w-full bg-[#093432] flex flex-col items-center justify-center gap-4 text-brand-cream">
        <img
          src="/icons/icon-192.png"
          alt="Empire Plaza"
          className="w-24 h-24 rounded-2xl object-contain"
        />
        <Loader2 className="animate-spin text-brand-gold" size={24} />
      </div>
    );
  }

  // Unauthenticated: Render Rider Sign In directly (zero redirects, zero API calls, zero blink)
  if (authState === 'unauthenticated') {
    return (
      <div className="w-full min-h-[100dvh] bg-[#015a41] m-0 p-0 overflow-x-hidden">
        <OfflineIndicator />
        <DeliveryLoginForm />
      </div>
    );
  }

  // Authenticated: Render full Rider App shell with instant 0ms tab switching
  return (
    <div className="min-h-[100dvh] bg-[#F6F7F9] flex flex-col w-full relative">
      <DeliveryHeader onNavigate={setActiveTab} />
      <OfflineIndicator />

      <main className="flex-1 w-full max-w-md md:max-w-3xl mx-auto px-4 pt-4 pb-24">
        {activeTab === 'profile' ? <ProfileMainPage /> : <DeliveryMainPage />}
      </main>

      <DeliveryBottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
