import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { CATALOG_TITLES, EDITORIAL_COLLECTIONS } from './src/data/catalog.ts';
import { isMaturityAllowed, MATURITY_ORDER } from './src/config/brand.ts';
import type { MaturityRating, ProviderReadinessStatus } from './src/types/domain.ts';
import { isVerifiedAdmin, verifyFirebaseBearerToken } from './server/auth.ts';
import {
  authorizeStream,
  getVideoProviderMode,
  isVideoProviderConfigured,
} from './server/adapters/videoProvider.ts';
import {
  isMetadataProviderConfigured,
  searchExternalMetadata,
} from './server/adapters/metadataAdapter.ts';
import {
  createHostedCheckoutSession,
  isPaymentProviderConfigured,
  markWebhookProcessed,
  verifyStripeWebhookSignature,
} from './server/adapters/paymentAdapter.ts';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers (configured to allow iframe preview & authorized media/Firebase origins)
  app.use(
    helmet({
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: false,
    })
  );

  // Strict CORS without wildcard on authenticated APIs
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const isSameHost = origin && host && origin.includes(String(host));
    if (origin && (isSameHost || allowedOrigins.includes(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type,X-Demo-Session');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Rate limiters
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const sensitiveLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);

  // Stripe webhook requires raw body verification
  app.post(
    '/api/billing/webhook',
    express.raw({ type: 'application/json', limit: '128kb' }),
    (req, res) => {
      const sig = req.headers['stripe-signature'];
      const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf-8') : '';
      const check = verifyStripeWebhookSignature(
        rawBody,
        typeof sig === 'string' ? sig : undefined
      );
      if (!check.valid) {
        res.status(400).json({ error: check.reason || 'Invalid signature' });
        return;
      }
      try {
        const event = JSON.parse(rawBody) as { id?: string; type?: string };
        if (!event.id || !markWebhookProcessed(event.id)) {
          res.status(200).json({ received: true, duplicate: true });
          return;
        }
        res.status(200).json({ received: true, type: event.type });
      } catch {
        res.status(400).json({ error: 'Invalid webhook payload' });
      }
    }
  );

  // JSON parser with tight payload limit
  app.use(express.json({ limit: '64kb' }));

  // ---------------------------------------------------------------------------
  // Health & Provider Readiness
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'velor-api' });
  });

  app.get('/api/system/status', (_req, res) => {
    const firebaseConfigured = fs.existsSync(
      path.resolve(process.cwd(), 'firebase-applet-config.json')
    );
    const videoMode = getVideoProviderMode();
    const status: ProviderReadinessStatus = {
      firebaseConfigured,
      appCheckConfigured: Boolean(process.env.VITE_FIREBASE_APP_CHECK_SITE_KEY),
      tmdbConfigured: isMetadataProviderConfigured(),
      videoProviderMode: videoMode,
      videoProviderReady: isVideoProviderConfigured(videoMode),
      stripeConfigured: isPaymentProviderConfigured(),
      environment: process.env.NODE_ENV || 'development',
    };
    res.setHeader('Cache-Control', 'no-store');
    res.json(status);
  });

  // ---------------------------------------------------------------------------
  // Catalog & Discovery Search API (Enforces maturity limit server-side)
  // ---------------------------------------------------------------------------
  const searchQuerySchema = z.object({
    q: z.string().max(100).optional(),
    type: z.enum(['all', 'movie', 'series', 'documentary', 'animation']).optional().default('all'),
    genre: z.string().max(40).optional().default('all'),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    maturityLimit: z
      .enum(['G', 'PG', 'PG-13', 'TV-14', 'R', 'TV-MA'])
      .optional()
      .default('TV-MA'),
    sort: z.enum(['featured', 'rating', 'newest', 'title']).optional().default('featured'),
    page: z.coerce.number().int().min(1).max(50).optional().default(1),
    limit: z.coerce.number().int().min(1).max(40).optional().default(24),
    includeExternal: z.enum(['true', 'false']).optional().default('false'),
  });

  app.get('/api/catalog', (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid catalog query parameters.' });
      return;
    }

    const { maturityLimit } = parsed.data;
    const allowedTitles = CATALOG_TITLES.filter(
      (t) => t.published && isMaturityAllowed(t.maturityRating, maturityLimit)
    );

    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({
      titles: allowedTitles,
      collections: EDITORIAL_COLLECTIONS.filter((c) => c.published),
    });
  });

  app.get('/api/catalog/search', async (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid search parameters.' });
      return;
    }

    const { q, type, genre, year, maturityLimit, sort, page, limit, includeExternal } =
      parsed.data;

    let filtered = CATALOG_TITLES.filter(
      (item) => item.published && isMaturityAllowed(item.maturityRating, maturityLimit)
    );

    if (type !== 'all') {
      filtered = filtered.filter((item) => item.contentType === type);
    }

    if (genre !== 'all') {
      filtered = filtered.filter((item) =>
        item.genres.some((g) => g.toLowerCase() === genre.toLowerCase())
      );
    }

    if (year) {
      filtered = filtered.filter((item) => item.releaseYear === year);
    }

    if (q && q.trim().length > 0) {
      const needle = q.trim().toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.title.toLowerCase().includes(needle) ||
          item.synopsis.toLowerCase().includes(needle) ||
          item.director.toLowerCase().includes(needle) ||
          item.genres.some((g) => g.toLowerCase().includes(needle)) ||
          item.cast.some((c) => c.toLowerCase().includes(needle))
      );
    }

    filtered = [...filtered].sort((a, b) => {
      if (sort === 'rating') return b.ratingScore - a.ratingScore;
      if (sort === 'newest') return b.releaseYear - a.releaseYear;
      if (sort === 'title') return a.title.localeCompare(b.title);
      return Number(b.isFeatured) - Number(a.isFeatured) || b.ratingScore - a.ratingScore;
    });

    const total = filtered.length;
    const offset = (page - 1) * limit;
    const paged = filtered.slice(offset, offset + limit);

    let externalMetadata: {
      configured: boolean;
      results: unknown[];
      note: string;
    } | null = null;

    if (includeExternal === 'true' && q && q.trim().length >= 2) {
      try {
        externalMetadata = await searchExternalMetadata(q);
      } catch {
        externalMetadata = {
          configured: isMetadataProviderConfigured(),
          results: [],
          note: 'External metadata service temporarily unavailable.',
        };
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      items: paged,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      externalMetadata,
    });
  });

  app.get('/api/catalog/:id', (req, res) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      res.status(400).json({ error: 'Invalid content identifier.' });
      return;
    }
    const found = CATALOG_TITLES.find((t) => (t.id === id || t.slug === id) && t.published);
    if (!found) {
      res.status(404).json({ error: 'Title not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ title: found });
  });

  // ---------------------------------------------------------------------------
  // Protected Playback Authorization Endpoint
  // ---------------------------------------------------------------------------
  const playbackSchema = z.object({
    contentId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
    episodeId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/).optional(),
    profileMaturityLimit: z
      .enum(['G', 'PG', 'PG-13', 'TV-14', 'R', 'TV-MA'])
      .optional()
      .default('TV-MA'),
    isDemoMode: z.boolean().optional().default(false),
  });

  app.post('/api/playback/authorize', sensitiveLimiter, async (req, res) => {
    const parsed = playbackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid playback request payload.' });
      return;
    }

    const { contentId, episodeId, profileMaturityLimit, isDemoMode } = parsed.data;
    const verifiedUser = await verifyFirebaseBearerToken(req);
    const demoHeader = req.headers['x-demo-session'] === 'true';

    // Require either a verified Firebase Auth token or explicit Demo Session mode
    if (!verifiedUser && !(isDemoMode && demoHeader)) {
      res.status(401).json({
        error: 'Authentication required to authorize playback.',
      });
      return;
    }

    const title = CATALOG_TITLES.find((t) => t.id === contentId && t.published);
    if (!title) {
      res.status(404).json({ error: 'Requested title is unavailable.' });
      return;
    }

    // Server-enforced parental maturity check
    if (!isMaturityAllowed(title.maturityRating, profileMaturityLimit as MaturityRating)) {
      res.status(403).json({
        error: `Blocked by profile maturity ceiling (${profileMaturityLimit}). Title is rated ${title.maturityRating}.`,
      });
      return;
    }

    let streamRefId = title.streamRefId;
    let introStartSeconds: number | undefined;
    let introEndSeconds: number | undefined;

    if (episodeId && title.seasons) {
      const episode = title.seasons
        .flatMap((s) => s.episodes)
        .find((e) => e.id === episodeId);
      if (!episode) {
        res.status(404).json({ error: 'Requested episode not found.' });
        return;
      }
      streamRefId = episode.streamRefId;
      introStartSeconds = episode.introStartSeconds;
      introEndSeconds = episode.introEndSeconds;
    }

    const authz = authorizeStream({
      streamRefId,
      userId: verifiedUser?.uid || 'demo-guest',
      introStartSeconds,
      introEndSeconds,
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json(authz);
  });

  // ---------------------------------------------------------------------------
  // Billing / Subscription Checkout Endpoint
  // ---------------------------------------------------------------------------
  const checkoutSchema = z.object({
    planId: z.enum(['standard', 'cinema']),
  });

  app.post('/api/billing/checkout-session', sensitiveLimiter, async (req, res) => {
    const verifiedUser = await verifyFirebaseBearerToken(req);
    if (!verifiedUser || !verifiedUser.emailVerified) {
      res.status(401).json({ error: 'Verified sign-in required for billing operations.' });
      return;
    }

    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid subscription plan selected.' });
      return;
    }

    const baseUrl = process.env.APP_URL || `http://localhost:${PORT}`;
    try {
      const result = await createHostedCheckoutSession({
        planId: parsed.data.planId,
        userId: verifiedUser.uid,
        userEmail: verifiedUser.email,
        successUrl: `${baseUrl}/subscription?checkout=return`,
        cancelUrl: `${baseUrl}/subscription?checkout=canceled`,
      });
      res.json(result);
    } catch {
      res.status(502).json({ error: 'Unable to reach billing provider.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Protected Administration Endpoints
  // ---------------------------------------------------------------------------
  app.get('/api/admin/readiness', sensitiveLimiter, async (req, res) => {
    const verifiedUser = await verifyFirebaseBearerToken(req);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!isVerifiedAdmin(verifiedUser)) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }

    res.json({
      authorizedAdmin: verifiedUser.email,
      maturityRatings: MATURITY_ORDER,
      catalogCount: CATALOG_TITLES.length,
    });
  });

  // Serve local demonstration media with HTTP 206 Range seeking support
  app.use(
    '/media',
    express.static(path.resolve(process.cwd(), 'public/media'), {
      maxAge: '1h',
      acceptRanges: true,
    })
  );

  // ---------------------------------------------------------------------------
  // Vite Dev Middleware or Production Static Serving
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VELOR server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VELOR server:', err);
  process.exit(1);
});
