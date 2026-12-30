import { Application, KBEntry, VisaType, Currency } from '../types';
import { formatMoney } from './currency';

const SENSITIVE_KEYWORDS = [
  'reject',
  'rejection',
  'refused',
  'refund',
  'complaint',
  'angry',
  'scam',
  'lawyer',
  'human',
  'agent',
  'person',
  'speak to',
  'call me',
  'overstay fine',
  'ban',
  'blacklisted',
];

export interface AIReplyResult {
  text: string;
  needsHandover: boolean;
  sourceLabel?: string;
}

/**
 * Grounded AI Assistant engine:
 * Answers strictly from the live Admin-controlled Knowledge Base, live Visa Catalog,
 * and verified application reference lookup. Never guarantees approval.
 */
export function generateGroundedReply(
  userQuery: string,
  kb: KBEntry[],
  visas: VisaType[],
  applications: Application[],
  currency: Currency
): AIReplyResult {
  const q = userQuery.toLowerCase().trim();

  // 1. Check sensitive handover triggers first (proposal §4.4 & §7.3)
  if (SENSITIVE_KEYWORDS.some((w) => q.includes(w))) {
    return {
      text:
        'This sounds like a sensitive request where a trained specialist should help you directly. I cannot approve visas, promise outcomes, or issue refunds. Would you like me to hand this conversation to our team in the Shared Inbox right now?',
      needsHandover: true,
      sourceLabel: 'Escalation Policy Rule',
    };
  }

  // 2. Check application reference lookup (e.g. SFR-2026-1042)
  const refMatch = userQuery.toUpperCase().match(/SFR-\d{4}-\d{3,5}/);
  if (refMatch) {
    const app = applications.find((a) => a.id === refMatch[0]);
    if (app) {
      const statusText = app.status.replace('_', ' ').toUpperCase();
      return {
        text: `I found reference ${app.id}. Current status: ${statusText}. ${
          app.status === 'approved'
            ? 'Your secure e-Visa download link is available on the Track Status page.'
            : app.status === 'documents_needed'
            ? 'Action needed: please upload replacement documents using the secure upload link in Track Status.'
            : app.status === 'rejected'
            ? 'Since this involves a rejection, please let me connect you to a human specialist to review your options.'
            : 'Our team is reviewing/processing it and will alert you once updated.'
        } (For privacy, I never share passport numbers or other customers’ data here.)`,
        needsHandover: app.status === 'rejected',
        sourceLabel: 'Verified Reference Lookup',
      };
    }
    return {
      text: `I could not find an application with reference ${refMatch[0]}. Please double-check the reference ID or ask to speak with a team member.`,
      needsHandover: false,
    };
  }

  // 3. Live fee / pricing lookup
  if (
    q.includes('price') ||
    q.includes('fee') ||
    q.includes('cost') ||
    q.includes('how much') ||
    q.includes('30 day') ||
    q.includes('30-day') ||
    q.includes('60 day') ||
    q.includes('60-day') ||
    q.includes('transit')
  ) {
    const active = visas.filter((v) => v.active);
    const list = active
      .slice(0, 5)
      .map(
        (v) =>
          `• ${v.name}: ${formatMoney(v.govtFeeAED + v.serviceFeeAED, currency)} (${v.processingHours})`
      )
      .join('\n');
    return {
      text: `Here are our current live UAE visa fees (govt + service fee before optional express/VAT):\n${list}\n\nNote: Final approval is decided solely by UAE authorities.`,
      needsHandover: false,
      sourceLabel: 'Live Visa Catalog',
    };
  }

  // 4. Score approved KB entries
  let best: KBEntry | null = null;
  let bestScore = 0;

  for (const entry of kb) {
    if (!entry.active) continue;
    let score = 0;
    for (const kw of entry.keywords) {
      if (q.includes(kw.toLowerCase())) score += 2;
    }
    const qWords = entry.question.toLowerCase().split(/\W+/);
    for (const w of qWords) {
      if (w.length > 3 && q.includes(w)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (best && bestScore >= 2) {
    return {
      text: best.answer,
      needsHandover: false,
      sourceLabel: `Approved KB: ${best.category.replace('_', ' ')}`,
    };
  }

  // 5. Fallback: strictly refuse to invent rules, offer handover!
  return {
    text:
      'I only answer from our team’s approved UAE visa knowledge base so I never guess or invent rules. I am not completely sure about that specific question — would you like me to hand this chat over to a human visa specialist?',
    needsHandover: true,
    sourceLabel: 'Safe Fallback Guard',
  };
}

/**
 * Generates tailored draft customer messages for staff approval (proposal §7.1).
 */
export function draftStaffMessage(app: Application): string {
  const firstName = app.travelers[0]?.fullName.split(' ')[0] || 'Traveler';
  if (app.status === 'documents_needed') {
    const flagLines =
      app.riskFlags.length > 0
        ? app.riskFlags.map((f) => `- ${f.message}`).join('\n')
        : '- Please upload a clearer replacement scan of your passport bio page.';
    return `Hello ${firstName},\n\nThank you for applying with SafarUAE (Ref: ${app.id}). Before we submit your file through our official channel, please fix the following:\n${flagLines}\n\nFor your privacy, please upload securely using your Track Status page rather than sending documents directly in chat.\n\nWarm regards,\nSafarUAE Review Team`;
  }
  if (app.status === 'approved') {
    return `Congratulations ${firstName}!\n\nYour UAE visa application (${app.id}, Ref: ${
      app.submissionRef || 'Official'
    }) has been approved by the authorities. You can download your e-Visa using the short-lived secure link inside your Track Status page.\n\nHave a safe journey to the UAE!\nSafarUAE Team`;
  }
  if (app.status === 'rejected') {
    return `Hello ${firstName},\n\nWe have received an update on application ${app.id}. Unfortunately, the authority did not approve it this time.${
      app.rejectionReason ? `\nReason provided: ${app.rejectionReason}` : ''
    }\n\nPlease remember government fees are non-refundable once submitted, but our team can review your documents and help you reapply with a discounted agency service fee. Reply anytime to speak with a specialist.\n\nSafarUAE Team`;
  }
  if (app.status === 'submitted') {
    return `Hello ${firstName},\n\nYour verified application (${app.id}) has been submitted via our licensed channel${
      app.submissionRef ? ` (Ref: ${app.submissionRef})` : ''
    }. We will notify you immediately once the authorities issue a decision.\n\nSafarUAE Team`;
  }
  return `Hello ${firstName},\n\nWe are currently reviewing your application (${app.id}) and will share an update shortly. Reply here if you have any questions.\n\nSafarUAE Team`;
}
