# Vihaarii Mobile

Native Android & iOS companion frontend for **Vihaarii** (formerly TripBuddy), built with **React Native + Expo (SDK 58)**, **Expo Router**, **TypeScript (strict mode)**, **Zustand**, **TanStack Query**, **React Hook Form + Zod**, **Expo SQLite**, and **AsyncStorage**.

> **Scope:** Mock-first frontend implementation. Simulated account flows, destinations, flights, stays, and AI planner responses are visibly labeled as demo data in development builds and gated off when `APP_ENV=production`. No backend contracts, payments, live bookings, or background tracking are included.

## Getting Started

```bash
cd vihaarii-mobile
npm install
npx expo start
```

Run checks:

```bash
npm run typecheck    # TypeScript strict check
npm test             # Unit tests (currency/minor-units, calendar dates, conflicts, next activity)
npm run export:ios   # Verify Metro/Expo Router Hermes bundle export
```

## Architecture

```text
app/
  _layout.tsx              # Providers, hydration splash gate, ErrorBoundary, Stack
  index.tsx                # Session & Travel DNA startup redirect
  (auth)/                  # Welcome, Login, Register, Verify Email, Forgot & Reset Password
  (onboarding)/travel-dna.tsx
  (tabs)/                  # Home, Explore, Plan, My Trips, Profile
  planner/                 # Requirements, Budget, Progress, Results, Flights, Hotels
  destinations/[destinationId].tsx
  places/[placeId].tsx
  trips/[tripId]/          # Overview, Day, Activity editor, Trip Mode, Edit
  settings/                # Notifications, Downloads, Privacy, Appearance, Help, Component Gallery
  +not-found.tsx
src/
  theme/                   # Light/dark tokens aligned with Vihaarii Web (#0D3B2E pine, #EEF9F1 canvas, #AD3F24 accent)
  models/                  # Presentation-only UI models
  fixtures/                # Deterministic sample content (including missing-data & edge cases)
  repositories/mock/       # Async mock repositories with configurable DemoScenario
  storage/                 # AsyncStorage preferences + atomic Expo SQLite offline snapshots
  native/                  # Foreground location, local reminders, native share, external maps
  stores/useAppStore.ts    # Zustand store coordinating session, planner state machine, trips, snapshots, reminders
  components/              # Reusable ui/, layout/, feedback/, and travel/ primitives
  utils/                   # Minor-unit currency math, timezone-safe calendar dates, IDs
```

## Developer Preview Controls

In **Profile → Developer controls** (hidden in production builds):
- Switch mock repository scenarios: `success`, `slow`, `empty`, `partial`, `failure`
- Toggle **Simulate offline mode** to preview offline banners and SQLite snapshot reads
- Open the **Component gallery** to inspect light/dark contrast, touch targets, and states

Demo verification code: `123456` (`000000` simulates an expired code).
Login email containing `pending` resumes email verification; `invalid` triggers an auth error.

## EAS Build Profiles

Configured in `app.config.ts` and `eas.json`:
- `development` (`com.vihaarii.mobile.dev`, `demoModeEnabled: true`)
- `preview` (`com.vihaarii.mobile.preview`, `demoModeEnabled: true`)
- `production` (`com.vihaarii.mobile`, `demoModeEnabled: false`)
