import React, { useState, useEffect } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Download,
  RefreshCw,
  Upload,
  ShieldCheck,
  Trash2,
  FileText,
  Sparkles,
  UserCheck,
  CalendarClock,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDate, formatDateTime, formatMoney, daysUntil } from '../utils/currency';
import { analyzeDocumentImage, validateFileSecurity } from '../utils/imageQuality';
import { ApplicationStatus } from '../types';
import { EVisaModal } from '../components/EVisaModal';

const STATUS_META: Record<
  ApplicationStatus,
  { label: string; color: string; bg: string; plain: string }
> = {
  received: {
    label: 'Received',
    color: 'text-navy-900',
    bg: 'bg-sand-200',
    plain: 'We received your application and payment. Our team will begin reviewing shortly.',
  },
  under_review: {
    label: 'Under Review',
    color: 'text-amber-900',
    bg: 'bg-amber-100',
    plain: 'A visa specialist is verifying your passport, photo, and travel dates before submission.',
  },
  documents_needed: {
    label: 'Documents Needed',
    color: 'text-rose-900',
    bg: 'bg-rose-100',
    plain: 'Action required: please upload a clearer replacement document below so we can proceed.',
  },
  submitted: {
    label: 'Submitted to Authority',
    color: 'text-blue-900',
    bg: 'bg-blue-100',
    plain: 'Verified and submitted through our licensed official channel. Awaiting UAE authority decision.',
  },
  approved: {
    label: 'Approved',
    color: 'text-emerald-900',
    bg: 'bg-emerald-100',
    plain: 'Congratulations! Your UAE visit visa has been approved. Use the short-lived link below.',
  },
  rejected: {
    label: 'Rejected',
    color: 'text-rose-900',
    bg: 'bg-rose-100',
    plain: 'The UAE authority did not approve this application. See our Rejection Helper options below.',
  },
};

export const TrackPage: React.FC = () => {
  const {
    applications,
    visaTypes,
    currency,
    trackRefPrefill,
    setTrackRefPrefill,
    addReplacementDocument,
    requestDocumentDeletion,
    refreshSecureLink,
    createConversationFromWeb,
    setPage,
    setApplyPrefill,
  } = useStore();

  const [query, setQuery] = useState(trackRefPrefill || 'SFR-2026-1042');
  const [selectedId, setSelectedId] = useState(trackRefPrefill || 'SFR-2026-1042');
  const [showEVisa, setShowEVisa] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [linkSeconds, setLinkSeconds] = useState(900);
  const [escalatedMsg, setEscalatedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (trackRefPrefill) {
      setQuery(trackRefPrefill);
      setSelectedId(trackRefPrefill);
      setTrackRefPrefill('');
    }
  }, [trackRefPrefill, setTrackRefPrefill]);

  const app = applications.find(
    (a) => a.id.toLowerCase() === selectedId.trim().toLowerCase()
  );
  const visa = app ? visaTypes.find((v) => v.id === app.visaTypeId) : undefined;

  // Short-lived download link countdown timer
  useEffect(() => {
    if (!app?.secureLinkExpiresAt) return;
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(app.secureLinkExpiresAt!).getTime() - Date.now()) / 1000)
      );
      setLinkSeconds(diff);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [app?.secureLinkExpiresAt]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedId(query.trim());
    setUploadMsg(null);
    setEscalatedMsg(null);
  };

  const handleReplaceDoc = async (file: File) => {
    if (!app) return;
    const sec = validateFileSecurity(file);
    if (!sec.valid) {
      setUploadMsg(sec.error || 'Invalid file.');
      return;
    }
    const { dataUrl, report } = await analyzeDocumentImage(file, 'passport');
    addReplacementDocument(app.id, {
      id: `doc-${Date.now()}`,
      docType: 'passport',
      label: 'Replacement Document',
      fileName: file.name,
      mimeType: file.type,
      sizeKB: report.fileSizeKB,
      dataUrl,
      status: report.overall === 'fail' ? 'flagged' : 'verified',
      quality: report,
      uploadedAt: new Date().toISOString(),
    });
    setUploadMsg(
      `Uploaded "${file.name}" (Quality score: ${report.score}/100). Application moved back to Under Review!`
    );
  };

  const stepOrder: ApplicationStatus[] = [
    'received',
    'under_review',
    'submitted',
    app?.status === 'rejected' ? 'rejected' : 'approved',
  ];

  const currentIdx = app
    ? app.status === 'documents_needed'
      ? 1
      : Math.max(0, stepOrder.indexOf(app.status))
    : 0;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-gold-700">
          <ShieldCheck className="h-3.5 w-3.5" /> Encrypted Tracking Portal
        </span>
        <h1 className="mt-2 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
          Track Your UAE Visa Application
        </h1>
        <p className="mt-1.5 text-sm text-navy-700/80">
          Enter your reference ID to check plain-language progress, fix flagged documents, or download your approved e-Visa.
        </p>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="mx-auto mt-6 flex max-w-xl gap-2">
        <div className="relative flex-1">
          <Search className="absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-700/50" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. SFR-2026-1042"
            className="w-full rounded-xl border border-sand-300 bg-white py-3 ps-10 pe-4 font-mono text-sm font-semibold text-navy-900 shadow-sm outline-none focus:border-gold-500"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-navy-900 px-6 py-3 text-sm font-bold text-gold-300 hover:bg-navy-800"
        >
          Track
        </button>
      </form>

      {/* Quick sample pills */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
        <span className="text-navy-700/60">Try sample refs:</span>
        {['SFR-2026-1042', 'SFR-2026-1041', 'SFR-2026-1039', 'SFR-2026-1034'].map((ref) => (
          <button
            key={ref}
            onClick={() => {
              setQuery(ref);
              setSelectedId(ref);
              setUploadMsg(null);
            }}
            className={`rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              selectedId === ref
                ? 'border-gold-500 bg-gold-100 text-navy-950'
                : 'border-sand-200 bg-white text-navy-700 hover:border-gold-400'
            }`}
          >
            {ref}
          </button>
        ))}
      </div>

      {!app ? (
        <div className="mt-10 rounded-2xl border border-sand-200 bg-white p-10 text-center shadow-card">
          <FileText className="mx-auto h-10 w-10 text-sand-300" />
          <p className="mt-3 font-bold text-navy-900">No application found for "{selectedId}"</p>
          <p className="mt-1 text-xs text-navy-700/70">Check your confirmation email/WhatsApp or pick one of the sample references above.</p>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {/* Status Summary Card */}
          <div className="rounded-2xl border border-sand-200 bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand-100 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-lg font-bold text-navy-900">{app.id}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_META[app.status].bg} ${STATUS_META[app.status].color}`}
                  >
                    {STATUS_META[app.status].label}
                  </span>
                  {app.expressProcessing && (
                    <span className="rounded-full bg-gold-100 px-2.5 py-1 text-[11px] font-bold text-gold-700">
                      Express
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold text-navy-800">
                  {visa?.name || app.visaTypeId} • {app.travelers.length} traveler(s) • Arrival{' '}
                  {formatDate(app.travelStartDate)}
                </p>
                <p className="mt-1 text-xs text-navy-700/80">
                  {app.travelers.map((t) => t.fullName).join(', ')}
                </p>
              </div>
              <div className="text-end text-xs">
                <p className="text-navy-700/60">Total Paid</p>
                <p className="font-display text-xl font-bold text-navy-900">
                  {formatMoney(app.payment.totalAED, currency)}
                </p>
                {app.submissionRef && (
                  <p className="font-mono text-[11px] text-emerald-700">Ref: {app.submissionRef}</p>
                )}
              </div>
            </div>

            {/* Plain-language status banner */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-sand-50 p-4 text-xs text-navy-800">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
              <div>
                <p className="font-bold text-navy-900">Plain-Language Update</p>
                <p className="mt-0.5 leading-relaxed">{STATUS_META[app.status].plain}</p>
              </div>
            </div>

            {/* Step progress bar */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stepOrder.map((st, idx) => {
                const reached = idx <= currentIdx;
                const isReject = st === 'rejected' && app.status === 'rejected';
                return (
                  <div
                    key={st}
                    className={`rounded-xl border p-3 text-xs ${
                      isReject
                        ? 'border-rose-300 bg-rose-50 text-rose-900'
                        : reached
                        ? 'border-emerald-300 bg-emerald-50/60 text-emerald-950'
                        : 'border-sand-200 bg-white text-navy-700/50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      {isReject ? (
                        <XCircle className="h-4 w-4" />
                      ) : reached ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                      ) : (
                        <Clock className="h-4 w-4" />
                      )}
                      <span>{STATUS_META[st].label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* APPROVED: Short-lived Secure Download Link + Expiry Reminder */}
          {app.status === 'approved' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border-2 border-emerald-500/40 bg-emerald-50/60 p-6">
                <div className="flex items-center gap-2 text-emerald-900">
                  <Download className="h-5 w-5" />
                  <h3 className="font-display text-lg font-bold">Secure e-Visa Download</h3>
                </div>
                <p className="mt-1.5 text-xs text-emerald-900/80">
                  For your security, your visa document is protected with a short-lived signed URL that expires automatically.
                </p>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-white px-4 py-3 shadow-sm">
                  <span className="text-xs font-semibold text-navy-700">Link expires in:</span>
                  <span className="font-mono text-sm font-bold text-emerald-700">
                    {formatTimer(linkSeconds)}
                  </span>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => setShowEVisa(true)}
                    disabled={linkSeconds === 0}
                    className="flex-1 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    Open &amp; Print e-Visa Preview
                  </button>
                  <button
                    onClick={() => refreshSecureLink(app.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-700/30 bg-white px-3 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
                    title="Refresh short-lived link"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-gold-300 bg-gold-50/60 p-6">
                <div className="flex items-center gap-2 text-navy-900">
                  <CalendarClock className="h-5 w-5 text-gold-600" />
                  <h3 className="font-display text-lg font-bold">Expiry Reminder &amp; Extension</h3>
                </div>
                <p className="mt-1.5 text-xs text-navy-700">
                  Your estimated stay expiry window is{' '}
                  <strong>{formatDate(app.visaExpiresAt || app.travelEndDate)}</strong> (
                  {Math.max(0, daysUntil(app.visaExpiresAt || app.travelEndDate))} days away).
                </p>
                <p className="mt-2 text-xs text-navy-700/80">
                  We send automated WhatsApp/Email reminders 7 days before expiry so you can extend
                  or exit on time without overstay penalties.
                </p>
                <button
                  onClick={() => {
                    createConversationFromWeb(
                      app.travelers[0]?.fullName || 'Customer',
                      `I would like to check extension options for approved visa ${app.id}.`,
                      app.id
                    );
                    setEscalatedMsg('Extension request opened in Staff Portal → Shared Inbox!');
                  }}
                  className="mt-4 w-full rounded-xl bg-navy-900 py-2.5 text-xs font-bold text-gold-300 hover:bg-navy-800"
                >
                  Request Visa Extension Quote
                </button>
              </div>
            </div>
          )}

          {/* DOCUMENTS NEEDED: Secure Re-upload */}
          {app.status === 'documents_needed' && (
            <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/70 p-6">
              <div className="flex items-center gap-2 text-rose-900">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="font-display text-lg font-bold">Replacement Document Needed</h3>
              </div>
              <ul className="mt-2 space-y-1 text-xs text-rose-900">
                {app.riskFlags.map((f, i) => (
                  <li key={i}>• {f.message}</li>
                ))}
              </ul>
              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-gold-300 hover:bg-navy-800">
                <Upload className="h-4 w-4" />
                <span>Upload Clear Replacement File (Instant Check)</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleReplaceDoc(e.target.files[0])}
                />
              </label>
              {uploadMsg && (
                <p className="mt-3 rounded-lg bg-white p-3 text-xs font-semibold text-emerald-800">
                  {uploadMsg}
                </p>
              )}
            </div>
          )}

          {/* REJECTED: Rejection Helper */}
          {app.status === 'rejected' && (
            <div className="rounded-2xl border-2 border-rose-300 bg-white p-6 shadow-card">
              <div className="flex items-center gap-2 text-rose-800">
                <XCircle className="h-5 w-5" />
                <h3 className="font-display text-lg font-bold">Plain-Language Rejection Helper</h3>
              </div>
              <p className="mt-2 rounded-xl bg-rose-50 p-3.5 text-xs text-rose-950">
                <strong>Authority Note:</strong>{' '}
                {app.rejectionReason || 'The authority did not provide a detailed text reason.'}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  onClick={() => {
                    setApplyPrefill({
                      visaTypeId: app.visaTypeId,
                      category: app.applicantCategory,
                      nationality: app.travelers[0]?.nationality,
                    });
                    setPage('apply');
                  }}
                  className="rounded-xl bg-gold-500 py-3 text-xs font-bold text-navy-950 hover:bg-gold-400"
                >
                  Correct Documents &amp; Reapply
                </button>
                <button
                  onClick={() => {
                    createConversationFromWeb(
                      app.travelers[0]?.fullName || 'Customer',
                      `Need specialist help regarding rejected visa ${app.id}: ${app.rejectionReason || ''}`,
                      app.id
                    );
                    setEscalatedMsg('Escalated to a senior human specialist in Staff Portal → Shared Inbox!');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 py-3 text-xs font-bold text-white hover:bg-navy-800"
                >
                  <UserCheck className="h-4 w-4" /> Speak to Human Specialist
                </button>
              </div>
            </div>
          )}

          {escalatedMsg && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-900">
              {escalatedMsg}
            </div>
          )}

          {/* Timeline & Documents */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-sand-200 bg-white p-6 shadow-card">
              <h3 className="font-display text-lg font-bold text-navy-900">Activity Timeline</h3>
              <div className="mt-4 space-y-4 border-s-2 border-sand-200 ps-4">
                {[...app.timeline].reverse().map((ev, i) => (
                  <div key={i} className="relative">
                    <span className="absolute -start-[23px] top-1 h-3 w-3 rounded-full border-2 border-white bg-gold-500" />
                    <p className="text-xs font-bold text-navy-900">
                      {STATUS_META[ev.status].label}
                    </p>
                    <p className="text-xs text-navy-700">{ev.note}</p>
                    <p className="mt-0.5 text-[10px] text-navy-700/60">
                      {formatDateTime(ev.timestamp)} • {ev.actor}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-sand-200 bg-white p-6 shadow-card">
              <div>
                <h3 className="font-display text-lg font-bold text-navy-900">
                  Uploaded Vault Documents ({app.documents.length})
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {app.documents.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-sand-100 bg-sand-50 p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy-900">{d.label}</p>
                        <p className="truncate text-[11px] text-navy-700/70">
                          {d.fileName} • {d.sizeKB} KB
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          d.status === 'verified'
                            ? 'bg-emerald-100 text-emerald-800'
                            : d.status === 'needs_replacement'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {d.status.replace('_', ' ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* PDPL Self-Service Deletion Request */}
              <div className="mt-5 border-t border-sand-100 pt-4">
                <p className="text-[11px] text-navy-700/70">
                  Auto-retention policy: documents scheduled for archival/deletion after{' '}
                  <strong>{app.retentionDeleteAfterDays} days</strong>.
                </p>
                {app.deletionRequested ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> PDPL erasure request logged &amp; local previews cleared.
                  </p>
                ) : (
                  <button
                    onClick={() => requestDocumentDeletion(app.id)}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Request PDPL Document Deletion
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showEVisa && app && <EVisaModal app={app} visa={visa} onClose={() => setShowEVisa(false)} />}
    </div>
  );
};
