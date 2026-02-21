# B2B Nexus Suite

Production-ready B2B multi-vendor wholesale platform with role-based dashboards (Admin/Vendor/Customer), RFQ/quotes, adaptive pricing, supply-chain tracking, contracts, analytics, and real-time collaboration.

## Key Features

- **Role-Based Dashboards**: Admin, Vendor, and Customer dashboards with protected routes and role redirects.
- **Adaptive Pricing Engine**: Tiered/loyalty/seasonal/promotional rules with margin controls and approvals.
- **RFQ / Quote System**: Multi-stakeholder RFQs, vendor quote submission, side-by-side comparison with landed cost.
- **Supply Chain Tracking**: 13-stage milestone tracking, QC status, batch traceability, CO₂ footprint.
- **Contract Management**: Versioning, renewals (90/60/30), e-sign workflow with IP tracking.
- **Payments & Finance**: Stripe intents + multiple payment methods, invoices, credit limits, multi-currency.
- **Search & Discovery**: Filtering, sorting, pagination, autocomplete, recommendations, compare, wishlist.
- **Communication**: Real-time chat, tickets/support, notifications (email + in-app), unread tracking.
- **Security & Audit**: JWT auth, role-based authorization, audit logs with severity/compliance flags.

## Tech Stack

- **Backend**: Node.js + Express, MongoDB (Mongoose), Socket.IO
- **Frontend**: Next.js (App Router) + TypeScript + Tailwind

## Repository Structure

- `backend/` — Express API + Socket.IO server
- `frontend/` — Next.js web app
- `role-based-dashboard/` — Additional dashboard app (TypeScript)

## Quick Start

### 1) Backend

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

### 2) Frontend

```bash
cd frontend
npm install
copy .env.local.example .env.local
npm run dev
```

## Documentation

- `COMPLETE_FEATURE_SUMMARY.md`
- `FEATURES_IMPLEMENTATION_SUMMARY.md`
- `DASHBOARD_DOCUMENTATION.md`
- `INTEGRATION_API_DOCUMENTATION.md`
- `PERFORMANCE_SEO_DOCUMENTATION.md`
- `SEARCH_CONFIGURATION.md`
