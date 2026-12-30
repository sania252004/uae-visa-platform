import React from 'react';
import { X, Printer, ShieldCheck, CheckCircle2, QrCode } from 'lucide-react';
import { Application, VisaType } from '../types';
import { formatDate } from '../utils/currency';
import { useStore } from '../context/StoreContext';

interface Props {
  app: Application;
  visa?: VisaType;
  onClose: () => void;
}

export const EVisaModal: React.FC<Props> = ({ app, visa, onClose }) => {
  const { settings } = useStore();
  const primary = app.travelers[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-elevated">
        <div className="no-print flex items-center justify-between border-b border-sand-200 bg-navy-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-gold-400" />
            <span className="font-display text-lg font-bold">e-Visa Delivery Preview (Demo Document)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-navy-950 hover:bg-gold-400"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
            <button onClick={onClose} className="rounded-lg p-1.5 text-sand-200 hover:bg-navy-800">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Certificate Body */}
        <div className="m-6 rounded-2xl border-2 border-navy-900/15 bg-sand-50/40 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-gold-500 pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-600">
                Sample Electronic Entry Permit Preview
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-navy-900">
                United Arab Emirates — Visit Visa
              </h3>
              <p className="text-xs text-navy-700/70">Delivered securely via {settings.brandName}</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white">
              <CheckCircle2 className="h-3.5 w-3.5" /> APPROVED (DEMO)
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-navy-700/60">Application Ref</p>
              <p className="font-mono text-sm font-bold text-navy-900">{app.id}</p>
            </div>
            <div className="rounded-xl bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-navy-700/60">Official Submission Ref</p>
              <p className="font-mono text-sm font-bold text-navy-900">
                {app.submissionRef || 'GDRFA-DEMO-0001'}
              </p>
            </div>
            <div className="rounded-xl bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-navy-700/60">Primary Traveler</p>
              <p className="text-sm font-bold text-navy-900">{primary?.fullName}</p>
            </div>
            <div className="rounded-xl bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-navy-700/60">Passport Number</p>
              <p className="font-mono text-sm font-bold text-navy-900">{primary?.passportNumber}</p>
            </div>
            <div className="rounded-xl bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-navy-700/60">Nationality</p>
              <p className="text-sm font-semibold text-navy-900">{primary?.nationality}</p>
            </div>
            <div className="rounded-xl bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-navy-700/60">Visa Category</p>
              <p className="text-sm font-semibold text-navy-900">{visa?.name || app.visaTypeId}</p>
            </div>
            <div className="rounded-xl bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-navy-700/60">Arrival Window</p>
              <p className="text-sm font-semibold text-navy-900">
                {formatDate(app.travelStartDate)} → {formatDate(app.travelEndDate)}
              </p>
            </div>
            <div className="rounded-xl bg-white p-3.5 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-navy-700/60">Arrival Port</p>
              <p className="text-sm font-semibold text-navy-900">{app.arrivalAirport}, UAE</p>
            </div>
          </div>

          <div className="mt-5 flex flex-col items-center justify-between gap-4 rounded-xl border border-sand-200 bg-white p-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-lg border-2 border-navy-900 bg-sand-50 text-navy-900">
                <QrCode className="h-11 w-11" />
              </div>
              <div className="text-xs text-navy-700">
                <p className="font-bold text-navy-900">Verification Notice</p>
                <p className="mt-0.5 max-w-sm">
                  This is a sample UI preview demonstrating how customers receive their official
                  authority-issued PDF via a short-lived secure link. Not a real government document.
                </p>
              </div>
            </div>
            <span className="rounded-lg bg-sand-100 px-3 py-1 text-[10px] font-bold uppercase text-navy-700">
              {app.travelers.length} Traveler(s)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
