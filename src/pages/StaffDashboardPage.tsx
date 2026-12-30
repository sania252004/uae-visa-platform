import React, { useState, useMemo } from 'react';
import {
  Lock,
  Search,
  Eye,
  EyeOff,
  Sparkles,
  Send,
  MessageCircle,
  Plane,
  ClipboardList,
  AlertTriangle,
  Bot,
  UserCheck,
  Clock,
  LogOut,
  FileDown,
  StickyNote,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatMoney,
  formatDateTime,
  maskPassport,
  maskPhone,
  maskEmail,
  hoursSince,
} from '../utils/currency';
import { draftStaffMessage } from '../utils/aiAssistant';
import { exportToCSV } from '../utils/csv';
import { META_WHATSAPP_TEMPLATES } from '../data/seed';
import { Application, ApplicationStatus } from '../types';
import { StaffAuthGate } from '../components/StaffAuthGate';

export const StaffDashboardPage: React.FC = () => {
  const {
    staff,
    activeStaff,
    setActiveStaff,
    applications,
    visaTypes,
    flightBookings,
    updateFlightBookingStatus,
    conversations,
    addChatMessage,
    updateConversation,
    updateApplicationStatus,
    logAudit,
    currency,
    pushNotification,
  } = useStore();

  // Dashboard tabs
  const [tab, setTab] = useState<'queue' | 'inbox' | 'flights'>('queue');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [unmasked, setUnmasked] = useState(false);
  const [draftMsg, setDraftMsg] = useState('');
  const [subRefInput, setSubRefInput] = useState('');
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  // Shared inbox state
  const [selectedConvId, setSelectedConvId] = useState(conversations[0]?.id || '');
  const [replyText, setReplyText] = useState('');
  const [replyAsNote, setReplyAsNote] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(META_WHATSAPP_TEMPLATES[0].id);

  const selectedApp: Application | undefined = applications.find((a) => a.id === selectedAppId);
  const selectedConv = conversations.find((c) => c.id === selectedConvId) || conversations[0];
  const linkedApp = selectedConv?.linkedApplicationId
    ? applications.find((a) => a.id === selectedConv.linkedApplicationId)
    : undefined;

  const filteredApps = useMemo(() => {
    return applications
      .filter((a) => statusFilter === 'all' || a.status === statusFilter)
      .filter((a) => {
        if (!search.trim()) return true;
        const s = search.toLowerCase();
        return (
          a.id.toLowerCase().includes(s) ||
          a.travelers.some(
            (t) =>
              t.fullName.toLowerCase().includes(s) ||
              t.nationality.toLowerCase().includes(s)
          )
        );
      });
  }, [applications, statusFilter, search]);

  const toggleUnmask = () => {
    if (!activeStaff?.canUnmaskSensitive) {
      alert(`Role "${activeStaff?.role}" does not have permission to unmask passport numbers.`);
      return;
    }
    const next = !unmasked;
    setUnmasked(next);
    if (next && selectedApp) {
      logAudit({
        actorName: activeStaff.name,
        actorRole: activeStaff.role,
        action: 'FIELD_UNMASKED',
        targetId: selectedApp.id,
        details: 'Unmasked full passport & contact fields for verification.',
        severity: 'security',
      });
    }
  };

  const handleStatusMove = (status: ApplicationStatus) => {
    if (!selectedApp || !activeStaff) return;
    const defaultNote =
      noteInput.trim() ||
      (status === 'approved'
        ? `Approved! Secure download link sent.`
        : status === 'submitted'
        ? `Submitted via licensed official channel${subRefInput ? ` (${subRefInput})` : ''}.`
        : status === 'documents_needed'
        ? 'Requested replacement document(s) via secure upload link.'
        : status === 'rejected'
        ? rejectReasonInput || 'Rejected by authority.'
        : `Moved to ${status.replace('_', ' ')}.`);
    updateApplicationStatus(selectedApp.id, status, defaultNote, activeStaff.name, activeStaff.role, {
      submissionRef: subRefInput || undefined,
      rejectionReason: status === 'rejected' ? rejectReasonInput || undefined : undefined,
      assignedStaffId: activeStaff.id,
    });
    setNoteInput('');
  };

  const handleSendDraft = () => {
    if (!selectedApp || !activeStaff || !draftMsg.trim()) return;
    pushNotification({
      channel: selectedApp.optInWhatsApp ? 'whatsapp' : 'email',
      recipient: selectedApp.optInWhatsApp ? selectedApp.contactPhone : selectedApp.contactEmail,
      subject: `Staff Update — ${selectedApp.id}`,
      body: draftMsg,
      relatedId: selectedApp.id,
    });
    setDraftMsg('');
  };

  const handleSendInboxMessage = () => {
    if (!selectedConv || !activeStaff || !replyText.trim()) return;
    addChatMessage(selectedConv.id, {
      sender: replyAsNote ? 'internal_note' : 'agent',
      authorName: activeStaff.name,
      text: replyText.trim(),
      channel: selectedConv.channel,
    });
    if (!replyAsNote && selectedConv.mode === 'ai') {
      updateConversation(selectedConv.id, { mode: 'human', assignedAgentId: activeStaff.id });
    }
    setReplyText('');
  };

  const handleSendTemplate = () => {
    if (!selectedConv || !activeStaff) return;
    const tpl = META_WHATSAPP_TEMPLATES.find((t) => t.id === selectedTemplateId)!;
    const body = tpl.text
      .replace('{{name}}', selectedConv.customerName.split(' ')[0])
      .replace('{{ref}}', selectedConv.linkedApplicationId || 'your inquiry');
    addChatMessage(selectedConv.id, {
      sender: 'agent',
      authorName: activeStaff.name,
      text: body,
      channel: 'whatsapp',
      isTemplate: true,
      templateName: tpl.name,
    });
  };

  const outside24h = selectedConv
    ? selectedConv.channel === 'whatsapp' && hoursSince(selectedConv.lastCustomerMessageAt) >= 24
    : false;
  const remaining24h = selectedConv
    ? Math.max(0, 24 - hoursSince(selectedConv.lastCustomerMessageAt))
    : 0;

  // KPI metrics
  const kpis = {
    total: applications.length,
    pending: applications.filter((a) => a.status === 'received' || a.status === 'under_review').length,
    needsDocs: applications.filter((a) => a.status === 'documents_needed').length,
    approved: applications.filter((a) => a.status === 'approved').length,
    flightRev: flightBookings.reduce((s, b) => s + b.totalAED, 0),
  };

  // Hardened Password + Masked 2FA Login Gate
  if (!activeStaff) {
    return (
      <StaffAuthGate
        portalTitle="Staff Portal — Secure 2FA Sign In"
        portalSubtitle="Password + masked 6-digit 2FA verification, persistent brute-force lockout, idle auto-timeout & audit logging."
      />
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
              2FA Verified • {activeStaff.role}
            </span>
            {!activeStaff.canUnmaskSensitive && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                Sensitive Fields Masked
              </span>
            )}
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-navy-900">
            Staff &amp; Agent Workspace
          </h1>
          <p className="text-xs text-navy-700/75">Signed in as {activeStaff.name}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-sand-200 bg-white p-1 shadow-sm">
            <button
              onClick={() => setTab('queue')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${
                tab === 'queue' ? 'bg-navy-900 text-gold-300' : 'text-navy-700 hover:bg-sand-50'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" /> Applications
            </button>
            <button
              onClick={() => setTab('inbox')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${
                tab === 'inbox' ? 'bg-navy-900 text-gold-300' : 'text-navy-700 hover:bg-sand-50'
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" /> Shared Inbox
              <span className="rounded-full bg-emerald-600 px-1.5 text-[10px] text-white">
                {conversations.reduce((s, c) => s + c.unreadCount, 0)}
              </span>
            </button>
            <button
              onClick={() => setTab('flights')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${
                tab === 'flights' ? 'bg-navy-900 text-gold-300' : 'text-navy-700 hover:bg-sand-50'
              }`}
            >
              <Plane className="h-3.5 w-3.5" /> Flights
            </button>
          </div>

          <button
            onClick={() => setActiveStaff(null)}
            className="inline-flex items-center gap-1 rounded-xl border border-sand-300 bg-white px-3 py-2 text-xs font-bold text-navy-800 hover:bg-sand-100"
          >
            <LogOut className="h-3.5 w-3.5" /> Switch Role
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold text-navy-700/70">Total Files</p>
          <p className="mt-1 font-display text-2xl font-bold text-navy-900">{kpis.total}</p>
        </div>
        <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold text-amber-700">Pending Review</p>
          <p className="mt-1 font-display text-2xl font-bold text-navy-900">{kpis.pending}</p>
        </div>
        <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold text-rose-700">Docs Needed</p>
          <p className="mt-1 font-display text-2xl font-bold text-navy-900">{kpis.needsDocs}</p>
        </div>
        <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold text-emerald-700">Approved</p>
          <p className="mt-1 font-display text-2xl font-bold text-navy-900">{kpis.approved}</p>
        </div>
        <div className="col-span-2 rounded-2xl border border-sand-200 bg-navy-900 p-4 text-white shadow-card lg:col-span-1">
          <p className="text-[11px] font-semibold text-gold-300">Flight Sales</p>
          <p className="mt-1 font-display text-xl font-bold">{formatMoney(kpis.flightRev, currency)}</p>
        </div>
      </div>

      {/* TAB 1: APPLICATIONS QUEUE */}
      {tab === 'queue' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className={`${selectedApp ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sand-200 bg-white p-3 shadow-card">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-700/50" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ref, traveler name, or nationality..."
                  className="w-full rounded-lg bg-sand-50 py-2 ps-9 pe-3 text-xs outline-none focus:ring-1 focus:ring-gold-400"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold"
              >
                <option value="all">All Statuses</option>
                <option value="received">Received</option>
                <option value="under_review">Under Review</option>
                <option value="documents_needed">Documents Needed</option>
                <option value="submitted">Submitted</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
              <button
                onClick={() =>
                  exportToCSV(
                    'safar-uae-applications.csv',
                    applications.map((a) => ({
                      Ref: a.id,
                      Applicant: a.travelers[0]?.fullName,
                      Nationality: a.travelers[0]?.nationality,
                      Category: a.applicantCategory,
                      Status: a.status,
                      TotalAED: a.payment.totalAED,
                      RiskFlags: a.riskFlags.length,
                    }))
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-sand-300 px-3 py-2 text-xs font-bold text-navy-800 hover:bg-sand-50"
              >
                <FileDown className="h-3.5 w-3.5" /> CSV
              </button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white shadow-card">
              <table className="w-full text-start text-xs">
                <thead className="border-b border-sand-200 bg-sand-50 text-[11px] uppercase text-navy-700/70">
                  <tr>
                    <th className="px-4 py-3 text-start">Ref / Applicant</th>
                    <th className="px-4 py-3 text-start">Visa &amp; Type</th>
                    <th className="px-4 py-3 text-start">Passport</th>
                    <th className="px-4 py-3 text-start">Status</th>
                    <th className="px-4 py-3 text-end">Flags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {filteredApps.map((app) => {
                    const visa = visaTypes.find((v) => v.id === app.visaTypeId);
                    const p = app.travelers[0];
                    return (
                      <tr
                        key={app.id}
                        onClick={() => {
                          setSelectedAppId(app.id);
                          setSubRefInput(app.submissionRef || '');
                          setRejectReasonInput(app.rejectionReason || '');
                          setDraftMsg('');
                          logAudit({
                            actorName: activeStaff.name,
                            actorRole: activeStaff.role,
                            action: 'DOC_VIEWED',
                            targetId: app.id,
                            details: 'Opened application record in Staff Queue.',
                            severity: 'info',
                          });
                        }}
                        className={`cursor-pointer transition hover:bg-gold-50/50 ${
                          selectedAppId === app.id ? 'bg-gold-50' : ''
                        }`}
                      >
                        <td className="px-4 py-3">
                          <p className="font-mono font-bold text-navy-900">{app.id}</p>
                          <p className="text-navy-700">{p?.fullName}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-navy-900">{visa?.name || app.visaTypeId}</p>
                          <p className="capitalize text-navy-700/70">
                            {app.applicantCategory} • {p?.nationality}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-navy-700">
                          {unmasked && selectedAppId === app.id
                            ? p?.passportNumber
                            : maskPassport(p?.passportNumber || '')}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-sand-100 px-2.5 py-1 text-[10px] font-bold uppercase text-navy-800">
                            {app.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-end">
                          {app.riskFlags.length > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                              <AlertTriangle className="h-3 w-3" /> {app.riskFlags.length}
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-bold">✓</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Inspector Drawer */}
          {selectedApp && (
            <div className="space-y-4 rounded-2xl border border-gold-300 bg-white p-5 shadow-elevated lg:col-span-5">
              <div className="flex items-start justify-between gap-2 border-b border-sand-100 pb-3">
                <div>
                  <p className="font-mono text-base font-bold text-navy-900">{selectedApp.id}</p>
                  <p className="text-xs text-navy-700">
                    {selectedApp.travelers.map((t) => t.fullName).join(', ')}
                  </p>
                </div>
                <button
                  onClick={toggleUnmask}
                  className="inline-flex items-center gap-1 rounded-lg border border-sand-200 bg-sand-50 px-2.5 py-1.5 text-[11px] font-bold text-navy-800 hover:border-gold-400"
                >
                  {unmasked ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {unmasked ? 'Mask' : 'Unmask'}
                </button>
              </div>

              {/* Sensitive Fields */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-sand-50 p-3 text-[11px]">
                <div>
                  <span className="text-navy-700/60">Passport</span>
                  <p className="font-mono font-bold text-navy-900">
                    {unmasked
                      ? selectedApp.travelers[0]?.passportNumber
                      : maskPassport(selectedApp.travelers[0]?.passportNumber || '')}
                  </p>
                </div>
                <div>
                  <span className="text-navy-700/60">Phone</span>
                  <p className="font-mono font-bold text-navy-900">
                    {unmasked ? selectedApp.contactPhone : maskPhone(selectedApp.contactPhone)}
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-navy-700/60">Email</span>
                  <p className="font-semibold text-navy-900">
                    {unmasked ? selectedApp.contactEmail : maskEmail(selectedApp.contactEmail)}
                  </p>
                </div>
              </div>

              {/* AI Staff Summary */}
              <div className="rounded-xl border border-gold-200 bg-gold-50/70 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-navy-900">
                  <Sparkles className="h-4 w-4 text-gold-600" /> AI Staff Review Summary
                </p>
                {selectedApp.riskFlags.length === 0 ? (
                  <p className="mt-1 text-emerald-800">
                    No issues flagged. All required documents and validity checks appear clean.
                  </p>
                ) : (
                  <ul className="mt-1.5 space-y-1 text-rose-900">
                    {selectedApp.riskFlags.map((f, i) => (
                      <li key={i}>
                        • <strong>[{f.severity.toUpperCase()}]</strong> {f.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Status Controls */}
              <div className="space-y-2.5 border-t border-sand-100 pt-3">
                <p className="text-xs font-bold text-navy-900">Update Status &amp; Record Outcome</p>
                <input
                  value={subRefInput}
                  onChange={(e) => setSubRefInput(e.target.value)}
                  placeholder="Official channel ref (e.g. GDRFA-2026-...)"
                  className="w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-1.5 font-mono text-xs"
                />
                <input
                  value={rejectReasonInput}
                  onChange={(e) => setRejectReasonInput(e.target.value)}
                  placeholder="Rejection reason (if rejecting)"
                  className="w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-1.5 text-xs"
                />
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Optional timeline note for customer"
                  className="w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-1.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['under_review', 'Under Review'],
                      ['documents_needed', 'Docs Needed'],
                      ['submitted', 'Submitted'],
                      ['approved', 'Approve Visa'],
                      ['rejected', 'Reject'],
                    ] as [ApplicationStatus, string][]
                  ).map(([st, label]) => (
                    <button
                      key={st}
                      onClick={() => handleStatusMove(st)}
                      className={`rounded-lg py-2 text-[11px] font-bold transition ${
                        st === 'approved'
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : st === 'rejected'
                          ? 'bg-rose-700 text-white hover:bg-rose-800'
                          : 'bg-navy-900 text-gold-300 hover:bg-navy-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Draft Customer Message */}
              <div className="space-y-2 border-t border-sand-100 pt-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-navy-900">Draft Customer Message (AI)</p>
                  <button
                    onClick={() => setDraftMsg(draftStaffMessage(selectedApp))}
                    className="rounded-md bg-gold-100 px-2 py-1 text-[10px] font-bold text-gold-800 hover:bg-gold-200"
                  >
                    Generate Draft
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={draftMsg}
                  onChange={(e) => setDraftMsg(e.target.value)}
                  placeholder="Click Generate Draft or type a message to send via Outbox..."
                  className="w-full rounded-lg border border-sand-200 bg-sand-50 p-2.5 text-xs outline-none focus:border-gold-500"
                />
                <button
                  onClick={handleSendDraft}
                  disabled={!draftMsg.trim()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gold-500 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" /> Approve &amp; Send to Customer Outbox
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WHATSAPP SHARED INBOX */}
      {tab === 'inbox' && selectedConv && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Conversation list */}
          <div className="space-y-2 lg:col-span-3">
            {conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setSelectedConvId(c.id);
                  updateConversation(c.id, { unreadCount: 0 });
                }}
                className={`w-full rounded-2xl border p-3.5 text-start transition ${
                  c.id === selectedConv.id
                    ? 'border-gold-500 bg-white shadow-card'
                    : 'border-sand-200 bg-sand-50/70 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-bold text-navy-900">{c.customerName}</p>
                  {c.unreadCount > 0 && (
                    <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {c.unreadCount}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold uppercase text-navy-700/60">
                  {c.channel} • {c.mode === 'ai' ? 'AI Active' : 'Human'}
                </p>
                <p className="mt-1 truncate text-[11px] text-navy-700">
                  {c.messages[c.messages.length - 1]?.text}
                </p>
              </button>
            ))}
          </div>

          {/* Chat Thread */}
          <div className="flex h-[580px] flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-card lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand-200 bg-navy-900 px-4 py-3 text-white">
              <div>
                <p className="text-sm font-bold">{selectedConv.customerName}</p>
                <p className="text-[11px] text-sand-200">
                  {selectedConv.customerPhone} • {selectedConv.channel.toUpperCase()}
                </p>
              </div>
              <button
                onClick={() =>
                  updateConversation(selectedConv.id, {
                    mode: selectedConv.mode === 'ai' ? 'human' : 'ai',
                    assignedAgentId: activeStaff.id,
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  selectedConv.mode === 'ai'
                    ? 'bg-gold-500 text-navy-950'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {selectedConv.mode === 'ai' ? (
                  <>
                    <UserCheck className="h-3.5 w-3.5" /> Take Over (Pause AI)
                  </>
                ) : (
                  <>
                    <Bot className="h-3.5 w-3.5" /> Hand Back to AI
                  </>
                )}
              </button>
            </div>

            {/* Meta 24-hour Policy Banner */}
            <div
              className={`flex items-center justify-between px-4 py-2 text-[11px] font-semibold ${
                outside24h ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-900'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {outside24h
                  ? 'Outside 24h Meta window — pre-approved WhatsApp template required.'
                  : `24h free reply window open (~${remaining24h.toFixed(1)}h remaining)`}
              </span>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-2.5 overflow-y-auto bg-sand-50/60 p-4">
              {selectedConv.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.sender === 'agent' || m.sender === 'ai'
                      ? 'items-end'
                      : m.sender === 'system' || m.sender === 'internal_note'
                      ? 'items-center'
                      : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs shadow-sm ${
                      m.sender === 'internal_note'
                        ? 'border border-amber-300 bg-amber-100/90 text-amber-950'
                        : m.sender === 'system'
                        ? 'bg-sand-200 text-navy-800 text-[11px]'
                        : m.sender === 'agent'
                        ? 'bg-navy-900 text-white'
                        : m.sender === 'ai'
                        ? 'border border-emerald-300 bg-emerald-50 text-emerald-950'
                        : 'border border-sand-200 bg-white text-navy-900'
                    }`}
                  >
                    <p className="mb-0.5 text-[10px] font-bold opacity-75">
                      {m.sender === 'internal_note' ? 'PRIVATE INTERNAL NOTE • ' : ''}
                      {m.authorName}
                      {m.isTemplate ? ` • Template: ${m.templateName}` : ''}
                    </p>
                    <p className="whitespace-pre-line">{m.text}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Composer / Template Picker */}
            <div className="space-y-2 border-t border-sand-200 bg-white p-3">
              {outside24h && !replyAsNote ? (
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className="flex-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs font-semibold"
                  >
                    {META_WHATSAPP_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} ({t.name})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleSendTemplate}
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    Send Template
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendInboxMessage()}
                    placeholder={
                      replyAsNote
                        ? 'Write private internal team note (hidden from customer)...'
                        : 'Type reply to customer...'
                    }
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs outline-none ${
                      replyAsNote
                        ? 'border-amber-400 bg-amber-50'
                        : 'border-sand-200 bg-sand-50 focus:border-gold-500'
                    }`}
                  />
                  <button
                    onClick={handleSendInboxMessage}
                    className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-gold-300 hover:bg-navy-800"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              )}
              <div className="flex items-center justify-between text-[11px]">
                <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-amber-800">
                  <input
                    type="checkbox"
                    checked={replyAsNote}
                    onChange={(e) => setReplyAsNote(e.target.checked)}
                    className="accent-amber-600"
                  />
                  <StickyNote className="h-3 w-3" /> Private internal note
                </label>
                <span className="text-navy-700/60">Assigned: {activeStaff.name}</span>
              </div>
            </div>
          </div>

          {/* Linked Application Card */}
          <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-card lg:col-span-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gold-600">
              Linked Application
            </p>
            {linkedApp ? (
              <div className="mt-2 space-y-3 text-xs">
                <div>
                  <p className="font-mono text-sm font-bold text-navy-900">{linkedApp.id}</p>
                  <p className="capitalize text-navy-700">
                    {linkedApp.status.replace('_', ' ')} • {linkedApp.applicantCategory}
                  </p>
                </div>
                <div className="rounded-xl bg-sand-50 p-3">
                  <p className="text-navy-700/70">Payment</p>
                  <p className="flex items-center gap-1 font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Paid {formatMoney(linkedApp.payment.totalAED, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-sand-50 p-3">
                  <p className="text-navy-700/70">Documents ({linkedApp.documents.length})</p>
                  <ul className="mt-1 space-y-1 text-[11px]">
                    {linkedApp.documents.map((d) => (
                      <li key={d.id} className="flex justify-between">
                        <span className="truncate">{d.docType}</span>
                        <span className="font-semibold capitalize">{d.status.replace('_', ' ')}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => {
                    setSelectedAppId(linkedApp.id);
                    setTab('queue');
                  }}
                  className="w-full rounded-xl bg-navy-900 py-2 text-xs font-bold text-gold-300 hover:bg-navy-800"
                >
                  Open Full File →
                </button>
              </div>
            ) : (
              <p className="mt-3 text-xs text-navy-700/60">
                No visa application linked yet to this chat thread.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: FLIGHT BOOKINGS */}
      {tab === 'flights' && (
        <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white shadow-card">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-sand-200 bg-sand-50 text-[11px] uppercase text-navy-700/70">
              <tr>
                <th className="px-4 py-3 text-start">PNR / Booking</th>
                <th className="px-4 py-3 text-start">Route &amp; Airline</th>
                <th className="px-4 py-3 text-start">Passenger</th>
                <th className="px-4 py-3 text-start">Total / Markup</th>
                <th className="px-4 py-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {flightBookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3">
                    <p className="font-mono font-bold text-navy-900">{b.pnr}</p>
                    <p className="text-[11px] text-navy-700/70">{b.id}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy-900">{b.route}</p>
                    <p className="text-navy-700/70">{b.airline} • {b.departureDate}</p>
                  </td>
                  <td className="px-4 py-3">{b.passengers[0]?.fullName}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-navy-900">{formatMoney(b.totalAED, currency)}</p>
                    <p className="text-[10px] text-emerald-700">Markup: {formatMoney(b.markupAED, currency)}</p>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <select
                      value={b.status}
                      onChange={(e) =>
                        updateFlightBookingStatus(b.id, e.target.value as any, activeStaff.name)
                      }
                      className="rounded-lg border border-sand-200 bg-sand-50 px-2 py-1 text-[11px] font-bold"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="change_requested">Change Req</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
