import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.routes.js';
import zikrRoutes from './routes/zikr.routes.js';
import statsRoutes from './routes/stats.routes.js';
import userRoutes from './routes/user.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import salatRoutes from './routes/salat.routes.js';
import fastingRoutes from './routes/fasting.routes.js';
import adhkarRoutes from './routes/adhkar.routes.js';
import quranRoutes from './routes/quran.routes.js';
import hifzRoutes from './routes/hifz.routes.js';
import socialRoutes from './routes/social.routes.js';
import cycleRoutes from './routes/cycle.routes.js';
import insightsRoutes from './routes/insights.routes.js';
import connectPreviewRoutes from './routes/connectPreview.routes.js';
import seoRedirectRoutes from './routes/seoRedirect.routes.js';
import sadaqahRoutes from './routes/sadaqah.routes.js';
import feedbackRoutes from './routes/feedback.routes.js';
import announcementRoutes from './routes/announcement.routes.js';
import moonSightingRoutes from './routes/moonSighting.routes.js';
import adminSadaqahRoutes from './routes/adminSadaqah.routes.js';
import adminZikrRoutes from './routes/adminZikr.routes.js';
import adminAuthRoutes from './routes/adminAuth.routes.js';
import adminUsersRoutes from './routes/adminUsers.routes.js';
import adminAccountRoutes from './routes/adminAccount.routes.js';
import adminAuditRoutes from './routes/adminAudit.routes.js';
import adminFeedbackRoutes from './routes/adminFeedback.routes.js';
import adminMailboxRoutes from './routes/adminMailbox.routes.js';
import replyTemplateRoutes from './routes/replyTemplate.routes.js';
import emailPreviewRoutes from './routes/emailPreview.routes.js';
import adminSearchRoutes from './routes/adminSearch.routes.js';
import adminStatsRoutes from './routes/adminStats.routes.js';
import adminOpsRoutes from './routes/adminOps.routes.js';
import adminAnnouncementRoutes from './routes/adminAnnouncement.routes.js';
import adminMoonSightingRoutes from './routes/adminMoonSighting.routes.js';
import referenceCheckRoutes from './routes/referenceCheck.routes.js';
import adminReferenceCheckRoutes from './routes/adminReferenceCheck.routes.js';
import updateEmailRoutes from './routes/updateEmail.routes.js';
import composeEmailRoutes from './routes/composeEmail.routes.js';
import cspReportRoutes from './routes/cspReport.routes.js';
import clientErrorRoutes from './routes/clientError.routes.js';
import emailUpdatesRoutes from './routes/emailUpdates.routes.js';
import appConfigRoutes from './routes/appConfig.routes.js';
import cronRoutes from './routes/cron.routes.js';
import * as healthController from './controllers/health.controller.js';
import { generalLimiter, authLimiter, zikrLimiter } from './middleware/rateLimiter.js';
import { globalErrorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './lib/logger.js';
import {
  adminHostFromEnv,
  isAdminCorsOriginAllowed,
  isAdminRequestHostAllowed,
  isVercelPreviewOrigin,
  previewConfigFromEnv,
} from './utils/corsOrigins.js';

// Vercel serves gzip and brotli compression automatically on all responses
// (including JSON) — no express middleware needed. Verified 2026-09-02:
//   curl -sI -H "Accept-Encoding: br" https://bustandeen.com/api/health
//   → content-encoding: br
const app = express();

// Behind Render/Vercel's proxy: without this, express-rate-limit keys every
// request off the load balancer's IP — one heavy user rate-limits everyone.
app.set('trust proxy', 1);

// Core middleware. The API only ever returns JSON (plus the metadata-only
// /connect/:code preview page for link crawlers), so its CSP allows nothing
// to load at all. The SPA's own CSP lives in /vercel.json (static layer).
app.use(
  helmet({
    contentSecurityPolicy: {
      // Exactly these directives: helmet's defaults (font-src https:, img-src
      // data:, …) only loosen a policy that should allow nothing.
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
        // Clickjacking guard
        frameAncestors: ["'none'"],
      },
    },
  })
);
// Failed requests only, with no URL, IP, browser or uid (lib/logger.ts, audit P2-2). Quiet under test.
if (process.env.NODE_ENV !== 'test') app.use(requestLogger());

// CORS — explicit allowlist.
//
// Matched origins:
//   1. Anything in FRONTEND_ORIGIN (comma-separated list, e.g. the production
//      domain https://bustandeen.com and local dev)
//   2. Vercel previews of this project under this account (utils/corsOrigins.ts;
//      slugs configurable via VERCEL_PREVIEW_BASES / VERCEL_PREVIEW_OWNER)
const rawOrigins = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173';
const allowedOrigins = String(rawOrigins)
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);
const previewConfig = previewConfigFromEnv();
// The admin panel's own host (v5.163.0); see utils/corsOrigins.ts.
const adminHost = adminHostFromEnv();
const isAdminPath = (path: string) => path === '/api/admin' || path.startsWith('/api/admin/');

app.use((req, res, next) =>
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      // With ADMIN_HOST set, only the admin site may call the admin API.
      if (adminHost && isAdminPath(req.path)) {
        return callback(null, isAdminCorsOriginAllowed(normalized, adminHost, previewConfig));
      }
      const ok =
        allowedOrigins.includes(normalized) || isVercelPreviewOrigin(normalized, previewConfig);
      return callback(null, ok);
    },
    // Auth uses Bearer tokens, not cookies — credentials false is correct here.
    credentials: false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Content-Encoding',
      'Authorization',
      'X-Admin-Token',
      'X-Admin-MFA',
      'X-Admin-Search',
      'X-Client-Op-Id',
    ],
    optionsSuccessStatus: 204,
  })(req, res, next)
);

// CSP violation and app error reports have their own limiters and must not eat into a
// visitor's general API allowance, so they are mounted before it.
app.use('/api/csp-report', cspReportRoutes);
app.use('/api/client-errors', clientErrorRoutes);
// Mail apps unsubscribe many people from one address, so this has its own limit too.
app.use('/api/email', emailUpdatesRoutes);
// The native app's update check. Many phones in Bangladesh share one carrier address, so it must
// not count toward the general limit. It has no limit of its own either: the answer is a constant,
// and refusing a call (which is logged to the database) would cost more than answering it.
app.use('/api/app', appConfigRoutes);

// Apply general rate limiter globally
app.use(generalLimiter);

// Request bodies are read only after the general limit: a flood from one address is stopped
// before any JSON is parsed (audit 2026-11-16 P2-6). The two public report routes above read
// their own bodies. Profile photos go to Firebase Storage (the PATCH gets only a short https
// URL), so 1 MB covers every route but one: the backup IMPORT (20 MB decoded; Settings sends it
// gzipped, which body-parser inflates, so it also stays under Vercel's 4.5 MB request cap)
// reads its own body in routes/user.routes.ts, after sign-in, its hourly limit and the
// revocation check, so nobody can make the server read 20 MB without being signed in.
const jsonDefault = express.json({ limit: '1mb' });
app.use((req, res, next) =>
  req.path === '/api/user/import' ? next() : jsonDefault(req, res, next)
);
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check (no auth, no rate limit beyond general)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, message: 'Bustandeen API is healthy' });
});

// Deep check (LT-3): also asks MongoDB. 503 when the database does not answer.
app.get('/api/health/deep', healthController.deepHandler);
// Last daily SMTP login check (LT-2). 503 when it failed or stopped running.
app.get('/api/health/email', healthController.emailHandler);
// The daily job that reports every other problem (NL2). 503 when it stopped.
app.get('/api/health/alerts', healthController.alertsHandler);

// Bot-only invite-link unfurl preview — NOT under /api; only reached in
// production when vercel.json's User-Agent-matched rewrite routes a
// link-unfurl crawler here instead of the normal SPA shell. See
// connectPreview.routes.ts.
app.use('/connect', connectPreviewRoutes);

// Removed SEO page URLs (no prerendered file matched) → 301 to the live page.
// Reached only through vercel.json's rewrites; see seoRedirect.routes.ts.
app.use(seoRedirectRoutes);

// Routes with per-route rate limiters
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/zikr', zikrLimiter, zikrRoutes);
app.use('/api/user', userRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/salat', salatRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/fasting', fastingRoutes);
app.use('/api/adhkar', adhkarRoutes);
app.use('/api/quran', quranRoutes);
app.use('/api/hifz', hifzRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/cycle', cycleRoutes);
app.use('/api/insights', insightsRoutes);
// Naseeh (the Groq-based AI companion) was retired 2026-11-28. A cached PWA can still call
// these paths, so answer 410 Gone with a plain message instead of a confusing 404.
app.use(['/api/ai', '/api/naseeh', '/api/natural-log'], (_req, res) => {
  res.status(410).json({ ok: false, error: 'Naseeh has been retired.' });
});
app.use('/api/sadaqah', sadaqahRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/calendar', moonSightingRoutes);
app.use('/api/references', referenceCheckRoutes);
// Vercel Cron jobs (LT-1), CRON_SECRET bearer only.
app.use('/api/cron', cronRoutes);
// The admin API answers only on the admin site (and previews, localhost) once
// ADMIN_HOST is set. 404, as if it were not there.
app.use('/api/admin', (req: Request, res: Response, next: NextFunction) => {
  if (isAdminRequestHostAllowed(req.hostname, adminHost, previewConfig)) return next();
  res.status(404).json({ ok: false, error: 'Not found' });
});
app.use('/api/admin/sadaqah', adminSadaqahRoutes);
app.use('/api/admin/zikr-requests', adminZikrRoutes);
app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin/users', adminUsersRoutes);
app.use('/api/admin/accounts', adminAccountRoutes);
app.use('/api/admin/audit-log', adminAuditRoutes);
// Must precede /api/admin/feedback so 'mailbox' is never read as a feedback :id.
app.use('/api/admin/feedback/mailbox', adminMailboxRoutes);
app.use('/api/admin/feedback', adminFeedbackRoutes);
app.use('/api/admin/stats', adminStatsRoutes);
app.use('/api/admin/search', adminSearchRoutes);
app.use('/api/admin/ops', adminOpsRoutes);
app.use('/api/admin/announcements', adminAnnouncementRoutes);
app.use('/api/admin/moon-sighting', adminMoonSightingRoutes);
app.use('/api/admin/references', adminReferenceCheckRoutes);
app.use('/api/admin/compose-email', composeEmailRoutes);
app.use('/api/admin/update-emails', updateEmailRoutes);
app.use('/api/admin/reply-templates', replyTemplateRoutes);
app.use('/api/admin/email-preview', emailPreviewRoutes);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ ok: false, error: 'Not Found' });
});

// Global error handler — must be last middleware (4 params)
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  globalErrorHandler(err, req, res, next);
});

export default app;
