import React, { useState, useMemo } from 'react';
import {
  Plane,
  Luggage,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Search,
  Sparkles,
  FileCheck2,
  UserCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatMoney, daysUntil } from '../utils/currency';
import { FlightOffer } from '../types';

export const FlightsPage: React.FC = () => {
  const {
    flightOffers,
    applications,
    settings,
    currency,
    createFlightBooking,
    setPage,
  } = useStore();

  const [tab, setTab] = useState<'search' | 'check'>('search');
  const [tripType, setTripType] = useState<'one-way' | 'return' | 'multi-city'>('return');
  const [fromFilter, setFromFilter] = useState('ALL');
  const [toFilter, setToFilter] = useState('ALL');
  const [depDate, setDepDate] = useState(
    new Date(Date.now() + 16 * 86400 * 1000).toISOString().slice(0, 10)
  );
  const [retDate, setRetDate] = useState(
    new Date(Date.now() + 26 * 86400 * 1000).toISOString().slice(0, 10)
  );
  const [maxStops, setMaxStops] = useState<number>(1);
  const [selectedOffer, setSelectedOffer] = useState<FlightOffer | null>(null);
  const [reuseAppId, setReuseAppId] = useState('');
  const [paxName, setPaxName] = useState('');
  const [paxPassport, setPaxPassport] = useState('');
  const [paxEmail, setPaxEmail] = useState('');
  const [paxPhone, setPaxPhone] = useState('');
  const [addBaggage, setAddBaggage] = useState(false);
  const [addSeat, setAddSeat] = useState(false);
  const [addMeal, setAddMeal] = useState(false);
  const [confirmedPnr, setConfirmedPnr] = useState<string | null>(null);

  // Check existing ticket tab
  const [ticketDep, setTicketDep] = useState(depDate);
  const [ticketRet, setTicketRet] = useState(retDate);
  const [ticketPassportExp, setTicketPassportExp] = useState(
    new Date(Date.now() + 300 * 86400 * 1000).toISOString().slice(0, 10)
  );
  const [ticketVisaLimit, setTicketVisaLimit] = useState(30);

  const origins = useMemo(() => [...new Set(flightOffers.map((f) => f.from))], [flightOffers]);
  const dests = useMemo(() => [...new Set(flightOffers.map((f) => f.to))], [flightOffers]);

  const filtered = useMemo(() => {
    return flightOffers
      .filter((f) => fromFilter === 'ALL' || f.from === fromFilter)
      .filter((f) => toFilter === 'ALL' || f.to === toFilter)
      .filter((f) => f.stops <= maxStops)
      .sort((a, b) => a.baseFareAED - b.baseFareAED);
  }, [flightOffers, fromFilter, toFilter, maxStops]);

  const handleReuseApp = (appId: string) => {
    setReuseAppId(appId);
    const app = applications.find((a) => a.id === appId);
    if (app) {
      const p = app.travelers[0];
      setPaxName(p?.fullName || '');
      setPaxPassport(p?.passportNumber || '');
      setPaxEmail(app.contactEmail);
      setPaxPhone(app.contactPhone);
      setDepDate(app.travelStartDate);
      setRetDate(app.travelEndDate);
    }
  };

  const formatDuration = (mins: number) => `${Math.floor(mins / 60)}h ${mins % 60}m`;

  const tripDays = Math.max(
    1,
    Math.round((new Date(retDate).getTime() - new Date(depDate).getTime()) / 86400000)
  );

  const computePrice = (base: number) => {
    const markup = Math.round((base * settings.flightMarkupPercent) / 100);
    const addOns = (addBaggage ? 135 : 0) + (addSeat ? 35 : 0) + (addMeal ? 25 : 0);
    return { markup, addOns, total: base + markup + addOns };
  };

  const handleBook = () => {
    if (!selectedOffer) return;
    const p = computePrice(selectedOffer.baseFareAED);
    const bk = createFlightBooking({
      tripType,
      offerId: selectedOffer.id,
      airline: selectedOffer.airline,
      route: `${selectedOffer.from} → ${selectedOffer.to}`,
      departureDate: depDate,
      returnDate: tripType === 'return' ? retDate : undefined,
      passengers: [
        {
          fullName: paxName || 'Demo Passenger',
          passportNumber: paxPassport || 'N1234567',
          nationality: 'International',
        },
      ],
      contactEmail: paxEmail || 'traveler@example.com',
      contactPhone: paxPhone || '+971 50 000 0000',
      linkedApplicationId: reuseAppId || undefined,
      addOns: { extraBaggage: addBaggage, seatSelection: addSeat, specialMeal: addMeal },
      baseFareAED: selectedOffer.baseFareAED,
      markupAED: p.markup,
      addOnsAED: p.addOns,
      totalAED: p.total,
    });
    setConfirmedPnr(bk.pnr);
    setSelectedOffer(null);
  };

  // Existing ticket check math
  const checkStayDays = Math.max(
    1,
    Math.round((new Date(ticketRet).getTime() - new Date(ticketDep).getTime()) / 86400000)
  );
  const checkExpDays = daysUntil(ticketPassportExp);
  const checkWarnings: string[] = [];
  if (checkStayDays > ticketVisaLimit) {
    checkWarnings.push(
      `Ticket stay (${checkStayDays} days) exceeds your selected ${ticketVisaLimit}-day visa limit.`
    );
  }
  if (checkExpDays < 180) {
    checkWarnings.push(
      `Passport expires in ${checkExpDays} days — less than the 6-month UAE entry requirement.`
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-[11px] font-bold text-gold-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Genuine Bookings Only • Zero Fake Tickets
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
            Flight Tickets &amp; Visa-Date Check
          </h1>
          <p className="mt-1 text-sm text-navy-700/80">
            Search flights to Dubai &amp; Abu Dhabi, reuse saved visa passenger details, or validate an existing ticket.
          </p>
        </div>

        <div className="flex rounded-xl border border-sand-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setTab('search')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'search' ? 'bg-navy-900 text-gold-300' : 'text-navy-700 hover:bg-sand-50'
            }`}
          >
            Search &amp; Book Flights
          </button>
          <button
            onClick={() => setTab('check')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'check' ? 'bg-navy-900 text-gold-300' : 'text-navy-700 hover:bg-sand-50'
            }`}
          >
            Check Existing Ticket
          </button>
        </div>
      </div>

      {confirmedPnr && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-700" />
            <div>
              <p className="text-sm font-bold">Genuine E-Ticket Confirmed! PNR: {confirmedPnr}</p>
              <p className="text-xs">
                Dispatched to WhatsApp/Email outbox &amp; logged inside Staff Dashboard → Flight Bookings.
              </p>
            </div>
          </div>
          <button
            onClick={() => setPage('staff')}
            className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-gold-300 hover:bg-navy-800"
          >
            View in Staff Dashboard
          </button>
        </div>
      )}

      {tab === 'search' ? (
        <div className="mt-6 space-y-6">
          {/* Search Bar */}
          <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-card">
            <div className="mb-4 flex flex-wrap gap-2">
              {(['one-way', 'return', 'multi-city'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTripType(t)}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold capitalize transition ${
                    tripType === t
                      ? 'bg-navy-900 text-gold-300'
                      : 'bg-sand-100 text-navy-800 hover:bg-sand-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="text-[11px] font-semibold text-navy-800">From</label>
                <select
                  value={fromFilter}
                  onChange={(e) => setFromFilter(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold"
                >
                  <option value="ALL">All Origins</option>
                  {origins.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-navy-800">To (UAE)</label>
                <select
                  value={toFilter}
                  onChange={(e) => setToFilter(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold"
                >
                  <option value="ALL">DXB &amp; AUH</option>
                  {dests.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-navy-800">Departure</label>
                <input
                  type="date"
                  value={depDate}
                  onChange={(e) => setDepDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold"
                />
              </div>
              {tripType === 'return' && (
                <div>
                  <label className="text-[11px] font-semibold text-navy-800">Return</label>
                  <input
                    type="date"
                    value={retDate}
                    onChange={(e) => setRetDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold"
                  />
                </div>
              )}
              <div>
                <label className="text-[11px] font-semibold text-navy-800">Stops Filter</label>
                <select
                  value={maxStops}
                  onChange={(e) => setMaxStops(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold"
                >
                  <option value={0}>Direct Only</option>
                  <option value={1}>Up to 1 Stop</option>
                </select>
              </div>
            </div>

            {tripType === 'return' && tripDays > 30 && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                <Sparkles className="h-4 w-4 text-amber-600" />
                <span>
                  AI Date Check: Your flight stay is {tripDays} days — make sure you hold a 60-day visa (a 30-day visa will not cover these dates!).
                </span>
              </div>
            )}
          </div>

          {/* Flight Results */}
          <div className="space-y-3">
            {filtered.map((offer) => {
              const markup = Math.round((offer.baseFareAED * settings.flightMarkupPercent) / 100);
              const totalWithMarkup = offer.baseFareAED + markup;
              return (
                <div
                  key={offer.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-sand-200 bg-white p-5 shadow-card transition hover:border-gold-400 md:flex-row md:items-center"
                >
                  <div className="flex flex-wrap items-center gap-6">
                    <div className="min-w-[120px]">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-xs font-bold text-gold-400">
                          {offer.airlineCode}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-navy-900">{offer.airline}</p>
                          <p className="text-[11px] text-navy-700/60">{offer.flightNumber}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div>
                        <p className="text-lg font-bold text-navy-900">{offer.departureTime}</p>
                        <p className="text-xs font-semibold text-navy-700">{offer.from}</p>
                      </div>
                      <div className="text-center">
                        <p className="flex items-center gap-1 text-[11px] text-navy-700/70">
                          <Clock className="h-3 w-3" /> {formatDuration(offer.durationMinutes)}
                        </p>
                        <div className="my-1 flex items-center gap-1">
                          <span className="h-0.5 w-10 bg-sand-300" />
                          <Plane className="h-3 w-3 text-gold-600" />
                          <span className="h-0.5 w-10 bg-sand-300" />
                        </div>
                        <p className="text-[10px] font-bold text-emerald-700">
                          {offer.stops === 0 ? 'Direct' : `1 stop (${offer.stopCity})`}
                        </p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-navy-900">{offer.arrivalTime}</p>
                        <p className="text-xs font-semibold text-navy-700">{offer.to}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-2.5 py-1 font-semibold text-navy-800">
                        <Luggage className="h-3 w-3 text-gold-600" /> {offer.baggageKg} kg
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 font-semibold ${
                          offer.refundable
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-sand-100 text-navy-700/70'
                        }`}
                      >
                        {offer.refundable ? 'Refundable' : 'Non-refundable'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-sand-100 pt-3 md:flex-col md:items-end md:border-t-0 md:pt-0">
                    <div className="md:text-end">
                      <p className="font-display text-2xl font-bold text-navy-900">
                        {formatMoney(totalWithMarkup, currency)}
                      </p>
                      <p className="text-[10px] text-navy-700/60">
                        Incl. {settings.flightMarkupPercent}% agency fee • {offer.seatsLeft} seats left
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedOffer(offer)}
                      className="rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-navy-950"
                    >
                      Select Flight
                    </button>
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="rounded-2xl border border-sand-200 bg-white p-10 text-center text-sm text-navy-700">
                No flights match these filters. Try clearing Origin/Destination or allowing 1 stop.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CHECK EXISTING TICKET */
        <div className="mt-6 rounded-2xl border border-sand-200 bg-white p-6 shadow-card">
          <div className="flex items-center gap-2 text-navy-900">
            <FileCheck2 className="h-5 w-5 text-gold-600" />
            <h2 className="font-display text-xl font-bold">
              Existing Flight Ticket Compatibility Check
            </h2>
          </div>
          <p className="mt-1 text-xs text-navy-700/80">
            Already bought your ticket elsewhere? Verify whether your arrival, return, and passport expiry fit your UAE visa rules.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="text-xs font-semibold text-navy-800">Arrival Date</label>
              <input
                type="date"
                value={ticketDep}
                onChange={(e) => setTicketDep(e.target.value)}
                className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-800">Return / Onward Date</label>
              <input
                type="date"
                value={ticketRet}
                onChange={(e) => setTicketRet(e.target.value)}
                className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-800">Passport Expiry</label>
              <input
                type="date"
                value={ticketPassportExp}
                onChange={(e) => setTicketPassportExp(e.target.value)}
                className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-800">Visa Stay Limit</label>
              <select
                value={ticketVisaLimit}
                onChange={(e) => setTicketVisaLimit(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs font-semibold"
              >
                <option value={4}>96-Hour Transit (4 days)</option>
                <option value={14}>14-Day Visa</option>
                <option value={30}>30-Day Visa</option>
                <option value={60}>60-Day Visa</option>
              </select>
            </div>
          </div>

          <div
            className={`mt-5 rounded-xl border p-4 text-xs ${
              checkWarnings.length === 0
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-rose-300 bg-rose-50 text-rose-900'
            }`}
          >
            {checkWarnings.length === 0 ? (
              <p className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4" /> Compatible! Stay ({checkStayDays} days) fits your {ticketVisaLimit}-day visa and passport has {checkExpDays} days validity.
              </p>
            ) : (
              <ul className="space-y-1">
                {checkWarnings.map((w, i) => (
                  <li key={i} className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="h-4 w-4 shrink-0" /> {w}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {selectedOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-elevated">
            <h3 className="font-display text-xl font-bold text-navy-900">
              Complete Flight Booking — {selectedOffer.airline} ({selectedOffer.flightNumber})
            </h3>
            <p className="text-xs text-navy-700/75">
              {selectedOffer.from} → {selectedOffer.to} • {depDate}
            </p>

            {/* Reuse Visa Passenger Details */}
            <div className="mt-4 rounded-xl border border-gold-300 bg-gold-50/70 p-3">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-navy-900">
                <UserCheck className="h-3.5 w-3.5 text-gold-700" /> Reuse Passenger From Visa Application
              </label>
              <select
                value={reuseAppId}
                onChange={(e) => handleReuseApp(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-sand-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="">Enter manually...</option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id} — {a.travelers[0]?.fullName} ({a.travelers[0]?.nationality})
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                value={paxName}
                onChange={(e) => setPaxName(e.target.value)}
                placeholder="Passenger Full Name"
                className="rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
              <input
                value={paxPassport}
                onChange={(e) => setPaxPassport(e.target.value)}
                placeholder="Passport Number"
                className="rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 font-mono text-xs"
              />
              <input
                value={paxEmail}
                onChange={(e) => setPaxEmail(e.target.value)}
                placeholder="Email for e-ticket"
                className="rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
              <input
                value={paxPhone}
                onChange={(e) => setPaxPhone(e.target.value)}
                placeholder="WhatsApp number"
                className="rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-sand-200 px-3 py-1.5">
                <input type="checkbox" checked={addBaggage} onChange={(e) => setAddBaggage(e.target.checked)} />
                +10kg Baggage (+{formatMoney(135, currency)})
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-sand-200 px-3 py-1.5">
                <input type="checkbox" checked={addSeat} onChange={(e) => setAddSeat(e.target.checked)} />
                Seat (+{formatMoney(35, currency)})
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-sand-200 px-3 py-1.5">
                <input type="checkbox" checked={addMeal} onChange={(e) => setAddMeal(e.target.checked)} />
                Meal (+{formatMoney(25, currency)})
              </label>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-sand-200 pt-4">
              <div>
                <p className="text-[11px] text-navy-700/70">Total Payable</p>
                <p className="font-display text-2xl font-bold text-navy-900">
                  {formatMoney(computePrice(selectedOffer.baseFareAED).total, currency)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedOffer(null)}
                  className="rounded-xl border border-sand-200 px-4 py-2.5 text-xs font-bold text-navy-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBook}
                  className="rounded-xl bg-gold-500 px-5 py-2.5 text-xs font-bold text-navy-950 hover:bg-gold-400"
                >
                  Confirm E-Ticket (Demo)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
