'use client';

import React, { useEffect, useState } from 'react';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { usePathname, useRouter } from 'next/navigation';
import DeliveryHeader from '@/components/common/DeliveryHeader';
import DeliveryBottomNav from '@/components/common/DeliveryBottomNav';
import OfflineIndicator from '@/components/common/OfflineIndicator';
import '@/app/globals.css';
import { Toaster } from 'sonner';
import { unlockDeliveryAudio } from '@/features/delivery/utils/deliveryAudio';
import {
  configureNativeStatusBar,
  isNativePlatform,
  minimizeAndroidApp,
  registerAndroidBackButton,
} from '@/lib/capacitorBridge';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthPage = pathname === '/login' || pathname === '/login/';
  const [nativeAuthChecked, setNativeAuthChecked] = useState(false);

  // Sync Android StatusBar theme & hardware Back button
  useEffect(() => {
    configureNativeStatusBar(isAuthPage).catch(() => {});

    let cleanupBack = () => {};
    registerAndroidBackButton(() => {
      if (pathname === '/profile' || pathname === '/profile/') {
        router.push('/');
      } else {
        minimizeAndroidApp().catch(() => {});
      }
    }).then((unsubscribe) => {
      cleanupBack = unsubscribe;
    });

    return () => {
      cleanupBack();
    };
  }, [isAuthPage, pathname, router]);

  // Client-side session guard for static Capacitor Android APK (where middleware does not run)
  useEffect(() => {
    if (!isNativePlatform()) {
      setNativeAuthChecked(true);
      return;
    }

    const userRole = typeof window !== 'undefined' ? localStorage.getItem('user_role') : null;
    const isAuthenticated = userRole === 'delivery_boy';

    if (!isAuthenticated && !isAuthPage) {
      router.replace('/login');
      return;
    }

    if (isAuthenticated && isAuthPage) {
      router.replace('/');
      return;
    }

    setNativeAuthChecked(true);
  }, [isAuthPage, router]);

  useEffect(() => {
    // Register PWA service worker on Web browsers (skip inside native Capacitor APK)
    if (
      typeof window !== 'undefined' &&
      !isNativePlatform() &&
      'serviceWorker' in navigator
    ) {
      navigator.serviceWorker
        .register('/sw.js')
        .catch((err) => console.debug('SW registration skipped:', err));
    }

    // Unlock Web Audio once on first touch/click so mobile browsers allow order rings
    const handleFirstGesture = () => {
      unlockDeliveryAudio();
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('pointerdown', handleFirstGesture);
    };

    window.addEventListener('touchstart', handleFirstGesture, { passive: true });
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('pointerdown', handleFirstGesture);
    };
  }, []);

  return (
    <html lang="en" className="h-full">
      <head>
        <title>Empire Plaza - Delivery Partner</title>
        <meta
          name="description"
          content="Empire Plaza Delivery Partner App - Live Orders & Real-time Delivery Tracking"
        />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <meta name="theme-color" content={isAuthPage ? '#015a41' : '#0f172a'} />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content={isAuthPage ? 'black-translucent' : 'default'}
        />
        <meta name="apple-mobile-web-app-title" content="EP Delivery" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/icons/icon-192.png" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.__pwaDeferredPrompt = null;
              window.addEventListener('beforeinstallprompt', function(e) {
                e.preventDefault();
                window.__pwaDeferredPrompt = e;
                window.dispatchEvent(new CustomEvent('pwa-prompt-available'));
              });
            `,
          }}
        />
      </head>
      <body
        className={`${plusJakartaSans.className} min-h-screen w-full m-0 p-0 ${
          isAuthPage ? 'bg-[#015a41]' : 'bg-[#F6F7F9]'
        }`}
      >
        {!nativeAuthChecked ? (
          <div className="min-h-[100dvh] w-full bg-[#015a41] flex items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-brand-gold/20 border border-brand-gold/40 flex items-center justify-center font-serif font-black text-brand-gold text-xl">
              ep
            </div>
          </div>
        ) : isAuthPage ? (
          <div className="w-full min-h-[100dvh] bg-[#015a41] m-0 p-0 overflow-x-hidden">
            <OfflineIndicator />
            {children}
          </div>
        ) : (
          <div className="min-h-[100dvh] bg-[#F6F7F9] flex flex-col w-full relative">
            <DeliveryHeader />
            <OfflineIndicator />

            <main className="flex-1 w-full max-w-md md:max-w-3xl mx-auto px-4 pt-4 pb-24">
              {children}
            </main>

            <DeliveryBottomNav />
          </div>
        )}

        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}