import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  VisaType,
  ApplicantRule,
  Application,
  ApplicationStatus,
  FlightOffer,
  FlightBooking,
  Conversation,
  ChatMessage,
  KBEntry,
  StaffAccount,
  AuditEvent,
  NotificationEvent,
  PlatformSettings,
  TravelExtra,
  Language,
  Currency,
  PageId,
  UploadedDoc,
} from '../types';
import {
  INITIAL_SETTINGS,
  INITIAL_VISA_TYPES,
  INITIAL_APPLICANT_RULES,
  INITIAL_TRAVEL_EXTRAS,
  INITIAL_FLIGHT_OFFERS,
  INITIAL_FLIGHT_BOOKINGS,
  INITIAL_STAFF,
  INITIAL_APPLICATIONS,
  INITIAL_KB,
  INITIAL_CONVERSATIONS,
  INITIAL_AUDIT_LOG,
  INITIAL_NOTIFICATIONS,
} from '../data/seed';
import { getDir } from '../utils/i18n';
import { IDLE_TIMEOUT_MS, clearAuthVault, removeVaultCredential } from '../utils/authSecurity';

const STORAGE_KEY = 'safar_uae_platform_v1';

interface ApplyPrefill {
  visaTypeId?: string;
  category?: Application['applicantCategory'];
  travelStartDate?: string;
  nationality?: string;
}

interface StoreContextValue {
  // Navigation & prefs
  page: PageId;
  setPage: (p: PageId) => void;
  language: Language;
  setLanguage: (l: Language) => void;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  trackRefPrefill: string;
  setTrackRefPrefill: (ref: string) => void;
  applyPrefill: ApplyPrefill;
  setApplyPrefill: (prefill: ApplyPrefill) => void;

  // Modals / Drawers
  aiOpen: boolean;
  setAiOpen: (v: boolean) => void;
  notifOpen: boolean;
  setNotifOpen: (v: boolean) => void;
  securityModalOpen: boolean;
  setSecurityModalOpen: (v: boolean) => void;
  photoGuideOpen: boolean;
  setPhotoGuideOpen: (v: boolean) => void;

  // Data
  settings: PlatformSettings;
  updateSettings: (patch: Partial<PlatformSettings>, actor?: string) => void;
  visaTypes: VisaType[];
  upsertVisaType: (visa: VisaType, actor?: string) => void;
  deleteVisaType: (id: string, actor?: string) => void;
  applicantRules: ApplicantRule[];
  updateApplicantRule: (rule: ApplicantRule, actor?: string) => void;
  extras: TravelExtra[];
  flightOffers: FlightOffer[];
  flightBookings: FlightBooking[];
  createFlightBooking: (booking: Omit<FlightBooking, 'id' | 'pnr' | 'createdAt' | 'status'>) => FlightBooking;
  updateFlightBookingStatus: (id: string, status: FlightBooking['status'], actor: string) => void;

  applications: Application[];
  createApplication: (app: Omit<Application, 'id' | 'createdAt' | 'updatedAt' | 'timeline'>) => Application;
  updateApplicationStatus: (
    id: string,
    status: ApplicationStatus,
    note: string,
    actor: string,
    actorRole: AuditEvent['actorRole'],
    extra?: { submissionRef?: string; rejectionReason?: string; assignedStaffId?: string }
  ) => void;
  addReplacementDocument: (appId: string, doc: UploadedDoc) => void;
  requestDocumentDeletion: (appId: string) => void;
  refreshSecureLink: (appId: string) => void;

  conversations: Conversation[];
  addChatMessage: (convId: string, msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  createConversationFromWeb: (customerName: string, initialText: string, linkedAppId?: string) => Conversation;
  updateConversation: (convId: string, patch: Partial<Conversation>) => void;

  kb: KBEntry[];
  upsertKB: (entry: KBEntry, actor?: string) => void;
  deleteKB: (id: string, actor?: string) => void;

  staff: StaffAccount[];
  activeStaff: StaffAccount | null;
  setActiveStaff: (s: StaffAccount | null) => void;
  addStaffAccount: (account: StaffAccount, actor?: string) => void;
  updateStaffAccount: (s: StaffAccount) => void;
  removeStaffAccount: (id: string, actor?: string) => void;

  auditLog: AuditEvent[];
  logAudit: (event: Omit<AuditEvent, 'id' | 'timestamp'>) => void;

  notifications: NotificationEvent[];
  markAllNotificationsRead: () => void;
  pushNotification: (n: Omit<NotificationEvent, 'id' | 'timestamp' | 'read'>) => void;

  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = loadPersisted();

  const [page, setPageState] = useState<PageId>('home');
  const [language, setLanguageState] = useState<Language>(initial?.language || 'en');
  const [currency, setCurrency] = useState<Currency>(initial?.currency || 'AED');
  const [trackRefPrefill, setTrackRefPrefill] = useState<string>('');
  const [applyPrefill, setApplyPrefill] = useState<ApplyPrefill>({});

  const [aiOpen, setAiOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [photoGuideOpen, setPhotoGuideOpen] = useState(false);

  const [settings, setSettings] = useState<PlatformSettings>(initial?.settings || INITIAL_SETTINGS);
  const [visaTypes, setVisaTypes] = useState<VisaType[]>(initial?.visaTypes || INITIAL_VISA_TYPES);
  const [applicantRules, setApplicantRules] = useState<ApplicantRule[]>(
    initial?.applicantRules || INITIAL_APPLICANT_RULES
  );
  const [extras] = useState<TravelExtra[]>(INITIAL_TRAVEL_EXTRAS);
  const [flightOffers] = useState<FlightOffer[]>(INITIAL_FLIGHT_OFFERS);
  const [flightBookings, setFlightBookings] = useState<FlightBooking[]>(
    initial?.flightBookings || INITIAL_FLIGHT_BOOKINGS
  );
  const [applications, setApplications] = useState<Application[]>(
    initial?.applications || INITIAL_APPLICATIONS
  );
  const [conversations, setConversations] = useState<Conversation[]>(
    initial?.conversations || INITIAL_CONVERSATIONS
  );
  const [kb, setKb] = useState<KBEntry[]>(initial?.kb || INITIAL_KB);
  const [staff, setStaff] = useState<StaffAccount[]>(initial?.staff || INITIAL_STAFF);
  const [activeStaff, setActiveStaff] = useState<StaffAccount | null>(null);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>(initial?.auditLog || INITIAL_AUDIT_LOG);
  const [notifications, setNotifications] = useState<NotificationEvent[]>(
    initial?.notifications || INITIAL_NOTIFICATIONS
  );

  // Sync RTL / LTR on document element
  useEffect(() => {
    document.documentElement.dir = getDir(language);
    document.documentElement.lang = language;
  }, [language]);

  // Persist to localStorage (strip large base64 dataUrls if quota gets tight)
  useEffect(() => {
    try {
      const payload = {
        language,
        currency,
        settings,
        visaTypes,
        applicantRules,
        flightBookings,
        applications,
        conversations,
        kb,
        staff,
        auditLog: auditLog.slice(0, 120),
        notifications: notifications.slice(0, 80),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Fallback: strip dataUrl blobs from docs to keep storage responsive
      try {
        const slimApps = applications.map((a) => ({
          ...a,
          documents: a.documents.map((d) => ({ ...d, dataUrl: undefined })),
        }));
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            language,
            currency,
            settings,
            visaTypes,
            applicantRules,
            flightBookings,
            applications: slimApps,
            conversations,
            kb,
            staff,
            auditLog: auditLog.slice(0, 80),
            notifications: notifications.slice(0, 50),
          })
        );
      } catch {
        // Ignore quota error silently
      }
    }
  }, [
    language,
    currency,
    settings,
    visaTypes,
    applicantRules,
    flightBookings,
    applications,
    conversations,
    kb,
    staff,
    auditLog,
    notifications,
  ]);

  const setPage = useCallback((p: PageId) => {
    setPageState(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setLanguage = useCallback((l: Language) => {
    setLanguageState(l);
  }, []);

  const logAudit = useCallback((event: Omit<AuditEvent, 'id' | 'timestamp'>) => {
    setAuditLog((prev) => [
      {
        ...event,
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  }, []);

  const pushNotification = useCallback((n: Omit<NotificationEvent, 'id' | 'timestamp' | 'read'>) => {
    setNotifications((prev) => [
      {
        ...n,
        id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        read: false,
      },
      ...prev,
    ]);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<PlatformSettings>, actor = 'Admin') => {
      setSettings((prev) => ({ ...prev, ...patch }));
      logAudit({
        actorName: actor,
        actorRole: 'admin',
        action: 'CONFIG_UPDATED',
        targetId: 'platform-settings',
        details: `Updated platform settings: ${Object.keys(patch).join(', ')}`,
        severity: 'warning',
      });
    },
    [logAudit]
  );

  const upsertVisaType = useCallback(
    (visa: VisaType, actor = 'Admin') => {
      setVisaTypes((prev) => {
        const exists = prev.some((v) => v.id === visa.id);
        return exists ? prev.map((v) => (v.id === visa.id ? visa : v)) : [visa, ...prev];
      });
      logAudit({
        actorName: actor,
        actorRole: 'admin',
        action: 'CONFIG_UPDATED',
        targetId: visa.id,
        details: `Saved visa product "${visa.name}" (Govt: AED ${visa.govtFeeAED}, Service: AED ${visa.serviceFeeAED}).`,
        severity: 'info',
      });
    },
    [logAudit]
  );

  const deleteVisaType = useCallback(
    (id: string, actor = 'Admin') => {
      setVisaTypes((prev) => prev.filter((v) => v.id !== id));
      logAudit({
        actorName: actor,
        actorRole: 'admin',
        action: 'CONFIG_UPDATED',
        targetId: id,
        details: `Removed visa product ${id}.`,
        severity: 'warning',
      });
    },
    [logAudit]
  );

  const updateApplicantRule = useCallback(
    (rule: ApplicantRule, actor = 'Admin') => {
      setApplicantRules((prev) => prev.map((r) => (r.category === rule.category ? rule : r)));
      logAudit({
        actorName: actor,
        actorRole: 'admin',
        action: 'CONFIG_UPDATED',
        targetId: `rule-${rule.category}`,
        details: `Updated document checklist rules for ${rule.title} (${rule.documents.length} docs).`,
        severity: 'info',
      });
    },
    [logAudit]
  );

  const createApplication = useCallback(
    (appData: Omit<Application, 'id' | 'createdAt' | 'updatedAt' | 'timeline'>): Application => {
      const nextNum = 1044 + applications.length;
      const id = `SFR-2026-${nextNum}`;
      const ts = new Date().toISOString();

      // Detect duplicate passport numbers against existing applications (proposal §7.2!)
      const existingPassports = new Set(
        applications.flatMap((a) => a.travelers.map((t) => t.passportNumber.toUpperCase()))
      );
      const duplicateFlags = appData.travelers
        .filter((t) => t.passportNumber && existingPassports.has(t.passportNumber.toUpperCase()))
        .map((t) => ({
          severity: 'medium' as const,
          code: 'DUPLICATE_PASSPORT',
          message: `Passport ${t.passportNumber.slice(0, 2)}••••${t.passportNumber.slice(-2)} appears in a previous application — verify prior exit/status.`,
        }));

      const newApp: Application = {
        ...appData,
        id,
        riskFlags: [...appData.riskFlags, ...duplicateFlags],
        createdAt: ts,
        updatedAt: ts,
        timeline: [
          {
            status: 'received',
            timestamp: ts,
            note: 'Application submitted online & payment verified via licensed gateway.',
            actor: 'Customer Portal',
          },
        ],
      };
      setApplications((prev) => [newApp, ...prev]);

      logAudit({
        actorName: appData.travelers[0]?.fullName || 'Customer',
        actorRole: 'customer',
        action: 'APP_CREATED',
        targetId: id,
        details: `Submitted ${appData.applicantCategory} application with ${appData.travelers.length} traveler(s) & ${appData.documents.length} document(s).`,
        severity: 'info',
      });

      if (appData.optInEmail) {
        pushNotification({
          channel: 'email',
          recipient: appData.contactEmail,
          subject: `Application Received — ${id}`,
          body: `Thank you ${appData.travelers[0]?.fullName || 'Traveler'}. Your UAE visa application (${id}) has been received and queued for review.`,
          relatedId: id,
        });
      }
      if (appData.optInWhatsApp) {
        pushNotification({
          channel: 'whatsapp',
          recipient: appData.contactPhone,
          subject: `WhatsApp Confirmation — ${id}`,
          body: `Hi! We received your UAE visa application ${id}. Track live status anytime in the Track Status page.`,
          relatedId: id,
        });
      }

      return newApp;
    },
    [applications, logAudit, pushNotification]
  );

  const updateApplicationStatus = useCallback(
    (
      id: string,
      status: ApplicationStatus,
      note: string,
      actor: string,
      actorRole: AuditEvent['actorRole'],
      extra?: { submissionRef?: string; rejectionReason?: string; assignedStaffId?: string }
    ) => {
      const ts = new Date().toISOString();
      let targetApp: Application | undefined;

      setApplications((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          targetApp = a;
          const approvedAt = status === 'approved' ? ts : a.approvedAt;
          const visaExpiresAt =
            status === 'approved'
              ? new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10)
              : a.visaExpiresAt;
          const secureLinkExpiresAt =
            status === 'approved' ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : a.secureLinkExpiresAt;

          return {
            ...a,
            status,
            submissionRef: extra?.submissionRef ?? a.submissionRef,
            rejectionReason: extra?.rejectionReason ?? a.rejectionReason,
            assignedStaffId: extra?.assignedStaffId ?? a.assignedStaffId,
            approvedAt,
            visaExpiresAt,
            secureLinkExpiresAt,
            updatedAt: ts,
            timeline: [...a.timeline, { status, timestamp: ts, note, actor }],
          };
        })
      );

      logAudit({
        actorName: actor,
        actorRole,
        action: 'STATUS_CHANGED',
        targetId: id,
        details: `Moved status to ${status.toUpperCase()}. ${note}`,
        severity: status === 'rejected' ? 'warning' : 'info',
      });

      setTimeout(() => {
        if (targetApp) {
          pushNotification({
            channel: targetApp.optInWhatsApp ? 'whatsapp' : 'email',
            recipient: targetApp.optInWhatsApp ? targetApp.contactPhone : targetApp.contactEmail,
            subject: `Status Update: ${status.replace('_', ' ').toUpperCase()} — ${id}`,
            body: note,
            relatedId: id,
          });
        }
      }, 0);
    },
    [logAudit, pushNotification]
  );

  const addReplacementDocument = useCallback(
    (appId: string, doc: UploadedDoc) => {
      const ts = new Date().toISOString();
      setApplications((prev) =>
        prev.map((a) => {
          if (a.id !== appId) return a;
          return {
            ...a,
            documents: [doc, ...a.documents],
            status: a.status === 'documents_needed' ? 'under_review' : a.status,
            updatedAt: ts,
            timeline: [
              ...a.timeline,
              {
                status: 'under_review',
                timestamp: ts,
                note: `Customer uploaded replacement document: ${doc.label} (${doc.fileName}).`,
                actor: 'Customer Portal',
              },
            ],
          };
        })
      );
      logAudit({
        actorName: 'Customer',
        actorRole: 'customer',
        action: 'DOC_VIEWED',
        targetId: appId,
        details: `Replacement document uploaded securely: ${doc.fileName}.`,
        severity: 'info',
      });
    },
    [logAudit]
  );

  const requestDocumentDeletion = useCallback(
    (appId: string) => {
      setApplications((prev) =>
        prev.map((a) =>
          a.id === appId
            ? {
                ...a,
                deletionRequested: true,
                documents: a.documents.map((d) => ({ ...d, dataUrl: undefined })),
                updatedAt: new Date().toISOString(),
              }
            : a
        )
      );
      logAudit({
        actorName: 'Customer (PDPL Request)',
        actorRole: 'customer',
        action: 'APP_DELETED_REQUEST',
        targetId: appId,
        details: 'Customer submitted PDPL right-to-erasure request for stored identity documents.',
        severity: 'security',
      });
    },
    [logAudit]
  );

  const refreshSecureLink = useCallback(
    (appId: string) => {
      setApplications((prev) =>
        prev.map((a) =>
          a.id === appId
            ? { ...a, secureLinkExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString() }
            : a
        )
      );
      logAudit({
        actorName: 'Customer',
        actorRole: 'customer',
        action: 'DOC_DOWNLOADED',
        targetId: appId,
        details: 'Generated fresh short-lived (15 min) signed e-Visa download link.',
        severity: 'info',
      });
    },
    [logAudit]
  );

  const createFlightBooking = useCallback(
    (data: Omit<FlightBooking, 'id' | 'pnr' | 'createdAt' | 'status'>): FlightBooking => {
      const id = `FLT-2026-${8803 + flightBookings.length}`;
      const pnr = `SF${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const booking: FlightBooking = {
        ...data,
        id,
        pnr,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      };
      setFlightBookings((prev) => [booking, ...prev]);

      logAudit({
        actorName: data.passengers[0]?.fullName || 'Customer',
        actorRole: 'customer',
        action: 'FLIGHT_BOOKED',
        targetId: id,
        details: `Booked ${data.route} (${data.airline}), PNR ${pnr}, Total AED ${data.totalAED}.`,
        severity: 'info',
      });

      pushNotification({
        channel: 'whatsapp',
        recipient: data.contactPhone,
        subject: `Flight E-Ticket Confirmed — ${pnr}`,
        body: `Your genuine ${data.airline} ticket (${data.route}) on ${data.departureDate} is confirmed. PNR: ${pnr}.`,
        relatedId: id,
      });

      return booking;
    },
    [flightBookings.length, logAudit, pushNotification]
  );

  const updateFlightBookingStatus = useCallback(
    (id: string, status: FlightBooking['status'], actor: string) => {
      setFlightBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
      logAudit({
        actorName: actor,
        actorRole: 'support',
        action: 'STATUS_CHANGED',
        targetId: id,
        details: `Flight booking status updated to ${status.toUpperCase()}.`,
        severity: 'info',
      });
    },
    [logAudit]
  );

  const addChatMessage = useCallback(
    (convId: string, msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
      const ts = new Date().toISOString();
      const newMsg: ChatMessage = {
        ...msg,
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: ts,
      };
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          return {
            ...c,
            messages: [...c.messages, newMsg],
            lastCustomerMessageAt: msg.sender === 'customer' ? ts : c.lastCustomerMessageAt,
            unreadCount: msg.sender === 'customer' ? c.unreadCount + 1 : 0,
          };
        })
      );
      if (msg.sender === 'agent') {
        logAudit({
          actorName: msg.authorName,
          actorRole: 'support',
          action: 'WHATSAPP_SENT',
          targetId: convId,
          details: msg.isTemplate
            ? `Sent Meta pre-approved template: ${msg.templateName}`
            : 'Sent WhatsApp/Web inbox reply to customer.',
          severity: 'info',
        });
      }
    },
    [logAudit]
  );

  const createConversationFromWeb = useCallback(
    (customerName: string, initialText: string, linkedAppId?: string): Conversation => {
      const id = `conv-${Date.now()}`;
      const ts = new Date().toISOString();
      const conv: Conversation = {
        id,
        customerName,
        customerPhone: 'Web Chat Visitor',
        language,
        channel: 'web',
        linkedApplicationId: linkedAppId,
        mode: 'human',
        unreadCount: 1,
        lastCustomerMessageAt: ts,
        status: 'escalated',
        tags: ['AI Handover', 'Web Chat'],
        messages: [
          {
            id: `m-${Date.now()}`,
            sender: 'customer',
            authorName: customerName,
            text: initialText,
            timestamp: ts,
            channel: 'web',
          },
          {
            id: `m-${Date.now() + 1}`,
            sender: 'system',
            authorName: 'AI Policy Guard',
            text: 'Conversation escalated from Website AI Assistant to Human Shared Inbox.',
            timestamp: ts,
            channel: 'web',
          },
        ],
      };
      setConversations((prev) => [conv, ...prev]);
      logAudit({
        actorName: 'AI Policy Guard',
        actorRole: 'system',
        action: 'AI_HANDOVER',
        targetId: id,
        details: `Website visitor "${customerName}" escalated to Shared Inbox.`,
        severity: 'warning',
      });
      return conv;
    },
    [language, logAudit]
  );

  const updateConversation = useCallback((convId: string, patch: Partial<Conversation>) => {
    setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, ...patch } : c)));
  }, []);

  const upsertKB = useCallback(
    (entry: KBEntry, actor = 'Admin') => {
      setKb((prev) => {
        const exists = prev.some((e) => e.id === entry.id);
        return exists ? prev.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...prev];
      });
      logAudit({
        actorName: actor,
        actorRole: 'admin',
        action: 'KB_UPDATED',
        targetId: entry.id,
        details: `Updated AI Knowledge Base article: "${entry.question}".`,
        severity: 'info',
      });
    },
    [logAudit]
  );

  const deleteKB = useCallback(
    (id: string, actor = 'Admin') => {
      setKb((prev) => prev.filter((e) => e.id !== id));
      logAudit({
        actorName: actor,
        actorRole: 'admin',
        action: 'KB_UPDATED',
        targetId: id,
        details: `Deleted AI Knowledge Base article ${id}.`,
        severity: 'warning',
      });
    },
    [logAudit]
  );

  const addStaffAccount = useCallback(
    (account: StaffAccount, actor = 'Owner Setup') => {
      setStaff((prev) => {
        const exists = prev.some((x) => x.email.toLowerCase() === account.email.toLowerCase());
        return exists
          ? prev.map((x) => (x.email.toLowerCase() === account.email.toLowerCase() ? account : x))
          : [...prev, account];
      });
      logAudit({
        actorName: actor,
        actorRole: 'admin',
        action: 'CONFIG_UPDATED',
        targetId: account.id,
        details: `Created staff account "${account.name}" (${account.email}) with role ${account.role.toUpperCase()}.`,
        severity: 'security',
      });
    },
    [logAudit]
  );

  const updateStaffAccount = useCallback((s: StaffAccount) => {
    setStaff((prev) => prev.map((x) => (x.id === s.id ? s : x)));
  }, []);

  const removeStaffAccount = useCallback(
    (id: string, actor = 'Admin') => {
      const target = staff.find((x) => x.id === id);
      if (target) {
        removeVaultCredential(target.email);
        logAudit({
          actorName: actor,
          actorRole: 'admin',
          action: 'CONFIG_UPDATED',
          targetId: id,
          details: `Removed staff account "${target.name}" (${target.email}) and revoked credentials.`,
          severity: 'security',
        });
      }
      setStaff((prev) => prev.filter((x) => x.id !== id));
    },
    [staff, logAudit]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    clearAuthVault();
    setSettings(INITIAL_SETTINGS);
    setVisaTypes(INITIAL_VISA_TYPES);
    setApplicantRules(INITIAL_APPLICANT_RULES);
    setFlightBookings(INITIAL_FLIGHT_BOOKINGS);
    setApplications(INITIAL_APPLICATIONS);
    setConversations(INITIAL_CONVERSATIONS);
    setKb(INITIAL_KB);
    setStaff(INITIAL_STAFF);
    setAuditLog(INITIAL_AUDIT_LOG);
    setNotifications(INITIAL_NOTIFICATIONS);
    setActiveStaff(null);
  }, []);

  // Automatic idle session timeout (15 min) for signed-in staff/admin
  useEffect(() => {
    if (!activeStaff) return;
    let timer: ReturnType<typeof setTimeout>;
    const resetIdle = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        logAudit({
          actorName: activeStaff.name,
          actorRole: activeStaff.role,
          action: 'LOGIN_LOCKOUT',
          targetId: activeStaff.id,
          details: 'Session automatically locked after 15 minutes of inactivity.',
          severity: 'security',
        });
        setActiveStaff(null);
      }, IDLE_TIMEOUT_MS);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));
    resetIdle();
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetIdle));
    };
  }, [activeStaff, logAudit]);

  return (
    <StoreContext.Provider
      value={{
        page,
        setPage,
        language,
        setLanguage,
        currency,
        setCurrency,
        trackRefPrefill,
        setTrackRefPrefill,
        applyPrefill,
        setApplyPrefill,
        aiOpen,
        setAiOpen,
        notifOpen,
        setNotifOpen,
        securityModalOpen,
        setSecurityModalOpen,
        photoGuideOpen,
        setPhotoGuideOpen,
        settings,
        updateSettings,
        visaTypes,
        upsertVisaType,
        deleteVisaType,
        applicantRules,
        updateApplicantRule,
        extras,
        flightOffers,
        flightBookings,
        createFlightBooking,
        updateFlightBookingStatus,
        applications,
        createApplication,
        updateApplicationStatus,
        addReplacementDocument,
        requestDocumentDeletion,
        refreshSecureLink,
        conversations,
        addChatMessage,
        createConversationFromWeb,
        updateConversation,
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
        notifications,
        markAllNotificationsRead,
        pushNotification,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
