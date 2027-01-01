# SitePulse — Construction Site Tracking App

Full-stack mobile construction operations platform with Role-Based Access Control (Admin, Site Engineer, Worker), GPS geofenced attendance, daily progress photo updates, and atomic material stock tracking.

---

## Overview & Architecture

```text
sitepulse-app/
├── backend/    # Node.js + Express 5 + MongoDB / Mongoose 9 REST API
└── mobile/     # React Native (Expo SDK 58 + Expo Router + TypeScript)
```

- **Mobile (`mobile/`)**: Industrial Executive Dark theme (`#0F172A` canvas, `#1E293B` cards, `#F59E0B` Construction Amber accent), Axios API client with JWT interceptor, `AsyncStorage` session hydration, `expo-location` geofencing, `expo-image-picker` camera/gallery uploads, and `expo-haptics` feedback.
- **Backend (`backend/`)**: Express REST API with JWT authentication, RBAC middleware (`protect`, `authorize`), Haversine geofence calculator, `multer` local image uploads served statically from `/uploads`, and centralized error handling.
- **Database**: MongoDB with Mongoose models (`User`, `Site`, `Attendance`, `ProgressUpdate`, `MaterialLog`).

---

## How to Run Locally

### Prerequisites
- Node.js 20+ (tested on v22.20.0)
- MongoDB running locally on `127.0.0.1:27017`
- Expo Go app on your phone (or Android Emulator / iOS Simulator)

### 1. Start the Backend (`backend/`)

```bash
cd backend
npm install
cp .env.example .env      # edit MONGO_URI / JWT_SECRET if needed
npm run seed              # clears DB and inserts realistic demo data
npm run dev               # starts API with nodemon on http://localhost:5000
```

Quick health check: `GET http://localhost:5000/api/health`

### 2. Start the Mobile App (`mobile/`)

```bash
cd mobile
npm install
cp .env.example .env      # configure EXPO_PUBLIC_API_URL (see below)
npx expo start
```

Set `EXPO_PUBLIC_API_URL` in `mobile/.env` depending on where you run the app:
- **Android Emulator**: `http://10.0.2.2:5000` (default fallback)
- **iOS Simulator**: `http://127.0.0.1:5000`
- **Physical Device (Expo Go on same Wi-Fi)**: `http://<YOUR_LAN_IP>:5000` (e.g., `http://192.168.1.42:5000`)

---

## Test Logins (Seeded)

All seeded accounts share the password `password123` (and are available as **1-Tap Test Credential chips** on the Login screen):

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin** | `admin@sitepulse.com` | `password123` | Owner overview, site & user CRUD, staff assignment |
| **Site Engineer** | `engineer@sitepulse.com` | `password123` | Assigned to 2 sites (`Skyline Residency Tower A`, `Harborview Commercial Plaza`) |
| **Worker** | `worker@sitepulse.com` | `password123` | Assigned to 1 site (`Skyline Residency Tower A`) |

*(Two extra seeded workers: `suresh.worker@sitepulse.com` and `mahesh.worker@sitepulse.com`.)*

> **Evaluator tip:** On the Worker **My Site** screen, toggle **Demo Mode: Simulate On-Site GPS** ON to test an inside-geofence check-in from an emulator or remote location, or leave it OFF to test real GPS geofence rejection.

---

## Business Logic Rules & Edge Cases Handled

- **Role-Based Access Control (RBAC) & Site-Level Authorization**
  - All private routes verify a Bearer JWT (`protect`) and role (`authorize`).
  - Engineers pass through `verifyAssignedSite` — requesting or mutating an unassigned site returns `403 Forbidden`.
- **Site Assignment Rules**
  - **Engineers** can manage multiple sites simultaneously (`$addToSet`).
  - **Workers** can belong to only **one active site** — reassigning a worker automatically removes them (`$pull`) from their previous site's `workers` array before adding them to the new site.
- **Duplicate Daily Attendance Prevention**
  - MongoDB compound unique index `{ worker: 1, date: 1 }` on `Attendance` (`YYYY-MM-DD`).
  - Engineer roll-call uses upsert (`findOneAndUpdate` with `upsert: true`).
  - Self check-in cleanly updates an existing engineer-marked record if no GPS check-in timestamp exists yet.
- **Geofenced GPS Check-In / Check-Out**
  - Server computes great-circle distance using the **Haversine formula** (`backend/utils/geo.js`).
  - Rejects check-in outside `site.geofenceRadiusMeters` with `400` and exact distance (e.g., `"You are 890m away from site. Must be within 500m to check in."`).
  - Prevents duplicate check-in, check-out before check-in, duplicate check-out, unassigned worker check-in, and invalid/missing GPS coordinates (`null`, `""`, out-of-range).
- **Atomic Material Stock & Low-Stock Alerts**
  - Quantities must be `> 0`.
  - Material usage (`type: 'used'`) executes an **atomic conditional `$inc`** (`stock >= qty`) so concurrent requests can never push stock negative (`400 "Insufficient stock: only X available"`).
  - Receiving a new material automatically appends it to the site's inventory.
  - Any material with `stock <= minThreshold` triggers Rose `#EF4444` low-stock alerts across Admin and Engineer views.
- **Secure Progress Photo Uploads**
  - `multer` accepts only `image/jpeg`, `image/png`, and `image/webp` (max 5 MB), derives safe server-generated filenames, and cleans up orphaned files on validation errors.

---

## What Was Left Out & Why (4-Hour Scope)

- **Local disk photo storage (`/uploads`) instead of AWS S3 / Cloudinary**: Keeps local setup zero-config with no external cloud credentials required.
- **Pull-to-refresh instead of WebSockets / push notifications**: Avoids extra infrastructure while keeping dashboard, roll-call, and stock screens responsive and simple to review.
- **Offline-first sync queue & automated unit/E2E test suites**: Deferred for post-MVP; core API flows and edge cases were verified via live integration checks during development.
