# MedFinderZW

Find medicine near you across Zimbabwe. Search by drug name or brand, compare prices, see which pharmacies have it in stock right now, and reserve your pack — all from your phone.

**Stack:** NestJS · Fastify · Prisma · PostgreSQL · Expo · React Native · React Query

---

## Quick Start (5 steps)

```bash
# 1. Create the database
psql -U postgres -c "CREATE DATABASE medfinderzw;"

# 2. Backend — install, migrate & seed
cd backend
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run start:dev          # → http://localhost:3000

# 3. Mobile — install & start (new terminal)
cd ../mobile
npm install
npx expo start             # scan QR with Expo Go, or press i (iOS) / a (Android)
```

The backend and mobile use separate `.env` files (already created).
Swagger UI: [http://localhost:3000/api/docs](http://localhost:3000/api/docs)

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Node.js | 20 LTS | `node -v` |
| npm | 10+ | comes with Node |
| PostgreSQL | 15+ | must be running locally |
| Expo CLI | latest | `npm install -g expo-cli` |
| Expo Go app | latest | install from App Store / Play Store for physical device |

---

## Backend Setup

### Environment

`backend/.env` is pre-configured with your local credentials:

```env
DATABASE_URL="postgresql://postgres:%40malachi4@localhost:5432/medfinderzw?schema=public"
JWT_SECRET="medfinderzw-dev-secret-change-in-production-2025"
JWT_EXPIRES_IN="7d"
PORT=3000
NODE_ENV=development
```

> **Note:** The `@` in the password is percent-encoded as `%40` in the URL. PostgreSQL connection strings require this encoding for special characters.

### Database setup

```bash
cd backend

# Create the database (if psql isn't available, use pgAdmin or DBeaver)
psql -U postgres -c "CREATE DATABASE medfinderzw;"

# Generate Prisma client
npx prisma generate

# Run migrations (creates all tables)
npx prisma migrate dev --name init

# Seed demo data (drugs, pharmacies, branches, users, reservations)
npm run db:seed
```

### Run the API

```bash
npm run start:dev    # hot-reload dev server
npm start            # production build (requires npm run build first)
```

### Useful commands

```bash
npx prisma studio    # visual DB browser at http://localhost:5555
npm run db:migrate   # alias for prisma migrate dev
npm test             # unit tests
npm run test:e2e     # end-to-end tests (requires running DB)
npm run test:cov     # unit tests with coverage report
```

---

## Mobile Setup

### Environment

`mobile/.env` controls the API URL. Edit it to match your device:

```env
# iOS Simulator (default)
EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1

# Android Emulator
# EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api/v1

# Physical device (get your machine's LAN IP)
# macOS:   ipconfig getifaddr en0
# Linux:   hostname -I | awk '{print $1}'
# Windows: ipconfig | findstr IPv4
# EXPO_PUBLIC_API_URL=http://192.168.1.x:3000/api/v1
```

### Run the app

```bash
cd mobile
npm install
npx expo start
```

Then:
- **iOS Simulator:** press `i`
- **Android Emulator:** press `a` (must be running first)
- **Physical device:** scan the QR code with Expo Go

---

## Demo Accounts

All created by the seed script:

| Role | Email | Password | Notes |
|------|-------|----------|-------|
| Patient | `patient@example.com` | `Patient123!` | Has 3 active reservations |
| Pharmacist | `tendai@cityhealth.co.zw` | `Pharm123!` | Manages City Health (CBD + Avondale) |
| Pharmacist | `rutendo@avenuesrx.co.zw` | `Pharm123!` | Manages Avenues Rx |
| Admin | `admin@medfinderzw.com` | `Admin123!` | Full platform access |

### Demo scenarios for investor presentations

**Scenario 1 — Patient finds Coartem (malaria treatment)**
1. Log in as `patient@example.com`
2. Home screen → tap "Malaria" category chip
3. See results: 3 pharmacies with Coartem in stock, prices $11.50–$13.00
4. Switch to Map view — see pharmacy pins
5. Tap City Health CBD pin → preview card → "View Details"
6. Tap "Reserve" → form pre-fills your name and phone → submit
7. Profile tab → see the new reservation under "My Reservations"

**Scenario 2 — Pharmacist updates stock**
1. Log in as `tendai@cityhealth.co.zw` (pharmacist)
2. Pharmacy tab appears → shows CBD Branch inventory (13 items)
3. Tap Amoxicillin row → toggle "In Stock" switch → instantly reflects to patients
4. Tap + FAB → search "Losartan" → select → fill price/quantity → Add

**Scenario 3 — GPS denied fallback**
1. Deny location permission when prompted
2. Yellow banner appears: "GPS unavailable · Select your city below"
3. Tap "Harare" chip → search works with Harare CBD coordinates
4. Search history and results still fully functional

**Scenario 4 — Search by brand name**
1. Type "Panadol" in search bar → finds Paracetamol (alias match)
2. Sort by "Cheapest" → Avondale branch shows $1.40/pack vs CBD $1.50
3. Filter "In Stock Only" → hides Avondale Amoxicillin (seeded out-of-stock)

---

## Testing

### Unit Tests

```bash
cd backend
npm test              # run all *.spec.ts files
npm run test:watch    # watch mode
npm run test:cov      # with coverage report
```

Tests cover:
- `AuthService` — register, login, duplicate email, wrong password, inactive account
- `InventoryService` — upsert, toggleStock, listForBranch, soft-delete, auth checks

### End-to-End Tests

```bash
cd backend
npm run test:e2e
```

Requires a running database with migrations applied. Tests the full HTTP request → controller → service → database flow for:
- Health check
- Auth register/login/me
- Drug catalogue search
- Geo search
- Reservations list

### Mobile Testing Strategy

The mobile app is in React Native / Expo. Recommended approach:

| Layer | Tool | What to test |
|-------|------|-------------|
| Unit (services) | Jest + `@testing-library/react-native` | `inventoryService`, `authService` API call shapes |
| Component | `@testing-library/react-native` | `SearchResultCard`, `Badge`, `EmptyState` render correctly |
| Screen (integration) | `@testing-library/react-native` + MSW | Home search flow, reservation form submit |
| E2E | Detox (iOS/Android) or Maestro | Full user journeys: register → search → reserve |

For MVP demo, manual testing with the demo accounts above is sufficient. Add Detox E2E tests before a public launch.

---

## Architecture Overview

```
┌─────────────────────┐        REST/JSON         ┌──────────────────────────┐
│   Expo / React Native│ ◄───────────────────────► │  NestJS + Fastify API    │
│   (iOS / Android)    │    JWT Bearer Auth        │  Port 3000               │
└─────────────────────┘                           └────────────┬─────────────┘
                                                               │ Prisma ORM
                                                  ┌────────────▼─────────────┐
                                                  │   PostgreSQL Database     │
                                                  │   medfinderzw            │
                                                  └──────────────────────────┘
```

**Backend modules:** Auth · Users · Pharmacies · Drugs · Inventory · Search · Reservations · Health

**Key design decisions:**
- Geo search uses Haversine formula in application layer (no PostGIS required)
- JWT stored in AsyncStorage on mobile; 7-day expiry
- Inventory items soft-deleted to preserve reservation history
- USD pricing (standard in Zimbabwe private pharmacies)
- 4-hour reservation hold window

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the full technical reference.

---

## Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | ✅ | — | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | — | Secret for signing JWTs — change in production |
| `JWT_EXPIRES_IN` | ✅ | `7d` | Token validity period |
| `PORT` | — | `3000` | HTTP server port |
| `NODE_ENV` | — | `development` | `development` / `production` |
| `ALLOWED_ORIGINS` | prod only | — | Comma-separated CORS origins |
| `AFRICAS_TALKING_API_KEY` | — | — | For SMS/OTP (future) |
| `AFRICAS_TALKING_USERNAME` | — | — | Africa's Talking sandbox username |

### Mobile (`mobile/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `EXPO_PUBLIC_API_URL` | ✅ | `http://10.0.2.2:3000/api/v1` | Backend API base URL |

---

## Deployment Guide

### NestJS Backend

**Option A — Railway (fastest for MVP)**
```bash
# Install Railway CLI
npm install -g @railway/cli
railway login
railway init
railway up
# Set env vars in Railway dashboard
```

**Option B — DigitalOcean App Platform**
1. Push to GitHub
2. Create App → select repo → set build command `npm run build`, start command `npm start`
3. Add managed PostgreSQL database
4. Set environment variables

**Option C — Docker + VPS**
```dockerfile
# Dockerfile (add to backend/)
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist/ ./dist/
EXPOSE 3000
CMD ["node", "dist/main"]
```

```bash
npm run build
docker build -t medfinderzw-api .
docker run -p 3000:3000 --env-file .env medfinderzw-api
```

### PostgreSQL

- **Local:** PostgreSQL 15+ installed directly
- **Railway:** Managed PostgreSQL — add plugin, DATABASE_URL auto-injected
- **Supabase:** Free tier — copy connection string to `DATABASE_URL`
- **Neon:** Serverless PostgreSQL — free tier with connection pooling

After deploying the database, run:
```bash
DATABASE_URL=<prod_url> npx prisma migrate deploy
DATABASE_URL=<prod_url> npm run db:seed
```

### Expo Mobile App

**Development build (recommended for testing with native modules):**
```bash
cd mobile
npx expo prebuild           # generates ios/ and android/ directories
npx expo run:ios            # requires Xcode
npx expo run:android        # requires Android Studio
```

**Production build via EAS Build:**
```bash
npm install -g eas-cli
eas login
eas build --platform all    # builds APK (Android) and IPA (iOS)
```

**OTA updates (no app store review):**
```bash
eas update --branch production --message "Fix search crash"
```

---

## Known MVP Limitations

| # | Limitation | Impact | Fix in v2 |
|---|------------|--------|-----------|
| 1 | No real-time stock updates — patients see stale data until pharmacist updates manually | Moderate — patients may arrive for out-of-stock items | WebSocket push or polling interval |
| 2 | No OTP/phone verification — anyone can register with any email | Low for MVP demo | Africa's Talking or Twilio SMS OTP |
| 3 | No payment integration — reservations are holds only, no deposit | Medium — high no-show risk | Paynow / InnBucks / EcoCash integration |
| 4 | Drug catalogue is manually curated by admin | Low for demo | AI-assisted catalogue expansion, bulk import |
| 5 | No WhatsApp Business API — WhatsApp button is tel: link only | Low | Twilio WhatsApp API or Wassenger |
| 6 | Geo-search is application-layer Haversine, not PostGIS | Scales to ~10k inventory items before slowdown | PostGIS `ST_DWithin` index |
| 7 | No push notifications — patients not alerted when reservation is confirmed/ready | High UX impact | Expo Push + FCM/APNs |
| 8 | Pharmacist sees all branches — no branch-level staff assignments | Rare edge case for large chains | Add `PharmacyBranchStaff` join |
| 9 | No reservation expiry cron — expired holds stay PENDING in DB | Low — display handles it client-side | NestJS `@nestjs/schedule` cron job |
| 10 | Mobile app not tested on low-memory Android devices | Unknown | Detox E2E + device farm |
| 11 | No offline mode — app requires active internet | Expected for v1 | React Query `persistQueryClient` + NetInfo |
| 12 | `SearchHistory.create` (not upsert) — duplicate entries on repeated search of same term | Cosmetic | Add unique key on (userId, query, date) |

---

## Roadmap

### v1.1 — Post-pilot improvements (1–2 months)
- [ ] **Push notifications** — Expo Push + FCM: "Your Coartem is ready to collect"
- [ ] **OTP phone verification** — Africa's Talking SMS at registration + login
- [ ] **Reservation expiry cron** — auto-expire PENDING holds after 4 hours
- [ ] **No-show tracking** — pharmacist marks `NO_SHOW` → feeds into reliability score

### v1.2 — Growth features (2–4 months)
- [ ] **WhatsApp integration** — Twilio WhatsApp API: reservation confirmations via WhatsApp
- [ ] **Pharmacy analytics dashboard** — daily reservation count, top drugs, revenue estimate
- [ ] **Multi-language support** — Shona & Ndebele UI strings
- [ ] **Prescription upload** — attach image to reservation for controlled drugs
- [ ] **Price history** — track price changes over time per drug per branch

### v2.0 — Platform expansion (4–8 months)
- [ ] **AI drug alias assistant** — Claude API: "What is Lexapro?" → maps to Escitalopram, shows ZW availability
- [ ] **Delivery integration** — Vaya / Moto delivery partner API for home delivery option
- [ ] **Pharmacy web admin** — Next.js dashboard for pharmacists who prefer desktop
- [ ] **B2B corporate health** — bulk medicine procurement for companies
- [ ] **PostGIS migration** — `ST_DWithin` for sub-millisecond geo queries at scale
- [ ] **Insurance integration** — CIMAS / PSMAS medical aid claim submission

### Infrastructure (ongoing)
- [ ] **Staging environment** — Railway staging + feature branch deploys
- [ ] **CI/CD** — GitHub Actions: lint → test → build → deploy
- [ ] **Error monitoring** — Sentry for both backend and mobile
- [ ] **APM** — Datadog or New Relic for backend performance
- [ ] **Structured logging** — ship `console.log(JSON.stringify(...))` audit events to CloudWatch

---

## Project Structure

```
Lead Converter/
├── backend/                    # NestJS API
│   ├── prisma/
│   │   ├── schema.prisma       # DB schema (single source of truth)
│   │   ├── seed.ts             # Demo data for development
│   │   └── migrations/         # Prisma migration history
│   ├── src/
│   │   ├── auth/               # JWT register + login
│   │   ├── users/              # Profile, history, favourites
│   │   ├── pharmacies/         # Pharmacy + branch CRUD
│   │   ├── drugs/              # Drug catalogue + aliases
│   │   ├── inventory/          # Branch stock management
│   │   ├── search/             # Geo-aware medicine search
│   │   ├── reservations/       # Reservation lifecycle
│   │   ├── common/             # Guards, pipes, filters, interceptors
│   │   └── main.ts             # Bootstrap
│   ├── test/
│   │   └── app.e2e-spec.ts     # E2E HTTP tests
│   └── .env                    # Local credentials (git-ignored)
│
├── mobile/                     # Expo React Native app
│   ├── app/
│   │   ├── (auth)/             # Login + register screens
│   │   ├── (onboarding)/       # First-run onboarding
│   │   ├── (tabs)/             # Tab bar: Search · History · Pharmacy · Profile
│   │   ├── pharmacy/[id].tsx   # Branch detail + reserve CTA
│   │   ├── search/results.tsx  # Search results (list + map)
│   │   ├── reservation/new.tsx # Reservation form + success state
│   │   └── inventory/          # Pharmacist: add + edit items
│   ├── components/             # Shared UI components
│   ├── services/               # API service layer
│   ├── hooks/                  # useLocation, useDebounce, useSearch
│   ├── context/                # AuthContext (JWT + user state)
│   ├── types/                  # TypeScript interfaces
│   ├── constants/theme.ts      # Design tokens
│   └── .env                    # API URL (git-ignored)
│
├── ARCHITECTURE.md             # Full technical reference
└── README.md                   # This file
```

---

## Contributing / Development Workflow

```bash
# Branch naming
git checkout -b feature/push-notifications
git checkout -b fix/reservation-expiry
git checkout -b chore/add-sentry

# Before committing
cd backend && npm test && npm run lint
cd ../mobile && npm run lint

# Commit message format
feat: add push notification support for reservation status
fix: correct reservation expiry timestamp calculation
chore: upgrade prisma to 5.12
```

---

*MedFinderZW — making medicine accessible across Zimbabwe.*
