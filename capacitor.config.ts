import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pureearth.app',
  appName: 'PureEarth',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#F7F6F0',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
