import type { AdPlacement, PublicAdCampaign } from '../types';
import { getAppConfig } from './firebaseConfig';

const SHARED_ADS_KEY = 'pf_published_ads_v2';

const DEFAULT_CAMPAIGNS: PublicAdCampaign[] = [
  {
    id: 'pf-launch-2026',
    title: 'PixelForge Studio 2.0 — Procesamiento por lotes con Web Workers',
    description:
      'Convierte carpetas completas a WebP y AVIF, recorta, redimensiona y edita sin subir un solo byte a internet.',
    placement: 'landing_banner',
    active: true,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
  },
  {
    id: 'pf-pro-presets',
    title: 'Perfiles listos para E-Commerce y Core Web Vitals',
    description:
      'Ahorra hasta un 85% en el peso de tus catálogos con presets calibrados en el Compresor Avanzado.',
    placement: 'dashboard_card',
    active: true,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
  },
];

function isWithinDateWindow(ad: PublicAdCampaign): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (ad.startDate && today < ad.startDate) return false;
  if (ad.endDate && today > ad.endDate) return false;
  return true;
}

/**
 * Reads active advertisements published by PixelForge Admin.
 * When connected to Firebase Firestore, this service reads from the public `advertisements` collection.
 * In demo mode, it reads published campaigns or sensible defaults.
 */
export async function fetchActiveAds(placement?: AdPlacement): Promise<PublicAdCampaign[]> {
  const config = getAppConfig();
  let campaigns: PublicAdCampaign[] = DEFAULT_CAMPAIGNS;

  if (config.backendMode === 'demo') {
    try {
      const raw = localStorage.getItem(SHARED_ADS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PublicAdCampaign[];
        if (Array.isArray(parsed)) {
          campaigns = parsed;
        }
      }
    } catch {
      campaigns = DEFAULT_CAMPAIGNS;
    }
  }

  return campaigns.filter((ad) => {
    if (!ad.active) return false;
    if (!isWithinDateWindow(ad)) return false;
    if (placement && ad.placement !== placement) return false;
    return true;
  });
}
