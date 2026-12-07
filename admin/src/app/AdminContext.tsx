import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AccountStatus,
  AdCampaign,
  AdminRole,
  AdminStaffMember,
  AuditActionType,
  AuditLogEntry,
  CustomerSubscription,
  PlatformSettings,
  PlatformUser,
  SubscriptionPlanConfig,
} from '../types';
import { adminStorage } from '../services/adminStore';
import { getAdminConfig } from '../services/firebaseConfig';

export interface AdminToast {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

interface AdminContextValue {
  admin: AdminStaffMember | null;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  users: PlatformUser[];
  updateUserStatus: (userId: string, nextStatus: AccountStatus, reason?: string) => void;
  addUserNote: (userId: string, note: string) => void;
  ads: AdCampaign[];
  saveAd: (ad: Omit<AdCampaign, 'id' | 'createdAt' | 'updatedAt' | 'impressionsDemo' | 'clicksDemo'>, editingId?: string) => void;
  toggleAd: (adId: string) => void;
  deleteAd: (adId: string) => void;
  plans: SubscriptionPlanConfig[];
  updatePlan: (plan: SubscriptionPlanConfig) => void;
  subscriptions: CustomerSubscription[];
  updateSubscription: (sub: CustomerSubscription) => void;
  staff: AdminStaffMember[];
  updateStaffRole: (staffId: string, role: AdminRole) => void;
  toggleStaffActive: (staffId: string) => void;
  auditLogs: AuditLogEntry[];
  settings: PlatformSettings;
  updateSettings: (next: PlatformSettings) => void;
  resetDemoData: () => void;
  toasts: AdminToast[];
  notify: (message: string, tone?: AdminToast['tone']) => void;
  dismissToast: (id: string) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminStaffMember | null>(() => adminStorage.getSession());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => adminStorage.getTheme());
  const [users, setUsers] = useState<PlatformUser[]>(() => adminStorage.getUsers());
  const [ads, setAds] = useState<AdCampaign[]>(() => adminStorage.getAds());
  const [plans, setPlans] = useState<SubscriptionPlanConfig[]>(() => adminStorage.getPlans());
  const [subscriptions, setSubscriptions] = useState<CustomerSubscription[]>(() =>
    adminStorage.getSubscriptions()
  );
  const [staff, setStaff] = useState<AdminStaffMember[]>(() => adminStorage.getStaff());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => adminStorage.getAudit());
  const [settings, setSettings] = useState<PlatformSettings>(() => adminStorage.getSettings());
  const [toasts, setToasts] = useState<AdminToast[]>([]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const notify = useCallback((message: string, tone: AdminToast['tone'] = 'info') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const appendAudit = useCallback(
    (action: AuditActionType, target: string, details: string, actorOverride?: AdminStaffMember) => {
      const actor = actorOverride ?? admin;
      if (!actor) return;
      const entry: AuditLogEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        actorEmail: actor.email,
        actorRole: actor.role,
        action,
        target,
        details,
        environment: getAdminConfig().backendMode,
      };
      setAuditLogs((prev) => {
        const next = [entry, ...prev];
        adminStorage.saveAudit(next);
        return next;
      });
    },
    [admin]
  );

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || password.length < 6) {
        return { ok: false, error: 'Ingresa un correo autorizado y contraseña de al menos 6 caracteres.' };
      }

      const config = getAdminConfig();
      if (config.backendMode === 'firebase') {
        return {
          ok: false,
          error:
            'Modo Firebase activo: conecta Firebase Auth + verificación de Custom Claims del lado servidor antes de iniciar sesión.',
        };
      }

      const match = staff.find((m) => m.email.toLowerCase() === normalized);
      if (!match) {
        return { ok: false, error: 'Cuenta administrativa no autorizada.' };
      }
      if (!match.active) {
        return { ok: false, error: 'Esta cuenta administrativa se encuentra deshabilitada.' };
      }

      const updated: AdminStaffMember = { ...match, lastLoginAt: new Date().toISOString() };
      const nextStaff = staff.map((s) => (s.id === updated.id ? updated : s));
      setStaff(nextStaff);
      adminStorage.saveStaff(nextStaff);
      setAdmin(updated);
      adminStorage.setSession(updated);
      appendAudit('ADMIN_LOGIN', updated.email, `Acceso al centro administrativo (${updated.role}).`, updated);
      return { ok: true };
    },
    [staff, appendAudit]
  );

  const logout = useCallback(() => {
    if (admin) {
      appendAudit('ADMIN_LOGOUT', admin.email, 'Cierre de sesión administrativa.');
    }
    setAdmin(null);
    adminStorage.setSession(null);
  }, [admin, appendAudit]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      adminStorage.saveTheme(next);
      return next;
    });
  }, []);

  const updateUserStatus = useCallback(
    (userId: string, nextStatus: AccountStatus, reason?: string) => {
      const target = users.find((u) => u.id === userId);
      if (!target) return;

      const labelMap: Record<AccountStatus, string> = {
        active: 'Cuenta activada / restaurada',
        suspended: 'Cuenta suspendida',
        deactivated: 'Cuenta desactivada',
      };

      const actionMap: Record<AccountStatus, AuditActionType> = {
        active: 'USER_ACTIVATED',
        suspended: 'USER_SUSPENDED',
        deactivated: 'USER_DEACTIVATED',
      };

      const nextUsers = users.map((u) =>
        u.id === userId
          ? {
              ...u,
              status: nextStatus,
              adminHistory: [
                {
                  id: crypto.randomUUID(),
                  date: new Date().toISOString(),
                  actor: admin?.email ?? 'admin',
                  action: reason ? `${labelMap[nextStatus]}: ${reason}` : labelMap[nextStatus],
                },
                ...u.adminHistory,
              ],
            }
          : u
      );
      setUsers(nextUsers);
      adminStorage.saveUsers(nextUsers);
      appendAudit(
        actionMap[nextStatus],
        target.email,
        reason ? `${labelMap[nextStatus]} — Motivo: ${reason}` : labelMap[nextStatus]
      );
      notify(`${target.name}: ${labelMap[nextStatus]}.`, nextStatus === 'active' ? 'success' : 'warning');
    },
    [users, admin, appendAudit, notify]
  );

  const addUserNote = useCallback(
    (userId: string, note: string) => {
      const clean = note.trim();
      if (!clean) return;
      const target = users.find((u) => u.id === userId);
      if (!target) return;
      const nextUsers = users.map((u) =>
        u.id === userId
          ? {
              ...u,
              notes: [clean, ...u.notes],
              adminHistory: [
                {
                  id: crypto.randomUUID(),
                  date: new Date().toISOString(),
                  actor: admin?.email ?? 'admin',
                  action: 'Nota administrativa agregada',
                },
                ...u.adminHistory,
              ],
            }
          : u
      );
      setUsers(nextUsers);
      adminStorage.saveUsers(nextUsers);
      appendAudit('USER_NOTE_ADDED', target.email, clean);
      notify('Nota guardada en la ficha del cliente.', 'success');
    },
    [users, admin, appendAudit, notify]
  );

  const saveAd = useCallback(
    (
      payload: Omit<AdCampaign, 'id' | 'createdAt' | 'updatedAt' | 'impressionsDemo' | 'clicksDemo'>,
      editingId?: string
    ) => {
      const now = new Date().toISOString();
      if (editingId) {
        const nextAds = ads.map((a) => (a.id === editingId ? { ...a, ...payload, updatedAt: now } : a));
        setAds(nextAds);
        adminStorage.saveAds(nextAds);
        appendAudit('AD_UPDATED', payload.title, `Ubicación: ${payload.placement} (${payload.startDate} → ${payload.endDate})`);
        notify('Campaña publicitaria actualizada.', 'success');
      } else {
        const created: AdCampaign = {
          ...payload,
          id: crypto.randomUUID(),
          impressionsDemo: 0,
          clicksDemo: 0,
          createdAt: now,
          updatedAt: now,
        };
        const nextAds = [created, ...ads];
        setAds(nextAds);
        adminStorage.saveAds(nextAds);
        appendAudit('AD_CREATED', created.title, `Nueva campaña en ${created.placement}`);
        notify('Nueva campaña publicada.', 'success');
      }
    },
    [ads, appendAudit, notify]
  );

  const toggleAd = useCallback(
    (adId: string) => {
      const target = ads.find((a) => a.id === adId);
      if (!target) return;
      const nextAds = ads.map((a) =>
        a.id === adId ? { ...a, active: !a.active, updatedAt: new Date().toISOString() } : a
      );
      setAds(nextAds);
      adminStorage.saveAds(nextAds);
      appendAudit('AD_TOGGLED', target.title, `Estado cambiado a ${!target.active ? 'Activa' : 'Pausada'}`);
      notify(`Campaña "${target.title}" ${!target.active ? 'activada' : 'pausada'}.`, 'info');
    },
    [ads, appendAudit, notify]
  );

  const deleteAd = useCallback(
    (adId: string) => {
      const target = ads.find((a) => a.id === adId);
      if (!target) return;
      const nextAds = ads.filter((a) => a.id !== adId);
      setAds(nextAds);
      adminStorage.saveAds(nextAds);
      appendAudit('AD_DELETED', target.title, 'Campaña eliminada del inventario.');
      notify('Campaña eliminada.', 'info');
    },
    [ads, appendAudit, notify]
  );

  const updatePlan = useCallback(
    (plan: SubscriptionPlanConfig) => {
      const nextPlans = plans.map((p) => (p.id === plan.id ? plan : p));
      setPlans(nextPlans);
      adminStorage.savePlans(nextPlans);
      appendAudit('PLAN_UPDATED', plan.name, `Límites y beneficios actualizados.`);
      notify(`Plan "${plan.name}" actualizado.`, 'success');
    },
    [plans, appendAudit, notify]
  );

  const updateSubscription = useCallback(
    (sub: CustomerSubscription) => {
      const nextSubs = subscriptions.map((s) => (s.id === sub.id ? sub : s));
      setSubscriptions(nextSubs);
      adminStorage.saveSubscriptions(nextSubs);
      appendAudit(
        'SUBSCRIPTION_UPDATED',
        sub.customerEmail,
        `Plan ${sub.plan} · Estado ${sub.status} · Vigente hasta ${sub.validUntil}`
      );
      notify(`Suscripción de ${sub.customerName} actualizada.`, 'success');
    },
    [subscriptions, appendAudit, notify]
  );

  const updateStaffRole = useCallback(
    (staffId: string, role: AdminRole) => {
      const target = staff.find((s) => s.id === staffId);
      if (!target) return;
      const next = staff.map((s) => (s.id === staffId ? { ...s, role } : s));
      setStaff(next);
      adminStorage.saveStaff(next);
      appendAudit('ROLE_UPDATED', target.email, `Rol actualizado de ${target.role} a ${role}.`);
      notify(`Rol de ${target.name} actualizado.`, 'success');
    },
    [staff, appendAudit, notify]
  );

  const toggleStaffActive = useCallback(
    (staffId: string) => {
      const target = staff.find((s) => s.id === staffId);
      if (!target || target.id === admin?.id) return;
      const next = staff.map((s) => (s.id === staffId ? { ...s, active: !s.active } : s));
      setStaff(next);
      adminStorage.saveStaff(next);
      appendAudit(
        'ROLE_UPDATED',
        target.email,
        `Acceso administrativo ${!target.active ? 'habilitado' : 'deshabilitado'}.`
      );
      notify(`Estado de ${target.name} actualizado.`, 'info');
    },
    [staff, admin, appendAudit, notify]
  );

  const updateSettings = useCallback(
    (next: PlatformSettings) => {
      setSettings(next);
      adminStorage.saveSettings(next);
      appendAudit('SETTINGS_UPDATED', 'Configuración global', `Dominios: ${next.publicDomain} / ${next.adminDomain}`);
      notify('Configuración de plataforma guardada.', 'success');
    },
    [appendAudit, notify]
  );

  const resetDemoData = useCallback(() => {
    adminStorage.resetDemoData();
    setUsers(adminStorage.getUsers());
    setAds(adminStorage.getAds());
    setPlans(adminStorage.getPlans());
    setSubscriptions(adminStorage.getSubscriptions());
    setStaff(adminStorage.getStaff());
    setAuditLogs(adminStorage.getAudit());
    setSettings(adminStorage.getSettings());
    notify('Datos de demostración restablecidos.', 'info');
  }, [notify]);

  return (
    <AdminContext.Provider
      value={{
        admin,
        login,
        logout,
        theme,
        toggleTheme,
        users,
        updateUserStatus,
        addUserNote,
        ads,
        saveAd,
        toggleAd,
        deleteAd,
        plans,
        updatePlan,
        subscriptions,
        updateSubscription,
        staff,
        updateStaffRole,
        toggleStaffActive,
        auditLogs,
        settings,
        updateSettings,
        resetDemoData,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin debe usarse dentro de AdminProvider');
  return ctx;
}
