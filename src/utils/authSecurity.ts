/**
 * Client-side authentication & security utilities (Web Crypto API).
 *
 * IMPORTANT SECURITY HONESTY NOTE:
 * In a frontend-only browser demo, client-side verification cannot substitute for
 * server-side authentication (HTTPS, HttpOnly Secure cookies, backend bcrypt/Argon2,
 * server-side TOTP secret storage, rate limiting, and WAF). For production launch,
 * move all password/TOTP verification and RBAC checks to a hardened backend API.
 */

const VAULT_KEY = 'safar_uae_auth_vault_v2';
const LEGACY_VAULT_KEY = 'safar_uae_auth_vault_v1';
const LOCKOUT_KEY = 'safar_uae_auth_lockout_v1';

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutes
export const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

export type SecondFactorMode = 'totp' | 'pin';

export interface AccountCredential {
  email: string;
  passwordSalt: string;
  passwordHash: string;
  secondFactorMode: SecondFactorMode;
  totpSecret?: string; // Base32 secret (for Authenticator App TOTP)
  pinSalt?: string;
  pinHash?: string;
  createdAt: string;
}

export interface EnrolledVault {
  enrolledAt: string;
  ownerEmail: string;
  accounts: Record<string, AccountCredential>; // keyed by lowercased trimmed email
}

export interface LockoutState {
  failedAttempts: number;
  lockedUntil: number; // epoch ms
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function bytesToHex(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSalt(byteLen = 16): string {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

/** Salted SHA-256 hash using Web Crypto API (never stores plaintext secrets). */
export async function hashSecret(secret: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${secret}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(digest);
}

/** Constant-time string comparison to reduce timing leaks. */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Validate strong password policy (min 10 chars, upper, lower, number, symbol). */
export function checkPasswordStrength(pw: string): {
  valid: boolean;
  rules: { label: string; pass: boolean }[];
} {
  const rules = [
    { label: 'At least 10 characters', pass: pw.length >= 10 },
    { label: 'Uppercase letter (A-Z)', pass: /[A-Z]/.test(pw) },
    { label: 'Lowercase letter (a-z)', pass: /[a-z]/.test(pw) },
    { label: 'Number (0-9)', pass: /\d/.test(pw) },
    { label: 'Special symbol (!@#$...)', pass: /[^A-Za-z0-9]/.test(pw) },
  ];
  return { valid: rules.every((r) => r.pass), rules };
}

// ---------- RFC 6238 TOTP (HMAC-SHA1) via Web Crypto ----------
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateBase32Secret(length = 20): string {
  const rand = new Uint8Array(length);
  crypto.getRandomValues(rand);
  return Array.from(rand)
    .map((b) => BASE32_ALPHABET[b % 32])
    .join('');
}

function base32ToBytes(base32: string): Uint8Array {
  const cleaned = base32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of cleaned) {
    const val = BASE32_ALPHABET.indexOf(ch);
    if (val >= 0) bits += val.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return new Uint8Array(bytes);
}

async function computeTOTP(secretBase32: string, counter: number): Promise<string> {
  const keyBytes = base32ToBytes(secretBase32);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes as BufferSource,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  view.setUint32(4, counter, false);

  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, counterBuf));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(code % 1_000_000).padStart(6, '0');
}

/** Verifies a 6-digit RFC 6238 TOTP code allowing ±1 time step (30s drift). */
export async function verifyTOTP(secretBase32: string, inputCode: string): Promise<boolean> {
  const clean = inputCode.trim();
  if (!/^\d{6}$/.test(clean)) return false;
  const currentStep = Math.floor(Date.now() / 1000 / 30);
  for (const drift of [-1, 0, 1]) {
    const expected = await computeTOTP(secretBase32, currentStep + drift);
    if (constantTimeEqual(expected, clean)) return true;
  }
  return false;
}

export function buildOtpAuthUri(brand: string, accountEmail: string, secret: string): string {
  const issuer = encodeURIComponent(brand);
  const label = encodeURIComponent(`${brand}:${accountEmail}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}

// ---------- Vault Persistence ----------
export function loadAuthVault(): EnrolledVault | null {
  try {
    // Clean up legacy single-vault key so owner enrolls cleanly with their own Name & Email
    if (localStorage.getItem(LEGACY_VAULT_KEY)) {
      localStorage.removeItem(LEGACY_VAULT_KEY);
    }
    const raw = localStorage.getItem(VAULT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EnrolledVault;
    if (!parsed || !parsed.accounts || Object.keys(parsed.accounts).length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveAuthVault(vault: EnrolledVault): void {
  localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
}

export function upsertVaultCredential(cred: AccountCredential): void {
  const emailKey = normalizeEmail(cred.email);
  const existing = loadAuthVault();
  const vault: EnrolledVault = existing
    ? {
        ...existing,
        accounts: { ...existing.accounts, [emailKey]: { ...cred, email: emailKey } },
      }
    : {
        enrolledAt: new Date().toISOString(),
        ownerEmail: emailKey,
        accounts: { [emailKey]: { ...cred, email: emailKey } },
      };
  saveAuthVault(vault);
}

export function removeVaultCredential(email: string): void {
  const vault = loadAuthVault();
  if (!vault) return;
  const key = normalizeEmail(email);
  const next = { ...vault.accounts };
  delete next[key];
  saveAuthVault({ ...vault, accounts: next });
}

export function clearAuthVault(): void {
  localStorage.removeItem(VAULT_KEY);
  localStorage.removeItem(LEGACY_VAULT_KEY);
  localStorage.removeItem(LOCKOUT_KEY);
}

// ---------- Persistent Rate-Limit / Lockout ----------
export function loadLockout(): LockoutState {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as LockoutState;
    if (parsed.lockedUntil && parsed.lockedUntil <= Date.now()) {
      const reset = { failedAttempts: 0, lockedUntil: 0 };
      localStorage.setItem(LOCKOUT_KEY, JSON.stringify(reset));
      return reset;
    }
    return parsed;
  } catch {
    return { failedAttempts: 0, lockedUntil: 0 };
  }
}

export function recordFailedAttempt(): LockoutState {
  const current = loadLockout();
  const nextAttempts = current.failedAttempts + 1;
  const nextState: LockoutState = {
    failedAttempts: nextAttempts,
    lockedUntil: nextAttempts >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0,
  };
  localStorage.setItem(LOCKOUT_KEY, JSON.stringify(nextState));
  return nextState;
}

export function resetLockout(): void {
  localStorage.setItem(LOCKOUT_KEY, JSON.stringify({ failedAttempts: 0, lockedUntil: 0 }));
}
