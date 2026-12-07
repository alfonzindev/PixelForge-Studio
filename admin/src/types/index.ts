export type AdminRole = 'superadmin' | 'admin' | 'moderator' | 'support';

export type AccountStatus = 'active' | 'suspended' | 'deactivated';

export type PlanTier = 'free' | 'pro' | 'enterprise';

export type AdPlacement = 'landing_banner' | 'workspace_sidebar' | 'dashboard_card';

export interface AdminStaffMember {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  lastLoginAt: string;
  createdAt: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  company?: string;
  plan: PlanTier;
  status: AccountStatus;
  createdAt: string;
  lastActiveAt: string;
  localSessionsCount: number;
  country: string;
  notes: string[];
  adminHistory: Array<{
    id: string;
    date: string;
    actor: string;
    action: string;
  }>;
}

export interface AdCampaign {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  targetUrl?: string;
  placement: AdPlacement;
  startDate: string;
  endDate: string;
  active: boolean;
  impressionsDemo: number;
  clicksDemo: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPlanConfig {
  id: PlanTier;
  name: string;
  tagline: string;
  monthlyPriceLabel: string;
  maxBatchSize: string;
  prioritySupport: boolean;
  customPresetsLimit: string;
  benefits: string[];
  active: boolean;
}

export interface CustomerSubscription {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  plan: PlanTier;
  status: 'active' | 'trialing' | 'past_due' | 'canceled';
  validFrom: string;
  validUntil: string;
  providerStatus: 'unconnected' | 'ready';
}

export type AuditActionType =
  | 'ADMIN_LOGIN'
  | 'ADMIN_LOGOUT'
  | 'USER_SUSPENDED'
  | 'USER_ACTIVATED'
  | 'USER_DEACTIVATED'
  | 'USER_NOTE_ADDED'
  | 'AD_CREATED'
  | 'AD_UPDATED'
  | 'AD_TOGGLED'
  | 'AD_DELETED'
  | 'PLAN_UPDATED'
  | 'SUBSCRIPTION_UPDATED'
  | 'ROLE_UPDATED'
  | 'SETTINGS_UPDATED';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorEmail: string;
  actorRole: AdminRole;
  action: AuditActionType;
  target: string;
  details: string;
  environment: 'demo' | 'firebase';
}

export interface PlatformSettings {
  publicDomain: string;
  adminDomain: string;
  maintenanceBanner: boolean;
  allowNewRegistrations: boolean;
  enforceBackendSuspensionCheck: boolean;
  sessionTimeoutMinutes: number;
}
