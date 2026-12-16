import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from './storage';

const KEYS = {
  REMEMBER_SESSION: 'tally_fa_remember_session',
  EPHEMERAL_ACTIVE: 'tally_fa_ephemeral_active',
  REQUIRE_PIN_PREFIX: 'tally_fa_require_pin_',
  PIN_HASH_PREFIX: 'tally_fa_pin_hash_',
};

export interface AuthUserProfile {
  id: string;
  username: string;
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
}

function toInternalEmail(username: string): string {
  return `${normalizeUsername(username)}@tally.local`;
}

function toInternalPassword(pin: string): string {
  return `tally-fa-pin-${pin}-secure`;
}

async function hashPin(userId: string, pin: string): Promise<string> {
  const data = new TextEncoder().encode(`${userId}:${pin}:tally-fa`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function extractUsername(user: User): string {
  const metaName = user.user_metadata?.username as string | undefined;
  if (metaName) return metaName;
  if (user.email) return user.email.split('@')[0];
  return 'usuario';
}

export function getRememberSession(): boolean {
  const val = localStorage.getItem(KEYS.REMEMBER_SESSION);
  return val !== 'false';
}

export function setRememberSessionPreference(remember: boolean): void {
  localStorage.setItem(KEYS.REMEMBER_SESSION, remember ? 'true' : 'false');
  if (remember) {
    sessionStorage.removeItem(KEYS.EPHEMERAL_ACTIVE);
  } else {
    sessionStorage.setItem(KEYS.EPHEMERAL_ACTIVE, '1');
  }
}

export function getRequirePinOnOpen(userId: string): boolean {
  return localStorage.getItem(`${KEYS.REQUIRE_PIN_PREFIX}${userId}`) === 'true';
}

export function setRequirePinOnOpen(userId: string, enabled: boolean): void {
  localStorage.setItem(`${KEYS.REQUIRE_PIN_PREFIX}${userId}`, enabled ? 'true' : 'false');
}

async function savePinHash(userId: string, pin: string): Promise<void> {
  const hash = await hashPin(userId, pin);
  localStorage.setItem(`${KEYS.PIN_HASH_PREFIX}${userId}`, hash);
}

export async function verifyUserPin(
  user: AuthUserProfile,
  pin: string
): Promise<boolean> {
  const stored = localStorage.getItem(`${KEYS.PIN_HASH_PREFIX}${user.id}`);
  if (stored) {
    const candidate = await hashPin(user.id, pin);
    if (candidate === stored) return true;
  }

  // Fallback contra Supabase Auth si no hay hash local
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { error } = await supabase.auth.signInWithPassword({
    email: toInternalEmail(user.username),
    password: toInternalPassword(pin),
  });
  if (!error) {
    await savePinHash(user.id, pin);
    return true;
  }
  return false;
}

export async function getInitialAuthUser(): Promise<AuthUserProfile | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const remember = getRememberSession();
  const ephemeralActive = sessionStorage.getItem(KEYS.EPHEMERAL_ACTIVE) === '1';

  if (!remember && !ephemeralActive) {
    await supabase.auth.signOut();
    return null;
  }

  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;

  if (!remember) {
    sessionStorage.setItem(KEYS.EPHEMERAL_ACTIVE, '1');
  }

  return {
    id: user.id,
    username: extractUsername(user),
  };
}

export async function signInWithUsernamePin(
  rawUsername: string,
  pin: string,
  rememberSession: boolean
): Promise<{ user?: AuthUserProfile; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase no está configurado en este entorno.' };
  }

  const username = normalizeUsername(rawUsername);
  if (username.length < 2) {
    return { error: 'Ingresa un nombre de usuario válido (mínimo 2 caracteres).' };
  }
  if (!/^\d{4}$/.test(pin)) {
    return { error: 'El PIN debe ser de 4 dígitos.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: toInternalEmail(username),
    password: toInternalPassword(pin),
  });

  if (error || !data.user) {
    return { error: 'Usuario o PIN incorrecto.' };
  }

  const profile: AuthUserProfile = {
    id: data.user.id,
    username: extractUsername(data.user),
  };

  setRememberSessionPreference(rememberSession);
  await savePinHash(profile.id, pin);

  return { user: profile };
}

export async function signUpWithUsernamePin(
  rawUsername: string,
  pin: string,
  rememberSession: boolean
): Promise<{ user?: AuthUserProfile; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase no está configurado en este entorno.' };
  }

  const username = normalizeUsername(rawUsername);
  if (username.length < 2) {
    return { error: 'El usuario debe tener al menos 2 letras o números.' };
  }
  if (!/^\d{4}$/.test(pin)) {
    return { error: 'El PIN debe ser de 4 dígitos.' };
  }

  const { data, error } = await supabase.auth.signUp({
    email: toInternalEmail(username),
    password: toInternalPassword(pin),
    options: {
      data: { username },
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes('already registered')) {
      return { error: 'Ese nombre de usuario ya existe. Prueba entrar a tu cuenta.' };
    }
    return { error: error.message };
  }

  if (!data.user || !data.session) {
    return {
      error:
        'Perfil creado, pero Supabase tiene activada la confirmación por correo. Desactiva "Confirm email" en Supabase Auth → Providers → Email.',
    };
  }

  const profile: AuthUserProfile = {
    id: data.user.id,
    username,
  };

  setRememberSessionPreference(rememberSession);
  await savePinHash(profile.id, pin);

  return { user: profile };
}

export async function signOutUser(): Promise<void> {
  sessionStorage.removeItem(KEYS.EPHEMERAL_ACTIVE);
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
}
