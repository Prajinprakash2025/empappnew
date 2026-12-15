'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bike, User } from 'lucide-react';
import type { NativeAppTab } from './NativeAppShell';

interface DeliveryBottomNavProps {
  activeTab?: NativeAppTab;
  onTabChange?: (tab: NativeAppTab) => void;
}

export default function DeliveryBottomNav({
  activeTab,
  onTabChange,
}: DeliveryBottomNavProps) {
  const pathname = usePathname();

  const isOrdersActive = onTabChange
    ? activeTab === 'deliveries'
    : pathname === '/' || pathname.startsWith('/orders');
  const isProfileActive = onTabChange
    ? activeTab === 'profile'
    : pathname === '/profile' || pathname === '/profile/';

  const tabClass = (active: boolean) =>
    `flex flex-col items-center justify-center min-h-[52px] gap-1 transition-colors cursor-pointer ${
      active
        ? 'text-emerald-700 font-bold'
        : 'text-slate-500 hover:text-slate-800 font-medium'
    }`;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
    >
      <div className="h-[60px] w-full max-w-md md:max-w-3xl mx-auto grid grid-cols-2 items-center">
        {onTabChange ? (
          <>
            <button
              type="button"
              onClick={() => onTabChange('deliveries')}
              aria-current={isOrdersActive ? 'page' : undefined}
              className={tabClass(isOrdersActive)}
            >
              <Bike size={22} strokeWidth={isOrdersActive ? 2.4 : 1.9} />
              <span className="text-[11px] leading-none whitespace-nowrap">Deliveries</span>
            </button>

            <button
              type="button"
              onClick={() => onTabChange('profile')}
              aria-current={isProfileActive ? 'page' : undefined}
              className={tabClass(isProfileActive)}
            >
              <User size={22} strokeWidth={isProfileActive ? 2.4 : 1.9} />
              <span className="text-[11px] leading-none whitespace-nowrap">Profile</span>
            </button>
          </>
        ) : (
          <>
            <Link
              href="/"
              aria-current={isOrdersActive ? 'page' : undefined}
              className={tabClass(isOrdersActive)}
            >
              <Bike size={22} strokeWidth={isOrdersActive ? 2.4 : 1.9} />
              <span className="text-[11px] leading-none whitespace-nowrap">Deliveries</span>
            </Link>

            <Link
              href="/profile"
              aria-current={isProfileActive ? 'page' : undefined}
              className={tabClass(isProfileActive)}
            >
              <User size={22} strokeWidth={isProfileActive ? 2.4 : 1.9} />
              <span className="text-[11px] leading-none whitespace-nowrap">Profile</span>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}