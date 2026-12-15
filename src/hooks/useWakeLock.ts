'use client';

import { useEffect, useRef, useState } from 'react';
import { isNativePlatform, setNativeKeepAwake } from '@/lib/capacitorBridge';

/**
 * Keeps the phone screen awake while a delivery rider is On Duty.
 * Uses native Android KeepAwake (FLAG_KEEP_SCREEN_ON) inside Capacitor APK,
 * and falls back to the browser Screen Wake Lock API on mobile web.
 */
export function useWakeLock(enabled: boolean) {
  const [isSupported, setIsSupported] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    // 1. Native Android / Capacitor KeepAwake path
    if (isNativePlatform()) {
      setIsSupported(true);
      let cancelled = false;

      setNativeKeepAwake(enabled).then((active) => {
        if (!cancelled) setIsActive(active);
      });

      return () => {
        cancelled = true;
        setNativeKeepAwake(false).catch(() => {});
        setIsActive(false);
      };
    }

    // 2. Web Browser Screen Wake Lock fallback
    const supported =
      typeof navigator !== 'undefined' && 'wakeLock' in navigator && Boolean(navigator.wakeLock);
    setIsSupported(supported);

    if (!supported || !enabled) {
      if (sentinelRef.current && !sentinelRef.current.released) {
        sentinelRef.current.release().catch(() => {});
        sentinelRef.current = null;
      }
      setIsActive(false);
      return;
    }

    let cancelled = false;

    const acquireWakeLock = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          sentinel.release().catch(() => {});
          return;
        }
        sentinelRef.current = sentinel;
        setIsActive(true);
        sentinel.addEventListener('release', () => {
          setIsActive(false);
        });
      } catch {
        setIsActive(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && enabled) {
        acquireWakeLock();
      }
    };

    acquireWakeLock();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (sentinelRef.current && !sentinelRef.current.released) {
        sentinelRef.current.release().catch(() => {});
        sentinelRef.current = null;
      }
      setIsActive(false);
    };
  }, [enabled]);

  return { isSupported, isActive };
}
