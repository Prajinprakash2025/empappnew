'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bike, User } from 'lucide-react';

export default function DeliveryBottomNav() {
  const pathname = usePathname();

  const isOrdersActive = pathname === '/' || pathname.startsWith('/orders');
  const isProfileActive = pathname === '/profile' || pathname === '/profile/';

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
    >
      <div className="h-[60px] w-full max-w-md md:max-w-3xl mx-auto grid grid-cols-2 items-center">
        <Link
          href="/"
          aria-current={isOrdersActive ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-h-[52px] gap-1 transition-colors ${
            isOrdersActive
              ? 'text-emerald-700 font-bold'
              : 'text-slate-500 hover:text-slate-800 font-medium'
          }`}
        >
          <Bike size={22} strokeWidth={isOrdersActive ? 2.4 : 1.9} />
          <span className="text-[11px] leading-none whitespace-nowrap">Deliveries</span>
        </Link>

        <Link
          href="/profile"
          aria-current={isProfileActive ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-h-[52px] gap-1 transition-colors ${
            isProfileActive
              ? 'text-emerald-700 font-bold'
              : 'text-slate-500 hover:text-slate-800 font-medium'
          }`}
        >
          <User size={22} strokeWidth={isProfileActive ? 2.4 : 1.9} />
          <span className="text-[11px] leading-none whitespace-nowrap">Profile</span>
        </Link>
      </div>
    </nav>
  );
}