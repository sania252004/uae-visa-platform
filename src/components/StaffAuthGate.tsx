import React, { useState, useEffect } from 'react';
import {
  Lock,
  ShieldCheck,
  ShieldAlert,
  Eye,
  EyeOff,
  KeyRound,
  Smartphone,
  Copy,
  Check,
  AlertTriangle,
  Mail,
  User,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  loadAuthVault,
  upsertVaultCredential,
  hashSecret,
  generateSalt,
  constantTimeEqual,
  checkPasswordStrength,
  generateBase32Secret,
  verifyTOTP,
  buildOtpAuthUri,
  loadLockout,
  recordFailedAttempt,
  resetLockout,
  normalizeEmail,
  MAX_LOGIN_ATTEMPTS,
  SecondFactorMode,
} from '../utils/authSecurity';
import { StaffAccount, StaffRole } from '../types';

interface Props {
  requiredRoles?: StaffRole[];
  portalTitle: string;
  portalSubtitle: string;
}

export const StaffAuthGate: React.FC<Props> = ({
  portalTitle,
  portalSubtitle,
}) => {
  const { staff, addStaffAccount, updateStaffAccount, setActiveStaff, logAudit, settings } =
    useStore();

  const [vault, setVault] = useState(() => loadAuthVault());

  // Standard sign-in state (Email input — NO public staff dropdown!)
  const [loginEmail, setLoginEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lockout, setLockout] = useState(() => loadLockout());
  const [lockCountdown, setLockCountdown] = useState(0);

  // First-time Owner Admin enrollment state
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [enrollPw, setEnrollPw] = useState('');
  const [enrollPwConfirm, setEnrollPwConfirm] = useState('');
  const [sfMode, setSfMode] = useState<SecondFactorMode>('totp');
  const [generatedSecret] = useState(() => generateBase32Secret(20));
  const [enrollPin, setEnrollPin] = useState('');
  const [enrollOtpVerify, setEnrollOtpVerify] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);

  const pwCheck = checkPasswordStrength(enrollPw);

  useEffect(() => {
    const tick = () => {
      const current = loadLockout();
      setLockout(current);
      if (current.lockedUntil > Date.now()) {
        setLockCountdown(Math.ceil((current.lockedUntil - Date.now()) / 1000));
      } else {
        setLockCountdown(0);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = ownerName.trim();
    const cleanEmail = normalizeEmail(ownerEmail);

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid admin email address.');
      return;
    }
    if (!pwCheck.valid) {
      setError('Password does not meet all security requirements.');
      return;
    }
    if (enrollPw !== enrollPwConfirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const passwordSalt = generateSalt();
      const passwordHash = await hashSecret(enrollPw, passwordSalt);
      const nowIso = new Date().toISOString();

      if (sfMode === 'totp') {
        const ok = await verifyTOTP(generatedSecret, enrollOtpVerify);
        if (!ok) {
          setError(
            'Could not verify the 6-digit authenticator code. Check your device clock and enter the current code from your authenticator app.'
          );
          return;
        }
        upsertVaultCredential({
          email: cleanEmail,
          passwordSalt,
          passwordHash,
          secondFactorMode: 'totp',
          totpSecret: generatedSecret,
          createdAt: nowIso,
        });
      } else {
        if (!/^\d{6}$/.test(enrollPin)) {
          setError('Security PIN must be exactly 6 numeric digits.');
          return;
        }
        if (enrollPin !== enrollOtpVerify) {
          setError('Confirmation PIN does not match.');
          return;
        }
        const pinSalt = generateSalt();
        const pinHash = await hashSecret(enrollPin, pinSalt);
        upsertVaultCredential({
          email: cleanEmail,
          passwordSalt,
          passwordHash,
          secondFactorMode: 'pin',
          pinSalt,
          pinHash,
          createdAt: nowIso,
        });
      }

      const ownerAccount: StaffAccount = {
        id: `stf-admin-${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        role: 'admin',
        twoFactorEnabled: true,
        canUnmaskSensitive: true,
        active: true,
        lastLogin: nowIso,
        handledCount: 0,
      };

      addStaffAccount(ownerAccount, cleanName);
      setVault(loadAuthVault());
      resetLockout();
      setActiveStaff(ownerAccount);

      logAudit({
        actorName: cleanName,
        actorRole: 'admin',
        action: 'LOGIN_2FA',
        targetId: ownerAccount.id,
        details: `Completed first-time Owner Admin enrollment (${cleanEmail}) with ${sfMode.toUpperCase()} 2FA.`,
        severity: 'security',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const currentLock = loadLockout();
    if (currentLock.lockedUntil > Date.now()) {
      setLockout(currentLock);
      setError('Too many failed attempts. Please wait until the lockout timer expires.');
      return;
    }

    const emailKey = normalizeEmail(loginEmail);
    if (!vault || !emailKey || !password || !otp.trim()) {
      setError('Email, password, and 6-digit 2FA verification code are all required.');
      return;
    }

    setSubmitting(true);
    try {
      const cred = vault.accounts[emailKey];
      const member = staff.find((s) => normalizeEmail(s.email) === emailKey && s.active);

      let verified = false;
      if (cred && member) {
        const candidatePwHash = await hashSecret(password, cred.passwordSalt);
        const pwOk = constantTimeEqual(candidatePwHash, cred.passwordHash);

        let sfOk = false;
        if (cred.secondFactorMode === 'totp' && cred.totpSecret) {
          sfOk = await verifyTOTP(cred.totpSecret, otp);
        } else if (cred.secondFactorMode === 'pin' && cred.pinSalt && cred.pinHash) {
          const candidatePinHash = await hashSecret(otp.trim(), cred.pinSalt);
          sfOk = constantTimeEqual(candidatePinHash, cred.pinHash);
        }
        verified = pwOk && sfOk;
      }

      if (!verified || !member) {
        const updated = recordFailedAttempt();
        setLockout(updated);
        setOtp('');

        if (updated.lockedUntil > Date.now()) {
          setError(
            `Locked for 5 minutes after ${MAX_LOGIN_ATTEMPTS} failed verification attempts.`
          );
          logAudit({
            actorName: emailKey || 'Unknown',
            actorRole: 'system',
            action: 'LOGIN_LOCKOUT',
            targetId: 'staff-auth',
            details: `Locked out after ${MAX_LOGIN_ATTEMPTS} failed login attempts.`,
            severity: 'security',
          });
        } else {
          const left = MAX_LOGIN_ATTEMPTS - updated.failedAttempts;
          // Generic error prevents email enumeration & avoids revealing which factor failed
          setError(`Invalid email, password, or 2FA code. (${left} attempt(s) remaining)`);
          logAudit({
            actorName: emailKey || 'Unknown',
            actorRole: 'system',
            action: 'LOGIN_LOCKOUT',
            targetId: 'staff-auth',
            details: `Failed sign-in attempt (${updated.failedAttempts}/${MAX_LOGIN_ATTEMPTS}).`,
            severity: 'warning',
          });
        }
        return;
      }

      resetLockout();
      setLockout({ failedAttempts: 0, lockedUntil: 0 });
      setPassword('');
      setOtp('');

      const updatedMember: StaffAccount = {
        ...member,
        lastLogin: new Date().toISOString(),
      };
      updateStaffAccount(updatedMember);
      setActiveStaff(updatedMember);

      logAudit({
        actorName: member.name,
        actorRole: member.role,
        action: 'LOGIN_2FA',
        targetId: member.id,
        details: `Verified email + password + 2FA code for ${portalTitle}.`,
        severity: 'security',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const otpAuthUri = buildOtpAuthUri(
    settings.brandName,
    normalizeEmail(ownerEmail) || 'admin@yourdomain.com',
    generatedSecret
  );

  const handleCopySecret = () => {
    navigator.clipboard.writeText(generatedSecret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  // ---------- FIRST-TIME OWNER ADMIN SETUP ----------
  if (!vault) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-3xl border border-sand-200 bg-white p-8 shadow-elevated">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
            <KeyRound className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-center font-display text-2xl font-bold text-navy-900">
            Create Your Owner Admin Account
          </h1>
          <p className="mt-1 text-center text-xs text-navy-700/80">
            No preset staff accounts, passwords, or OTPs exist. Register your own Admin account
            and private 2FA factor — stored only as salted SHA-256 hashes.
          </p>

          <form onSubmit={handleEnroll} className="mt-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-navy-800">Full Name</label>
                <div className="relative mt-1">
                  <User className="absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-700/50" />
                  <input
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Your full name"
                    autoComplete="name"
                    className="w-full rounded-xl border border-sand-200 bg-sand-50 py-2.5 ps-9 pe-3 text-xs outline-none focus:border-gold-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-navy-800">Admin Email</label>
                <div className="relative mt-1">
                  <Mail className="absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-700/50" />
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="you@company.com"
                    autoComplete="email"
                    className="w-full rounded-xl border border-sand-200 bg-sand-50 py-2.5 ps-9 pe-3 text-xs outline-none focus:border-gold-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-navy-800">Create Strong Password</label>
              <div className="relative mt-1">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={enrollPw}
                  onChange={(e) => setEnrollPw(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Enter a strong password"
                  className="w-full rounded-xl border border-sand-200 bg-sand-50 py-2.5 ps-3 pe-10 text-xs outline-none focus:border-gold-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-navy-700/60"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1 text-[10px]">
                {pwCheck.rules.map((r) => (
                  <span
                    key={r.label}
                    className={r.pass ? 'font-semibold text-emerald-700' : 'text-navy-700/60'}
                  >
                    {r.pass ? '✓' : '○'} {r.label}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-navy-800">Confirm Password</label>
              <input
                type={showPw ? 'text' : 'password'}
                value={enrollPwConfirm}
                onChange={(e) => setEnrollPwConfirm(e.target.value)}
                autoComplete="new-password"
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2.5 text-xs outline-none focus:border-gold-500"
              />
            </div>

            {/* 2FA Factor Choice */}
            <div>
              <label className="text-xs font-semibold text-navy-800">Second Factor (2FA Method)</label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSfMode('totp');
                    setEnrollOtpVerify('');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                    sfMode === 'totp'
                      ? 'border-navy-900 bg-navy-900 text-gold-300'
                      : 'border-sand-200 bg-sand-50 text-navy-800'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" /> Authenticator App
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSfMode('pin');
                    setEnrollOtpVerify('');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                    sfMode === 'pin'
                      ? 'border-navy-900 bg-navy-900 text-gold-300'
                      : 'border-sand-200 bg-sand-50 text-navy-800'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" /> Private 6-Digit PIN
                </button>
              </div>
            </div>

            {sfMode === 'totp' ? (
              <div className="space-y-3 rounded-xl border border-gold-300 bg-gold-50/70 p-4 text-xs">
                <p className="font-bold text-navy-900">
                  Add this key to Google Authenticator, Microsoft Authenticator, or Authy (shown once):
                </p>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-sand-200 bg-white px-3 py-2">
                  <code className="break-all font-mono text-[11px] font-bold text-navy-900">
                    {generatedSecret}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopySecret}
                    className="shrink-0 rounded p-1 text-navy-700 hover:bg-sand-100"
                    title="Copy secret key"
                  >
                    {copiedSecret ? (
                      <Check className="h-4 w-4 text-emerald-700" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="break-all text-[10px] text-navy-700/70">URI: {otpAuthUri}</p>
                <div>
                  <label className="text-[11px] font-semibold text-navy-800">
                    Enter current 6-digit code from app to verify
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={enrollOtpVerify}
                    onChange={(e) => setEnrollOtpVerify(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="mt-1 w-full rounded-xl border border-sand-200 bg-white px-3 py-2 text-center font-mono text-lg tracking-[0.45em] outline-none focus:border-gold-500"
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold text-navy-800">
                    Choose Private 6-Digit PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={enrollPin}
                    onChange={(e) => setEnrollPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-center font-mono text-base tracking-[0.35em] outline-none focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-navy-800">Confirm PIN</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={enrollOtpVerify}
                    onChange={(e) => setEnrollOtpVerify(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-center font-mono text-base tracking-[0.35em] outline-none focus:border-gold-500"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-gold-300 hover:bg-navy-800 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              {submitting ? 'Encrypting & Saving...' : 'Create Admin Account & Enter'}
            </button>
          </form>

          <p className="mt-4 flex items-start gap-1.5 rounded-lg bg-sand-50 p-2.5 text-[10px] text-navy-700/80">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              You can invite additional staff accounts later inside <strong>Admin → Staff &amp; RBAC</strong>.
              For production launch, enforce server-side auth, HttpOnly cookies, and hardware MFA.
            </span>
          </p>
        </div>
      </div>
    );
  }

  // ---------- STANDARD EMAIL + PASSWORD + MASKED 2FA SIGN-IN ----------
  const isLocked = lockCountdown > 0;

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-sand-200 bg-white p-8 shadow-elevated">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-center font-display text-2xl font-bold text-navy-900">
          {portalTitle}
        </h1>
        <p className="mt-1 text-center text-xs text-navy-700/75">{portalSubtitle}</p>

        <form onSubmit={handleSignIn} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-navy-800">Work Email</label>
            <div className="relative mt-1">
              <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-700/50" />
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                autoComplete="email"
                disabled={isLocked}
                placeholder="Enter your staff email"
                className="w-full rounded-xl border border-sand-200 bg-sand-50 py-2.5 ps-9 pe-3 text-xs outline-none focus:border-gold-500 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-navy-800">Password</label>
            <div className="relative mt-1">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={isLocked}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-sand-200 bg-sand-50 py-2.5 ps-3 pe-10 text-xs outline-none focus:border-gold-500 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-navy-700/60"
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-navy-800">6-Digit 2FA Code / PIN</label>
            <div className="relative mt-1">
              <input
                type={showOtp ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                disabled={isLocked}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="w-full rounded-xl border border-sand-200 bg-sand-50 py-2.5 ps-3 pe-10 text-center font-mono text-lg tracking-[0.45em] outline-none focus:border-gold-500 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowOtp(!showOtp)}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-navy-700/60"
                aria-label="Toggle code visibility"
              >
                {showOtp ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {isLocked && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-center text-xs font-bold text-rose-800">
              Locked for security — retry in {formatCountdown(lockCountdown)}
            </div>
          )}

          {error && !isLocked && (
            <p className="rounded-lg bg-rose-50 p-2.5 text-xs font-semibold text-rose-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLocked || submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-gold-300 hover:bg-navy-800 disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            {submitting ? 'Verifying...' : 'Verify & Enter Secure Workspace'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-sand-100 pt-3 text-[10px] text-navy-700/65">
          <span>Idle timeout: 15 min</span>
          <span>
            Max attempts: {MAX_LOGIN_ATTEMPTS} ({lockout.failedAttempts} used)
          </span>
        </div>
      </div>
    </div>
  );
};
