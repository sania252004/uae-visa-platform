export type Language = 'en' | 'ar' | 'hi' | 'ur' | 'ru' | 'zh';
export type Currency = 'AED' | 'USD' | 'INR' | 'GBP' | 'EUR' | 'PKR';

export type PageId = 'home' | 'apply' | 'flights' | 'track' | 'staff' | 'admin';

export type ApplicantCategory =
  | 'adult'
  | 'couple'
  | 'child'
  | 'family'
  | 'group'
  | 'special';

export type ApplicationStatus =
  | 'received'
  | 'under_review'
  | 'documents_needed'
  | 'submitted'
  | 'approved'
  | 'rejected';

export type StaffRole = 'admin' | 'reviewer' | 'support' | 'finance';

export interface VisaType {
  id: string;
  name: string;
  nameAr: string;
  shortTag: string;
  durationDays: number;
  validityDays: number;
  entryType: 'single' | 'multiple' | 'transit';
  govtFeeAED: number;
  serviceFeeAED: number;
  expressFeeAED: number;
  processingHours: string;
  extendable: boolean;
  popular?: boolean;
  active: boolean;
  description: string;
  descriptionAr: string;
  highlights: string[];
}

export interface DocumentRequirement {
  id: string;
  label: string;
  labelAr: string;
  required: boolean;
  type: 'passport' | 'photo' | 'flight' | 'hotel' | 'marriage' | 'birth' | 'sponsor' | 'other';
  hint: string;
}

export interface ApplicantRule {
  category: ApplicantCategory;
  title: string;
  titleAr: string;
  description: string;
  documents: DocumentRequirement[];
  requiresGuardian?: boolean;
  minTravelers?: number;
  maxTravelers?: number;
}

export interface QualityReport {
  overall: 'pass' | 'warning' | 'fail';
  score: number; // 0-100
  sharpness: number;
  brightness: number;
  backgroundScore?: number;
  width: number;
  height: number;
  fileSizeKB: number;
  issues: string[];
  tips: string[];
  checkedAt: string;
}

export interface UploadedDoc {
  id: string;
  docType: DocumentRequirement['type'];
  label: string;
  fileName: string;
  mimeType: string;
  sizeKB: number;
  dataUrl?: string;
  status: 'verified' | 'flagged' | 'needs_replacement' | 'pending';
  quality?: QualityReport;
  uploadedAt: string;
  travelerId?: string;
}

export interface Traveler {
  id: string;
  isPrimary: boolean;
  role: 'adult' | 'spouse' | 'child' | 'member';
  fullName: string;
  passportNumber: string;
  nationality: string;
  dateOfBirth: string;
  passportExpiry: string;
  gender: 'M' | 'F' | 'X';
  guardianName?: string;
  aiExtracted?: boolean;
  confirmedByCustomer?: boolean;
}

export interface StatusEvent {
  status: ApplicationStatus;
  timestamp: string;
  note: string;
  actor: string;
}

export interface RiskFlag {
  severity: 'high' | 'medium' | 'low';
  code: string;
  message: string;
}

export interface Application {
  id: string; // e.g., SFR-2026-1042
  visaTypeId: string;
  applicantCategory: ApplicantCategory;
  expressProcessing: boolean;
  travelers: Traveler[];
  contactEmail: string;
  contactPhone: string;
  preferredLanguage: Language;
  travelStartDate: string;
  travelEndDate: string;
  arrivalAirport: string;
  accommodation: string;
  sponsorDetails?: string;
  specialNotes?: string;
  linkedFlightBookingId?: string;
  selectedExtras: string[];
  documents: UploadedDoc[];
  status: ApplicationStatus;
  submissionRef?: string;
  authorityNote?: string;
  rejectionReason?: string;
  assignedStaffId?: string;
  payment: {
    govtFeeAED: number;
    serviceFeeAED: number;
    expressFeeAED: number;
    extrasFeeAED: number;
    flightFeeAED: number;
    vatAED: number;
    totalAED: number;
    currency: Currency;
    paid: boolean;
    transactionRef: string;
    paidAt: string;
    method: string;
  };
  consentPDPL: boolean;
  consentRefundPolicy: boolean;
  optInWhatsApp: boolean;
  optInSMS: boolean;
  optInEmail: boolean;
  riskFlags: RiskFlag[];
  timeline: StatusEvent[];
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  visaExpiresAt?: string;
  retentionDeleteAfterDays: number;
  deletionRequested?: boolean;
  secureLinkExpiresAt?: string;
}

export interface FlightOffer {
  id: string;
  airline: string;
  airlineCode: string;
  flightNumber: string;
  from: string;
  fromCity: string;
  to: string;
  toCity: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  stops: number;
  stopCity?: string;
  baggageKg: number;
  cabin: 'Economy' | 'Business';
  baseFareAED: number;
  refundable: boolean;
  seatsLeft: number;
}

export interface FlightBooking {
  id: string; // e.g., FLT-2026-8801
  pnr: string;
  tripType: 'one-way' | 'return' | 'multi-city';
  offerId: string;
  returnOfferId?: string;
  airline: string;
  route: string;
  departureDate: string;
  returnDate?: string;
  passengers: { fullName: string; passportNumber: string; nationality: string }[];
  contactEmail: string;
  contactPhone: string;
  linkedApplicationId?: string;
  addOns: {
    extraBaggage: boolean;
    seatSelection: boolean;
    specialMeal: boolean;
  };
  baseFareAED: number;
  markupAED: number;
  addOnsAED: number;
  totalAED: number;
  status: 'confirmed' | 'change_requested' | 'cancelled';
  createdAt: string;
}

export interface TravelExtra {
  id: string;
  name: string;
  nameAr: string;
  category: 'insurance' | 'transfer' | 'hotel' | 'tour';
  priceAED: number;
  unit: 'per traveler' | 'per booking';
  description: string;
  badge?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'ai' | 'agent' | 'system' | 'internal_note';
  authorName: string;
  text: string;
  timestamp: string;
  channel: 'whatsapp' | 'web';
  isTemplate?: boolean;
  templateName?: string;
  isVoiceNote?: boolean;
  attachmentLabel?: string;
}

export interface Conversation {
  id: string;
  customerName: string;
  customerPhone: string;
  language: Language;
  channel: 'whatsapp' | 'web';
  linkedApplicationId?: string;
  assignedAgentId?: string;
  mode: 'ai' | 'human';
  unreadCount: number;
  lastCustomerMessageAt: string; // ISO string for 24h Meta policy window
  messages: ChatMessage[];
  status: 'open' | 'escalated' | 'resolved';
  tags: string[];
}

export interface KBEntry {
  id: string;
  question: string;
  answer: string;
  category: 'visa_rules' | 'documents' | 'fees' | 'flights' | 'policy' | 'security';
  keywords: string[];
  active: boolean;
  updatedAt: string;
}

export interface StaffAccount {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  twoFactorEnabled: boolean;
  canUnmaskSensitive: boolean;
  active: boolean;
  lastLogin: string;
  handledCount: number;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: StaffRole | 'customer' | 'system';
  action:
    | 'DOC_VIEWED'
    | 'DOC_DOWNLOADED'
    | 'FIELD_UNMASKED'
    | 'STATUS_CHANGED'
    | 'APP_CREATED'
    | 'APP_DELETED_REQUEST'
    | 'CONFIG_UPDATED'
    | 'KB_UPDATED'
    | 'LOGIN_2FA'
    | 'LOGIN_LOCKOUT'
    | 'WHATSAPP_SENT'
    | 'FLIGHT_BOOKED'
    | 'AI_HANDOVER';
  targetId: string;
  details: string;
  severity: 'info' | 'warning' | 'security';
}

export interface NotificationEvent {
  id: string;
  timestamp: string;
  channel: 'whatsapp' | 'email' | 'sms';
  recipient: string;
  subject: string;
  body: string;
  relatedId?: string;
  read: boolean;
}

export interface PlatformSettings {
  brandName: string;
  supportPhone: string;
  supportEmail: string;
  agencyLicenseNo: string;
  flightMarkupPercent: number;
  vatPercent: number;
  dataRetentionDays: number;
  overstayGraceDays: number;
  overstayDailyFineAED: number;
  refundPolicyText: string;
  amendmentPolicyText: string;
  dataRegion: string;
  whatsappVerified: boolean;
}
