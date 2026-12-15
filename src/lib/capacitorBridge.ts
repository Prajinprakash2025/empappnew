'use client';

import { Capacitor, registerPlugin } from '@capacitor/core';
import type { BackgroundGeolocationPlugin, Location } from '@capacitor-community/background-geolocation';

const DEFAULT_BACKEND_ORIGIN = 'https://delivery.empireplazakochi.com';
const DEFAULT_BACKEND_API = `${DEFAULT_BACKEND_ORIGIN}/api`;
const ORDER_NOTIFICATION_CHANNEL_ID = 'empire_plaza_orders';

export const AUTH_STATE_CHANGED_EVENT = 'ep-auth-state-changed';

let bgGeoPlugin: BackgroundGeolocationPlugin | null = null;
let activeWatcherId: string | null = null;

function getBgGeoPlugin(): BackgroundGeolocationPlugin {
  if (!bgGeoPlugin) {
    bgGeoPlugin = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');
  }
  return bgGeoPlugin;
}

export function isCapacitorAppBuild(): boolean {
  return process.env.NEXT_PUBLIC_CAPACITOR_APP === 'true' || isNativePlatform();
}

export function notifyAuthStateChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_STATE_CHANGED_EVENT));
  }
}

export function isNativePlatform(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isNativeAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

/**
 * Returns direct Empire Plaza API base URL inside the Capacitor Android APK,
 * and '/api' (proxied by Next.js rewrites) when running in Web mode.
 */
export function getApiBaseUrl(): string {
  if (isNativePlatform()) {
    return (
      process.env.NEXT_PUBLIC_BACKEND_API_URL || DEFAULT_BACKEND_API
    ).replace(/\/$/, '');
  }
  return '/api';
}

/**
 * Returns the backend origin (e.g. https://delivery.empireplazakochi.com)
 * so CapacitorHttp sends a trusted Origin/Referer header required by Django CSRF checks.
 */
export function getApiOrigin(): string {
  const apiUrl = (process.env.NEXT_PUBLIC_BACKEND_API_URL || DEFAULT_BACKEND_API).trim();
  try {
    return new URL(apiUrl).origin;
  } catch {
    return DEFAULT_BACKEND_ORIGIN;
  }
}

/**
 * Clear native Android cookies on sign-out or session expiry.
 */
export async function clearNativeCookies(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { CapacitorCookies } = await import('@capacitor/core');
    await CapacitorCookies.clearAllCookies();
  } catch {
    // Ignore if unavailable
  }
}

/**
 * Sync Android native status bar color with current screen theme.
 */
export async function configureNativeStatusBar(isAuthPage: boolean): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({
      color: isAuthPage ? '#093432' : '#0f172a',
    });
  } catch {
    // Ignore on unsupported platforms
  }
}

/**
 * Native Android KeepAwake (FLAG_KEEP_SCREEN_ON) for active shifts.
 */
export async function setNativeKeepAwake(enabled: boolean): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const { KeepAwake } = await import('@capacitor-community/keep-awake');
    if (enabled) {
      await KeepAwake.keepAwake();
      return true;
    } else {
      await KeepAwake.allowSleep();
      return false;
    }
  } catch {
    return false;
  }
}

/**
 * Native Android haptic feedback with Web Vibration fallback.
 */
export async function triggerNativeHaptic(
  type: 'order' | 'success' | 'tap' = 'tap'
): Promise<void> {
  if (isNativePlatform()) {
    try {
      const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
      if (type === 'order') {
        await Haptics.vibrate({ duration: 400 });
        await Haptics.notification({ type: NotificationType.Warning });
      } else if (type === 'success') {
        await Haptics.notification({ type: NotificationType.Success });
      } else {
        await Haptics.impact({ style: ImpactStyle.Medium });
      }
      return;
    } catch {
      // Fall through to navigator.vibrate
    }
  }

  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      if (type === 'order') navigator.vibrate([180, 100, 180, 100, 220]);
      else if (type === 'success') navigator.vibrate([50, 60, 80]);
      else navigator.vibrate(35);
    } catch {
      // Ignore if unsupported
    }
  }
}

/**
 * Create a high-importance Android notification channel and request permission
 * so incoming orders pop up with sound even when rider is inside Google Maps.
 */
export async function initNativeOrderNotifications(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return false;

    if (isNativeAndroid()) {
      await LocalNotifications.createChannel({
        id: ORDER_NOTIFICATION_CHANNEL_ID,
        name: 'Incoming Delivery Orders',
        description: 'High priority alerts when a kitchen order is ready for pickup',
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#059669',
      });
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Send a heads-up Android local notification for a new incoming order or test check.
 */
export async function sendNativeOrderNotification(params: {
  id: number;
  title: string;
  body: string;
}): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await initNativeOrderNotifications();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.abs(params.id) % 2147483000 || 1001,
          title: params.title,
          body: params.body,
          channelId: ORDER_NOTIFICATION_CHANNEL_ID,
          smallIcon: 'ic_launcher_foreground',
          ongoing: false,
          autoCancel: true,
          extra: { orderId: params.id },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Check Android notification permission status for Profile readiness display.
 */
export async function checkNativeNotificationPermission(): Promise<'granted' | 'denied' | 'web'> {
  if (!isNativePlatform()) return 'web';
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const status = await LocalNotifications.checkPermissions();
    return status.display === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/**
 * Start Android Foreground-Service Background Geolocation so GPS updates continue
 * even when the phone screen is locked or rider switches to Google Maps.
 */
export async function startNativeBackgroundGps(
  onLocation: (coords: { latitude: number; longitude: number; accuracy: number }) => void,
  onError: (code: 'denied' | 'off') => void
): Promise<boolean> {
  if (!isNativePlatform()) return false;

  try {
    // Request foreground location permission first (Android 13+ two-step rule)
    const { Geolocation } = await import('@capacitor/geolocation');
    const perm = await Geolocation.requestPermissions({ permissions: ['location'] });
    if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
      onError('denied');
      return false;
    }
  } catch {
    // Continue and let background plugin handle permission prompt
  }

  try {
    await stopNativeBackgroundGps();
    const bgGeo = getBgGeoPlugin();
    activeWatcherId = await bgGeo.addWatcher(
      {
        backgroundTitle: 'Empire Plaza Delivery · On Duty',
        backgroundMessage: 'Sharing live GPS route for active deliveries',
        requestPermissions: true,
        stale: false,
        distanceFilter: 10,
      },
      (location?: Location, error?: Error & { code?: string }) => {
        if (error) {
          if (error.code === 'NOT_AUTHORIZED') {
            onError('denied');
          } else {
            onError('off');
          }
          return;
        }
        if (location) {
          onLocation({
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy ?? 25,
          });
        }
      }
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Stop Android Background Geolocation Foreground Service cleanly.
 */
export async function stopNativeBackgroundGps(): Promise<void> {
  if (!isNativePlatform() || !activeWatcherId) return;
  try {
    const bgGeo = getBgGeoPlugin();
    await bgGeo.removeWatcher({ id: activeWatcherId });
  } catch {
    // Ignore cleanup errors
  } finally {
    activeWatcherId = null;
  }
}

/**
 * Open Android App Settings (useful for granting 'Allow all the time' background GPS).
 */
export async function openAndroidLocationSettings(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const bgGeo = getBgGeoPlugin();
    await bgGeo.openSettings();
  } catch {
    // Ignore if unavailable
  }
}

/**
 * Build Google Maps turn-by-turn navigation URL optimized for Android phones.
 */
export function getNavigationUrl(address: string): string {
  const destination = encodeURIComponent(address || 'Empire Plaza');
  if (isNativeAndroid()) {
    return `google.navigation:q=${destination}&mode=d`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
}

/**
 * Subscribe to Android hardware back button for smooth in-app navigation.
 */
export async function registerAndroidBackButton(
  handler: () => void
): Promise<() => void> {
  if (!isNativeAndroid()) return () => {};
  try {
    const { App } = await import('@capacitor/app');
    const listener = await App.addListener('backButton', () => {
      handler();
    });
    return () => {
      listener.remove().catch(() => {});
    };
  } catch {
    return () => {};
  }
}

/**
 * Minimize the Android app gracefully (used on home screen back press).
 */
export async function minimizeAndroidApp(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    const { App } = await import('@capacitor/app');
    await App.minimizeApp();
  } catch {
    // Ignore if unsupported
  }
}
