import type { CapacitorConfig } from '@capacitor/cli';

const liveServerUrl = process.env.IMIX_LIVE_URL || 'https://imix.asia';

const config: CapacitorConfig = {
  appId: 'asia.imix.browser',
  appName: 'iMix Browser',
  webDir: 'dist',
  server: {
    url: liveServerUrl,
    cleartext: false,
    androidScheme: 'https',
    iosScheme: 'https',
    allowNavigation: ['imix.asia', '*.imix.asia', '*.run.app', 'accounts.google.com', '*.firebaseapp.com'],
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#F8FAFC',
    webContentsDebuggingEnabled: false,
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#F8FAFC',
    preferredContentMode: 'mobile',
    allowsLinkPreview: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#2563EB',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#2563EB',
    },
  },
};

export default config;
