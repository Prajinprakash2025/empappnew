'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import type { NativeAppTab } from './NativeAppShell';

interface DeliveryHeaderProps {
  onNavigate?: (tab: NativeAppTab) => void;
}

export default function DeliveryHeader({ onNavigate }: DeliveryHeaderProps) {
  const [riderLabel, setRiderLabel] = useState<string>('Rider');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('username');
      const employeeId = localStorage.getItem('employee_id');
      setRiderLabel(employeeId || stored || 'Rider');
    }
  }, []);

  const brandContent = (
    <>
      <span className="w-8 h-8 rounded-lg bg-brand-gold text-slate-950 flex items-center justify-center font-serif font-black text-sm shrink-0">
        ep
      </span>
      <span className="font-serif font-bold tracking-wide text-sm text-white whitespace-nowrap">
        Empire Plaza
      </span>
    </>
  );

  const profileContent = (
    <>
      <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
      <span className="max-w-[130px] truncate">{riderLabel}</span>
    </>
  );

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-900 border-b border-slate-800 text-white pt-safe">
      <div className="h-[54px] w-full max-w-md md:max-w-3xl mx-auto px-4 flex items-center justify-between gap-4">
        {onNavigate ? (
          <button
            type="button"
            onClick={() => onNavigate('deliveries')}
            className="flex items-center gap-2.5 min-h-[44px] shrink-0 whitespace-nowrap cursor-pointer"
          >
            {brandContent}
          </button>
        ) : (
          <Link
            href="/"
            className="flex items-center gap-2.5 min-h-[44px] shrink-0 whitespace-nowrap"
          >
            {brandContent}
          </Link>
        )}

        {onNavigate ? (
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="flex items-center gap-1.5 min-h-[44px] px-2 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Open rider profile"
          >
            {profileContent}
          </button>
        ) : (
          <Link
            href="/profile"
            className="flex items-center gap-1.5 min-h-[44px] px-2 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
            aria-label="Open rider profile"
          >
            {profileContent}
          </Link>
        )}
      </div>
    </header>
  );
}