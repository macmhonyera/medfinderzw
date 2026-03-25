# MedFinderZW — Architecture & Setup Guide

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Mobile App (Expo / React Native)                               │
│  Expo Router · React Query · React Hook Form · NativeWind       │
│  Expo Location · react-native-maps                              │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTPS / REST
┌──────────────────────────▼──────────────────────────────────────┐
│  NestJS API (Fastify adapter)                                   │
│  Auth · Pharmacies · Medicines · Inventory · Search · Reservations│
│  JWT · Throttler · Swagger · ValidationPipe                     │
└──────────────────────────┬──────────────────────────────────────┘
                           │ Prisma ORM
┌──────────────────────────▼──────────────────────────────────────┐
│  PostgreSQL Database                                            │
│  User · Pharmacy · Medicine · Inventory · Reservation · Review  │
└─────────────────────────────────────────────────────────────────┘
```

## Core Modules

| Module         | Endpoint prefix                      | Purpose                                              |
|----------------|--------------------------------------|------------------------------------------------------|
| Auth           | `POST /auth/register,login` `GET /auth/me` | JWT auth for patients + pharmacists             |
| Pharmacies     | `/pharmacies`                        | CRUD pharmacies, public listing                      |
| Medicines      | `/medicines`                         | Medicine catalogue (admin-managed)                   |
| Inventory      | `/pharmacies/:id/inventory`          | Pharmacist manages stock, prices, units              |
| **Search**     | `GET /search?query=&lat=&lng=`       | **Core feature** — Haversine geo-query, returns nearby pharmacies with medicine in stock, sorted by distance |
| Reservations   | `/reservations`                      | Patient places hold; pharmacist confirms/ready       |

## Key Entities

```
User ─── PharmacyStaff ─── Pharmacy
                              │
                           Inventory ──── Medicine
                              │
                         Reservation ──── User
```

- **Inventory** is the join table between Pharmacy and Medicine; holds price, quantity, unit
- **Reservation** holds a reference to an Inventory row so price is locked at reservation time
- **PharmacyStaff** allows multiple users (staff) per pharmacy

## Main User Flows

### Patient
1. Register / Login
2. App requests location (falls back to Harare CBD if denied)
3. Type medicine name → GET /search → list of nearby pharmacies with price + distance
4. Tap pharmacy → see map, hours, contact, reviews
5. Tap **Reserve** → 4-hour hold placed
6. Receive WhatsApp/call confirmation from pharmacy
7. Collect medicine

### Pharmacist
1. Register with role=PHARMACIST
2. POST /pharmacies → register their pharmacy
3. PUT /pharmacies/:id/inventory → add medicines with price + quantity
4. GET /reservations/pharmacy/:id → see pending holds
5. PATCH /reservations/:id/status → confirm / mark ready / collected

## Folder Structure

```
backend/
├── prisma/
│   ├── schema.prisma        # All models + relations
│   └── seed.ts              # Dev seed data
└── src/
    ├── auth/                # JWT auth
    ├── common/              # Guards, decorators
    ├── inventory/           # Stock management
    ├── medicines/           # Medicine catalogue
    ├── pharmacies/          # Pharmacy CRUD
    ├── prisma/              # PrismaService (global)
    ├── reservations/        # Reservation lifecycle
    ├── search/              # Haversine geo-search
    └── users/               # User helpers

mobile/
├── app/
│   ├── (auth)/              # login.tsx, register.tsx
│   ├── (tabs)/              # index (search), map, reservations, profile
│   └── pharmacy/[id].tsx    # Pharmacy detail
├── components/
│   ├── SearchResultCard.tsx # Search result + reserve modal
│   └── PharmacyCard.tsx     # Compact pharmacy row
├── context/
│   └── auth.context.tsx     # Auth state + AsyncStorage persistence
├── hooks/
│   └── useLocation.ts       # Expo Location with fallback
├── lib/
│   ├── api.ts               # Axios instance with JWT interceptor
│   └── queryClient.ts       # React Query client config
├── services/                # API call functions per domain
└── types/index.ts           # All shared TypeScript types
```

## Getting Started

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit DATABASE_URL in .env

npm install
npx prisma migrate dev --name init
npx prisma generate
npx ts-node prisma/seed.ts     # Optional: seed sample data
npm run start:dev
# API: http://localhost:3000/api/v1
# Swagger: http://localhost:3000/api/docs
```

### 2. Mobile

```bash
cd mobile
npm install
# Edit lib/api.ts — set EXPO_PUBLIC_API_URL if on a physical device
npx expo start
```

For Android emulator set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api/v1`
For physical device set it to your machine's LAN IP: `http://192.168.x.x:3000/api/v1`

## Package Choices — Why Each Fits MedFinderZW

| Package | Why |
|---|---|
| **NestJS** | Structured, scalable Node framework with DI — prevents the spaghetti common in ZW startup backends |
| **Fastify adapter** | ~2x faster than Express under load — important as pharmacy queries scan more rows |
| **Prisma** | Type-safe ORM with migration history — avoids raw-SQL drift in a team setting |
| **PostgreSQL** | Reliable ACID db; `$queryRaw` Haversine avoids PostGIS install complexity for MVP |
| **Expo + Expo Router** | File-based routing, OTA updates, no native Xcode/Android Studio for initial builds |
| **React Query** | Handles loading/error/refetch automatically; built-in stale cache reduces data usage on ZW networks |
| **React Hook Form + Zod** | Zero re-renders during typing (important on mid-range Android); schema shared across form + API |
| **NativeWind** | Tailwind in React Native — consistent design system with minimal CSS-in-JS overhead |
| **Expo Location** | Permission-safe, works on both platforms; graceful fallback to Harare CBD |
| **Zustand (auth store)** | Minimal boilerplate; persists to AsyncStorage without Redux complexity |
| **JWT (7d expiry)** | Stateless — works offline-first; no session store needed on server |

## Zimbabwe-Specific Decisions

- **USD prices** — Zimbabwe primarily transacts in USD
- **WhatsApp contact** — displayed prominently; ZW pharmacies respond faster on WhatsApp than calls
- **Africa's Talking SMS** — `.env.example` includes credentials for SMS notifications (implement post-MVP)
- **Phone format validation** — `+263XXXXXXXXX` regex on both API and mobile
- **4-hour hold window** — reflects realistic ZW pharmacy walk-in patterns
- **Haversine without PostGIS** — keeps deployment simpler (Render free tier, Railway, etc.)
- **React Query staleTime 2 min** — reduces bandwidth on metered ZW data connections
- **Location fallback to Harare CBD** — many users will be in Harare; avoids blank state
