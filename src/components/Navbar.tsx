import React, { useState } from 'react';
import {
  Bell,
  Globe,
  Menu,
  X,
  ShieldCheck,
  Plane,
  FileText,
  Search,
  LayoutDashboard,
  Settings,
  Compass,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { LANGUAGES, t } from '../utils/i18n';
import { CURRENCY_RATES } from '../utils/currency';
import { Currency, Language, PageId } from '../types';

export const Navbar: React.FC = () => {
  const {
    page,
    setPage,
    language,
    setLanguage,
    currency,
    setCurrency,
    settings,
    notifications,
    setNotifOpen,
    conversations,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadInbox = conversations.reduce((s, c) => s + c.unreadCount, 0);

  const navItems: { id: PageId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: t(language, 'nav_home'), icon: <Compass className="h-4 w-4" /> },
    { id: 'apply', label: t(language, 'nav_apply'), icon: <FileText className="h-4 w-4" /> },
    { id: 'flights', label: t(language, 'nav_flights'), icon: <Plane className="h-4 w-4" /> },
    { id: 'track', label: t(language, 'nav_track'), icon: <Search className="h-4 w-4" /> },
  ];

  const portalItems: { id: PageId; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'staff',
      label: t(language, 'nav_staff'),
      icon: <LayoutDashboard className="h-3.5 w-3.5" />,
      badge: unreadInbox,
    },
    {
      id: 'admin',
      label: t(language, 'nav_admin'),
      icon: <Settings className="h-3.5 w-3.5" />,
    },
  ];

  const handleNav = (id: PageId) => {
    setPage(id);
    setMobileOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-sand-200/90 glass-light">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          onClick={() => handleNav('home')}
          className="group flex items-center gap-2.5 text-start focus:outline-none"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-gold-400 shadow-card transition-transform group-hover:scale-105">
            <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
              <path
                d="M16 4L26 10V22L16 28L6 22V10L16 4Z"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M10 17.5L16 11L22 17.5M12.5 20.5H19.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg font-bold tracking-tight text-navy-900">
                {settings.brandName}
              </span>
              <span className="hidden rounded-full bg-emerald-700/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline-flex items-center gap-0.5">
                <ShieldCheck className="h-2.5 w-2.5" /> Verified
              </span>
            </div>
            <p className="text-[11px] font-medium text-navy-700/70">UAE Visa &amp; Flights Desk</p>
          </div>
        </button>

        {/* Primary desktop nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
                page === item.id
                  ? 'bg-navy-900 text-sand-50 shadow-sm'
                  : 'text-navy-800 hover:bg-sand-100'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Right utilities */}
        <div className="flex items-center gap-2">
          {/* Currency */}
          <select
            aria-label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
            className="hidden rounded-lg border border-sand-200 bg-white px-2 py-1.5 text-xs font-semibold text-navy-900 outline-none hover:border-gold-400 focus:border-gold-500 sm:block"
          >
            {(Object.keys(CURRENCY_RATES) as Currency[]).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Language (LTR/RTL) */}
          <div className="hidden items-center gap-1 rounded-lg border border-sand-200 bg-white px-2 py-1 sm:flex">
            <Globe className="h-3.5 w-3.5 text-gold-600" />
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-transparent text-xs font-semibold text-navy-900 outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
          </div>

          {/* Notification Outbox */}
          <button
            onClick={() => setNotifOpen(true)}
            title="Notifications Outbox (Email / SMS / WhatsApp)"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-sand-200 bg-white text-navy-800 transition hover:border-gold-400 hover:text-navy-900"
          >
            <Bell className="h-4 w-4" />
            {unreadNotifs > 0 && (
              <span className="absolute -end-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-navy-950">
                {unreadNotifs}
              </span>
            )}
          </button>

          {/* Staff / Admin Switcher */}
          <div className="hidden items-center gap-1 rounded-xl border border-sand-200 bg-sand-100/80 p-1 md:flex">
            {portalItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`relative flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  page === item.id
                    ? 'bg-gold-500 text-navy-950 shadow-sm'
                    : 'text-navy-800 hover:bg-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="ms-0.5 rounded-full bg-navy-900 px-1.5 py-0 text-[10px] font-bold text-gold-300">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-sand-200 bg-white text-navy-900 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-sand-200 bg-white px-4 py-4 shadow-elevated lg:hidden">
          <div className="grid gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                  page === item.id ? 'bg-navy-900 text-white' : 'text-navy-800 hover:bg-sand-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-sand-200 pt-3">
            {portalItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  page === item.id
                    ? 'border-gold-500 bg-gold-500 text-navy-950'
                    : 'border-sand-200 bg-sand-50 text-navy-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2 border-t border-sand-200 pt-3">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="flex-1 rounded-lg border border-sand-200 bg-sand-50 px-2.5 py-2 text-xs font-semibold"
            >
              {(Object.keys(CURRENCY_RATES) as Currency[]).map((c) => (
                <option key={c} value={c}>
                  {c} — {CURRENCY_RATES[c].label}
                </option>
              ))}
            </select>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="flex-1 rounded-lg border border-sand-200 bg-sand-50 px-2.5 py-2 text-xs font-semibold"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
};
