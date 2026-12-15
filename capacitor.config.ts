import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.empireplaza.delivery',
  appName: 'EP Delivery',
  webDir: 'out',
  backgroundColor: '#093432',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    backgroundColor: '#093432',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    // Keep global fetch/XHR patching disabled so Next.js App Router local navigation
    // (https://localhost/*) is never hijacked. API calls use CapacitorHttp.request() directly in axios.ts.
    CapacitorHttp: {
      enabled: false,
    },
    CapacitorCookies: {
      enabled: true,
    },
    LocalNotifications: {
      smallIcon: 'ic_launcher_foreground',
      iconColor: '#093432',
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#093432',
    },
  },
};

export default config;
