# SafarUAE — UAE Visit Visa & Flight Tickets Web Platform

A responsive, **website-only** implementation of the *UAE Visa and Tickets Platform: Solution Proposal* (no mobile app included). Built with **React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons, and Recharts**.

## Run Locally

```bash
cd "C:\Users\Sania\Desktop\UAE Visa"
npm install
npm run dev
```

Open the local URL printed by Vite (default: `http://localhost:5173`).

## What Is Included

### 1. Customer Website
- **Home Page**: Luxury UAE editorial design, interactive **Instant Visa & Document Finder**, live Admin-managed visa catalog, 8-step customer journey, **Family & Group Cost Estimator** (extra), **Visa Expiry & Overstay Fine Estimator** (extra), flights & travel extras showcase, and honest security commitments.
- **Multilingual + Full RTL**: Switch between English, **Arabic (full RTL layout)**, Hindi, Urdu (RTL), Russian, and Chinese.
- **Multi-Currency Display** (extra): Toggle prices seamlessly between `AED`, `USD`, `INR`, `GBP`, `EUR`, and `PKR`.
- **7-Step Visa Application Wizard**:
  1. Choose visa type + optional Express Priority queue
  2. Adaptive traveler selector (Single, Couple, Child/Infant, Family, Group, Special Case)
  3. Details entry + sample **AI Passport OCR Preview** with manual customer confirmation + shared family/group trip info reuse
  4. Dynamic document checklist with **real client-side HTML5 Canvas image quality analyzer** (blur/sharpness, brightness, resolution, aspect ratio, plain white background check for photos, and MIME/size security validation) + Group bulk upload
  5. Link genuine flight booking & optional Travel Extras (Insurance, Airport Transfer, Desert Safari, Hotel voucher)
  6. **Before-You-Submit AI Consistency Check** (passport < 6 months, trip duration vs visa limit, missing docs, unconfirmed OCR) + UAE PDPL & Refund Policy consents + Email/SMS/WhatsApp opt-ins
  7. Simulated licensed PCI-DSS payment gateway checkout
- **Flight Ticket Booking**: One-way, return, and multi-city search; stops filter; **reuse passenger details from a visa application**; baggage/seat/meal add-ons; **Check Existing Ticket** compatibility validator; genuine-booking policy.
- **Track Status & Result Delivery**: Sample refs (`SFR-2026-1042`, `SFR-2026-1041`, `SFR-2026-1039`, `SFR-2026-1034`), plain-language timeline, document re-upload when `Documents Needed`, **short-lived (15-min) secure e-Visa download preview & print**, **Rejection Helper**, **Expiry Reminder & Extension quote**, and **PDPL document deletion request**.
- **Grounded AI Visa Assistant (Floating Drawer)**: Answers strictly from the Admin-editable Knowledge Base and live visa fees, supports simulated voice notes, never guarantees visa approval, and escalates sensitive topics directly into the **Staff Shared Inbox**.

### 2. Staff & Agent Dashboard (Hardened Password + Masked 2FA)
- **No visible or default OTP codes**: first-time secure enrollment lets you create a strong password (10+ chars, upper/lower/number/symbol) and enroll either a real **RFC 6238 Authenticator App (TOTP)** or a **private 6-digit PIN** — stored only as salted SHA-256 hashes.
- Persistent brute-force lockout (5 failed attempts → 5-minute cooldown), **15-minute idle session auto-lock**, role-based access control (`admin`, `reviewer`, `support`, `finance`), and full audit logging.
- **Applications Queue**: Search/filter, CSV export, sensitive field masking/unmasking (RBAC + audit-logged!), **AI Staff Summary**, status transitions, **AI Draft Customer Message** generator.
- **WhatsApp Shared Inbox**: Unified inbox with **24-hour Meta Policy Window timer**, pre-approved WhatsApp templates when outside 24h, **Take Over / Hand Back to AI**, private internal notes, and **Linked Customer Application side-card**.
- **Flight Bookings Manager**: View PNRs, agency markup, and update booking status.

### 3. Admin Panel
- **Analytics & Insights** (Recharts): Rejection reasons chart + seasonal demand forecast for visas & flights.
- **Visas & Pricing Manager**: Create, edit, toggle active/inactive — updates Customer Website & AI live!
- **Applicant Types & Document Rules Builder**: Dynamically add document requirements per category.
- **AI Knowledge Base Manager**: Add/delete approved Q&A pairs that ground the AI assistant.
- **Staff Accounts & RBAC**, **Security Audit Log** (with CSV export), and **Policies & Brand Settings**.

## Demo Scope Note
All data, simulated payments, OCR sample scans, e-Visa PDF preview, and Meta WhatsApp policy flows run locally inside your browser using `localStorage` so you can test the entire end-to-end journey immediately without external keys. For production deployment, connect a hardened backend (encrypted database + private S3/GCS UAE region storage + malware scanner + real OCR/AI provider + licensed UAE payment gateway + official Meta WhatsApp Business Platform API + independent penetration test).
