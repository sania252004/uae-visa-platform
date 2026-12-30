import { Currency } from '../types';

export const CURRENCY_RATES: Record<Currency, { rate: number; symbol: string; label: string }> = {
  AED: { rate: 1, symbol: 'AED ', label: 'UAE Dirham' },
  USD: { rate: 0.2723, symbol: '$', label: 'US Dollar' },
  INR: { rate: 22.85, symbol: '₹', label: 'Indian Rupee' },
  GBP: { rate: 0.214, symbol: '£', label: 'British Pound' },
  EUR: { rate: 0.251, symbol: '€', label: 'Euro' },
  PKR: { rate: 75.8, symbol: 'Rs ', label: 'Pakistani Rupee' },
};

export function formatMoney(amountAED: number, currency: Currency): string {
  const info = CURRENCY_RATES[currency] || CURRENCY_RATES.AED;
  const converted = amountAED * info.rate;
  const rounded =
    currency === 'INR' || currency === 'PKR' ? Math.round(converted) : Math.round(converted * 100) / 100;
  return `${info.symbol}${rounded.toLocaleString('en-US', {
    minimumFractionDigits: currency === 'INR' || currency === 'PKR' ? 0 : rounded % 1 === 0 ? 0 : 2,
    maximumFractionDigits: currency === 'INR' || currency === 'PKR' ? 0 : 2,
  })}`;
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function maskPassport(passport: string): string {
  if (!passport) return '—';
  if (passport.length <= 4) return '••••';
  return `${passport.slice(0, 2)}${'•'.repeat(Math.max(3, passport.length - 4))}${passport.slice(-2)}`;
}

export function maskPhone(phone: string): string {
  if (!phone) return '—';
  const digits = phone.replace(/\s+/g, '');
  if (digits.length < 7) return '••••••';
  return `${digits.slice(0, 4)} •••• ${digits.slice(-3)}`;
}

export function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return '—';
  const [local, domain] = email.split('@');
  const visible = local.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export function daysUntil(dateStr: string): number {
  const target = new Date(dateStr);
  if (isNaN(target.getTime())) return 0;
  const diff = target.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function hoursSince(iso: string): number {
  const t = new Date(iso).getTime();
  if (isNaN(t)) return 999;
  return (Date.now() - t) / (1000 * 60 * 60);
}
