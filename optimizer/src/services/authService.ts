import type { UserAccount } from '../types';
import { getAppConfig } from './firebaseConfig';

const STORAGE_USERS_KEY = 'pf_opt_users_v2';
const STORAGE_SESSION_KEY = 'pf_opt_session_v2';

const DEFAULT_DEMO_USERS: UserAccount[] = [
  {
    id: 'demo-user-01',
    name: 'Sofía Mendoza',
    email: 'demo@pixelforge.app',
    plan: 'pro',
    status: 'active',
    createdAt: '2026-01-15T10:00:00.000Z',
    authProvider: 'demo',
  },
];

function readLocalUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(DEFAULT_DEMO_USERS));
      return DEFAULT_DEMO_USERS;
    }
    return JSON.parse(raw) as UserAccount[];
  } catch {
    return DEFAULT_DEMO_USERS;
  }
}

function writeLocalUsers(users: UserAccount[]): void {
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}

export function getCurrentSession(): UserAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as UserAccount;
    const fresh = readLocalUsers().find((u) => u.email.toLowerCase() === session.email.toLowerCase());
    if (fresh && fresh.status !== 'active') {
      localStorage.removeItem(STORAGE_SESSION_KEY);
      return null;
    }
    return fresh ?? session;
  } catch {
    return null;
  }
}

export interface AuthResult {
  ok: boolean;
  user?: UserAccount;
  error?: string;
}

/**
 * Auth abstraction separating UI components from backend auth.
 * - In "demo" mode: stores account metadata locally for development testing.
 * - In "firebase" mode: ready to plug Firebase Authentication + Firestore user status verification.
 * NOTE: Account authentication NEVER stores or uploads user images.
 */
export async function signInUser(email: string, password: string): Promise<AuthResult> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || password.length < 6) {
    return { ok: false, error: 'Ingresa un correo válido y una contraseña de al menos 6 caracteres.' };
  }

  const config = getAppConfig();
  if (config.backendMode === 'firebase') {
    return {
      ok: false,
      error:
        'Modo Firebase configurado en entorno: instala e inicializa el SDK de Firebase Auth en services/authService.ts para autenticar contra tu proyecto.',
    };
  }

  const users = readLocalUsers();
  const match = users.find((u) => u.email.toLowerCase() === normalized);
  if (!match) {
    return {
      ok: false,
      error: 'No encontramos una cuenta con ese correo. Puedes crear una cuenta nueva o usar demo@pixelforge.app.',
    };
  }
  if (match.status === 'suspended') {
    return { ok: false, error: 'Esta cuenta se encuentra suspendida. Contacta con soporte.' };
  }
  if (match.status === 'deactivated') {
    return { ok: false, error: 'Esta cuenta ha sido desactivada.' };
  }

  localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(match));
  return { ok: true, user: match };
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<AuthResult> {
  const cleanName = name.trim();
  const normalized = email.trim().toLowerCase();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Ingresa tu nombre completo.' };
  }
  if (!normalized.includes('@')) {
    return { ok: false, error: 'Ingresa un correo electrónico válido.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
  }

  const users = readLocalUsers();
  if (users.some((u) => u.email.toLowerCase() === normalized)) {
    return { ok: false, error: 'Ya existe una cuenta registrada con ese correo.' };
  }

  const created: UserAccount = {
    id: crypto.randomUUID(),
    name: cleanName,
    email: normalized,
    plan: 'free',
    status: 'active',
    createdAt: new Date().toISOString(),
    authProvider: 'demo',
  };

  writeLocalUsers([...users, created]);
  localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(created));
  return { ok: true, user: created };
}

export function updateAccountName(newName: string): UserAccount | null {
  const current = getCurrentSession();
  if (!current) return null;
  const updated: UserAccount = { ...current, name: newName.trim() || current.name };
  const users = readLocalUsers().map((u) => (u.id === updated.id ? updated : u));
  writeLocalUsers(users);
  localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(updated));
  return updated;
}

export function signOutUser(): void {
  localStorage.removeItem(STORAGE_SESSION_KEY);
}
