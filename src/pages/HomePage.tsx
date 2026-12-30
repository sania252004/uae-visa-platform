import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Plane,
  Clock,
  CheckCircle2,
  Users,
  FileCheck2,
  Lock,
  Calculator,
  AlertTriangle,
  Camera,
  Globe,
  MessageCircle,
  ChevronRight,
  Umbrella,
  Car,
  Hotel,
  Compass,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { t } from '../utils/i18n';
import { formatMoney, daysUntil } from '../utils/currency';
import { NATIONALITIES } from '../data/seed';
import { ApplicantCategory } from '../types';

export const HomePage: React.FC = () => {
  const {
    language,
    currency,
    visaTypes,
    applicantRules,
    extras,
    settings,
    setPage,
    setApplyPrefill,
    setAiOpen,
    setSecurityModalOpen,
    setPhotoGuideOpen,
  } = useStore();

  // Hero Visa & Document Finder state
  const [finderNat, setFinderNat] = useState('India');
  const [finderCat, setFinderCat] = useState<ApplicantCategory>('adult');
  const [finderDays, setFinderDays] = useState<'4' | '14' | '30' | '60' | 'multi'>('30');
  const [finderResultOpen, setFinderResultOpen] = useState(false);

  // Extra feature: Cost & Family Bundle Estimator
  const [estVisaId, setEstVisaId] = useState(visaTypes[0]?.id || 'visa-30-single');
  const [estCount, setEstCount] = useState(2);
  const [estExpress, setEstExpress] = useState(false);
  const [estInsurance, setEstInsurance] = useState(true);

  // Extra feature: Overstay Fine & Extension Calculator
  const [expiryInput, setExpiryInput] = useState(
    new Date(Date.now() - 2 * 86400 * 1000).toISOString().slice(0, 10)
  );

  const activeVisas = useMemo(() => visaTypes.filter((v) => v.active), [visaTypes]);

  const recommendedVisa = useMemo(() => {
    if (finderDays === '4') return activeVisas.find((v) => v.entryType === 'transit') || activeVisas[0];
    if (finderDays === '14') return activeVisas.find((v) => v.durationDays === 14) || activeVisas[0];
    if (finderDays === '60') return activeVisas.find((v) => v.durationDays === 60 && v.entryType === 'single') || activeVisas[0];
    if (finderDays === 'multi') return activeVisas.find((v) => v.entryType === 'multiple') || activeVisas[0];
    return activeVisas.find((v) => v.durationDays === 30 && v.entryType === 'single') || activeVisas[0];
  }, [activeVisas, finderDays]);

  const matchedRule = useMemo(
    () => applicantRules.find((r) => r.category === finderCat) || applicantRules[0],
    [applicantRules, finderCat]
  );

  const estVisa = activeVisas.find((v) => v.id === estVisaId) || activeVisas[0];
  const estGovt = (estVisa?.govtFeeAED || 0) * estCount;
  const estService = (estVisa?.serviceFeeAED || 0) * estCount;
  const estExp = estExpress ? (estVisa?.expressFeeAED || 0) * estCount : 0;
  const estIns = estInsurance ? 65 * estCount : 0;
  const estVat = Math.round(((estService + estExp + estIns) * settings.vatPercent) / 100 * 100) / 100;
  const estTotal = estGovt + estService + estExp + estIns + estVat;

  const overstayDaysRaw = -daysUntil(expiryInput);
  const overstayChargeable = Math.max(0, overstayDaysRaw - settings.overstayGraceDays);
  const overstayFineAED = overstayChargeable * settings.overstayDailyFineAED;

  const journeySteps = [
    { num: '01', title: 'Choose Visa Type', desc: 'Transparent prices & processing times shown upfront.' },
    { num: '02', title: 'Who Is Travelling', desc: 'Form adapts for solo, couple, child, family, or group.' },
    { num: '03', title: 'Enter / Scan Details', desc: 'AI reads your passport photo; you confirm every field.' },
    { num: '04', title: 'Upload Documents', desc: 'Smart checklist with real-time photo examples.' },
    { num: '05', title: 'Instant Quality Check', desc: 'Flags blurry, dark, cropped scans & short validity.' },
    { num: '06', title: 'Secure Payment', desc: 'Licensed UAE gateway — cards never stored on servers.' },
    { num: '07', title: 'Track Live Progress', desc: 'Updates by Email, SMS & official WhatsApp alerts.' },
    { num: '08', title: 'Receive e-Visa', desc: 'Short-lived secure download link delivered safely.' },
  ];

  const extraIcon = (cat: string) => {
    if (cat === 'insurance') return <Umbrella className="h-5 w-5 text-emerald-700" />;
    if (cat === 'transfer') return <Car className="h-5 w-5 text-navy-900" />;
    if (cat === 'hotel') return <Hotel className="h-5 w-5 text-gold-600" />;
    return <Compass className="h-5 w-5 text-gold-600" />;
  };

  return (
    <div className="space-y-20 pb-20">
      {/* HERO */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="pattern-navy-grid absolute inset-0 opacity-70" />
        <div className="absolute -end-32 -top-32 h-[420px] w-[420px] rounded-full bg-gold-500/15 blur-3xl" />
        <div className="absolute -bottom-32 -start-24 h-[340px] w-[340px] rounded-full bg-emerald-700/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          {/* Left Copy */}
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-500/10 px-3.5 py-1.5 text-xs font-semibold text-gold-300">
              <ShieldCheck className="h-4 w-4" />
              <span>{t(language, 'hero_badge')}</span>
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              {t(language, 'hero_title')}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-sand-200/90 sm:text-lg">
              {t(language, 'hero_subtitle')}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={() => {
                  setApplyPrefill({ category: 'adult' });
                  setPage('apply');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gold-500 px-6 py-3.5 text-sm font-bold text-navy-950 shadow-gold transition hover:bg-gold-400"
              >
                <span>{t(language, 'cta_start')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage('flights')}
                className="inline-flex items-center gap-2 rounded-xl border border-sand-200/30 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Plane className="h-4 w-4 text-gold-300" />
                <span>{t(language, 'cta_flights')}</span>
              </button>
              <button
                onClick={() => setPage('track')}
                className="inline-flex items-center gap-2 rounded-xl border border-sand-200/20 px-5 py-3.5 text-sm font-semibold text-sand-100 transition hover:border-gold-400/50 hover:text-gold-300"
              >
                <span>{t(language, 'cta_track')}</span>
              </button>
            </div>

            {/* Trust strip */}
            <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-6 sm:grid-cols-4">
              <div>
                <p className="font-display text-2xl font-bold text-gold-400">24–72h</p>
                <p className="text-[11px] text-sand-200/80">Typical review window</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-gold-400">6 Langs</p>
                <p className="text-[11px] text-sand-200/80">EN • AR (RTL) • HI • UR • RU • ZH</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-gold-400">AES-256</p>
                <p className="text-[11px] text-sand-200/80">Private encrypted vault</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-gold-400">2FA + RBAC</p>
                <p className="text-[11px] text-sand-200/80">Audited staff access</p>
              </div>
            </div>
          </div>

          {/* Right: Interactive Visa & Document Finder */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-gold-400/30 bg-white p-6 text-navy-900 shadow-elevated">
              <div className="flex items-center justify-between">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-600">
                    <Sparkles className="h-3.5 w-3.5" /> AI-Guided Tool
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-navy-900">
                    {t(language, 'finder_title')}
                  </h2>
                </div>
                <button
                  onClick={() => setPhotoGuideOpen(true)}
                  className="rounded-lg bg-sand-100 p-2 text-navy-800 hover:bg-gold-100"
                  title="Photo Guide"
                >
                  <Camera className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs text-navy-700/75">
                {t(language, 'finder_subtitle')}
              </p>

              <div className="mt-5 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-navy-800">
                    {t(language, 'finder_nationality')}
                  </label>
                  <select
                    value={finderNat}
                    onChange={(e) => setFinderNat(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-gold-500"
                  >
                    {NATIONALITIES.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-navy-800">
                    {t(language, 'finder_who')}
                  </label>
                  <div className="mt-1 grid grid-cols-3 gap-1.5">
                    {(['adult', 'couple', 'family', 'child', 'group', 'special'] as ApplicantCategory[]).map(
                      (cat) => (
                        <button
                          key={cat}
                          onClick={() => setFinderCat(cat)}
                          className={`rounded-lg border px-2 py-2 text-xs font-semibold capitalize transition ${
                            finderCat === cat
                              ? 'border-navy-900 bg-navy-900 text-white'
                              : 'border-sand-200 bg-sand-50 text-navy-800 hover:border-gold-400'
                          }`}
                        >
                          {cat}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-navy-800">
                    {t(language, 'finder_days')}
                  </label>
                  <select
                    value={finderDays}
                    onChange={(e) => setFinderDays(e.target.value as any)}
                    className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-gold-500"
                  >
                    <option value="4">Stopover (Up to 96 hours)</option>
                    <option value="14">Short Trip (Up to 14 days)</option>
                    <option value="30">Holiday / Visit (Up to 30 days)</option>
                    <option value="60">Extended Stay (Up to 60 days)</option>
                    <option value="multi">Multiple Entry (Cruises / Regional)</option>
                  </select>
                </div>

                <button
                  onClick={() => setFinderResultOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-gold-300 transition hover:bg-navy-800"
                >
                  <span>{t(language, 'finder_go')}</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Instant Finder Recommendation */}
              {finderResultOpen && recommendedVisa && (
                <div className="mt-4 animate-fadeUp rounded-xl border border-emerald-500/30 bg-emerald-50/70 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                        Recommended for {finderNat} • {matchedRule.title}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-navy-900">
                        {language === 'ar' ? recommendedVisa.nameAr : recommendedVisa.name}
                      </p>
                    </div>
                    <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-navy-900 shadow-sm">
                      {formatMoney(recommendedVisa.govtFeeAED + recommendedVisa.serviceFeeAED, currency)}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] font-semibold text-navy-800">
                    Checklist ({matchedRule.documents.filter((d) => d.required).length} required):
                  </p>
                  <ul className="mt-1 space-y-0.5 text-[11px] text-navy-700">
                    {matchedRule.documents.slice(0, 4).map((d) => (
                      <li key={d.id} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-700" />
                        <span>{language === 'ar' ? d.labelAr : d.label}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => {
                      setApplyPrefill({
                        visaTypeId: recommendedVisa.id,
                        category: finderCat,
                        nationality: finderNat,
                      });
                      setPage('apply');
                    }}
                    className="mt-3 w-full rounded-lg bg-gold-500 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400"
                  >
                    Apply Now With This Checklist →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* LIVE VISA CATALOG */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gold-600">
              Live Admin-Managed Pricing
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
              {t(language, 'section_visas')}
            </h2>
            <p className="mt-1.5 text-sm text-navy-700/80">{t(language, 'section_visas_sub')}</p>
          </div>
          <button
            onClick={() => setAiOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-300 bg-white px-4 py-2.5 text-xs font-bold text-navy-900 shadow-sm hover:border-gold-500"
          >
            <MessageCircle className="h-4 w-4 text-emerald-700" /> Ask AI Which Visa Fits
          </button>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {activeVisas.map((visa) => (
            <div
              key={visa.id}
              className={`group flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-card transition-all hover:-translate-y-1 hover:shadow-elevated ${
                visa.popular ? 'border-gold-400 ring-1 ring-gold-300/60' : 'border-sand-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-navy-900/5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-navy-800">
                    {visa.entryType}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      visa.popular
                        ? 'bg-gold-100 text-gold-700'
                        : 'bg-sand-100 text-navy-700'
                    }`}
                  >
                    {visa.shortTag}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-xl font-bold text-navy-900">
                  {language === 'ar' ? visa.nameAr : visa.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-navy-700/80">
                  {language === 'ar' ? visa.descriptionAr : visa.description}
                </p>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="font-display text-3xl font-bold text-navy-900">
                    {formatMoney(visa.govtFeeAED + visa.serviceFeeAED, currency)}
                  </span>
                  <span className="text-xs text-navy-700/60">/ adult</span>
                </div>
                <p className="mt-0.5 text-[11px] text-navy-700/60">
                  Govt {formatMoney(visa.govtFeeAED, currency)} + Service{' '}
                  {formatMoney(visa.serviceFeeAED, currency)} • Excl. VAT
                </p>

                <div className="mt-4 flex items-center gap-4 border-y border-sand-100 py-3 text-xs font-medium text-navy-800">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-gold-600" /> {visa.processingHours}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-emerald-700" /> {visa.durationDays}d stay
                  </span>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-navy-700">
                  {visa.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => {
                  setApplyPrefill({ visaTypeId: visa.id });
                  setPage('apply');
                }}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-white transition group-hover:bg-gold-500 group-hover:text-navy-950"
              >
                <span>Apply for This Visa</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* EXTRA TOOLS: COST ESTIMATOR + OVERSTAY CALCULATOR */}
      <section className="bg-sand-100/80 py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          {/* Family / Group Cost Estimator */}
          <div className="rounded-2xl border border-sand-200 bg-white p-6 shadow-card">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gold-600">
                  Extra Feature
                </span>
                <h3 className="font-display text-xl font-bold text-navy-900">
                  Family &amp; Group Cost Estimator
                </h3>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-navy-800">Visa Type</label>
                <select
                  value={estVisaId}
                  onChange={(e) => setEstVisaId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold"
                >
                  {activeVisas.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-navy-800">
                  Travelers ({estCount})
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={estCount}
                  onChange={(e) => setEstCount(Number(e.target.value))}
                  className="mt-2.5 w-full accent-gold-500"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={estExpress}
                  onChange={(e) => setEstExpress(e.target.checked)}
                  className="accent-gold-500"
                />
                Express Priority Review
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={estInsurance}
                  onChange={(e) => setEstInsurance(e.target.checked)}
                  className="accent-gold-500"
                />
                Add Travel Insurance
              </label>
            </div>

            <div className="mt-5 rounded-xl bg-navy-900 p-4 text-white">
              <div className="grid grid-cols-2 gap-y-1.5 text-xs text-sand-200">
                <span>Government Fees ({estCount}×)</span>
                <span className="text-end font-semibold text-white">{formatMoney(estGovt, currency)}</span>
                <span>Agency Service ({estCount}×)</span>
                <span className="text-end font-semibold text-white">{formatMoney(estService, currency)}</span>
                {estExpress && (
                  <>
                    <span>Express Priority</span>
                    <span className="text-end font-semibold text-white">{formatMoney(estExp, currency)}</span>
                  </>
                )}
                {estInsurance && (
                  <>
                    <span>Travel Insurance</span>
                    <span className="text-end font-semibold text-white">{formatMoney(estIns, currency)}</span>
                  </>
                )}
                <span>VAT ({settings.vatPercent}% on service)</span>
                <span className="text-end font-semibold text-white">{formatMoney(estVat, currency)}</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-3">
                <span className="text-xs font-bold uppercase text-gold-300">Estimated Total</span>
                <span className="font-display text-2xl font-bold text-gold-400">
                  {formatMoney(estTotal, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Overstay Fine & Extension Checker */}
          <div className="flex flex-col justify-between rounded-2xl border border-sand-200 bg-white p-6 shadow-card">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                    Extra Feature
                  </span>
                  <h3 className="font-display text-xl font-bold text-navy-900">
                    Visa Expiry &amp; Overstay Fine Estimator
                  </h3>
                </div>
              </div>
              <p className="mt-2 text-xs text-navy-700/80">
                Avoid penalties with our expiry check. Enter your current UAE visa expiry date to
                estimate indicative daily overstay fines (verify exact balance with ICP/GDRFA).
              </p>

              <div className="mt-4">
                <label className="text-xs font-semibold text-navy-800">Current Visa Expiry Date</label>
                <input
                  type="date"
                  value={expiryInput}
                  onChange={(e) => setExpiryInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-gold-500"
                />
              </div>

              <div
                className={`mt-4 rounded-xl border p-4 ${
                  overstayChargeable > 0
                    ? 'border-rose-300 bg-rose-50 text-rose-900'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                }`}
              >
                {overstayChargeable > 0 ? (
                  <>
                    <p className="text-xs font-bold">
                      Overstayed by {overstayChargeable} day(s)
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold">
                      ~{formatMoney(overstayFineAED, currency)}{' '}
                      <span className="text-xs font-sans font-normal">
                        ({formatMoney(settings.overstayDailyFineAED, currency)}/day illustrative rate)
                      </span>
                    </p>
                    <p className="mt-1 text-[11px]">
                      Additional exit-permit / e-channel fees may apply under current UAE rules.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-bold">Within valid stay period</p>
                    <p className="mt-1 text-xs">
                      You have {Math.max(0, -overstayDaysRaw)} day(s) left before expiry. Consider
                      requesting an in-country extension early!
                    </p>
                  </>
                )}
              </div>
            </div>

            <button
              onClick={() => setAiOpen(true)}
              className="mt-5 w-full rounded-xl border border-navy-900/15 bg-sand-50 py-2.5 text-xs font-bold text-navy-900 transition hover:bg-navy-900 hover:text-white"
            >
              Ask AI About Visa Extensions
            </button>
          </div>
        </div>
      </section>

      {/* 8-STEP CUSTOMER JOURNEY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-gold-600">
            Simple &amp; Error-Proof
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
            {t(language, 'section_journey')}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-navy-700/80">
            {t(language, 'section_journey_sub')}
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {journeySteps.map((s) => (
            <div
              key={s.num}
              className="rounded-2xl border border-sand-200 bg-white p-5 shadow-card transition hover:border-gold-400"
            >
              <span className="font-display text-3xl font-bold text-gold-400/70">{s.num}</span>
              <h3 className="mt-2 text-sm font-bold text-navy-900">{s.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-navy-700/80">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FLIGHTS + EXTRAS BANNER */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-navy-900 text-white shadow-elevated">
          <div className="grid items-center gap-8 p-8 sm:p-12 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500/20 px-3 py-1 text-xs font-bold text-gold-300">
                <Plane className="h-3.5 w-3.5" /> Genuine Bookings Only — Zero Fake Tickets
              </span>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">
                Book Your Flights &amp; Visa in One Safe Checkout.
              </h2>
              <p className="max-w-xl text-sm text-sand-200/90">
                Search one-way, return, or multi-city flights to DXB &amp; AUH, reuse your saved
                passport details, automatically check flight dates against visa validity, or upload
                an existing ticket for verification.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={() => setPage('flights')}
                  className="rounded-xl bg-gold-500 px-5 py-3 text-sm font-bold text-navy-950 hover:bg-gold-400"
                >
                  Search Flights Now →
                </button>
                <button
                  onClick={() => setSecurityModalOpen(true)}
                  className="rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
                >
                  Why Genuine Tickets Matter
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
              {extras.map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white">
                      {extraIcon(ex.category)}
                    </div>
                    <span className="text-xs font-bold text-gold-300">
                      {formatMoney(ex.priceAED, currency)}
                    </span>
                  </div>
                  <p className="mt-3 text-xs font-bold text-white">
                    {language === 'ar' ? ex.nameAr : ex.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-sand-200/70">{ex.unit}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECURITY & HONESTY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-sand-200 bg-white p-8 shadow-card sm:p-10">
          <div className="flex flex-col justify-between gap-4 border-b border-sand-200 pb-6 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                Privacy &amp; Protection
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
                {t(language, 'section_security')}
              </h2>
            </div>
            <button
              onClick={() => setSecurityModalOpen(true)}
              className="shrink-0 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-gold-300 hover:bg-navy-800"
            >
              Read Full Security Architecture
            </button>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Lock className="h-6 w-6 text-gold-600" />
              <h3 className="text-sm font-bold text-navy-900">Encrypted Private Vault</h3>
              <p className="text-xs text-navy-700/80">
                Passports never sit in public folders. Access uses short-lived signed links only.
              </p>
            </div>
            <div className="space-y-2">
              <Users className="h-6 w-6 text-gold-600" />
              <h3 className="text-sm font-bold text-navy-900">Role-Based Masking &amp; 2FA</h3>
              <p className="text-xs text-navy-700/80">
                Staff see only what their job needs, protected with 2FA and automatic lockouts.
              </p>
            </div>
            <div className="space-y-2">
              <FileCheck2 className="h-6 w-6 text-gold-600" />
              <h3 className="text-sm font-bold text-navy-900">Complete Audit Logging</h3>
              <p className="text-xs text-navy-700/80">
                Every document view, download, edit, or deletion request is timestamped &amp; logged.
              </p>
            </div>
            <div className="space-y-2">
              <ShieldCheck className="h-6 w-6 text-emerald-700" />
              <h3 className="text-sm font-bold text-navy-900">Honest Compliance</h3>
              <p className="text-xs text-navy-700/80">
                No site is "unhackable" — we layer defenses, retention rules, and UAE PDPL consent.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
