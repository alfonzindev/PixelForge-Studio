export interface AdminEnvironmentConfig {
  adminAppUrl: string;
  publicSiteUrl: string;
  backendMode: 'demo' | 'firebase';
  adminApiUrl: string;
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    appId: string;
  };
  isFirebaseConfigured: boolean;
}

export function getAdminConfig(): AdminEnvironmentConfig {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY ?? '';
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '';
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '';
  const appId = import.meta.env.VITE_FIREBASE_APP_ID ?? '';

  const isFirebaseConfigured = Boolean(apiKey && authDomain && projectId && appId);
  const requested = import.meta.env.VITE_BACKEND_MODE === 'firebase' ? 'firebase' : 'demo';

  return {
    adminAppUrl: import.meta.env.VITE_ADMIN_APP_URL || window.location.origin,
    publicSiteUrl: import.meta.env.VITE_PUBLIC_SITE_URL || 'https://pixelforge.com',
    backendMode: requested === 'firebase' && isFirebaseConfigured ? 'firebase' : 'demo',
    adminApiUrl: import.meta.env.VITE_ADMIN_API_URL ?? '',
    firebase: { apiKey, authDomain, projectId, appId },
    isFirebaseConfigured,
  };
}
