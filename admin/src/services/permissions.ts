import type { AdminRole } from '../types';

export type PermissionKey =
  | 'dashboard:view'
  | 'users:view'
  | 'users:suspend'
  | 'users:deactivate'
  | 'customers:view'
  | 'customers:edit_notes'
  | 'ads:view'
  | 'ads:manage'
  | 'subscriptions:view'
  | 'subscriptions:manage'
  | 'analytics:view'
  | 'audit:view'
  | 'reports:export'
  | 'roles:manage'
  | 'settings:manage';

export const ROLE_LABELS: Record<AdminRole, string> = {
  superadmin: 'Superadministrador',
  admin: 'Administrador',
  moderator: 'Moderador',
  support: 'Soporte',
};

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  superadmin: 'Control total de la plataforma, gestión de roles, seguridad y configuración crítica.',
  admin: 'Gestión completa de usuarios, clientes, publicidad, planes y reportes.',
  moderator: 'Supervisión de cuentas, suspensión preventiva y control de campañas publicitarias.',
  support: 'Consulta de fichas de clientes, historial y notas administrativas sin cambios críticos.',
};

export const ROLE_PERMISSIONS: Record<AdminRole, PermissionKey[]> = {
  superadmin: [
    'dashboard:view',
    'users:view',
    'users:suspend',
    'users:deactivate',
    'customers:view',
    'customers:edit_notes',
    'ads:view',
    'ads:manage',
    'subscriptions:view',
    'subscriptions:manage',
    'analytics:view',
    'audit:view',
    'reports:export',
    'roles:manage',
    'settings:manage',
  ],
  admin: [
    'dashboard:view',
    'users:view',
    'users:suspend',
    'users:deactivate',
    'customers:view',
    'customers:edit_notes',
    'ads:view',
    'ads:manage',
    'subscriptions:view',
    'subscriptions:manage',
    'analytics:view',
    'audit:view',
    'reports:export',
  ],
  moderator: [
    'dashboard:view',
    'users:view',
    'users:suspend',
    'customers:view',
    'customers:edit_notes',
    'ads:view',
    'ads:manage',
    'audit:view',
  ],
  support: [
    'dashboard:view',
    'users:view',
    'customers:view',
    'customers:edit_notes',
    'subscriptions:view',
  ],
};

/**
 * Frontend UI helper ONLY.
 * Real authorization MUST be enforced server-side via Firebase Auth Custom Claims + Firestore Rules + Admin Cloud Functions.
 */
export function hasPermission(role: AdminRole | undefined, perm: PermissionKey): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(perm);
}
