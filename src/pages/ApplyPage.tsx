import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Upload,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Lock,
  ShieldCheck,
  Camera,
  Plane,
  Users,
  FileCheck2,
  CreditCard,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatMoney, daysUntil } from '../utils/currency';
import {
  analyzeDocumentImage,
  validateFileSecurity,
  SAMPLE_PASSPORT_SCANS,
} from '../utils/imageQuality';
import { NATIONALITIES } from '../data/seed';
import {
  ApplicantCategory,
  Traveler,
  UploadedDoc,
  RiskFlag,
  DocumentRequirement,
} from '../types';

const STEPS = [
  'Visa Type',
  'Travellers',
  'Details & OCR',
  'Documents',
  'Flights & Extras',
  'AI Review',
  'Payment',
];

function makeTraveler(isPrimary: boolean, role: Traveler['role'], nationality = 'India'): Traveler {
  return {
    id: `trv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    isPrimary,
    role,
    fullName: '',
    passportNumber: '',
    nationality,
    dateOfBirth: '',
    passportExpiry: '',
    gender: 'M',
    aiExtracted: false,
    confirmedByCustomer: false,
  };
}

export const ApplyPage: React.FC = () => {
  const {
    visaTypes,
    applicantRules,
    extras,
    flightBookings,
    settings,
    currency,
    language,
    applyPrefill,
    createApplication,
    setTrackRefPrefill,
    setPage,
    setPhotoGuideOpen,
    setSecurityModalOpen,
  } = useStore();

  const activeVisas = useMemo(() => visaTypes.filter((v) => v.active), [visaTypes]);

  const [step, setStep] = useState(0);
  const [visaTypeId, setVisaTypeId] = useState(
    applyPrefill.visaTypeId || activeVisas[0]?.id || 'visa-30-single'
  );
  const [expressProcessing, setExpressProcessing] = useState(false);
  const [category, setCategory] = useState<ApplicantCategory>(applyPrefill.category || 'adult');

  const [travelers, setTravelers] = useState<Traveler[]>([
    makeTraveler(true, 'adult', applyPrefill.nationality || 'India'),
  ]);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [travelStartDate, setTravelStartDate] = useState(
    new Date(Date.now() + 18 * 86400 * 1000).toISOString().slice(0, 10)
  );
  const [travelEndDate, setTravelEndDate] = useState(
    new Date(Date.now() + 28 * 86400 * 1000).toISOString().slice(0, 10)
  );
  const [arrivalAirport, setArrivalAirport] = useState('DXB');
  const [accommodation, setAccommodation] = useState('');
  const [sponsorDetails, setSponsorDetails] = useState('');
  const [documents, setDocuments] = useState<UploadedDoc[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [analyzingDoc, setAnalyzingDoc] = useState<string | null>(null);

  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [linkedFlightId, setLinkedFlightId] = useState('');

  const [consentPDPL, setConsentPDPL] = useState(false);
  const [consentRefundPolicy, setConsentRefundPolicy] = useState(false);
  const [optInWhatsApp, setOptInWhatsApp] = useState(true);
  const [optInSMS, setOptInSMS] = useState(false);
  const [optInEmail, setOptInEmail] = useState(true);

  const [cardHolder, setCardHolder] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedVisa = activeVisas.find((v) => v.id === visaTypeId) || activeVisas[0];
  const rule = applicantRules.find((r) => r.category === category) || applicantRules[0];

  const handleCategoryChange = (cat: ApplicantCategory) => {
    setCategory(cat);
    const nat = travelers[0]?.nationality || 'India';
    if (cat === 'couple') {
      setTravelers([makeTraveler(true, 'adult', nat), makeTraveler(false, 'spouse', nat)]);
    } else if (cat === 'family') {
      setTravelers([
        makeTraveler(true, 'adult', nat),
        makeTraveler(false, 'spouse', nat),
        makeTraveler(false, 'child', nat),
      ]);
    } else if (cat === 'child') {
      setTravelers([makeTraveler(true, 'child', nat)]);
    } else if (cat === 'group') {
      setTravelers([
        makeTraveler(true, 'adult', nat),
        makeTraveler(false, 'member', nat),
        makeTraveler(false, 'member', nat),
      ]);
    } else {
      setTravelers([makeTraveler(true, 'adult', nat)]);
    }
  };

  const updateTraveler = (id: string, patch: Partial<Traveler>) => {
    setTravelers((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const applySamplePassport = (travelerId: string, sampleIdx: number) => {
    const s = SAMPLE_PASSPORT_SCANS[sampleIdx];
    updateTraveler(travelerId, {
      fullName: s.fullName,
      passportNumber: s.passportNumber,
      nationality: s.nationality,
      dateOfBirth: s.dateOfBirth,
      passportExpiry: s.passportExpiry,
      gender: s.gender,
      aiExtracted: true,
      confirmedByCustomer: false,
    });
  };

  const handleFileUpload = async (
    files: FileList | null,
    docReq: DocumentRequirement
  ) => {
    if (!files || !files.length) return;
    setUploadError(null);
    setAnalyzingDoc(docReq.id);

    try {
      for (const file of Array.from(files)) {
        const sec = validateFileSecurity(file);
        if (!sec.valid) {
          setUploadError(sec.error || 'File blocked by security scanner.');
          continue;
        }
        const { dataUrl, report } = await analyzeDocumentImage(file, docReq.type);
        const newDoc: UploadedDoc = {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          docType: docReq.type,
          label: docReq.label,
          fileName: file.name,
          mimeType: file.type,
          sizeKB: report.fileSizeKB,
          dataUrl,
          status:
            report.overall === 'fail'
              ? 'flagged'
              : report.overall === 'warning'
              ? 'pending'
              : 'verified',
          quality: report,
          uploadedAt: new Date().toISOString(),
        };
        setDocuments((prev) => [newDoc, ...prev]);
      }
    } finally {
      setAnalyzingDoc(null);
    }
  };

  // Real-time AI Pre-Submit Consistency & Completeness Checks
  const riskFlags = useMemo<RiskFlag[]>(() => {
    const flags: RiskFlag[] = [];
    const tripDays = Math.max(
      1,
      Math.round(
        (new Date(travelEndDate).getTime() - new Date(travelStartDate).getTime()) / 86400000
      )
    );

    if (selectedVisa && tripDays > selectedVisa.durationDays) {
      flags.push({
        severity: 'high',
        code: 'DURATION_MISMATCH',
        message: `Trip length (${tripDays} days) exceeds ${selectedVisa.name} stay limit (${selectedVisa.durationDays} days).`,
      });
    }

    for (const trv of travelers) {
      if (!trv.fullName.trim() || !trv.passportNumber.trim()) {
        flags.push({
          severity: 'high',
          code: 'MISSING_DETAILS',
          message: `Incomplete name or passport number for a ${trv.role}.`,
        });
      }
      if (trv.passportExpiry) {
        const expDays = daysUntil(trv.passportExpiry);
        if (expDays < 180) {
          flags.push({
            severity: 'high',
            code: 'PASSPORT_EXPIRY',
            message: `${trv.fullName || 'Traveler'} passport expires in ${expDays} days (< 6 months recommended by UAE authorities).`,
          });
        }
      }
      if (trv.aiExtracted && !trv.confirmedByCustomer) {
        flags.push({
          severity: 'medium',
          code: 'UNCONFIRMED_OCR',
          message: `Please confirm the AI-extracted details for ${trv.fullName || 'traveler'}.`,
        });
      }
    }

    // Check required docs
    const uploadedTypes = new Set(documents.map((d) => d.docType));
    for (const req of rule.documents) {
      if (req.required && !uploadedTypes.has(req.type)) {
        flags.push({
          severity: 'medium',
          code: `MISSING_${req.type.toUpperCase()}`,
          message: `Required document not yet uploaded: ${req.label}.`,
        });
      }
    }

    // Check poor quality uploads
    for (const d of documents) {
      if (d.quality?.overall === 'fail') {
        flags.push({
          severity: 'medium',
          code: 'DOC_QUALITY',
          message: `"${d.fileName}" scored ${d.quality.score}/100 — consider retaking before submitting.`,
        });
      }
    }

    return flags;
  }, [travelers, travelStartDate, travelEndDate, selectedVisa, documents, rule]);

  // Pricing totals
  const count = travelers.length;
  const govtFeeAED = (selectedVisa?.govtFeeAED || 0) * count;
  const serviceFeeAED = (selectedVisa?.serviceFeeAED || 0) * count;
  const expressFeeAED = expressProcessing ? (selectedVisa?.expressFeeAED || 0) * count : 0;
  const extrasFeeAED = selectedExtras.reduce((sum, id) => {
    const ex = extras.find((e) => e.id === id);
    if (!ex) return sum;
    return sum + (ex.unit === 'per traveler' ? ex.priceAED * count : ex.priceAED);
  }, 0);
  const linkedFlight = flightBookings.find((b) => b.id === linkedFlightId);
  const flightFeeAED = linkedFlight ? 0 : 0; // Already booked separately if linked
  const vatAED =
    Math.round(((serviceFeeAED + expressFeeAED + extrasFeeAED) * settings.vatPercent) / 100 * 100) /
    100;
  const totalAED = govtFeeAED + serviceFeeAED + expressFeeAED + extrasFeeAED + flightFeeAED + vatAED;

  const handleCompletePayment = () => {
    const created = createApplication({
      visaTypeId: selectedVisa.id,
      applicantCategory: category,
      expressProcessing,
      travelers: travelers.map((t) => ({
        ...t,
        fullName: t.fullName.trim() || 'Demo Traveler',
        passportNumber: t.passportNumber.trim() || `D${Math.floor(100000 + Math.random() * 899999)}`,
      })),
      contactEmail: contactEmail.trim() || 'customer@example.com',
      contactPhone: contactPhone.trim() || '+971 50 000 0000',
      preferredLanguage: language,
      travelStartDate,
      travelEndDate,
      arrivalAirport,
      accommodation: accommodation || 'Pending confirmation',
      sponsorDetails: sponsorDetails || undefined,
      linkedFlightBookingId: linkedFlightId || undefined,
      selectedExtras,
      documents,
      status: 'received',
      payment: {
        govtFeeAED,
        serviceFeeAED,
        expressFeeAED,
        extrasFeeAED,
        flightFeeAED,
        vatAED,
        totalAED,
        currency,
        paid: true,
        transactionRef: `PAY-UAE-${Math.floor(100000 + Math.random() * 899999)}`,
        paidAt: new Date().toISOString(),
        method: 'Card (Simulated Licensed Gateway)',
      },
      consentPDPL,
      consentRefundPolicy,
      optInWhatsApp,
      optInSMS,
      optInEmail,
      riskFlags,
      retentionDeleteAfterDays: settings.dataRetentionDays,
    });
    setSubmittedRef(created.id);
  };

  if (submittedRef) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-emerald-300 bg-white p-10 shadow-elevated">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold text-navy-900">
            Application Submitted!
          </h1>
          <p className="mt-2 text-sm text-navy-700">
            Your application is now live inside the <strong>Track Status Portal</strong>,{' '}
            <strong>Staff Dashboard</strong>, and <strong>Notifications Outbox</strong>.
          </p>
          <div className="mx-auto mt-6 max-w-xs rounded-2xl border border-gold-300 bg-gold-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gold-700">
              Reference ID
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-navy-900">{submittedRef}</p>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => {
                setTrackRefPrefill(submittedRef);
                setPage('track');
              }}
              className="rounded-xl bg-navy-900 px-6 py-3 text-sm font-bold text-gold-300 hover:bg-navy-800"
            >
              Track This Application
            </button>
            <button
              onClick={() => setPage('staff')}
              className="rounded-xl border border-sand-300 bg-sand-50 px-6 py-3 text-sm font-bold text-navy-900 hover:bg-sand-100"
            >
              Review in Staff Dashboard →
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-600">
            Smart Encrypted Application
          </p>
          <h1 className="font-display text-3xl font-bold text-navy-900">
            Apply for Your UAE Visit Visa
          </h1>
        </div>
        <button
          onClick={() => setPhotoGuideOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sand-300 bg-white px-3.5 py-2 text-xs font-bold text-navy-900 shadow-sm hover:border-gold-400"
        >
          <Camera className="h-4 w-4 text-gold-600" /> Photo &amp; Passport Guide
        </button>
      </div>

      {/* Stepper */}
      <div className="mb-8 flex gap-1.5 overflow-x-auto pb-2">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            onClick={() => idx <= step && setStep(idx)}
            className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              idx === step
                ? 'border-navy-900 bg-navy-900 text-gold-300 shadow-sm'
                : idx < step
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-sand-200 bg-white text-navy-700/50'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold">
              {idx < step ? '✓' : idx + 1}
            </span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Step Area */}
        <div className="rounded-2xl border border-sand-200 bg-white p-6 shadow-card lg:col-span-8">
          {/* STEP 0: VISA TYPE */}
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">1. Choose Your Visa Type</h2>
                <p className="text-xs text-navy-700/75">
                  All fees are live from the Admin Panel and shown upfront before you upload anything.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {activeVisas.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setVisaTypeId(v.id)}
                    className={`rounded-xl border p-4 text-start transition ${
                      visaTypeId === v.id
                        ? 'border-gold-500 bg-gold-50/70 ring-2 ring-gold-300/60'
                        : 'border-sand-200 bg-sand-50/40 hover:border-gold-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-navy-900/10 px-2 py-0.5 text-[10px] font-bold uppercase text-navy-800">
                        {v.entryType}
                      </span>
                      <span className="text-xs font-bold text-gold-700">{v.processingHours}</span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-navy-900">{v.name}</p>
                    <p className="mt-1 font-display text-xl font-bold text-navy-900">
                      {formatMoney(v.govtFeeAED + v.serviceFeeAED, currency)}
                    </p>
                    <p className="text-[11px] text-navy-700/70">Stay {v.durationDays} days • Valid {v.validityDays} days</p>
                  </button>
                ))}
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-gold-300 bg-gold-50/50 p-4">
                <div>
                  <p className="text-sm font-bold text-navy-900">Add Express Priority Queue</p>
                  <p className="text-xs text-navy-700/80">
                    Our reviewers prioritize verification and submit ahead of standard queue.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gold-700">
                    +{formatMoney(selectedVisa?.expressFeeAED || 0, currency)}/person
                  </span>
                  <input
                    type="checkbox"
                    checked={expressProcessing}
                    onChange={(e) => setExpressProcessing(e.target.checked)}
                    className="h-5 w-5 accent-gold-500"
                  />
                </div>
              </label>
            </div>
          )}

          {/* STEP 1: WHO IS TRAVELLING */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">2. Tell Us Who Is Travelling</h2>
                <p className="text-xs text-navy-700/75">
                  The form and document checklist adapt automatically — shared hotel &amp; flight details are entered only once.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {applicantRules.map((r) => (
                  <button
                    key={r.category}
                    onClick={() => handleCategoryChange(r.category)}
                    className={`rounded-xl border p-4 text-start transition ${
                      category === r.category
                        ? 'border-gold-500 bg-gold-50/70 ring-2 ring-gold-300/60'
                        : 'border-sand-200 bg-sand-50/40 hover:border-gold-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-navy-900">{r.title}</span>
                      <Users className="h-4 w-4 text-gold-600" />
                    </div>
                    <p className="mt-1 text-xs text-navy-700/80">{r.description}</p>
                    <p className="mt-2 text-[11px] font-semibold text-emerald-700">
                      {r.documents.filter((d) => d.required).length} required documents
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: ENTER DETAILS + AI PASSPORT SCAN */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-navy-900">
                    3. Traveler Details &amp; AI Passport Reader
                  </h2>
                  <p className="text-xs text-navy-700/75">
                    Try a sample passport scan to preview instant AI auto-fill, then confirm every field.
                  </p>
                </div>
                {(category === 'family' || category === 'group' || category === 'special') && (
                  <button
                    onClick={() =>
                      setTravelers((prev) => [
                        ...prev,
                        makeTraveler(
                          false,
                          category === 'family' ? 'child' : 'member',
                          travelers[0]?.nationality || 'India'
                        ),
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-gold-300 hover:bg-navy-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Traveler
                  </button>
                )}
              </div>

              {travelers.map((trv, idx) => (
                <div key={trv.id} className="rounded-2xl border border-sand-200 bg-sand-50/50 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy-900">
                      Traveler {idx + 1} ({trv.role})
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gold-700">
                        <Sparkles className="h-3 w-3" /> Demo OCR Scan:
                      </span>
                      {SAMPLE_PASSPORT_SCANS.slice(0, 3).map((s, sIdx) => (
                        <button
                          key={s.label}
                          onClick={() => applySamplePassport(trv.id, sIdx)}
                          className="rounded-md border border-gold-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-navy-900 hover:bg-gold-50"
                        >
                          {s.nationality}
                        </button>
                      ))}
                      {!trv.isPrimary && travelers.length > 1 && (
                        <button
                          onClick={() =>
                            setTravelers((prev) => prev.filter((x) => x.id !== trv.id))
                          }
                          className="rounded p-1 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-semibold text-navy-800">Full Name (as on passport)</label>
                      <input
                        value={trv.fullName}
                        onChange={(e) => updateTraveler(trv.id, { fullName: e.target.value })}
                        placeholder="e.g. Aarav Rajesh Sharma"
                        className="mt-1 w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-xs outline-none focus:border-gold-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-navy-800">Passport Number</label>
                      <input
                        value={trv.passportNumber}
                        onChange={(e) => updateTraveler(trv.id, { passportNumber: e.target.value.toUpperCase() })}
                        placeholder="e.g. M8492014"
                        className="mt-1 w-full rounded-lg border border-sand-200 bg-white px-3 py-2 font-mono text-xs uppercase outline-none focus:border-gold-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-navy-800">Nationality</label>
                      <select
                        value={trv.nationality}
                        onChange={(e) => updateTraveler(trv.id, { nationality: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-xs outline-none focus:border-gold-500"
                      >
                        {NATIONALITIES.map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-navy-800">Date of Birth</label>
                      <input
                        type="date"
                        value={trv.dateOfBirth}
                        onChange={(e) => updateTraveler(trv.id, { dateOfBirth: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-xs outline-none focus:border-gold-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-navy-800">Passport Expiry Date</label>
                      <input
                        type="date"
                        value={trv.passportExpiry}
                        onChange={(e) => updateTraveler(trv.id, { passportExpiry: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-xs outline-none focus:border-gold-500"
                      />
                      {trv.passportExpiry && daysUntil(trv.passportExpiry) < 180 && (
                        <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-700">
                          <AlertTriangle className="h-3 w-3" /> Expires in {daysUntil(trv.passportExpiry)} days (&lt; 6 months!)
                        </p>
                      )}
                    </div>
                    {(trv.role === 'child' || rule.requiresGuardian) && (
                      <div>
                        <label className="text-[11px] font-semibold text-navy-800">Parent / Guardian Name</label>
                        <input
                          value={trv.guardianName || ''}
                          onChange={(e) => updateTraveler(trv.id, { guardianName: e.target.value })}
                          placeholder="Accompanying adult"
                          className="mt-1 w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-xs outline-none focus:border-gold-500"
                        />
                      </div>
                    )}
                  </div>

                  {trv.aiExtracted && (
                    <label className="mt-3 flex cursor-pointer items-center gap-2 rounded-lg border border-gold-300 bg-gold-50 px-3 py-2 text-[11px] font-semibold text-navy-900">
                      <input
                        type="checkbox"
                        checked={!!trv.confirmedByCustomer}
                        onChange={(e) =>
                          updateTraveler(trv.id, { confirmedByCustomer: e.target.checked })
                        }
                        className="accent-emerald-700"
                      />
                      <span>
                        AI pre-filled these passport details (demo OCR). I confirm every field matches my passport.
                      </span>
                    </label>
                  )}
                </div>
              ))}

              {/* Shared Trip & Contact Details (reused for entire family/group!) */}
              <div className="rounded-2xl border border-sand-200 bg-white p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gold-700">
                  Shared Trip &amp; Contact Info (Applied to all {travelers.length} traveler(s))
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold text-navy-800">Contact Email</label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-navy-800">WhatsApp / Mobile Number</label>
                    <input
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+971 50 123 4567"
                      className="mt-1 w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-navy-800">Planned Arrival Date</label>
                    <input
                      type="date"
                      value={travelStartDate}
                      onChange={(e) => setTravelStartDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-navy-800">Planned Return / Exit Date</label>
                    <input
                      type="date"
                      value={travelEndDate}
                      onChange={(e) => setTravelEndDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-navy-800">Arrival Airport</label>
                    <select
                      value={arrivalAirport}
                      onChange={(e) => setArrivalAirport(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
                    >
                      <option value="DXB">Dubai International (DXB)</option>
                      <option value="AUH">Abu Dhabi Zayed Intl (AUH)</option>
                      <option value="SHJ">Sharjah International (SHJ)</option>
                      <option value="DWC">Al Maktoum Intl (DWC)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-navy-800">Hotel / Host Address in UAE</label>
                    <input
                      value={accommodation}
                      onChange={(e) => setAccommodation(e.target.value)}
                      placeholder="Hotel name or host Emirates ID ref"
                      className="mt-1 w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
                    />
                  </div>
                  {category === 'special' && (
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-navy-800">Sponsor Details / Prior UAE History</label>
                      <input
                        value={sponsorDetails}
                        onChange={(e) => setSponsorDetails(e.target.value)}
                        placeholder="Host company, Emirates ID, or previous visa details"
                        className="mt-1 w-full rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs outline-none focus:border-gold-500"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: UPLOAD DOCUMENTS + REAL CANVAS QUALITY CHECK */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  4. Upload Documents (Live Quality Check)
                </h2>
                <p className="text-xs text-navy-700/75">
                  Upload any JPG, PNG, WEBP, or PDF (max 8 MB). Our browser-side analyzer checks
                  sharpness/blur, brightness, resolution, and plain white photo backgrounds instantaneously!
                </p>
              </div>

              {uploadError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="space-y-3">
                {rule.documents.map((req) => {
                  const uploadedForType = documents.filter((d) => d.docType === req.type);
                  return (
                    <div
                      key={req.id}
                      className="rounded-2xl border border-sand-200 bg-sand-50/40 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-navy-900">{req.label}</p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                req.required
                                  ? 'bg-navy-900 text-gold-300'
                                  : 'bg-sand-200 text-navy-700'
                              }`}
                            >
                              {req.required ? 'Required' : 'Optional'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-navy-700/75">{req.hint}</p>
                        </div>

                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-bold text-gold-300 transition hover:bg-navy-800">
                          <Upload className="h-3.5 w-3.5" />
                          <span>
                            {analyzingDoc === req.id
                              ? 'Analyzing...'
                              : category === 'group'
                              ? 'Bulk Upload'
                              : 'Upload File'}
                          </span>
                          <input
                            type="file"
                            multiple={category === 'group' || travelers.length > 1}
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            className="hidden"
                            onChange={(e) => handleFileUpload(e.target.files, req)}
                          />
                        </label>
                      </div>

                      {uploadedForType.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {uploadedForType.map((doc) => (
                            <div
                              key={doc.id}
                              className="flex flex-col gap-2 rounded-xl border border-sand-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex items-center gap-3">
                                {doc.dataUrl && doc.mimeType.startsWith('image/') ? (
                                  <img
                                    src={doc.dataUrl}
                                    alt={doc.fileName}
                                    className="h-12 w-12 rounded-lg border border-sand-200 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-sand-100 text-navy-700">
                                    <FileCheck2 className="h-5 w-5" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-navy-900">
                                    {doc.fileName}
                                  </p>
                                  <p className="text-[10px] text-navy-700/70">
                                    {doc.sizeKB} KB
                                    {doc.quality?.width
                                      ? ` • ${doc.quality.width}×${doc.quality.height}px`
                                      : ''}{' '}
                                    • Sharpness {doc.quality?.sharpness}% • Light{' '}
                                    {doc.quality?.brightness}%
                                    {doc.quality?.backgroundScore !== undefined
                                      ? ` • White BG ${doc.quality.backgroundScore}%`
                                      : ''}
                                  </p>
                                  {doc.quality?.issues.map((iss, i) => (
                                    <p key={i} className="mt-0.5 text-[10px] font-semibold text-rose-700">
                                      ⚠ {iss}
                                    </p>
                                  ))}
                                  {doc.quality?.issues.length === 0 && (
                                    <p className="mt-0.5 text-[10px] font-semibold text-emerald-700">
                                      ✓ Instant quality &amp; security scan passed
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                    doc.quality?.overall === 'pass'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : doc.quality?.overall === 'fail'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  Score {doc.quality?.score}/100
                                </span>
                                <button
                                  onClick={() =>
                                    setDocuments((prev) => prev.filter((x) => x.id !== doc.id))
                                  }
                                  className="rounded p-1 text-navy-700/50 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: FLIGHTS & EXTRAS */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  5. Link Flight Ticket &amp; Optional Travel Extras
                </h2>
                <p className="text-xs text-navy-700/75">
                  Attach a genuine booking or add optional insurance, airport transfer, or tours.
                </p>
              </div>

              <div className="rounded-xl border border-sand-200 bg-sand-50 p-4">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                    <Plane className="h-4 w-4 text-gold-600" /> Link Existing Flight Booking (Optional)
                  </p>
                  <button
                    onClick={() => setPage('flights')}
                    className="text-xs font-semibold text-navy-900 underline decoration-gold-500"
                  >
                    Search Flights →
                  </button>
                </div>
                <select
                  value={linkedFlightId}
                  onChange={(e) => setLinkedFlightId(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-xs font-medium"
                >
                  <option value="">No linked booking yet</option>
                  {flightBookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.pnr} — {b.airline} ({b.route}) • Departs {b.departureDate}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {extras.map((ex) => {
                  const checked = selectedExtras.includes(ex.id);
                  return (
                    <button
                      key={ex.id}
                      onClick={() =>
                        setSelectedExtras((prev) =>
                          prev.includes(ex.id)
                            ? prev.filter((id) => id !== ex.id)
                            : [...prev, ex.id]
                        )
                      }
                      className={`rounded-xl border p-4 text-start transition ${
                        checked
                          ? 'border-gold-500 bg-gold-50 ring-2 ring-gold-300/60'
                          : 'border-sand-200 bg-white hover:border-gold-400'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-navy-900">{ex.name}</p>
                        <span className="shrink-0 text-xs font-bold text-emerald-700">
                          {formatMoney(ex.priceAED, currency)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-navy-700/80">{ex.description}</p>
                      <p className="mt-2 text-[10px] font-bold uppercase text-gold-700">
                        {ex.unit} {checked ? '• Added ✓' : ''}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 5: AI BEFORE-YOU-SUBMIT CHECK + CONSENT */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  6. Before-You-Submit AI Check &amp; Consent
                </h2>
                <p className="text-xs text-navy-700/75">
                  Review automated completeness checks and grant required UAE PDPL &amp; policy consents.
                </p>
              </div>

              <div
                className={`rounded-2xl border p-4 ${
                  riskFlags.length === 0
                    ? 'border-emerald-300 bg-emerald-50/70'
                    : 'border-amber-300 bg-amber-50/70'
                }`}
              >
                <p className="flex items-center gap-2 text-xs font-bold text-navy-900">
                  <Sparkles className="h-4 w-4 text-gold-600" />
                  {riskFlags.length === 0
                    ? 'All Automated Checks Passed!'
                    : `${riskFlags.length} Item(s) Flagged for Your Attention`}
                </p>
                {riskFlags.length > 0 && (
                  <ul className="mt-2 space-y-1.5 text-xs text-navy-800">
                    {riskFlags.map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <AlertTriangle
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            f.severity === 'high' ? 'text-rose-600' : 'text-amber-600'
                          }`}
                        />
                        <span>{f.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-2.5 rounded-2xl border border-sand-200 bg-sand-50 p-4 text-xs text-navy-800">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={consentPDPL}
                    onChange={(e) => setConsentPDPL(e.target.checked)}
                    className="mt-0.5 accent-emerald-700"
                  />
                  <span>
                    <strong>Privacy &amp; PDPL Consent (Required):</strong> I consent to encrypted storage of my identity documents for visa submission, retained up to {settings.dataRetentionDays} days.{' '}
                    <button
                      type="button"
                      onClick={() => setSecurityModalOpen(true)}
                      className="font-semibold underline"
                    >
                      View policy
                    </button>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={consentRefundPolicy}
                    onChange={(e) => setConsentRefundPolicy(e.target.checked)}
                    className="mt-0.5 accent-emerald-700"
                  />
                  <span>
                    <strong>Submission &amp; Refund Policy (Required):</strong> I understand final visa approval belongs solely to UAE authorities and government fees are non-refundable once submitted.
                  </span>
                </label>

                <div className="border-t border-sand-200 pt-2.5">
                  <p className="mb-1.5 font-semibold text-navy-900">Status Update Channels (Opt-In):</p>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={optInWhatsApp} onChange={(e) => setOptInWhatsApp(e.target.checked)} className="accent-emerald-700" />
                      WhatsApp
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={optInEmail} onChange={(e) => setOptInEmail(e.target.checked)} className="accent-emerald-700" />
                      Email
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={optInSMS} onChange={(e) => setOptInSMS(e.target.checked)} className="accent-emerald-700" />
                      SMS
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: PAYMENT */}
          {step === 6 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  7. Secure Payment Checkout (Demo Gateway)
                </h2>
                <p className="text-xs text-navy-700/75">
                  Card details are processed directly by a licensed UAE PCI-DSS payment provider and never stored on our servers.
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                <Lock className="h-4 w-4 shrink-0" />
                <span>
                  Demo Mode: no real charge occurs. Clicking Pay simulates gateway confirmation and saves your file live across Track, Staff Dashboard &amp; Notifications.
                </span>
              </div>

              <div className="rounded-2xl border border-sand-200 bg-sand-50/70 p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-navy-900">
                  <CreditCard className="h-4 w-4 text-gold-600" /> Card Details (Placeholder)
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-navy-800">Cardholder Name</label>
                    <input
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder={travelers[0]?.fullName || 'Name on card'}
                      className="mt-1 w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-xs outline-none focus:border-gold-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-navy-800">Test Card Number</label>
                    <input
                      readOnly
                      value="•••• •••• •••• 4242 (Simulated Gateway Token)"
                      className="mt-1 w-full rounded-lg border border-sand-200 bg-sand-100 px-3 py-2 font-mono text-xs text-navy-700"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleCompletePayment}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold-500 py-3.5 text-sm font-bold text-navy-950 shadow-gold transition hover:bg-gold-400"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Confirm &amp; Submit Application ({formatMoney(totalAED, currency)})</span>
              </button>
            </div>
          )}

          {/* Footer Step Nav */}
          <div className="mt-8 flex items-center justify-between border-t border-sand-100 pt-5">
            <button
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 px-4 py-2.5 text-xs font-bold text-navy-800 hover:bg-sand-50 disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            {step < STEPS.length - 1 && (
              <button
                onClick={() => setStep((s) => s + 1)}
                disabled={step === 5 && (!consentPDPL || !consentRefundPolicy)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-gold-300 transition hover:bg-navy-800 disabled:opacity-40"
              >
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sticky Price Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-navy-900/10 bg-navy-900 p-6 text-white shadow-elevated">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gold-400">
              Live Application Summary
            </p>
            <h3 className="mt-1 font-display text-lg font-bold">{selectedVisa?.name}</h3>
            <p className="text-xs text-sand-200/80">
              {rule.title} • {count} traveler(s) • {selectedVisa?.processingHours}
            </p>

            <div className="mt-5 space-y-2 border-t border-white/15 pt-4 text-xs">
              <div className="flex justify-between text-sand-200">
                <span>Government Fee ({count}×)</span>
                <span className="font-semibold text-white">{formatMoney(govtFeeAED, currency)}</span>
              </div>
              <div className="flex justify-between text-sand-200">
                <span>Agency Service ({count}×)</span>
                <span className="font-semibold text-white">{formatMoney(serviceFeeAED, currency)}</span>
              </div>
              {expressProcessing && (
                <div className="flex justify-between text-sand-200">
                  <span>Express Priority</span>
                  <span className="font-semibold text-gold-300">{formatMoney(expressFeeAED, currency)}</span>
                </div>
              )}
              {extrasFeeAED > 0 && (
                <div className="flex justify-between text-sand-200">
                  <span>Travel Extras ({selectedExtras.length})</span>
                  <span className="font-semibold text-white">{formatMoney(extrasFeeAED, currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-sand-200">
                <span>VAT ({settings.vatPercent}% on service)</span>
                <span className="font-semibold text-white">{formatMoney(vatAED, currency)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-4">
              <span className="text-xs font-bold uppercase text-gold-300">Total Payable</span>
              <span className="font-display text-2xl font-bold text-gold-400">
                {formatMoney(totalAED, currency)}
              </span>
            </div>

            <div className="mt-5 rounded-xl bg-white/5 p-3 text-[11px] text-sand-200/80">
              <p className="flex items-center gap-1.5 font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> Encrypted Upload Vault
              </p>
              <p className="mt-1">
                {documents.length} doc(s) attached • {riskFlags.length} AI warning(s)
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
