// Builds the Express app. server.js starts it, and the tests use it directly.
// This service is an API only: the Next.js frontend is deployed separately and
// talks to it over HTTP.
const express = require('express');

const { rateLimit } = require('./middleware/rateLimit');
const authRoutes = require('./routes/auth');
const otpRoutes = require('./routes/otp');
const courseRoutes = require('./routes/courses');
const bookingRoutes = require('./routes/bookings');
const certificateRoutes = require('./routes/certificates');
const paymentRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');
const adminBlogRoutes = require('./routes/adminBlog');
const blogRoutes = require('./routes/blog');
const siteRoutes = require('./routes/site');
const cmsPublicRoutes = require('./routes/cms-public');
const cmsAdminRoutes = require('./routes/cms-admin');
const cmsFormRoutes = require('./routes/cms-forms');
const mediaRoutes = require('./routes/media');
const staffRoutes = require('./routes/staff');
const analyticsRoutes = require('./routes/analytics');
const { logError } = require('./errorLog');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Behind a reverse proxy (Render, nginx, etc.) set TRUST_PROXY so req.ip is the real client IP.
  // Default off: enabling it when not behind a trusted proxy lets clients spoof req.ip.
  const trustProxy = process.env.TRUST_PROXY;
  if (trustProxy) {
    const v = trustProxy.trim().toLowerCase();
    if (v === 'true' || v === '1') app.set('trust proxy', 1);
    else if (v === 'false' || v === '0') app.set('trust proxy', false);
    else if (/^\d+$/.test(v)) app.set('trust proxy', Number(v));
    else app.set('trust proxy', trustProxy.trim());
  }

  // Basic security headers
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('Referrer-Policy', 'same-origin');
    next();
  });

  // CORS: lets the separate Next.js site call this API. Set CORS_ORIGIN to a comma-separated
  // list of allowed site addresses (for example https://your-site.vercel.app). Nothing else is allowed.
  const allowedOrigins = String(process.env.CORS_ORIGIN || '')
    .split(',').map(o => o.trim().replace(/\/$/, '')).filter(Boolean);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.set('Access-Control-Max-Age', '600');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(origin && allowedOrigins.includes(origin) ? 204 : 403);
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  // Slow down repeated login and sign-up attempts
  app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }));
  app.use('/api/auth/register', rateLimit({ windowMs: 15 * 60 * 1000, max: Number(process.env.REGISTER_LIMIT) || 10 }));

  // Mobile app: email one-time-code login (per-IP limits; routes/otp.js adds per-email limits)
  app.use('/api/auth/send-otp', rateLimit({ windowMs: 15 * 60 * 1000, max: Number(process.env.OTP_SEND_LIMIT) || 10 }));
  app.use('/api/auth/verify-otp', rateLimit({ windowMs: 15 * 60 * 1000, max: Number(process.env.OTP_VERIFY_LIMIT) || 30 }));

  // Used by the hosting service to check the app is running
  app.get('/healthz', (req, res) => res.json({ ok: true }));

  app.use('/api/auth', otpRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/courses', courseRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/certificates', certificateRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/admin/blog', adminBlogRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/blog', blogRoutes);
  app.use('/api/site', siteRoutes);
  app.use('/api', analyticsRoutes);
  app.use('/api/cms', cmsFormRoutes);
  app.use('/api/cms', cmsPublicRoutes);
  app.use('/api/admin/cms', cmsAdminRoutes);
  app.use('/api/admin/media', mediaRoutes);
  app.use('/api/admin/staff', staffRoutes);

  app.get('/', (req, res) => {
    res.json({ service: 'EV Academy API', status: 'ok', health: '/healthz' });
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'The request data is not valid JSON' });
    }
    if (err.status && err.status < 500) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error(err);
    logError({ source: 'backend', route: req.originalUrl || req.url, message: err.message || 'Server error', stack: err.stack || '', status: 500 });
    res.status(500).json({ error: 'Server error. Please try again.' });
  });

  return app;
}

module.exports = { createApp };
