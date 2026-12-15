'use client';

import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { isNativePlatform } from '@/lib/capacitorBridge';

/**
 * Prevents protected rider pages (Dashboard / Profile) from mounting or firing API calls
 * on the static Capacitor Android APK when the rider is not logged in.
 * Renders identical initial markup on server & client to avoid React hydration mismatches.
 */
export default function NativeAuthGuard({ children }: { children: React.ReactNode }) {
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (!isNativePlatform()) {
      setAuthorized(true);
      return;
    }

    const userRole = localStorage.getItem('user_role');
    if (userRole === 'delivery_boy') {
      setAuthorized(true);
    } else {
      window.location.replace('/login/');
    }
  }, []);

  if (!authorized) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="animate-spin text-emerald-700" size={28} />
        <span className="text-xs font-semibold tracking-wide">Loading Rider Session...</span>
      </div>
    );
  }

  return <>{children}</>;
}
