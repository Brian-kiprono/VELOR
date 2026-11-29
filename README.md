# VELOR — Next-Generation Cinematic Streaming Platform

VELOR is an original full-stack streaming application built with React, TypeScript, Vite, Node.js/Express, Firebase Authentication, Cloud Firestore, adaptive HLS playback (`hls.js`), and hardened security boundaries.

## Architecture Overview

- **Frontend (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 with route-based `React.lazy` code splitting across 26 pages, responsive desktop/mobile navigation, bespoke SVG branding (`public/logo.svg`, `public/favicon.svg`), and resilient artwork fallbacks.
- **Backend (`server.ts`, `server/`)**: Express API layer with `helmet` security headers, strict origin-validated CORS, `express-rate-limit` throttling, Zod payload validation, server-side Firebase ID token verification (`server/auth.ts`), and provider adapters for video delivery, external metadata, and Stripe billing.
- **Database & Security (`firebase-blueprint.json`, `firestore.rules`, `storage.rules`, `firestore.indexes.json`)**: Zero-trust Firestore rules enforcing strict owner isolation, profile-level separation (`/users/{uid}/profiles/{profileId}`), immutable privilege/billing fields, server timestamps, and verified-email administrator authorization.

## Running Locally

```bash
npm install
npm run dev        # Starts Express + Vite dev server on http://localhost:3000
npm run lint       # TypeScript type check
npm run lint:rules # ESLint validation of firestore.rules
npm test           # Vitest unit & security adapter suite
npm run build      # Production Vite bundle
```

## External Integrations & Readiness

The application runs immediately in **Development / Demo Mode** using public authorized sample streams (`Mux test HLS`, `Blender Foundation CC-BY MP4s`) and Firebase Auth/Firestore. To activate optional production integrations, configure the following environment variables on the server (see `.env.example`):

1. **Firebase App Check**: Set `VITE_FIREBASE_APP_CHECK_SITE_KEY` with your reCAPTCHA v3 site key from Firebase Console → App Check.
2. **Email/Password Authentication**: Google Sign-In is active out-of-the-box. To enable Email/Password login and registration, enable the **Email/Password** provider in Firebase Console → Authentication → Sign-in method.
3. **Production Video Delivery (Mux / Cloudflare Stream)**: Set `VIDEO_PROVIDER_MODE="mux"` (or `"cloudflare"` / `"custom_hls"`) along with `VIDEO_SIGNING_SECRET`, `MUX_TOKEN_ID`, and `MUX_TOKEN_SECRET`.
4. **External Metadata (TMDB)**: Set `TMDB_API_KEY` (server-side only) to supplement search with live external title metadata. Note: TMDB provides catalog metadata only, never streaming rights.
5. **Subscriptions (Stripe)**: Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STANDARD`, and `STRIPE_PRICE_CINEMA` to activate Stripe Hosted Checkout and verified webhook fulfillment at `/api/billing/webhook`.

## Security Architecture Checklist

- [x] Private API keys and signing secrets remain strictly server-side (`process.env`).
- [x] Protected API routes verify Firebase ID tokens via Google X.509 certificates (`aud`, `iss`, `exp`, `email_verified`).
- [x] Firestore defaults to deny (`allow read, write: if false;`) and isolates user PII, profiles, watchlists, and playback progress.
- [x] Users cannot self-assign admin roles or active subscription status via client writes.
- [x] Parental maturity limits are enforced both in UI visibility and on `/api/catalog/search` and `/api/playback/authorize`.
- [x] Playback endpoint rejects arbitrary stream URLs via strict reference validation.

## Deployment

- **Vercel**: Configured via `vercel.json` (SPA rewrites + security headers).
- **Netlify**: Configured via `netlify.toml` (SPA redirects + security headers).
- **Firebase Hosting**: Configured via `firebase.json` (Hosting SPA rewrite + Firestore/Storage rules & indexes).
