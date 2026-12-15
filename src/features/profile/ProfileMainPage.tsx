'use client';

import React, { useEffect, useState } from 'react';
import {
  Bike,
  Phone,
  Clock,
  CheckCircle2,
  Package,
  LogOut,
  Power,
  RotateCw,
  Navigation,
  Volume2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { extractErrorMessages } from '@/utils/extractErrorMessages';
import {
  getDeliveryHistoryApi,
  getDeliveryProfileApi,
  toggleDutyStatusApi,
} from '../delivery/api/deliveryApi';
import {
  DeliveryAssignment,
  DeliveryBoyProfileData,
} from '../delivery/types/deliveryTypes';
import { useDeliveryLogout } from '../auth/hooks/useDeliveryLogout';
import { playTestOrderChime, unlockDeliveryAudio } from '../delivery/utils/deliveryAudio';
import PWAInstallButton from '@/components/common/PWAInstallButton';
import {
  checkNativeNotificationPermission,
  isNativeAndroid,
  openAndroidLocationSettings,
  sendNativeOrderNotification,
} from '@/lib/capacitorBridge';

export default function ProfileMainPage() {
  const { logout, loggingOut } = useDeliveryLogout();

  const [profile, setProfile] = useState<DeliveryBoyProfileData | null>(null);
  const [history, setHistory] = useState<DeliveryAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTogglingDuty, setIsTogglingDuty] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isAndroidApp, setIsAndroidApp] = useState(false);
  const [notifStatus, setNotifStatus] = useState<'granted' | 'denied' | 'web'>('web');

  const fetchProfileAndHistory = async () => {
    setLoading(true);
    try {
      const [profileData, historyData] = await Promise.all([
        getDeliveryProfileApi(),
        getDeliveryHistoryApi(),
      ]);
      setProfile(profileData);
      setHistory(Array.isArray(historyData) ? historyData : []);
    } catch (err: unknown) {
      console.error('Failed to load profile data:', err);
      toast.error(extractErrorMessages(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileAndHistory();
    const android = isNativeAndroid();
    setIsAndroidApp(android);
    if (android) {
      checkNativeNotificationPermission().then(setNotifStatus);
    }
  }, []);

  const handleToggleDuty = async () => {
    unlockDeliveryAudio();
    setIsTogglingDuty(true);
    try {
      const res = await toggleDutyStatusApi();
      if (profile) {
        setProfile({ ...profile, is_on_duty: res.is_on_duty });
      }
      if (res.is_on_duty) {
        toast.success('Duty status switched to ONLINE');
      } else {
        toast.warning('Duty status switched to OFFLINE');
      }
    } catch (err: unknown) {
      toast.error(extractErrorMessages(err));
    } finally {
      setIsTogglingDuty(false);
    }
  };

  const handleSoundCheck = async () => {
    playTestOrderChime();
    if (isAndroidApp) {
      const sent = await sendNativeOrderNotification({
        id: 9999,
        title: 'Empire Plaza · Alert Test',
        body: 'Incoming order sound and vibration are working properly.',
      });
      if (sent) {
        setNotifStatus('granted');
      }
    }
    toast.success('Order alert sound & vibration tested');
  };

  const handleConfirmLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Rider Identity Card */}
      <section className="bg-slate-900 text-white rounded-3xl p-5 shadow-sm border border-slate-800 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-brand-gold text-slate-950 flex items-center justify-center shrink-0">
              <Bike size={28} />
            </div>

            <div className="min-w-0">
              <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5 flex-wrap">
                <span>{profile?.employee_id || 'RIDER'}</span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="text-emerald-300">Verified Partner</span>
              </div>

              <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight mt-0.5 truncate">
                {profile?.name || 'Delivery Partner'}
              </h1>
              <p className="text-xs text-slate-400">@{profile?.username || 'partner'}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchProfileAndHistory}
            aria-label="Refresh profile and history"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <RotateCw size={17} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/10 text-xs">
          <div className="flex items-center gap-2 text-slate-200 min-w-0">
            <Phone size={14} className="text-brand-gold shrink-0" />
            <span className="font-semibold truncate tabular-nums">
              {profile?.phone_number || 'Not set'}
            </span>
          </div>

          <div className="flex items-center gap-2 text-slate-200 min-w-0">
            <Navigation size={14} className="text-brand-gold shrink-0" />
            <span className="font-semibold truncate">
              {profile?.vehicle_number || 'Vehicle not set'}
            </span>
          </div>
        </div>
      </section>

      {/* Duty Toggle & Sound Readiness Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Shift Duty Switch */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                profile?.is_on_duty
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              <Power size={18} />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold text-slate-900 block leading-tight">
                Shift Status
              </span>
              <span className="text-xs text-slate-500 block mt-0.5">
                {profile?.is_on_duty ? 'Online · Receiving orders' : 'Offline · Orders paused'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleDuty}
            disabled={isTogglingDuty}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
              profile?.is_on_duty
                ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {isTogglingDuty ? 'Updating...' : profile?.is_on_duty ? 'Go Offline' : 'Go Online'}
          </button>
        </div>

        {/* Phone Sound Alert Check */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Volume2 size={18} />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold text-slate-900 block leading-tight">
                Order Ring Check
              </span>
              <span className="text-xs text-slate-500 block mt-0.5">
                Verify sound &amp; vibration before shift
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSoundCheck}
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
          >
            Test Sound
          </button>
        </div>
      </div>

      {/* Native Android Background GPS & Notification Readiness */}
      {isAndroidApp && (
        <section className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-sm font-bold text-slate-900 block leading-tight">
              Android Background GPS
            </span>
            <span className="text-xs text-slate-600 block mt-0.5">
              Set location to &ldquo;Allow all the time&rdquo; for locked-screen tracking · Alerts{' '}
              {notifStatus === 'granted' ? 'enabled' : 'needs permission'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => openAndroidLocationSettings()}
            className="min-h-[44px] px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
          >
            GPS Settings
          </button>
        </section>
      )}

      {/* Shift & Lifetime Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-1">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Package size={17} />
          </div>
          <span className="text-xs font-medium text-slate-500 block pt-1">Today Delivered</span>
          <span className="text-2xl font-extrabold text-slate-900 tabular-nums block">
            {profile?.today_delivered || 0}
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-1">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <CheckCircle2 size={17} />
          </div>
          <span className="text-xs font-medium text-slate-500 block pt-1">Total Deliveries</span>
          <span className="text-2xl font-extrabold text-slate-900 tabular-nums block">
            {profile?.total_delivered || 0}
          </span>
        </div>
      </div>

      {/* Recent Delivery History */}
      <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 tabular-nums">
            <Clock size={16} className="text-slate-400" />
            <span>Recent Deliveries ({history.length})</span>
          </h2>
          <span className="text-xs text-slate-500">Latest 50</span>
        </div>

        {history.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-sm space-y-1">
            <p className="font-semibold text-slate-700">No completed deliveries yet</p>
            <p className="text-xs text-slate-500">
              Finished orders will show up here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
            {history.map((item) => {
              const order = item.order_details;
              const deliveredTime = item.delivered_at
                ? new Date(item.delivered_at).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  })
                : 'Delivered';

              return (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-slate-900 tabular-nums">
                        Order #{item.order}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-xs font-semibold text-emerald-700">Delivered</span>
                    </div>

                    <span className="font-extrabold text-slate-900 tabular-nums shrink-0">
                      ₹{order?.total_price || 0}
                    </span>
                  </div>

                  {order && (
                    <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                      <span className="truncate">
                        {order.customer_name} · {order.delivery_address}
                      </span>
                      <span className="tabular-nums shrink-0 text-slate-400">{deliveredTime}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* PWA Install Option */}
      <PWAInstallButton variant="profile" />

      {/* Protected Sign Out Action */}
      <button
        type="button"
        onClick={() => setShowLogoutConfirm(true)}
        disabled={loggingOut}
        className="w-full min-h-[48px] rounded-2xl bg-white border border-red-200 hover:bg-red-50 text-red-700 font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
      >
        <LogOut size={17} className={loggingOut ? 'animate-spin' : ''} />
        <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
      </button>

      {/* Sign Out Confirmation Modal */}
      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm sign out"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-4 pb-safe"
        >
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(false)}
              aria-label="Close sign out dialog"
              className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-full text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center">
              <LogOut size={22} />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900">Sign out of Rider App?</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your shift will be set to offline and you will stop receiving new delivery orders.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleConfirmLogout}
                disabled={loggingOut}
                className="w-full min-h-[48px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm transition active:scale-[0.98] cursor-pointer"
              >
                {loggingOut ? 'Signing out...' : 'Yes, Sign Out'}
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                disabled={loggingOut}
                className="w-full min-h-[46px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition cursor-pointer"
              >
                Stay Signed In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
