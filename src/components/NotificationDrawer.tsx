import React from 'react';
import { X, Mail, MessageCircle, Smartphone, CheckCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDateTime } from '../utils/currency';

export const NotificationDrawer: React.FC = () => {
  const { notifOpen, setNotifOpen, notifications, markAllNotificationsRead, setTrackRefPrefill, setPage } =
    useStore();

  if (!notifOpen) return null;

  const channelIcon = (ch: string) => {
    if (ch === 'whatsapp') return <MessageCircle className="h-4 w-4 text-emerald-700" />;
    if (ch === 'sms') return <Smartphone className="h-4 w-4 text-navy-700" />;
    return <Mail className="h-4 w-4 text-gold-600" />;
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-navy-950/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-elevated">
        <div className="flex items-center justify-between border-b border-sand-200 bg-navy-900 px-5 py-4 text-white">
          <div>
            <h2 className="font-display text-lg font-bold">Notifications Outbox</h2>
            <p className="text-[11px] text-sand-200">
              Live log of Email, SMS &amp; WhatsApp alerts sent to customers
            </p>
          </div>
          <button
            onClick={() => setNotifOpen(false)}
            className="rounded-lg p-1.5 text-sand-200 hover:bg-navy-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-sand-200 bg-sand-50 px-5 py-2.5 text-xs">
          <span className="font-semibold text-navy-800">{notifications.length} total messages</span>
          <button
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border p-3.5 transition ${
                n.read ? 'border-sand-200 bg-white' : 'border-gold-300 bg-gold-50/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-navy-700">
                  {channelIcon(n.channel)}
                  <span>{n.channel}</span>
                </div>
                <span className="text-[11px] text-navy-700/60">{formatDateTime(n.timestamp)}</span>
              </div>
              <p className="mt-1.5 text-sm font-bold text-navy-900">{n.subject}</p>
              <p className="mt-1 text-xs leading-relaxed text-navy-700">{n.body}</p>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-navy-700/70">
                <span>To: {n.recipient}</span>
                {n.relatedId?.startsWith('SFR-') && (
                  <button
                    onClick={() => {
                      setTrackRefPrefill(n.relatedId!);
                      setPage('track');
                      setNotifOpen(false);
                    }}
                    className="font-semibold text-navy-900 underline decoration-gold-500"
                  >
                    Open {n.relatedId}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
