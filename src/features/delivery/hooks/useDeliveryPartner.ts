'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { extractErrorMessages } from '@/utils/extractErrorMessages';
import { getPusherClient } from '@/lib/pusherClient';
import { useWakeLock } from '@/hooks/useWakeLock';
import {
  clearNativeCookies,
  initNativeOrderNotifications,
  isCapacitorAppBuild,
  isNativePlatform,
  notifyAuthStateChanged,
  sendNativeOrderNotification,
  startNativeBackgroundGps,
  stopNativeBackgroundGps,
} from '@/lib/capacitorBridge';
import {
  getAvailableDeliveriesApi,
  getCurrentDeliveryApi,
  getDeliveryProfileApi,
  toggleDutyStatusApi,
  acceptDeliveryApi,
  completeDeliveryApi,
  updateLocationApi,
} from '../api/deliveryApi';
import {
  DeliveryAssignment,
  DeliveryBoyProfileData,
  DeliveryOrder,
} from '../types/deliveryTypes';
import { playDeliveryCompleteChime, unlockDeliveryAudio } from '../utils/deliveryAudio';

export const MAX_BATCH_LIMIT = 4;

export type GpsReadinessStatus = 'active' | 'searching' | 'denied' | 'off' | 'paused';

export function useDeliveryPartner() {
  const [profile, setProfile] = useState<DeliveryBoyProfileData | null>(null);
  const [isOnDuty, setIsOnDuty] = useState(true);
  const [activeDeliveries, setActiveDeliveries] = useState<DeliveryAssignment[]>([]);
  const [availableOrders, setAvailableOrders] = useState<DeliveryOrder[]>([]);
  const [incomingOrderOffer, setIncomingOrderOffer] = useState<DeliveryOrder | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GpsReadinessStatus>('searching');
  const [backgroundGpsActive, setBackgroundGpsActive] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isAccepting, setIsAccepting] = useState<number | null>(null);
  const [isCompleting, setIsCompleting] = useState<number | null>(null);
  const [isTogglingDuty, setIsTogglingDuty] = useState(false);

  const knownAvailableIdsRef = useRef<Set<number>>(new Set());
  const isFirstLoadRef = useRef(true);
  const lastLocationSentRef = useRef<number>(0);
  const activeDeliveriesCountRef = useRef<number>(0);
  const isOnDutyRef = useRef<boolean>(true);
  const bestAccuracyRef = useRef<number>(9999);

  // Keep phone screen awake while on duty (native Android KeepAwake or Web Wake Lock)
  const { isActive: wakeLockActive } = useWakeLock(isOnDuty);

  activeDeliveriesCountRef.current = activeDeliveries.length;
  isOnDutyRef.current = isOnDuty;

  // Initialize high-priority Android notification channel while on duty
  useEffect(() => {
    if (isOnDuty && isNativePlatform()) {
      initNativeOrderNotifications().catch(() => {});
    }
  }, [isOnDuty]);

  // 1. Fetch Profile and Duty Status
  const fetchProfile = useCallback(async () => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('is_logging_out') === 'true') {
      return;
    }
    try {
      const data = await getDeliveryProfileApi();
      setProfile(data);
      setIsOnDuty(data.is_on_duty);
    } catch (err: unknown) {
      console.error('Failed to load rider profile:', err);
    }
  }, []);

  // 2. Fetch Active Deliveries & Available Orders
  const loadDeliveryData = useCallback(async (silent = false) => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('is_logging_out') === 'true') {
      return;
    }
    if (!silent) setLoading(true);

    try {
      const [currentRes, availableRes] = await Promise.all([
        getCurrentDeliveryApi(),
        getAvailableDeliveriesApi(),
      ]);

      const currentList: DeliveryAssignment[] =
        currentRes.active_deliveries && currentRes.active_deliveries.length > 0
          ? currentRes.active_deliveries
          : currentRes.active_delivery
          ? [currentRes.active_delivery]
          : [];

      setActiveDeliveries(currentList);

      const orders = Array.isArray(availableRes) ? availableRes : [];
      setAvailableOrders(orders);

      if (isFirstLoadRef.current) {
        orders.forEach((o) => knownAvailableIdsRef.current.add(o.id));
        isFirstLoadRef.current = false;
      } else {
        const freshOrders = orders.filter((o) => !knownAvailableIdsRef.current.has(o.id));
        if (freshOrders.length > 0) {
          const fresh = freshOrders[0];
          if (isOnDutyRef.current && activeDeliveriesCountRef.current < MAX_BATCH_LIMIT) {
            setIncomingOrderOffer(fresh);
            const paymentText =
              fresh.payment_status === 'pending' ? `COD ₹${fresh.total_price}` : `Paid ₹${fresh.total_price}`;
            // Fire heads-up Android notification so rider hears/sees alert even inside Google Maps
            sendNativeOrderNotification({
              id: fresh.id,
              title: `New Delivery Order #${fresh.id} (${paymentText})`,
              body: `${fresh.customer_name} · ${fresh.delivery_address}`,
            }).catch(() => {});
          }
          toast.info(`New pickup ready: Order #${fresh.id}`, {
            duration: 4000,
          });
        }
        orders.forEach((o) => knownAvailableIdsRef.current.add(o.id));
      }
    } catch (err: unknown) {
      console.error('Failed to load delivery data:', err);
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (!silent && status !== 401) {
        toast.error(extractErrorMessages(err));
      }
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchProfile();
    loadDeliveryData(false);
  }, [fetchProfile, loadDeliveryData]);

  // Auto-refresh immediately when phone reconnects after a signal drop
  useEffect(() => {
    const handleReconnect = () => {
      loadDeliveryData(true);
      fetchProfile();
    };
    window.addEventListener('online', handleReconnect);
    return () => window.removeEventListener('online', handleReconnect);
  }, [loadDeliveryData, fetchProfile]);

  // 3. Realtime Pusher Subscription on 'orders-channel'
  useEffect(() => {
    const pusher = getPusherClient();
    if (!pusher) return;

    const channel = pusher.subscribe('orders-channel');

    const handleRealtimeUpdate = () => {
      loadDeliveryData(true);
      fetchProfile();
    };

    channel.bind('order-ready-for-pickup', handleRealtimeUpdate);
    channel.bind('order-status-updated', handleRealtimeUpdate);
    channel.bind('new-order', handleRealtimeUpdate);

    return () => {
      channel.unbind('order-ready-for-pickup', handleRealtimeUpdate);
      channel.unbind('order-status-updated', handleRealtimeUpdate);
      channel.unbind('new-order', handleRealtimeUpdate);
      pusher.unsubscribe('orders-channel');
    };
  }, [loadDeliveryData, fetchProfile]);

  // Polling fallback every 12 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      loadDeliveryData(true);
    }, 12000);

    return () => clearInterval(interval);
  }, [loadDeliveryData]);

  // 4. Live GPS Tracking (Android Foreground Background-Service on APK, GNSS on Web)
  useEffect(() => {
    if (!isOnDuty) {
      setGpsStatus('paused');
      setBackgroundGpsActive(false);
      stopNativeBackgroundGps().catch(() => {});
      return;
    }

    const notifyGpsLost = () => {
      if (typeof window !== 'undefined' && sessionStorage.getItem('is_logging_out') === 'true') {
        return;
      }
      updateLocationApi(null, null, true).catch(() => {});
    };

    const pushCoordsToServer = (latitude: number, longitude: number, accuracy: number) => {
      if (typeof window !== 'undefined' && sessionStorage.getItem('is_logging_out') === 'true') {
        return;
      }
      setGpsStatus('active');
      const now = Date.now();

      if (
        bestAccuracyRef.current < 50 &&
        accuracy > 150 &&
        now - lastLocationSentRef.current < 20000
      ) {
        return;
      }

      if (accuracy < bestAccuracyRef.current || now - lastLocationSentRef.current > 30000) {
        bestAccuracyRef.current = accuracy;
      }

      if (now - lastLocationSentRef.current >= 4000) {
        lastLocationSentRef.current = now;
        updateLocationApi(latitude, longitude, false, Math.round(accuracy)).catch((err) => {
          if (
            err?.response?.status === 401 &&
            err?.response?.data?.error?.includes('another device')
          ) {
            toast.error('You were logged out because this account was opened on another phone.');
            if (typeof window !== 'undefined') {
              localStorage.clear();
              clearNativeCookies().catch(() => {});
              if (isCapacitorAppBuild()) {
                notifyAuthStateChanged();
              } else {
                window.location.replace('/login');
              }
            }
          }
        });
      }
    };

    // Native Android Background Geolocation Foreground Service
    let cancelled = false;
    let watchId: number | null = null;
    let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

    const startBrowserFallbackGps = () => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGpsStatus('off');
        return;
      }

      if (
        typeof window !== 'undefined' &&
        !isNativePlatform() &&
        window.location.protocol === 'http:' &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1'
      ) {
        toast.warning('Live GPS requires a secure HTTPS connection.');
      }

      const handleGeoError = (err: GeolocationPositionError) => {
        if (err.code === 1) {
          setGpsStatus('denied');
          notifyGpsLost();
          toast.error('GPS permission denied. Please allow location access in phone settings.');
        } else if (err.code === 2) {
          setGpsStatus('off');
          notifyGpsLost();
          toast.warning('Phone GPS is off. Please turn on device location.');
        }
      };

      const strictGeoOptions: PositionOptions = {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 12000,
      };

      navigator.geolocation.getCurrentPosition(
        (pos) => pushCoordsToServer(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
        handleGeoError,
        strictGeoOptions
      );

      watchId = navigator.geolocation.watchPosition(
        (pos) => pushCoordsToServer(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
        handleGeoError,
        strictGeoOptions
      );

      heartbeatInterval = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            pushCoordsToServer(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
          handleGeoError,
          strictGeoOptions
        );
      }, 6000);
    };

    setGpsStatus('searching');

    if (isNativePlatform()) {
      startNativeBackgroundGps(
        ({ latitude, longitude, accuracy }) => {
          if (!cancelled) {
            setBackgroundGpsActive(true);
            pushCoordsToServer(latitude, longitude, accuracy);
          }
        },
        (errCode) => {
          if (cancelled) return;
          setBackgroundGpsActive(false);
          if (errCode === 'denied') {
            setGpsStatus('denied');
            notifyGpsLost();
            toast.error('Location permission needed. Enable location in Profile > Android Settings.');
          } else {
            setGpsStatus('off');
            notifyGpsLost();
          }
        }
      ).then((started) => {
        if (!cancelled) {
          if (started) {
            setBackgroundGpsActive(true);
          } else {
            startBrowserFallbackGps();
          }
        }
      });
    } else {
      startBrowserFallbackGps();
    }

    return () => {
      cancelled = true;
      setBackgroundGpsActive(false);
      stopNativeBackgroundGps().catch(() => {});
      if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
      if (heartbeatInterval !== null) {
        clearInterval(heartbeatInterval);
      }
    };
  }, [isOnDuty]);

  // Manual Refresh
  const handleRefresh = async () => {
    unlockDeliveryAudio();
    setRefreshing(true);
    await Promise.all([fetchProfile(), loadDeliveryData(true)]);
    toast.success('Orders updated');
  };

  // Toggle On / Off Duty
  const handleToggleDuty = async () => {
    unlockDeliveryAudio();
    setIsTogglingDuty(true);
    try {
      const res = await toggleDutyStatusApi();
      setIsOnDuty(res.is_on_duty);
      if (profile) {
        setProfile({ ...profile, is_on_duty: res.is_on_duty });
      }
      if (res.is_on_duty) {
        toast.success('You are now ONLINE and ready for deliveries.');
      } else {
        setIncomingOrderOffer(null);
        stopNativeBackgroundGps().catch(() => {});
        updateLocationApi(null, null, true).catch(() => {});
        toast.warning('You are now OFFLINE.');
      }
    } catch (err: unknown) {
      toast.error(extractErrorMessages(err));
    } finally {
      setIsTogglingDuty(false);
    }
  };

  const dismissIncomingOffer = useCallback(() => {
    setIncomingOrderOffer(null);
  }, []);

  // Accept Ready Order (Strict limit up to MAX_BATCH_LIMIT = 4)
  const handleAcceptOrder = async (orderId: number) => {
    unlockDeliveryAudio();
    if (!isOnDuty) {
      toast.error('You are currently OFFLINE. Go Online to accept orders.');
      return;
    }

    if (activeDeliveries.length >= MAX_BATCH_LIMIT) {
      toast.error(`Batch full. You can carry up to ${MAX_BATCH_LIMIT} orders at once.`);
      return;
    }

    setIsAccepting(orderId);
    setIncomingOrderOffer(null);
    try {
      const assignedDelivery = await acceptDeliveryApi(orderId);
      setActiveDeliveries((prev) => [...prev, assignedDelivery]);
      setAvailableOrders((prev) => prev.filter((o) => o.id !== orderId));
      toast.success(
        `Order #${orderId} accepted (${activeDeliveries.length + 1}/${MAX_BATCH_LIMIT} active)`
      );
      fetchProfile();
    } catch (err: unknown) {
      toast.error(extractErrorMessages(err));
      loadDeliveryData(true);
    } finally {
      setIsAccepting(null);
    }
  };

  // Mark Delivery Completed
  const handleCompleteDelivery = async (orderId: number) => {
    setIsCompleting(orderId);
    try {
      await completeDeliveryApi(orderId);
      setActiveDeliveries((prev) =>
        prev.filter((d) => d.order !== orderId && d.order_details?.id !== orderId)
      );
      playDeliveryCompleteChime();
      toast.success(`Order #${orderId} marked as delivered!`);
      loadDeliveryData(true);
      fetchProfile();
    } catch (err: unknown) {
      toast.error(extractErrorMessages(err));
    } finally {
      setIsCompleting(null);
    }
  };

  return {
    profile,
    isOnDuty,
    wakeLockActive,
    gpsStatus,
    backgroundGpsActive,
    activeDeliveries,
    activeDelivery: activeDeliveries[0] || null,
    availableOrders,
    incomingOrderOffer,
    loading,
    refreshing,
    isAccepting,
    isCompleting,
    isTogglingDuty,
    maxBatchLimit: MAX_BATCH_LIMIT,
    canAcceptMore: isOnDuty && activeDeliveries.length < MAX_BATCH_LIMIT,
    handleRefresh,
    handleToggleDuty,
    handleAcceptOrder,
    handleCompleteDelivery,
    dismissIncomingOffer,
  };
}
