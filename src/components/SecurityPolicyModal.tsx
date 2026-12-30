import React from 'react';
import { X, ShieldCheck, Lock, EyeOff, FileCheck2, Server, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const SecurityPolicyModal: React.FC = () => {
  const { securityModalOpen, setSecurityModalOpen, settings } = useStore();
  if (!securityModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
      <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-elevated">
        <div className="sticky top-0 flex items-center justify-between border-b border-sand-200 bg-navy-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-gold-400" />
            <h2 className="font-display text-lg font-bold">Security, Privacy &amp; Policy Commitments</h2>
          </div>
          <button
            onClick={() => setSecurityModalOpen(false)}
            className="rounded-lg p-1.5 text-sand-200 hover:bg-navy-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6 text-sm text-navy-800">
          {/* Honest security statement per proposal §8 */}
          <div className="rounded-xl border border-gold-300 bg-gold-50 p-4">
            <p className="font-semibold text-navy-900">Straightforward Promise</p>
            <p className="mt-1 text-xs leading-relaxed text-navy-800">
              No website can honestly guarantee it is 100% unhackable. We design this platform so
              attacks are difficult, access is strictly limited, sensitive documents are protected,
              suspicious activity is detected quickly, and recovery is fast.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-sand-200 p-4">
              <div className="flex items-center gap-2 font-bold text-navy-900">
                <Lock className="h-4 w-4 text-emerald-700" /> Data Encryption &amp; Storage
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-navy-700">
                <li>• HTTPS/TLS encryption in transit for every upload.</li>
                <li>• Private encrypted storage — never public folders.</li>
                <li>• Short-lived signed URLs (15 min expiry) for downloads.</li>
                <li>• Auto-archive/deletion after {settings.dataRetentionDays} days retention.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-sand-200 p-4">
              <div className="flex items-center gap-2 font-bold text-navy-900">
                <EyeOff className="h-4 w-4 text-emerald-700" /> Access Control &amp; 2FA
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-navy-700">
                <li>• Mandatory 2FA for all staff &amp; admin accounts.</li>
                <li>• Role-based permissions &amp; sensitive field masking.</li>
                <li>• Login attempt limits &amp; automatic lockout protection.</li>
                <li>• Full audit log for every view, download, edit, or delete.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-sand-200 p-4">
              <div className="flex items-center gap-2 font-bold text-navy-900">
                <FileCheck2 className="h-4 w-4 text-emerald-700" /> Payments &amp; PCI-DSS
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-navy-700">
                <li>• Card details handled strictly by licensed UAE payment provider.</li>
                <li>• Zero raw card storage on agency servers.</li>
                <li>• Genuine confirmed flight bookings only — no fake tickets.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-sand-200 p-4">
              <div className="flex items-center gap-2 font-bold text-navy-900">
                <Server className="h-4 w-4 text-emerald-700" /> WhatsApp &amp; AI Privacy
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-navy-700">
                <li>• Official Meta WhatsApp Business Platform rules (24h window).</li>
                <li>• Customers steered to secure upload portal instead of chat.</li>
                <li>• AI answers strictly from approved KB — never guarantees approval.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3 border-t border-sand-200 pt-4">
            <h3 className="flex items-center gap-2 font-bold text-navy-900">
              <CheckCircle2 className="h-4 w-4 text-gold-600" /> Refund &amp; Amendment Policy
            </h3>
            <p className="text-xs leading-relaxed text-navy-700">{settings.refundPolicyText}</p>
            <p className="text-xs leading-relaxed text-navy-700">{settings.amendmentPolicyText}</p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4" /> Compliance Note
            </div>
            <p className="mt-1">
              Designed in alignment with UAE Personal Data Protection Law (PDPL) and OWASP Top 10
              secure development practices. Data region: <strong>{settings.dataRegion}</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
