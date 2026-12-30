import React from 'react';
import { ShieldCheck, Lock, Mail, Phone, Award, FileCheck2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { t } from '../utils/i18n';

export const Footer: React.FC = () => {
  const { settings, language, setPage, setSecurityModalOpen } = useStore();

  return (
    <footer className="no-print border-t border-navy-800 bg-navy-950 text-sand-100">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Disclaimer banner per proposal §3 */}
        <div className="mb-10 flex flex-col gap-3 rounded-2xl border border-gold-500/30 bg-navy-900/90 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Award className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />
            <p className="text-xs leading-relaxed text-sand-200 sm:text-sm">
              {t(language, 'footer_disclaimer')}
            </p>
          </div>
          <button
            onClick={() => setSecurityModalOpen(true)}
            className="shrink-0 rounded-lg border border-gold-400/50 bg-gold-500/10 px-4 py-2 text-xs font-semibold text-gold-300 transition hover:bg-gold-500 hover:text-navy-950"
          >
            Security &amp; PDPL Policy
          </button>
        </div>

        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <h3 className="font-display text-2xl font-bold text-white">{settings.brandName}</h3>
            <p className="mt-2 max-w-md text-sm text-sand-200/80">
              Web-first UAE visit visa, document verification, and genuine flight booking platform.
              Engineered with privacy-by-design, role-based staff security, and transparent workflows.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-sand-200/80">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800 px-3 py-1">
                <Lock className="h-3.5 w-3.5 text-gold-400" /> HTTPS/TLS &amp; AES-256
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800 px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> UAE PDPL Aligned
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800 px-3 py-1">
                <FileCheck2 className="h-3.5 w-3.5 text-gold-400" /> License {settings.agencyLicenseNo}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gold-400">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-sand-200/80">
              <li>
                <button onClick={() => setPage('apply')} className="hover:text-gold-300">
                  Apply for UAE Visa
                </button>
              </li>
              <li>
                <button onClick={() => setPage('flights')} className="hover:text-gold-300">
                  Flight Tickets
                </button>
              </li>
              <li>
                <button onClick={() => setPage('track')} className="hover:text-gold-300">
                  Track Status &amp; e-Visa
                </button>
              </li>
              <li>
                <button onClick={() => setPage('staff')} className="hover:text-gold-300">
                  Staff &amp; Shared Inbox
                </button>
              </li>
              <li>
                <button onClick={() => setPage('admin')} className="hover:text-gold-300">
                  Admin Console
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gold-400">Contact Desk</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-sand-200/80">
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-gold-400" />
                <span>{settings.supportPhone}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gold-400" />
                <span>{settings.supportEmail}</span>
              </li>
              <li className="pt-1 text-xs text-sand-200/60">
                Data region: {settings.dataRegion}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-navy-800 pt-6 text-xs text-sand-200/60 sm:flex-row">
          <p>© {new Date().getFullYear()} {settings.brandName}. Website-only responsive platform demo.</p>
          <p>Demo mode: simulated payments, OCR preview &amp; official submission workflow (stored locally in your browser).</p>
        </div>
      </div>
    </footer>
  );
};
