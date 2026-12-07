export interface AppEnvironmentConfig {
  appName: string;
  appUrl: string;
  backendMode: 'demo' | 'firebase';
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    appId: string;
    measurementId: string;
  };
  isFirebaseConfigured: boolean;
}

export function getAppConfig(): AppEnvironmentConfig {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY ?? '';
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '';
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '';
  const appId = import.meta.env.VITE_FIREBASE_APP_ID ?? '';
  const measurementId = import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ?? '';

  const isFirebaseConfigured = Boolean(apiKey && authDomain && projectId && appId);
  const requestedMode = import.meta.env.VITE_BACKEND_MODE === 'firebase' ? 'firebase' : 'demo';

  return {
    appName: import.meta.env.VITE_APP_NAME || 'PixelForge Studio',
    appUrl: import.meta.env.VITE_APP_URL || window.location.origin,
    backendMode: requestedMode === 'firebase' && isFirebaseConfigured ? 'firebase' : 'demo',
    firebase: {
      apiKey,
      authDomain,
      projectId,
      appId,
      measurementId,
    },
    isFirebaseConfigured,
  };
}
