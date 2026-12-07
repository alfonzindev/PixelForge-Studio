import type {
  AdCampaign,
  AdminStaffMember,
  AuditLogEntry,
  CustomerSubscription,
  PlatformSettings,
  PlatformUser,
  SubscriptionPlanConfig,
} from '../types';

const KEYS = {
  session: 'pf_admin_session_v2',
  users: 'pf_admin_users_v2',
  ads: 'pf_admin_ads_v2',
  publishedAdsBridge: 'pf_published_ads_v2',
  plans: 'pf_admin_plans_v2',
  subscriptions: 'pf_admin_subs_v2',
  staff: 'pf_admin_staff_v2',
  audit: 'pf_admin_audit_v2',
  settings: 'pf_admin_settings_v2',
  theme: 'pf_admin_theme_v2',
};

export const SEED_STAFF: AdminStaffMember[] = [
  {
    id: 'staff-1',
    name: 'Alfonso Dirección',
    email: 'superadmin@pixelforge.com',
    role: 'superadmin',
    active: true,
    lastLoginAt: '2026-12-06T07:10:00.000Z',
    createdAt: '2026-01-02T09:00:00.000Z',
  },
  {
    id: 'staff-2',
    name: 'Valeria Operaciones',
    email: 'admin@pixelforge.com',
    role: 'admin',
    active: true,
    lastLoginAt: '2026-12-05T19:40:00.000Z',
    createdAt: '2026-02-14T11:30:00.000Z',
  },
  {
    id: 'staff-3',
    name: 'Diego Moderación',
    email: 'moderador@pixelforge.com',
    role: 'moderator',
    active: true,
    lastLoginAt: '2026-12-05T15:10:00.000Z',
    createdAt: '2026-04-08T14:00:00.000Z',
  },
  {
    id: 'staff-4',
    name: 'Camila Soporte',
    email: 'soporte@pixelforge.com',
    role: 'support',
    active: true,
    lastLoginAt: '2026-12-04T18:20:00.000Z',
    createdAt: '2026-05-20T10:15:00.000Z',
  },
];

export const SEED_USERS: PlatformUser[] = [
  {
    id: 'usr-101',
    name: 'Sofía Mendoza',
    email: 'sofia@estudionorte.es',
    company: 'Estudio Norte Diseño',
    plan: 'pro',
    status: 'active',
    createdAt: '2026-02-10T10:20:00.000Z',
    lastActiveAt: '2026-12-05T22:15:00.000Z',
    localSessionsCount: 48,
    country: 'España',
    notes: ['Cliente recurrente de agencia creativa.', 'Migró su flujo de catálogo WebP en Q3.'],
    adminHistory: [
      { id: 'h1', date: '2026-02-10T10:20:00.000Z', actor: 'Sistema', action: 'Cuenta creada en plan Pro' },
    ],
  },
  {
    id: 'usr-102',
    name: 'Martín Herrera',
    email: 'mherrera@tiendaclima.pe',
    company: 'Tienda Clima SAC',
    plan: 'enterprise',
    status: 'active',
    createdAt: '2026-03-18T14:05:00.000Z',
    lastActiveAt: '2026-12-06T01:40:00.000Z',
    localSessionsCount: 132,
    country: 'Perú',
    notes: ['Equipo de e-commerce con 6 editores usando procesamiento local.'],
    adminHistory: [
      { id: 'h2', date: '2026-03-18T14:05:00.000Z', actor: 'Sistema', action: 'Alta de cuenta Enterprise' },
    ],
  },
  {
    id: 'usr-103',
    name: 'Lucía Paredes',
    email: 'lucia.paredes@fotolab.mx',
    company: 'FotoLab Editorial',
    plan: 'pro',
    status: 'active',
    createdAt: '2026-05-04T09:15:00.000Z',
    lastActiveAt: '2026-12-04T16:00:00.000Z',
    localSessionsCount: 29,
    country: 'México',
    notes: ['Solicitó información sobre soporte AVIF.'],
    adminHistory: [
      { id: 'h3', date: '2026-05-04T09:15:00.000Z', actor: 'Sistema', action: 'Registro verificado' },
    ],
  },
  {
    id: 'usr-104',
    name: 'Andrés Salazar',
    email: 'andres@mercadoexpress.co',
    company: 'Mercado Express',
    plan: 'free',
    status: 'suspended',
    createdAt: '2026-07-22T17:45:00.000Z',
    lastActiveAt: '2026-11-18T12:30:00.000Z',
    localSessionsCount: 9,
    country: 'Colombia',
    notes: ['Cuenta suspendida preventivamente por incumplimiento de términos de uso de API.'],
    adminHistory: [
      { id: 'h4', date: '2026-11-19T08:10:00.000Z', actor: 'admin@pixelforge.com', action: 'Cuenta suspendida' },
    ],
  },
  {
    id: 'usr-105',
    name: 'Elena Ríos',
    email: 'elena@riosstudio.ar',
    company: 'Ríos Studio',
    plan: 'free',
    status: 'active',
    createdAt: '2026-11-28T13:10:00.000Z',
    lastActiveAt: '2026-12-05T14:20:00.000Z',
    localSessionsCount: 6,
    country: 'Argentina',
    notes: [],
    adminHistory: [
      { id: 'h5', date: '2026-11-28T13:10:00.000Z', actor: 'Sistema', action: 'Nuevo registro gratuito' },
    ],
  },
  {
    id: 'usr-106',
    name: 'Carlos Vega',
    email: 'cvega@arquitecturaviva.cl',
    company: 'Arquitectura Viva',
    plan: 'pro',
    status: 'deactivated',
    createdAt: '2026-04-01T08:00:00.000Z',
    lastActiveAt: '2026-09-12T11:00:00.000Z',
    localSessionsCount: 15,
    country: 'Chile',
    notes: ['Usuario solicitó baja temporal de su cuenta.'],
    adminHistory: [
      { id: 'h6', date: '2026-09-15T10:00:00.000Z', actor: 'soporte@pixelforge.com', action: 'Cuenta desactivada a petición' },
    ],
  },
];

export const SEED_ADS: AdCampaign[] = [
  {
    id: 'pf-launch-2026',
    title: 'PixelForge Studio 2.0 — Procesamiento por lotes con Web Workers',
    description:
      'Convierte carpetas completas a WebP y AVIF, recorta, redimensiona y edita sin subir un solo byte a internet.',
    targetUrl: 'https://pixelforge.com',
    placement: 'landing_banner',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    active: true,
    impressionsDemo: 18420,
    clicksDemo: 1290,
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-11-01T12:00:00.000Z',
  },
  {
    id: 'pf-pro-presets',
    title: 'Perfiles listos para E-Commerce y Core Web Vitals',
    description:
      'Ahorra hasta un 85% en el peso de tus catálogos con presets calibrados en el Compresor Avanzado.',
    targetUrl: 'https://pixelforge.com',
    placement: 'dashboard_card',
    startDate: '2026-06-01',
    endDate: '2027-06-30',
    active: true,
    impressionsDemo: 9310,
    clicksDemo: 642,
    createdAt: '2026-06-01T10:00:00.000Z',
    updatedAt: '2026-11-15T16:30:00.000Z',
  },
];

export const SEED_PLANS: SubscriptionPlanConfig[] = [
  {
    id: 'free',
    name: 'Plan Gratuito',
    tagline: 'Para creadores individuales y optimizaciones diarias.',
    monthlyPriceLabel: '$0 / mes',
    maxBatchSize: 'Hasta 25 imágenes por lote',
    prioritySupport: false,
    customPresetsLimit: 'Hasta 5 favoritos',
    benefits: [
      'Procesamiento 100% local en navegador',
      'Conversión JPG, JPEG, PNG y WebP',
      'Historial local persistente en IndexedDB',
    ],
    active: true,
  },
  {
    id: 'pro',
    name: 'Plan Profesional',
    tagline: 'Para estudios creativos, diseñadores y tiendas e-commerce.',
    monthlyPriceLabel: '$14 / mes (pendiente de pasarela)',
    maxBatchSize: 'Lotes ilimitados locales',
    prioritySupport: true,
    customPresetsLimit: 'Presets ilimitados',
    benefits: [
      'Todo lo incluido en Gratuito',
      'Perfiles avanzados para E-Commerce y Core Web Vitals',
      'Sin anuncios promocionales en el espacio de trabajo',
      'Soporte prioritario',
    ],
    active: true,
  },
  {
    id: 'enterprise',
    name: 'Plan Empresarial',
    tagline: 'Para agencias y equipos que requieren gestión centralizada.',
    monthlyPriceLabel: '$49 / mes (pendiente de pasarela)',
    maxBatchSize: 'Lotes masivos y carpetas anidadas',
    prioritySupport: true,
    customPresetsLimit: 'Presets compartidos de equipo',
    benefits: [
      'Gestión multi-asiento y auditoría dedicada',
      'Políticas de privacidad 0-uploads certificables',
      'Acuerdo de nivel de servicio (SLA)',
    ],
    active: true,
  },
];

export const SEED_SUBSCRIPTIONS: CustomerSubscription[] = [
  {
    id: 'sub-01',
    userId: 'usr-101',
    customerName: 'Sofía Mendoza',
    customerEmail: 'sofia@estudionorte.es',
    plan: 'pro',
    status: 'active',
    validFrom: '2026-02-10',
    validUntil: '2027-02-10',
    providerStatus: 'unconnected',
  },
  {
    id: 'sub-02',
    userId: 'usr-102',
    customerName: 'Martín Herrera',
    customerEmail: 'mherrera@tiendaclima.pe',
    plan: 'enterprise',
    status: 'active',
    validFrom: '2026-03-18',
    validUntil: '2027-03-18',
    providerStatus: 'unconnected',
  },
  {
    id: 'sub-03',
    userId: 'usr-103',
    customerName: 'Lucía Paredes',
    customerEmail: 'lucia.paredes@fotolab.mx',
    plan: 'pro',
    status: 'trialing',
    validFrom: '2026-11-25',
    validUntil: '2026-12-25',
    providerStatus: 'unconnected',
  },
  {
    id: 'sub-04',
    userId: 'usr-106',
    customerName: 'Carlos Vega',
    customerEmail: 'cvega@arquitecturaviva.cl',
    plan: 'pro',
    status: 'canceled',
    validFrom: '2026-04-01',
    validUntil: '2026-10-01',
    providerStatus: 'unconnected',
  },
];

export const SEED_SETTINGS: PlatformSettings = {
  publicDomain: 'https://pixelforge.com',
  adminDomain: 'https://admin.pixelforge.com',
  maintenanceBanner: false,
  allowNewRegistrations: true,
  enforceBackendSuspensionCheck: true,
  sessionTimeoutMinutes: 60,
};

export const SEED_AUDIT: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: '2026-12-06T07:10:00.000Z',
    actorEmail: 'superadmin@pixelforge.com',
    actorRole: 'superadmin',
    action: 'ADMIN_LOGIN',
    target: 'Control Center',
    details: 'Inicio de sesión administrativo inicial (registro de demostración).',
    environment: 'demo',
  },
  {
    id: 'aud-2',
    timestamp: '2026-11-19T08:10:00.000Z',
    actorEmail: 'admin@pixelforge.com',
    actorRole: 'admin',
    action: 'USER_SUSPENDED',
    target: 'andres@mercadoexpress.co',
    details: 'Suspensión preventiva de cuenta por revisión de actividad.',
    environment: 'demo',
  },
  {
    id: 'aud-3',
    timestamp: '2026-11-15T16:30:00.000Z',
    actorEmail: 'admin@pixelforge.com',
    actorRole: 'admin',
    action: 'AD_UPDATED',
    target: 'Perfiles listos para E-Commerce y Core Web Vitals',
    details: 'Actualización de vigencia y ubicación dashboard_card.',
    environment: 'demo',
  },
];

function readOrSeed<T>(key: string, seed: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as T;
  } catch {
    return seed;
  }
}

export const adminStorage = {
  getSession: (): AdminStaffMember | null => {
    try {
      const raw = localStorage.getItem(KEYS.session);
      return raw ? (JSON.parse(raw) as AdminStaffMember) : null;
    } catch {
      return null;
    }
  },
  setSession: (staff: AdminStaffMember | null) => {
    if (staff) localStorage.setItem(KEYS.session, JSON.stringify(staff));
    else localStorage.removeItem(KEYS.session);
  },
  getUsers: () => readOrSeed<PlatformUser[]>(KEYS.users, SEED_USERS),
  saveUsers: (v: PlatformUser[]) => localStorage.setItem(KEYS.users, JSON.stringify(v)),

  getAds: () => readOrSeed<AdCampaign[]>(KEYS.ads, SEED_ADS),
  saveAds: (v: AdCampaign[]) => {
    localStorage.setItem(KEYS.ads, JSON.stringify(v));
    // Also mirror active public structure for same-origin local preview
    localStorage.setItem(KEYS.publishedAdsBridge, JSON.stringify(v));
  },

  getPlans: () => readOrSeed<SubscriptionPlanConfig[]>(KEYS.plans, SEED_PLANS),
  savePlans: (v: SubscriptionPlanConfig[]) => localStorage.setItem(KEYS.plans, JSON.stringify(v)),

  getSubscriptions: () => readOrSeed<CustomerSubscription[]>(KEYS.subscriptions, SEED_SUBSCRIPTIONS),
  saveSubscriptions: (v: CustomerSubscription[]) => localStorage.setItem(KEYS.subscriptions, JSON.stringify(v)),

  getStaff: () => readOrSeed<AdminStaffMember[]>(KEYS.staff, SEED_STAFF),
  saveStaff: (v: AdminStaffMember[]) => localStorage.setItem(KEYS.staff, JSON.stringify(v)),

  getAudit: () => readOrSeed<AuditLogEntry[]>(KEYS.audit, SEED_AUDIT),
  saveAudit: (v: AuditLogEntry[]) => localStorage.setItem(KEYS.audit, JSON.stringify(v)),

  getSettings: () => readOrSeed<PlatformSettings>(KEYS.settings, SEED_SETTINGS),
  saveSettings: (v: PlatformSettings) => localStorage.setItem(KEYS.settings, JSON.stringify(v)),

  getTheme: (): 'light' | 'dark' => (localStorage.getItem(KEYS.theme) === 'dark' ? 'dark' : 'light'),
  saveTheme: (theme: 'light' | 'dark') => localStorage.setItem(KEYS.theme, theme),

  resetDemoData: () => {
    localStorage.setItem(KEYS.users, JSON.stringify(SEED_USERS));
    localStorage.setItem(KEYS.ads, JSON.stringify(SEED_ADS));
    localStorage.setItem(KEYS.plans, JSON.stringify(SEED_PLANS));
    localStorage.setItem(KEYS.subscriptions, JSON.stringify(SEED_SUBSCRIPTIONS));
    localStorage.setItem(KEYS.staff, JSON.stringify(SEED_STAFF));
    localStorage.setItem(KEYS.audit, JSON.stringify(SEED_AUDIT));
    localStorage.setItem(KEYS.settings, JSON.stringify(SEED_SETTINGS));
  },
};
