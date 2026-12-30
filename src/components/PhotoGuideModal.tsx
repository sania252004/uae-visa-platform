import React from 'react';
import { X, CheckCircle2, XCircle, Camera, Sun, Maximize2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const PhotoGuideModal: React.FC = () => {
  const { photoGuideOpen, setPhotoGuideOpen } = useStore();
  if (!photoGuideOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-elevated">
        <div className="flex items-center justify-between border-b border-sand-200 bg-navy-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-gold-400" />
            <h2 className="font-display text-lg font-bold">Photo &amp; Passport Framing Studio Guide</h2>
          </div>
          <button
            onClick={() => setPhotoGuideOpen(false)}
            className="rounded-lg p-1.5 text-sand-200 hover:bg-navy-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Passport photo visual silhouettes */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border-2 border-emerald-500/50 bg-emerald-50/40 p-4">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" /> ACCEPTED PASSPORT PHOTO
              </div>
              <div className="mx-auto flex h-44 w-36 flex-col items-center justify-end overflow-hidden rounded-lg border-2 border-dashed border-emerald-600/60 bg-white shadow-inner">
                {/* Clean head-shoulders silhouette */}
                <div className="h-14 w-12 rounded-full bg-navy-900/20" />
                <div className="mt-1 h-16 w-28 rounded-t-full bg-navy-900/20" />
              </div>
              <ul className="mt-3 space-y-1 text-xs text-navy-800">
                <li>• Plain white background, zero shadows</li>
                <li>• Centered face, neutral expression</li>
                <li>• Good natural daylight, sharp focus</li>
              </ul>
            </div>

            <div className="rounded-xl border-2 border-rose-400/60 bg-rose-50/40 p-4">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-rose-800">
                <XCircle className="h-4 w-4" /> COMMON REJECTION CAUSES
              </div>
              <div className="relative mx-auto flex h-44 w-36 flex-col items-center justify-end overflow-hidden rounded-lg border-2 border-dashed border-rose-400 bg-gradient-to-br from-slate-300 via-amber-100 to-slate-400">
                <div className="h-12 w-10 translate-x-4 rotate-12 rounded-full bg-navy-900/35 blur-[1.5px]" />
                <div className="mt-1 h-12 w-24 translate-x-4 rounded-t-full bg-navy-900/35 blur-[1.5px]" />
                <span className="absolute top-2 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  Blurry / Dark BG
                </span>
              </div>
              <ul className="mt-3 space-y-1 text-xs text-navy-800">
                <li>• Busy wall, bedsheet, or strong shadows</li>
                <li>• Cropped head, tilted angle, sunglasses</li>
                <li>• Low-light selfie or screenshot compression</li>
              </ul>
            </div>
          </div>

          {/* Passport scan tips */}
          <div className="rounded-xl border border-sand-200 bg-sand-50 p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <Maximize2 className="h-4 w-4 text-gold-600" /> Passport Bio-Page Scan Checklist
            </h3>
            <div className="mt-3 grid gap-3 text-xs text-navy-700 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-3 shadow-sm">
                <Sun className="mb-1 h-4 w-4 text-gold-600" />
                <p className="font-semibold text-navy-900">No Flash Glare</p>
                <p className="mt-0.5">Avoid overhead lamps reflecting off the laminated photo.</p>
              </div>
              <div className="rounded-lg bg-white p-3 shadow-sm">
                <Maximize2 className="mb-1 h-4 w-4 text-gold-600" />
                <p className="font-semibold text-navy-900">All 4 Corners + MRZ</p>
                <p className="mt-0.5">Include the bottom two machine-readable code lines clearly.</p>
              </div>
              <div className="rounded-lg bg-white p-3 shadow-sm">
                <CheckCircle2 className="mb-1 h-4 w-4 text-emerald-700" />
                <p className="font-semibold text-navy-900">6+ Months Validity</p>
                <p className="mt-0.5">UAE authorities require at least 6 months left from arrival.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
