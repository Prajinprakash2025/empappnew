'use client';

import React from 'react';
import { Power, RotateCw } from 'lucide-react';
import { GpsReadinessStatus } from '../hooks/useDeliveryPartner';

interface DutyStatusBannerProps {
  isOnDuty: boolean;
  onToggleDuty: () => void;
  isToggling: boolean;
  onRefresh: () => void;
  refreshing: boolean;
  wakeLockActive?: boolean;
  gpsStatus?: GpsReadinessStatus;
  backgroundGpsActive?: boolean;
}

const GPS_LABEL_MAP: Record<GpsReadinessStatus, string> = {
  active: 'GPS Active',
  searching: 'Finding GPS',
  denied: 'GPS Blocked',
  off: 'GPS Off',
  paused: 'GPS Paused',
};

export default function DutyStatusBanner({
  isOnDuty,
  onToggleDuty,
  isToggling,
  onRefresh,
  refreshing,
  wakeLockActive = false,
  gpsStatus = 'paused',
  backgroundGpsActive = false,
}: DutyStatusBannerProps) {
  return (
    <section
      aria-label="Shift duty status"
      className={`rounded-2xl p-4 border transition-colors flex items-center justify-between gap-3 ${
        isOnDuty
          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
          : 'bg-red-50 border-red-200 text-red-950'
      }`}
    >
      <div className="min-w-0">
        <div className="text-sm font-bold leading-tight">
          {isOnDuty ? 'On Duty — Online' : 'Off Duty — Offline'}
        </div>
        <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          {isOnDuty ? (
            <>
              <span
                className={
                  gpsStatus === 'denied' || gpsStatus === 'off'
                    ? 'text-red-700 font-semibold'
                    : 'text-emerald-800 font-medium'
                }
              >
                {backgroundGpsActive && gpsStatus === 'active'
                  ? 'Background GPS Active'
                  : GPS_LABEL_MAP[gpsStatus]}
              </span>
              {wakeLockActive && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Screen Awake</span>
                </>
              )}
            </>
          ) : (
            <span>Go online to receive kitchen orders</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh orders"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center transition active:scale-95 cursor-pointer"
        >
          <RotateCw size={18} className={refreshing ? 'animate-spin' : ''} />
        </button>

        <button
          type="button"
          onClick={onToggleDuty}
          disabled={isToggling}
          className={`min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
            isOnDuty
              ? 'bg-white border border-red-300 text-red-700 hover:bg-red-50'
              : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
          }`}
        >
          <Power size={15} />
          <span>{isToggling ? 'Updating...' : isOnDuty ? 'Go Offline' : 'Go Online'}</span>
        </button>
      </div>
    </section>
  );
}
