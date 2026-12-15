'use client';

import React, { useEffect } from 'react';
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
    if (!isNativePlatform()) return;

    const userRole = typeof window !== 'undefined' ? localStorage.getItem('user_role') : null;
    const isAuthenticated = userRole === 'delivery_boy';

    if (!isAuthenticated && !isAuthPage) {
      window.location.replace('/login/');
    } else if (isAuthenticated && isAuthPage) {
      window.location.replace('/');
    }
  }, [isAuthPage]);

  useEffect(() => {
    // Register PWA service worker on production Web browsers (skip inside native APK or dev server)
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      const isDevHost =
        window.location.hostname === 'localhost' ||
        window.location.hostname.startsWith('ais-dev-');

      if (isNativePlatform() || isDevHost) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => regs.forEach((r) => r.unregister()))
          .catch(() => {});
      } else {
        navigator.serviceWorker
          .register('/sw.js')
          .catch((err) => console.debug('SW registration skipped:', err));
      }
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
    <html lang="en" className="h-full" suppressHydrationWarning>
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
        suppressHydrationWarning
        className={`${plusJakartaSans.className} min-h-screen w-full m-0 p-0 ${
          isAuthPage ? 'bg-[#015a41]' : 'bg-[#F6F7F9]'
        }`}
      >
        {isAuthPage ? (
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