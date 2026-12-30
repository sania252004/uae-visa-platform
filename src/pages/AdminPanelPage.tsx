import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import {
  BarChart3,
  Tag,
  BookOpen,
  Shield,
  ShieldAlert,
  Users,
  Settings,
  Plus,
  Trash2,
  FileDown,
  RotateCcw,
  CheckCircle2,
  LogOut,
  Lock,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDateTime, formatMoney } from '../utils/currency';
import { exportToCSV } from '../utils/csv';
import { REJECTION_REASONS_ANALYTICS, SEASONAL_DEMAND_FORECAST } from '../data/seed';
import { VisaType, KBEntry, StaffRole, StaffAccount } from '../types';
import { StaffAuthGate } from '../components/StaffAuthGate';
import {
  checkPasswordStrength,
  generateSalt,
  hashSecret,
  normalizeEmail,
  upsertVaultCredential,
} from '../utils/authSecurity';

type AdminTab = 'analytics' | 'visas' | 'rules' | 'kb' | 'staff' | 'audit' | 'settings';

export const AdminPanelPage: React.FC = () => {
  const {
    visaTypes,
    upsertVisaType,
    deleteVisaType,
    applicantRules,
    updateApplicantRule,
    kb,
    upsertKB,
    deleteKB,
    staff,
    activeStaff,
    setActiveStaff,
    addStaffAccount,
    updateStaffAccount,
    removeStaffAccount,
    auditLog,
    logAudit,
    settings,
    updateSettings,
    applications,
    currency,
    resetDemoData,
  } = useStore();

  // Log denied access attempts when a non-admin role tries to open the Admin Console
  useEffect(() => {
    if (activeStaff && activeStaff.role !== 'admin') {
      logAudit({
        actorName: activeStaff.name,
        actorRole: activeStaff.role,
        action: 'LOGIN_LOCKOUT',
        targetId: 'admin-panel',
        details: `Denied Admin Panel access to non-admin role (${activeStaff.role.toUpperCase()}).`,
        severity: 'security',
      });
    }
  }, [activeStaff, logAudit]);

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [newVisaName, setNewVisaName] = useState('');
  const [newVisaDays, setNewVisaDays] = useState(30);
  const [newVisaGovt, setNewVisaGovt] = useState(250);
  const [newVisaSvc, setNewVisaSvc] = useState(115);

  const [newKbQ, setNewKbQ] = useState('');
  const [newKbA, setNewKbA] = useState('');
  const [newKbKw, setNewKbKw] = useState('');

  const [settingsSaved, setSettingsSaved] = useState(false);

  // Add Staff Account form state
  const [stfName, setStfName] = useState('');
  const [stfEmail, setStfEmail] = useState('');
  const [stfRole, setStfRole] = useState<StaffRole>('reviewer');
  const [stfPassword, setStfPassword] = useState('');
  const [stfPin, setStfPin] = useState('');
  const [stfUnmask, setStfUnmask] = useState(false);
  const [stfMsg, setStfMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleCreateStaff = async () => {
    setStfMsg(null);
    const cleanName = stfName.trim();
    const cleanEmail = normalizeEmail(stfEmail);
    if (cleanName.length < 2) {
      setStfMsg({ type: 'err', text: 'Please enter the staff member full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStfMsg({ type: 'err', text: 'Please enter a valid work email.' });
      return;
    }
    if (staff.some((s) => normalizeEmail(s.email) === cleanEmail)) {
      setStfMsg({ type: 'err', text: 'A staff account with that email already exists.' });
      return;
    }
    if (!checkPasswordStrength(stfPassword).valid) {
      setStfMsg({
        type: 'err',
        text: 'Password needs 10+ chars with uppercase, lowercase, number, and symbol.',
      });
      return;
    }
    if (!/^\d{6}$/.test(stfPin)) {
      setStfMsg({ type: 'err', text: 'Initial 2FA PIN must be exactly 6 digits.' });
      return;
    }

    const passwordSalt = generateSalt();
    const passwordHash = await hashSecret(stfPassword, passwordSalt);
    const pinSalt = generateSalt();
    const pinHash = await hashSecret(stfPin, pinSalt);

    upsertVaultCredential({
      email: cleanEmail,
      passwordSalt,
      passwordHash,
      secondFactorMode: 'pin',
      pinSalt,
      pinHash,
      createdAt: new Date().toISOString(),
    });

    const newMember: StaffAccount = {
      id: `stf-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      role: stfRole,
      twoFactorEnabled: true,
      canUnmaskSensitive: stfUnmask,
      active: true,
      lastLogin: '',
      handledCount: 0,
    };
    addStaffAccount(newMember, activeStaff?.name || 'Admin');
    setStfName('');
    setStfEmail('');
    setStfPassword('');
    setStfPin('');
    setStfUnmask(false);
    setStfMsg({
      type: 'ok',
      text: `Created ${cleanName} (${cleanEmail}). Share their credentials securely out-of-band.`,
    });
  };

  const handleAddVisa = () => {
    if (!newVisaName.trim()) return;
    const v: VisaType = {
      id: `visa-custom-${Date.now()}`,
      name: newVisaName.trim(),
      nameAr: newVisaName.trim(),
      shortTag: 'Custom',
      durationDays: newVisaDays,
      validityDays: 60,
      entryType: 'single',
      govtFeeAED: Number(newVisaGovt),
      serviceFeeAED: Number(newVisaSvc),
      expressFeeAED: 150,
      processingHours: '24–72 hrs',
      extendable: true,
      active: true,
      description: 'Custom admin-created visa package live on the customer website.',
      descriptionAr: 'باقة تأشيرة مخصصة مضافة من لوحة الإدارة.',
      highlights: [`Stay up to ${newVisaDays} days`, 'Live admin pricing'],
    };
    upsertVisaType(v);
    setNewVisaName('');
  };

  const handleAddKB = () => {
    if (!newKbQ.trim() || !newKbA.trim()) return;
    const entry: KBEntry = {
      id: `kb-${Date.now()}`,
      question: newKbQ.trim(),
      answer: newKbA.trim(),
      category: 'visa_rules',
      keywords: newKbKw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      active: true,
      updatedAt: new Date().toISOString(),
    };
    upsertKB(entry);
    setNewKbQ('');
    setNewKbA('');
    setNewKbKw('');
  };

  const addDocToRule = (cat: string) => {
    const rule = applicantRules.find((r) => r.category === cat);
    if (!rule) return;
    const label = prompt('New required document label:');
    if (!label?.trim()) return;
    updateApplicantRule({
      ...rule,
      documents: [
        ...rule.documents,
        {
          id: `doc-${Date.now()}`,
          label: label.trim(),
          labelAr: label.trim(),
          required: true,
          type: 'other',
          hint: 'Added dynamically via Admin Panel.',
        },
      ],
    });
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: 'visas', label: 'Visas & Fees', icon: <Tag className="h-3.5 w-3.5" /> },
    { id: 'rules', label: 'Doc Rules', icon: <Settings className="h-3.5 w-3.5" /> },
    { id: 'kb', label: 'AI Knowledge Base', icon: <BookOpen className="h-3.5 w-3.5" /> },
    { id: 'staff', label: 'Staff & RBAC', icon: <Users className="h-3.5 w-3.5" /> },
    { id: 'audit', label: 'Audit Log', icon: <Shield className="h-3.5 w-3.5" /> },
    { id: 'settings', label: 'Policies & Brand', icon: <Settings className="h-3.5 w-3.5" /> },
  ];

  const totalVisaRevenue = applications.reduce((s, a) => s + a.payment.totalAED, 0);

  // Strict Authentication Gate: must sign in with password + masked 2FA
  if (!activeStaff) {
    return (
      <StaffAuthGate
        requiredRoles={['admin']}
        portalTitle="Admin Console — Restricted Access"
        portalSubtitle="Requires an Admin account with hashed password + masked 6-digit 2FA verification."
      />
    );
  }

  // Strict RBAC Authorization Gate: only 'admin' role permitted
  if (activeStaff.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-3xl border border-rose-300 bg-white p-8 shadow-elevated">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-navy-900">
            403 — Admin Access Denied
          </h1>
          <p className="mt-2 text-xs text-navy-700/80">
            You are signed in as <strong>{activeStaff.name}</strong> ({activeStaff.role.toUpperCase()}).
            Only <strong>ADMIN</strong> accounts can modify pricing, document rules, AI knowledge
            base, RBAC permissions, or security policies. This attempt has been recorded in the
            Audit Log.
          </p>
          <button
            onClick={() => setActiveStaff(null)}
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-gold-300 hover:bg-navy-800"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out &amp; Switch Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-gold-600">
              Admin Control Center
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
              <Lock className="h-2.5 w-2.5" /> 2FA Admin Session ({activeStaff.name})
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold text-navy-900">
            Platform Configuration &amp; Analytics
          </h1>
          <p className="text-xs text-navy-700/75">
            Every change here updates the Customer Website, Visa Wizard &amp; AI Assistant live. Idle auto-lock: 15 min.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveStaff(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-300 bg-white px-3.5 py-2 text-xs font-bold text-navy-800 hover:bg-sand-100"
          >
            <LogOut className="h-3.5 w-3.5" /> Lock Session
          </button>
          <button
            onClick={() => {
              if (
                confirm(
                  'Reset all localStorage demo data AND clear your enrolled Admin 2FA vault?'
                )
              )
                resetDemoData();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1.5 overflow-x-auto pb-2">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              tab === tb.id
                ? 'border-navy-900 bg-navy-900 text-gold-300 shadow-sm'
                : 'border-sand-200 bg-white text-navy-800 hover:border-gold-400'
            }`}
          >
            {tb.icon}
            <span>{tb.label}</span>
          </button>
        ))}
      </div>

      {/* TAB: ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold text-navy-700/70">Total Gross Visa + Bundle Volume</p>
              <p className="mt-1 font-display text-3xl font-bold text-navy-900">
                {formatMoney(totalVisaRevenue, currency)}
              </p>
            </div>
            <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold text-navy-700/70">Active Visa Products</p>
              <p className="mt-1 font-display text-3xl font-bold text-emerald-700">
                {visaTypes.filter((v) => v.active).length}
              </p>
            </div>
            <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold text-navy-700/70">Security Audit Events</p>
              <p className="mt-1 font-display text-3xl font-bold text-gold-600">{auditLog.length}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Rejection Reasons Chart */}
            <div className="rounded-2xl border border-sand-200 bg-white p-6 shadow-card">
              <h2 className="font-display text-lg font-bold text-navy-900">
                Rejection Reasons Analytics
              </h2>
              <p className="text-xs text-navy-700/70">
                Insights used to tighten instant photo/validity checks and improve first-time approval rates.
              </p>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={REJECTION_REASONS_ANALYTICS} layout="vertical" margin={{ left: 12 }}>
                    <XAxis type="number" fontSize={11} />
                    <YAxis dataKey="reason" type="category" width={160} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#C8A252" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Seasonal Demand Forecast */}
            <div className="rounded-2xl border border-sand-200 bg-white p-6 shadow-card">
              <h2 className="font-display text-lg font-bold text-navy-900">
                Seasonal Demand Forecast (Visas &amp; Flights)
              </h2>
              <p className="text-xs text-navy-700/70">
                Illustrative monthly demand curve (peak Dubai winter season Oct–Feb).
              </p>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={SEASONAL_DEMAND_FORECAST}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8E0D0" />
                    <XAxis dataKey="month" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip />
                    <Area type="monotone" dataKey="apps" stroke="#0B1B2B" fill="#0B1B2B" fillOpacity={0.18} name="Visa Apps" />
                    <Area type="monotone" dataKey="flights" stroke="#C8A252" fill="#C8A252" fillOpacity={0.28} name="Flights" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: VISAS & PRICING */}
      {tab === 'visas' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-card">
            <h2 className="font-display text-lg font-bold text-navy-900">Add New Visa Product</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-5">
              <input
                value={newVisaName}
                onChange={(e) => setNewVisaName(e.target.value)}
                placeholder="Visa title (e.g. 90-Day Family)"
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                type="number"
                value={newVisaDays}
                onChange={(e) => setNewVisaDays(Number(e.target.value))}
                placeholder="Days"
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
              <input
                type="number"
                value={newVisaGovt}
                onChange={(e) => setNewVisaGovt(Number(e.target.value))}
                placeholder="Govt AED"
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
              <button
                onClick={handleAddVisa}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-gold-300 hover:bg-navy-800"
              >
                <Plus className="h-3.5 w-3.5" /> Add Visa
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white shadow-card">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-sand-200 bg-sand-50 text-[11px] uppercase text-navy-700/70">
                <tr>
                  <th className="px-4 py-3 text-start">Visa Product</th>
                  <th className="px-4 py-3 text-start">Govt Fee (AED)</th>
                  <th className="px-4 py-3 text-start">Service Fee (AED)</th>
                  <th className="px-4 py-3 text-start">Active</th>
                  <th className="px-4 py-3 text-end">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {visaTypes.map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-bold text-navy-900">{v.name}</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={v.govtFeeAED}
                        onChange={(e) => upsertVisaType({ ...v, govtFeeAED: Number(e.target.value) })}
                        className="w-24 rounded-lg border border-sand-200 bg-sand-50 px-2 py-1 font-mono"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={v.serviceFeeAED}
                        onChange={(e) => upsertVisaType({ ...v, serviceFeeAED: Number(e.target.value) })}
                        className="w-24 rounded-lg border border-sand-200 bg-sand-50 px-2 py-1 font-mono"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={v.active}
                        onChange={(e) => upsertVisaType({ ...v, active: e.target.checked })}
                        className="h-4 w-4 accent-emerald-700"
                      />
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button
                        onClick={() => deleteVisaType(v.id)}
                        className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: DOC RULES */}
      {tab === 'rules' && (
        <div className="grid gap-4 md:grid-cols-2">
          {applicantRules.map((rule) => (
            <div key={rule.category} className="rounded-2xl border border-sand-200 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-navy-900">{rule.title}</h3>
                  <p className="text-xs text-navy-700/70">{rule.description}</p>
                </div>
                <button
                  onClick={() => addDocToRule(rule.category)}
                  className="inline-flex items-center gap-1 rounded-lg bg-gold-100 px-2.5 py-1.5 text-[11px] font-bold text-navy-900 hover:bg-gold-200"
                >
                  <Plus className="h-3 w-3" /> Add Doc
                </button>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs">
                {rule.documents.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between rounded-lg bg-sand-50 px-3 py-2"
                  >
                    <span className="font-medium text-navy-900">{d.label}</span>
                    <span className="text-[10px] font-bold uppercase text-emerald-700">
                      {d.required ? 'Required' : 'Optional'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* TAB: AI KNOWLEDGE BASE */}
      {tab === 'kb' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-card">
            <h2 className="font-display text-lg font-bold text-navy-900">
              Add Approved Answer (Grounds AI Assistant)
            </h2>
            <div className="mt-3 grid gap-3">
              <input
                value={newKbQ}
                onChange={(e) => setNewKbQ(e.target.value)}
                placeholder="Customer question (e.g. Is travel insurance mandatory?)"
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={newKbA}
                onChange={(e) => setNewKbA(e.target.value)}
                placeholder="Approved factual answer..."
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <input
                  value={newKbKw}
                  onChange={(e) => setNewKbKw(e.target.value)}
                  placeholder="Keywords separated by commas (insurance, medical)"
                  className="flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
                />
                <button
                  onClick={handleAddKB}
                  className="rounded-xl bg-navy-900 px-5 py-2 text-xs font-bold text-gold-300 hover:bg-navy-800"
                >
                  Save to KB
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {kb.map((item) => (
              <div key={item.id} className="rounded-2xl border border-sand-200 bg-white p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-navy-900">{item.question}</p>
                  <button
                    onClick={() => deleteKB(item.id)}
                    className="rounded p-1 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-navy-700/85">{item.answer}</p>
                <p className="mt-2 text-[10px] font-semibold uppercase text-gold-700">
                  {item.category.replace('_', ' ')} • Keywords: {item.keywords.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: STAFF & RBAC */}
      {tab === 'staff' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-card">
            <h2 className="font-display text-lg font-bold text-navy-900">
              Add Staff Account
            </h2>
            <p className="mt-0.5 text-xs text-navy-700/70">
              Only accounts created here can sign in via work email + password + masked 6-digit 2FA.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                value={stfName}
                onChange={(e) => setStfName(e.target.value)}
                placeholder="Full name"
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
              />
              <input
                type="email"
                value={stfEmail}
                onChange={(e) => setStfEmail(e.target.value)}
                placeholder="Work email (e.g. name@agency.ae)"
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
              />
              <select
                value={stfRole}
                onChange={(e) => setStfRole(e.target.value as StaffRole)}
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold outline-none focus:border-gold-500"
              >
                <option value="reviewer">Reviewer (Verify &amp; Submit)</option>
                <option value="support">Support Agent (Shared Inbox)</option>
                <option value="finance">Finance / Ticketing</option>
                <option value="admin">Admin (Full Access)</option>
              </select>
              <input
                type="password"
                value={stfPassword}
                onChange={(e) => setStfPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Strong password (10+ chars, mixed)"
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={stfPin}
                onChange={(e) => setStfPin(e.target.value.replace(/\D/g, ''))}
                autoComplete="new-password"
                placeholder="Initial 6-digit 2FA PIN"
                className="rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 font-mono text-xs outline-none focus:border-gold-500"
              />
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold text-navy-800">
                <input
                  type="checkbox"
                  checked={stfUnmask}
                  onChange={(e) => setStfUnmask(e.target.checked)}
                  className="accent-navy-900"
                />
                Allow unmasking passports
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                onClick={handleCreateStaff}
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-5 py-2 text-xs font-bold text-gold-300 hover:bg-navy-800"
              >
                <Plus className="h-3.5 w-3.5" /> Add Staff Account
              </button>
              {stfMsg && (
                <span
                  className={`text-xs font-semibold ${
                    stfMsg.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {stfMsg.text}
                </span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white shadow-card">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-sand-200 bg-sand-50 text-[11px] uppercase text-navy-700/70">
                <tr>
                  <th className="px-4 py-3 text-start">Staff Member</th>
                  <th className="px-4 py-3 text-start">Role</th>
                  <th className="px-4 py-3 text-start">Status</th>
                  <th className="px-4 py-3 text-start">Unmask Passports</th>
                  <th className="px-4 py-3 text-end">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {staff.map((s) => {
                  const isSelf = s.id === activeStaff.id;
                  return (
                    <tr key={s.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-navy-900">
                          {s.name}{' '}
                          {isSelf && (
                            <span className="ms-1 rounded bg-gold-100 px-1.5 py-0.5 text-[10px] font-bold text-gold-800">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-navy-700/70">{s.email}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold uppercase">{s.role}</td>
                      <td className="px-4 py-3">
                        <button
                          disabled={isSelf}
                          onClick={() => updateStaffAccount({ ...s, active: !s.active })}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold disabled:opacity-70 ${
                            s.active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {s.active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={s.canUnmaskSensitive}
                          onChange={(e) =>
                            updateStaffAccount({ ...s, canUnmaskSensitive: e.target.checked })
                          }
                          className="h-4 w-4 accent-navy-900"
                        />
                      </td>
                      <td className="px-4 py-3 text-end">
                        <button
                          disabled={isSelf}
                          onClick={() => {
                            if (confirm(`Remove ${s.name} and revoke their login credentials?`)) {
                              removeStaffAccount(s.id, activeStaff.name);
                            }
                          }}
                          title={isSelf ? 'Cannot remove your own active admin account' : 'Remove'}
                          className="rounded p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: AUDIT LOG */}
      {tab === 'audit' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              onClick={() =>
                exportToCSV(
                  'safar-uae-audit-log.csv',
                  auditLog.map((e) => ({
                    Timestamp: e.timestamp,
                    Actor: e.actorName,
                    Role: e.actorRole,
                    Action: e.action,
                    Target: e.targetId,
                    Details: e.details,
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-gold-300"
            >
              <FileDown className="h-3.5 w-3.5" /> Export Audit CSV
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white shadow-card">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-sand-200 bg-sand-50 text-[11px] uppercase text-navy-700/70">
                <tr>
                  <th className="px-4 py-3 text-start">Time</th>
                  <th className="px-4 py-3 text-start">Actor</th>
                  <th className="px-4 py-3 text-start">Action</th>
                  <th className="px-4 py-3 text-start">Target</th>
                  <th className="px-4 py-3 text-start">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {auditLog.map((e) => (
                  <tr key={e.id}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-[11px] text-navy-700/70">
                      {formatDateTime(e.timestamp)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-navy-900">
                      {e.actorName} <span className="text-[10px] uppercase text-navy-700/60">({e.actorRole})</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          e.severity === 'security'
                            ? 'bg-rose-100 text-rose-800'
                            : e.severity === 'warning'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sand-100 text-navy-800'
                        }`}
                      >
                        {e.action}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{e.targetId}</td>
                    <td className="px-4 py-2.5 text-navy-700">{e.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: SETTINGS & POLICIES */}
      {tab === 'settings' && (
        <div className="rounded-2xl border border-sand-200 bg-white p-6 shadow-card">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-navy-800">Agency Brand Name</label>
              <input
                value={settings.brandName}
                onChange={(e) => updateSettings({ brandName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-800">License Number</label>
              <input
                value={settings.agencyLicenseNo}
                onChange={(e) => updateSettings({ agencyLicenseNo: e.target.value })}
                className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-800">Flight Service Markup (%)</label>
              <input
                type="number"
                step="0.5"
                value={settings.flightMarkupPercent}
                onChange={(e) => updateSettings({ flightMarkupPercent: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-800">Data Retention Auto-Delete (Days)</label>
              <input
                type="number"
                value={settings.dataRetentionDays}
                onChange={(e) => updateSettings({ dataRetentionDays: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-navy-800">Refund Policy (Shown Before Payment)</label>
              <textarea
                rows={3}
                value={settings.refundPolicyText}
                onChange={(e) => updateSettings({ refundPolicyText: e.target.value })}
                className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={() => {
                setSettingsSaved(true);
                setTimeout(() => setSettingsSaved(false), 2500);
              }}
              className="rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-gold-300 hover:bg-navy-800"
            >
              Confirm Saved
            </button>
            {settingsSaved && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Changes live across platform!
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
