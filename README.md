# Ridezo

Ridezo is a full-stack carpooling and daily commute ride-sharing web app built with **NestJS**, **React**, **TypeScript**, **MongoDB**, **Redis**, and **Socket.IO**. It connects drivers with empty seats to daily commuters and intercity passengers, with real-time messaging, live trip tracking, and a dedicated admin portal.

---

## What's Built

- **Auth & Verification** — Email/password login, email & password-reset OTPs, Google OAuth, Argon2 hashing, and JWT with Redis refresh-token rotation. Includes driver eKYC and vehicle document uploads (AWS S3) with Tesseract OCR validation.
- **Vehicle Management & OCR Verification** — Add, edit, and manage vehicles with AWS S3 document and photo uploads, Tesseract OCR extraction/validation of registration numbers and document expiry dates, and admin document/vehicle approval flows.
- **Rides, Bookings & Recurring Commutes** — Geospatial ride search (`2dsphere`), intermediate stopovers, seat reservation and approval/cancel flows, plus recurring weekday commute schedules powered by a Cron job with a Redis distributed lock.
- **Real-Time Chat & Notifications** — Authenticated Socket.IO gateway for 1-to-1 ride messaging (typing indicators, live read receipts, online status) and instant in-app notifications.
- **Active Trip & Live GPS Tracking** — Start/complete trip lifecycle, live driver GPS streaming over Socket.IO with Redis caching and throttled MongoDB snapshots, and a dark Leaflet map with OSRM road routes, live speed, and dynamic ETA.
- **Safety & SOS** — Emergency SOS alerts with live location, "I'm Safe" check-ins, safety reports, and admin incident resolution.
- **Payments & Refunds** — Razorpay payment gateway checkout, server-side verification, payment history, and refund management.
- **Admin Portal** — Role-protected panel to manage users, eKYC & vehicle approvals, rides, recurring schedules, bookings, and platform notifications.

---

## Architecture

Ridezo is structured as a **modular monolith** on the backend and a **feature-based SPA** on the frontend.

```text
Ridezo/
├── backend/src/
│   ├── common/          # Global exception filter, API response helper, value objects, constants
│   ├── infrastructure/  # Socket.IO gateway, Redis, JWT security, S3 storage, Tesseract OCR
│   └── modules/         # Feature modules (auth, users, vehicles, rides, bookings,
│                        # recurring-rides, chat, notifications, admin)
│                        #   └─ domain / application / infrastructure / presentation
└── frontend/src/
    ├── api/             # Centralized HTTP client with automatic 401 token refresh
    ├── context/         # RealtimeContext (Socket.IO lifecycle, rooms & unread counts)
    ├── components/      # Shared UI & layout components
    └── features/        # Feature-scoped pages, hooks, APIs, and types (user & admin)
```

**Key Design Decisions:**

- **Clean Layering (Backend):** Each NestJS module isolates `domain` (entities, enums, repository interfaces), `application` (use cases & DTOs), `infrastructure` (Mongoose repos, S3, schedulers), and `presentation` (controllers, guards, mappers).
- **Decoupled Real-Time Layer:** Feature modules emit events through an `IRealtimeEmitter` port instead of coupling to Socket.IO, and register room/GPS authorizers on `RealtimeGateway` during `OnModuleInit` to prevent IDOR access without circular dependencies.
- **Redis-First Live Telemetry:** Driver GPS pings cache in Redis (`ride:location:{rideId}`) for instant refresh hydration and broadcast over Socket.IO, while MongoDB `lastKnownLocation` writes are throttled to every 15 seconds.
- **Safe Background Scheduling:** Recurring ride generation uses `@nestjs/schedule` guarded by an atomic Redis lock (`SET NX EX`) so scheduled jobs never run twice across instances.

---

## Tech Stack

- **Backend:** NestJS, TypeScript, MongoDB (Mongoose), Redis (`ioredis`), Socket.IO, Argon2, JWT, Tesseract.js
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Socket.IO Client, Leaflet
- **Services & Maps:** AWS S3, Google OAuth 2.0, Photon (place search), OSRM (routing), CartoDB Dark Matter (map tiles)

---

## Running Locally

**Requirements:** Node.js 20+, MongoDB, Redis, and an AWS S3 bucket.

```bash
# 1. Clone the repo
git clone [https://github.com/](https://github.com/)<your-username>/Ridezo.git
cd Ridezo

# 2. Start the backend
cd backend
npm install
# Configure backend/.env (PORT, FRONTEND_URL, MONGO_URI, REDIS_URL, JWT_*, GOOGLE_*, SMTP_*, AWS_*)
npm run start:dev

# 3. Start the frontend (in a new terminal)
cd frontend
npm install
# Configure frontend/.env (VITE_API_URL, VITE_SOCKET_URL)
npm run dev
```

---

## What's Next

- [ ] **Ratings & Reviews** — Post-trip driver/passenger reviews and moderation tools
- [ ] **Ride Alerts, Support & AI Assistant** — Custom ride alerts, support tickets, and a tool-calling AI ride assistant
- [ ] **Analytics & Deployment** — Admin overview dashboard, E2E testing, and production deployment
