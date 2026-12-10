import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  getAnalyticsSnapshot,
  getEffectiveIntegrationSettings,
  recordAnalyticsEvent,
  updateIntegrationSettings,
} from './server/analyticsStore.ts';
import {
  addServiceInquiry,
  getCatalogCounts,
  getPublicCatalog,
  listServiceInquiries,
  markInquiryReviewed,
  replaceSyncedDigitalProducts,
} from './server/catalogStore.ts';
import { getCloudflareReadiness, triggerCloudflareDeployment } from './server/cloudflareService.ts';
import { syncElectronicFirstCatalog } from './server/electronicFirstService.ts';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  claimInitialAdminPasscode,
  consumeOAuthState,
  createGoogleAuthorizationUrl,
  deleteSession,
  exchangeGoogleAuthCode,
  getAuthStatus,
  isAllowedRequestOrigin,
  parseCookies,
  renderOAuthCallbackHtml,
  resolveAuthenticatedUser,
  verifyAdminPasscodeLogin,
} from './server/oauthService.ts';
import { appendWebhookLog, listOrders, listWebhookLogs } from './server/ordersStore.ts';
import {
  approveManualOrder,
  capturePayPalCheckoutOrder,
  computeAuthoritativeCart,
  createManualOrder,
  createPayPalCheckoutOrder,
  createRapidCheckoutSession,
  getPublicStoreConfig,
  processRapidWebhook,
  signRapidWebhookPayload,
  verifyRapidCheckoutSession,
} from './server/paymentService.ts';
import {
  authenticateFirebaseIdToken,
  buildUserDashboard,
  clearUserNotifications,
  loginUserAccount,
  markUserNotificationsRead,
  registerUserAccount,
  updateUserProfile,
  updateUserWishlist,
} from './server/userAccountService.ts';
import type { AnalyticsEventType, AuthUserSession, ManualChannel } from './src/types/store.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_MANUAL_CHANNELS = new Set<ManualChannel>([
  'Bank Transfer (IBAN)',
  'JazzCash',
  'Easypaisa',
  'Crypto (USDT)',
]);

function isValidEmail(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length <= 160 && EMAIL_RE.test(val.trim());
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.set('trust proxy', 1);

  // Preserve rawBody for HMAC-SHA256 webhook signature verification
  app.use(
    express.json({
      limit: '256kb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    }),
  );

  const BASE_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/',
  };

  const STATE_COOKIE_BASE = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/auth/callback',
  };

  const ALLOWED_ANALYTICS_EVENTS = new Set<AnalyticsEventType>([
    'page_view',
    'category_view',
    'product_view',
    'add_to_cart',
    'checkout_start',
    'order_completed',
  ]);

  function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction): void {
    const authHeader = req.headers.authorization;
    const isBearer = Boolean(authHeader && authHeader.startsWith('Bearer '));
    const user = resolveAuthenticatedUser(req.headers.cookie, authHeader);
    if (!user || user.role !== 'admin') {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    if (!isBearer && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (!isAllowedRequestOrigin(req.headers.origin)) {
        res.status(403).json({ error: 'Forbidden origin for cookie-authenticated mutation.' });
        return;
      }
    }
    next();
  }

  function requireUser(req: express.Request, res: express.Response, next: express.NextFunction): void {
    const authHeader = req.headers.authorization;
    const isBearer = Boolean(authHeader && authHeader.startsWith('Bearer '));
    const user = resolveAuthenticatedUser(req.headers.cookie, authHeader);
    if (!user) {
      res.status(401).json({ error: 'Customer authentication required.' });
      return;
    }
    if (!isBearer && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (!isAllowedRequestOrigin(req.headers.origin)) {
        res.status(403).json({ error: 'Forbidden origin for cookie-authenticated mutation.' });
        return;
      }
    }
    (req as express.Request & { authUser?: AuthUserSession }).authUser = user;
    next();
  }

  // ---------------------------------------------------------------------------
  // Google AdSense ads.txt & Storefront Analytics Telemetry
  // ---------------------------------------------------------------------------
  app.get('/ads.txt', (_req, res, next) => {
    const integrations = getEffectiveIntegrationSettings();
    const pub = integrations.adsensePublisherId;
    if (!pub) {
      next();
      return;
    }
    const cleanPub = pub.replace(/^ca-/, '');
    res
      .type('text/plain')
      .setHeader('Cache-Control', 'public, max-age=3600')
      .send(`google.com, ${cleanPub}, DIRECT, f08c47fec0942fa0\n`);
  });

  app.post('/api/analytics/event', (req, res) => {
    const { type, label, path: eventPath, sessionKey, categoryLabel, valueUsd } = req.body ?? {};
    if (!type || !ALLOWED_ANALYTICS_EVENTS.has(type as AnalyticsEventType)) {
      res.status(400).json({ error: 'Invalid analytics event type.' });
      return;
    }
    recordAnalyticsEvent({
      type: type as AnalyticsEventType,
      label: typeof label === 'string' ? label : 'storefront',
      path: typeof eventPath === 'string' ? eventPath : '/',
      sessionKey: typeof sessionKey === 'string' ? sessionKey.slice(0, 64) : undefined,
      categoryLabel: typeof categoryLabel === 'string' ? categoryLabel.slice(0, 48) : undefined,
      valueUsd: typeof valueUsd === 'number' && Number.isFinite(valueUsd) ? valueUsd : undefined,
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Google OAuth 2.0 (Server-Side Code Exchange) & Admin Auth
  // ---------------------------------------------------------------------------
  app.get('/api/auth/url', (_req, res) => {
    try {
      const { url, nonce, redirectUri } = createGoogleAuthorizationUrl();
      res.cookie(STATE_COOKIE_NAME, nonce, {
        ...STATE_COOKIE_BASE,
        maxAge: 10 * 60 * 1000,
      });
      res.json({ url, redirectUri });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Google OAuth client is not configured.',
      });
    }
  });

  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const cookies = parseCookies(req.headers.cookie);
    const stateNonce = cookies[STATE_COOKIE_NAME];

    res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

    const stateEntry = consumeOAuthState(state, stateNonce);
    if (error || !code || !stateEntry) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, error || 'Invalid or expired OAuth state'));
      return;
    }

    try {
      const { sessionId, user } = await exchangeGoogleAuthCode({ code, stateEntry });
      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        ...BASE_COOKIE_OPTIONS,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      appendWebhookLog({
        id: `oauth_${Date.now()}`,
        receivedAt: new Date().toISOString(),
        provider: 'google-oauth',
        eventType: 'oauth.login',
        signatureValid: true,
        payloadSummary: `Google sign-in verified for ${user.email} (${user.role})`,
      });
      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err) {
      console.error('Google OAuth callback error:', err);
      res
        .status(500)
        .type('html')
        .send(
          renderOAuthCallbackHtml(
            false,
            err instanceof Error ? err.message : 'Token exchange failed',
          ),
        );
    }
  });

  app.get('/api/auth/status', (req, res) => {
    res.json(getAuthStatus(req.headers.cookie, req.headers.authorization));
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin.' });
      return;
    }
    const cookies = parseCookies(req.headers.cookie);
    deleteSession(cookies[SESSION_COOKIE_NAME]);
    res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
    res.json({ ok: true });
  });

  app.post('/api/admin/claim', (req, res) => {
    try {
      const { passcode, email } = req.body ?? {};
      const result = claimInitialAdminPasscode(
        String(passcode || ''),
        typeof email === 'string' ? email : undefined,
      );
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Admin setup failed.' });
    }
  });

  app.post('/api/admin/login', (req, res) => {
    try {
      const { passcode } = req.body ?? {};
      const result = verifyAdminPasscodeLogin(String(passcode || ''));
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid credentials.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Customer Account & Argon User Dashboard APIs
  // ---------------------------------------------------------------------------
  app.post('/api/user/register', (req, res) => {
    try {
      const { name, email, password, phone, country, preferredCurrency } = req.body ?? {};
      const result = registerUserAccount({
        name: typeof name === 'string' ? name : undefined,
        email: typeof email === 'string' ? email : undefined,
        password: typeof password === 'string' ? password : undefined,
        phone: typeof phone === 'string' ? phone : undefined,
        country: typeof country === 'string' ? country : undefined,
        preferredCurrency: preferredCurrency === 'PKR' ? 'PKR' : 'USD',
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/user/login', (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      const result = loginUserAccount({
        email: typeof email === 'string' ? email : undefined,
        password: typeof password === 'string' ? password : undefined,
      });
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid credentials.' });
    }
  });

  app.post('/api/user/firebase-auth', async (req, res) => {
    try {
      const { idToken } = req.body ?? {};
      const result = await authenticateFirebaseIdToken(String(idToken || ''));
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Firebase authentication failed.' });
    }
  });

  app.get('/api/user/dashboard', requireUser, (req, res) => {
    const authUser = (req as express.Request & { authUser: AuthUserSession }).authUser;
    res.json(buildUserDashboard(authUser));
  });

  app.put('/api/user/profile', requireUser, (req, res) => {
    try {
      const authUser = (req as express.Request & { authUser: AuthUserSession }).authUser;
      const { name, phone, country, preferredCurrency } = req.body ?? {};
      const dashboard = updateUserProfile(authUser, {
        name: typeof name === 'string' ? name : undefined,
        phone: typeof phone === 'string' ? phone : undefined,
        country: typeof country === 'string' ? country : undefined,
        preferredCurrency: preferredCurrency === 'PKR' ? 'PKR' : preferredCurrency === 'USD' ? 'USD' : undefined,
      });
      res.json(dashboard);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Profile update failed.' });
    }
  });

  app.put('/api/user/wishlist', requireUser, (req, res) => {
    const authUser = (req as express.Request & { authUser: AuthUserSession }).authUser;
    const { wishlistSkus } = req.body ?? {};
    const updated = updateUserWishlist(authUser, wishlistSkus);
    res.json({ wishlistSkus: updated });
  });

  app.post('/api/user/notifications/read', requireUser, (req, res) => {
    const authUser = (req as express.Request & { authUser: AuthUserSession }).authUser;
    const notifications = markUserNotificationsRead(authUser);
    res.json({ notifications });
  });

  app.delete('/api/user/notifications', requireUser, (req, res) => {
    const authUser = (req as express.Request & { authUser: AuthUserSession }).authUser;
    const notifications = clearUserNotifications(authUser);
    res.json({ notifications });
  });

  app.post('/api/user/inquiries', requireUser, (req, res) => {
    try {
      const authUser = (req as express.Request & { authUser: AuthUserSession }).authUser;
      const { serviceId, serviceName, customerPhone, companyName, notes } = req.body ?? {};
      const cleanNotes = String(notes || '').trim();
      if (!cleanNotes) {
        res.status(400).json({ error: 'Please enter support or inquiry details.' });
        return;
      }
      const dashboardBefore = buildUserDashboard(authUser);
      const inquiry = addServiceInquiry({
        serviceId: String(serviceId || 'support').slice(0, 64),
        serviceName: String(serviceName || 'Account Support Ticket').slice(0, 140),
        customerName: dashboardBefore.profile.name,
        customerEmail: dashboardBefore.profile.email,
        customerPhone: String(customerPhone || dashboardBefore.profile.phone || '').trim().slice(0, 40),
        companyName: String(companyName || '').trim().slice(0, 120),
        notes: cleanNotes.slice(0, 1000),
      });
      res.status(201).json({ inquiry, dashboard: buildUserDashboard(authUser) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Support request failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Protected Admin Console APIs (admin.playbeat.digital / /admin)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const orders = listOrders();
    const fulfilledOrders = orders.filter((o) => o.status === 'PAID_FULFILLED');
    const pendingOrders = orders.filter(
      (o) => o.status === 'PENDING_VERIFICATION' || o.status === 'AWAITING_PAYMENT' || o.status === 'PROCESSING',
    );
    const totalRevenueUsd = Number(
      fulfilledOrders.reduce((sum, o) => sum + o.totalUsd, 0).toFixed(2),
    );
    const totalRevenuePkr = Math.round(
      fulfilledOrders.reduce((sum, o) => sum + o.totalPkr, 0),
    );
    const inquiries = listServiceInquiries();
    const counts = getCatalogCounts();

    res.json({
      summary: {
        totalRevenueUsd,
        totalRevenuePkr,
        totalOrders: orders.length,
        fulfilledOrders: fulfilledOrders.length,
        pendingOrders: pendingOrders.length,
        totalInquiries: inquiries.length,
        digitalProductCount: counts.digitalProductCount,
        serviceCount: counts.serviceCount,
      },
      orders,
      inquiries,
      webhookLogs: listWebhookLogs(),
      analytics: getAnalyticsSnapshot(),
      integrations: getEffectiveIntegrationSettings(),
      cloudflare: getCloudflareReadiness(),
      storeConfig: getPublicStoreConfig(),
    });
  });

  app.post('/api/admin/orders/:orderId/approve', requireAdmin, async (req, res) => {
    try {
      const order = await approveManualOrder(String(req.params['orderId'] || '').trim());
      res.json({ order });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Order approval failed.' });
    }
  });

  app.post('/api/admin/inquiries/:id/review', requireAdmin, (req, res) => {
    try {
      const inquiry = markInquiryReviewed(String(req.params['id'] || '').trim());
      res.json({ inquiry });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Inquiry update failed.' });
    }
  });

  app.post('/api/admin/integrations', requireAdmin, (req, res) => {
    try {
      const updated = updateIntegrationSettings(req.body ?? {});
      res.json({ integrations: updated, storeConfig: getPublicStoreConfig() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid integration settings.' });
    }
  });

  app.post('/api/admin/catalog/sync', requireAdmin, async (_req, res) => {
    try {
      const syncResult = await syncElectronicFirstCatalog();
      if (syncResult.sync.source === 'live_api' && syncResult.products.length > 0) {
        replaceSyncedDigitalProducts(syncResult.products);
      }
      res.json(syncResult);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Catalog sync failed.' });
    }
  });

  app.post('/api/admin/cloudflare/deploy', requireAdmin, async (req, res) => {
    try {
      const environment = String(req.body?.environment || 'Production');
      const result = await triggerCloudflareDeployment(environment);
      appendWebhookLog({
        id: `cf_${Date.now()}`,
        receivedAt: new Date().toISOString(),
        provider: 'cloudflare',
        eventType: result.ok ? 'deploy.triggered' : 'deploy.blocked',
        signatureValid: result.ok,
        payloadSummary: result.message,
      });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Cloudflare deploy error.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Public Storefront & Catalog APIs
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, store: 'PlayBeat Digital', timestamp: new Date().toISOString() });
  });

  app.get('/api/config', (_req, res) => {
    res.json(getPublicStoreConfig());
  });

  app.get('/api/storefront/catalog', (_req, res) => {
    res.json(getPublicCatalog());
  });

  app.post('/api/cart/quote', (req, res) => {
    try {
      const { items, promoCode } = req.body ?? {};
      const quote = computeAuthoritativeCart(items, typeof promoCode === 'string' ? promoCode : undefined);
      res.json(quote);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to quote cart.' });
    }
  });

  app.post('/api/services/inquiries', (req, res) => {
    try {
      const { serviceId, serviceName, customerName, customerEmail, customerPhone, companyName, notes } =
        req.body ?? {};
      if (!customerName || typeof customerName !== 'string' || !customerName.trim() || !isValidEmail(customerEmail)) {
        res.status(400).json({ error: 'Name and a valid email address are required.' });
        return;
      }
      const inquiry = addServiceInquiry({
        serviceId: String(serviceId || 'custom').slice(0, 64),
        serviceName: String(serviceName || 'PlayBeat Business Service').slice(0, 140),
        customerName: customerName.trim().slice(0, 100),
        customerEmail: customerEmail.trim(),
        customerPhone: String(customerPhone || '').trim().slice(0, 40),
        companyName: String(companyName || '').trim().slice(0, 120),
        notes: String(notes || '').trim().slice(0, 1000),
      });
      res.status(201).json({ inquiry });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Inquiry failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Manual Payment Rail
  // ---------------------------------------------------------------------------
  app.post('/api/orders/manual', (req, res) => {
    try {
      const {
        items,
        promoCode,
        customerEmail,
        customerMobile,
        manualChannel,
        manualReference,
        manualSenderAccount,
        currency,
      } = req.body ?? {};

      if (!isValidEmail(customerEmail)) {
        res.status(400).json({ error: 'Valid customer email is required for delivery.' });
        return;
      }

      const channel: ManualChannel = ALLOWED_MANUAL_CHANNELS.has(manualChannel)
        ? manualChannel
        : 'Bank Transfer (IBAN)';

      const order = createManualOrder({
        items,
        promoCode: typeof promoCode === 'string' ? promoCode : undefined,
        customerEmail,
        customerMobile: String(customerMobile || '').slice(0, 32),
        manualChannel: channel,
        manualReference: String(manualReference || '').slice(0, 80),
        manualSenderAccount: String(manualSenderAccount || '').slice(0, 80),
        currency: currency === 'PKR' ? 'PKR' : 'USD',
      });
      res.status(201).json({ order });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create manual order.' });
    }
  });

  // ---------------------------------------------------------------------------
  // PayPal International Checkout (REST v2)
  // ---------------------------------------------------------------------------
  app.post('/api/paypal/create-order', async (req, res) => {
    try {
      const { items, promoCode, customerEmail, customerMobile } = req.body ?? {};
      if (!isValidEmail(customerEmail)) {
        res.status(400).json({ error: 'Valid customer email is required.' });
        return;
      }
      const origin = `${req.protocol}://${req.get('host')}`;
      const result = await createPayPalCheckoutOrder({
        items,
        promoCode: typeof promoCode === 'string' ? promoCode : undefined,
        customerEmail,
        customerMobile: String(customerMobile || '').slice(0, 32),
        returnBaseUrl: process.env.APP_URL || origin,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'PayPal order creation failed.' });
    }
  });

  app.post('/api/paypal/capture-order', async (req, res) => {
    try {
      const { paypalOrderId } = req.body ?? {};
      if (!paypalOrderId || typeof paypalOrderId !== 'string') {
        res.status(400).json({ error: 'paypalOrderId is required.' });
        return;
      }
      const order = await capturePayPalCheckoutOrder(paypalOrderId.trim());
      res.json({ order });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'PayPal capture failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Rapid Gateway Local PKR Checkout
  // ---------------------------------------------------------------------------
  app.post('/api/rapid/create-session', async (req, res) => {
    try {
      const {
        items,
        promoCode,
        customerEmail,
        customerMobile,
        environmentOverride,
        testScenario,
      } = req.body ?? {};

      if (!isValidEmail(customerEmail)) {
        res.status(400).json({ error: 'Valid customer email is required.' });
        return;
      }

      const result = await createRapidCheckoutSession({
        items,
        promoCode: typeof promoCode === 'string' ? promoCode : undefined,
        customerEmail,
        customerMobile: String(customerMobile || '03001234567').slice(0, 32),
        environmentOverride: environmentOverride === 'LIVE' ? 'LIVE' : 'TEST',
        testScenario: typeof testScenario === 'string' ? testScenario.slice(0, 40) : undefined,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Rapid session creation failed.' });
    }
  });

  app.get('/api/rapid/verify-session/:sessionId', async (req, res) => {
    try {
      const result = await verifyRapidCheckoutSession(req.params.sessionId);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Rapid verification failed.' });
    }
  });

  app.get('/api/rapid/session-status/:sessionId', async (req, res) => {
    try {
      const result = await verifyRapidCheckoutSession(req.params.sessionId);
      res.json({ ...result, status: result.gatewayStatus });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Rapid status check failed.' });
    }
  });

  app.post('/api/webhooks/rapid', async (req, res) => {
    try {
      const rawBody =
        (req as express.Request & { rawBody?: string }).rawBody || JSON.stringify(req.body);
      const signatureHeader = String(
        req.headers['x-rapid-signature'] || req.headers['x-signature'] || '',
      );
      const result = await processRapidWebhook({ rawBody, signatureHeader });
      if (!result.signatureValid) {
        res.status(401).json({ ok: false, error: 'Invalid webhook signature', ...result });
        return;
      }
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Webhook error' });
    }
  });

  app.post('/api/rapid/simulate-webhook', async (req, res) => {
    if (process.env.RAPID_ENV === 'LIVE') {
      res.status(403).json({ error: 'Webhook simulation is disabled in LIVE mode.' });
      return;
    }
    try {
      const { sessionId, eventType } = req.body ?? {};
      if (!sessionId || typeof sessionId !== 'string') {
        res.status(400).json({ error: 'sessionId is required.' });
        return;
      }
      const payload = JSON.stringify({
        event: eventType === 'transaction.failed' ? 'transaction.failed' : 'transaction.completed',
        sessionId,
        timestamp: new Date().toISOString(),
      });
      const signature = signRapidWebhookPayload(payload, true);
      const result = await processRapidWebhook({
        rawBody: payload,
        signatureHeader: signature,
        allowEphemeralTestFallback: true,
      });
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Simulation failed' });
    }
  });

  // ---------------------------------------------------------------------------
  // Vite Dev Middleware / Production Static Assets
  // ---------------------------------------------------------------------------
  const distPath = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PlayBeat Digital server listening on http://localhost:${PORT}`);
  });

  // Background ElectronicFirst catalog sync on startup when API key is configured
  void syncElectronicFirstCatalog()
    .then((initialSync) => {
      if (initialSync.sync.source === 'live_api' && initialSync.products.length > 0) {
        replaceSyncedDigitalProducts(initialSync.products);
        console.log(`PlayBeat catalog synced with ${initialSync.products.length} verified products.`);
      }
    })
    .catch(() => {
      // Preserves bundled Playbeat catalog snapshot silently
    });
}

startServer().catch((err) => {
  console.error('Failed to start PlayBeat Digital server:', err);
  process.exit(1);
});
