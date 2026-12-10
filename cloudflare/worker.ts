import catalogSeed from '../data/playbeat-catalog.json';

interface KvNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

interface AssetsFetcherLike {
  fetch(request: Request | string): Promise<Response>;
}

export interface Env {
  ASSETS?: AssetsFetcherLike;
  PLAYBEAT_KV?: KvNamespaceLike;
  ORIGIN_APP_URL?: string;
  APP_URL?: string;
  PRIMARY_DOMAIN?: string;
  ADMIN_DOMAIN?: string;
  USD_TO_PKR_RATE?: string;
  ELECTRONICFIRST_API_KEY?: string;
  ELECTRONICFIRST_API_BASE?: string;
  PAYPAL_ENV?: string;
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  RAPID_ENV?: string;
  RAPID_BASE_URL?: string;
  RAPID_MERCHANT_ID?: string;
  RAPID_CLIENT_ID?: string;
  RAPID_CLIENT_SECRET?: string;
  RAPID_SIGNING_SALT?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_OAUTH_INSTALLED_CLIENT_ID?: string;
  GOOGLE_OAUTH_INSTALLED_CLIENT_SECRET?: string;
  GOOGLE_API_KEY?: string;
  FIREBASE_API_KEY?: string;
  ADMIN_EMAILS?: string;
  ADMIN_PASSCODE?: string;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
  GA_MEASUREMENT_ID?: string;
  ADSENSE_CLIENT_ID?: string;
  GOOGLE_ADSENSE_CLIENT_ID?: string;
  ADSENSE_PUBLISHER_ID?: string;
  ADSENSE_SLOT_HOME?: string;
  ADSENSE_SLOT_CATEGORY?: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_API_TOKEN?: string;
  CLOUDFLARE_ZONE_ID?: string;
  CLOUDFLARE_PAGES_PROJECT?: string;
  CLOUDFLARE_DEPLOY_HOOK_URL?: string;
  GITHUB_TOKEN?: string;
  GITHUB_REPOSITORY?: string;
}

interface EdgeDigitalProduct {
  sku: string;
  publicCode?: string;
  name: string;
  category: string;
  platform: string;
  region?: string;
  originalPriceUsd: number;
  priceUsd: number;
  pricePkr: number;
  discountPercent: number;
  stockCount: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  deliveryType?: string;
  imageUrl?: string;
  description: string;
  activationGuide: string;
  featured?: boolean;
  published?: boolean;
}

interface EdgeBusinessService {
  id: string;
  sku: string;
  name: string;
  category: string;
  packageLevel: string;
  recommendedPkr: number;
  optionalUsd: number;
  deliveryTime: string;
  summary?: string;
  features: string[];
  imageUrl?: string;
  published?: boolean;
}

interface EdgeLiveTvPlan {
  id: string;
  sku: string;
  name: string;
  duration: string;
  lineType: string;
  priceUsd: number;
  pricePkr: number;
  features: string[];
  imageUrl?: string;
  published?: boolean;
}

interface EdgeOrder {
  orderId: string;
  createdAt: string;
  updatedAt: string;
  customerEmail: string;
  customerMobile: string;
  paymentRail: 'rapid' | 'paypal' | 'manual';
  manualChannel?: string;
  manualReference?: string;
  manualSenderAccount?: string;
  currency: 'USD' | 'PKR';
  subtotalUsd: number;
  discountUsd: number;
  promoCode?: string;
  totalUsd: number;
  totalPkr: number;
  status: string;
  statusDetail: string;
  items: Array<{
    sku: string;
    name: string;
    platform: string;
    quantity: number;
    unitPriceUsd: number;
    unitPricePkr: number;
  }>;
  paypalOrderId?: string;
  paypalApprovalUrl?: string;
  rapidSessionId?: string;
  rapidEnvironment?: 'TEST' | 'LIVE';
  rapidTestScenario?: string;
  issuedKeys: Array<{
    sku: string;
    productName: string;
    platform: string;
    keyCode: string;
    source: string;
  }>;
}

interface EdgeWebhookLog {
  id: string;
  receivedAt: string;
  provider: string;
  eventType: string;
  signatureValid: boolean;
  sessionId?: string;
  orderId?: string;
  payloadSummary: string;
}

interface EdgeUserSession {
  email: string;
  name: string;
  picture?: string;
  role: 'admin' | 'member';
  provider: 'google' | 'admin-passcode' | 'password' | 'firebase';
  authenticatedAt: string;
}

interface EdgeUserNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  type: 'order' | 'account' | 'system';
  createdAt: string;
}

interface EdgeUserRecord {
  profile: {
    id: string;
    email: string;
    name: string;
    phone: string;
    country: string;
    preferredCurrency: 'USD' | 'PKR';
    picture?: string;
    provider: 'password' | 'google' | 'firebase';
    createdAt: string;
    updatedAt: string;
  };
  passwordSalt?: string;
  passwordHash?: string;
  wishlistSkus: string[];
  notifications: EdgeUserNotification[];
}

interface EdgeAnalyticsState {
  totalPageViews: number;
  sessionIds: string[];
  productClicks: number;
  addToCartCount: number;
  checkoutStarts: number;
  byCategory: Record<string, number>;
  dailyViews: Record<string, number>;
  recentEvents: Array<{
    id: string;
    type: string;
    label: string;
    path: string;
    valueUsd?: number;
    timestamp: string;
  }>;
  integrations: {
    gaMeasurementId: string;
    adsenseClientId: string;
    adsensePublisherId: string;
    adsenseSlotHome: string;
    adsenseSlotCategory: string;
    cfEnvironment: 'Production' | 'Preview' | 'Staging';
    updatedAt: string;
  };
}

const KV_ORDERS = 'orders:v1';
const KV_ANALYTICS = 'analytics:v1';
const KV_INQUIRIES = 'inquiries:v1';
const KV_ADMIN_AUTH = 'auth:admin:v1';
const KV_HMAC_SECRET = 'auth:hmac:secret:v1';
const KV_CATALOG_SYNCED = 'catalog:synced:v1';

const PROMO_CODES: Record<string, number> = {
  PLAY10: 0.1,
  CYBER20: 0.2,
};

const CURATED_ITEMS = [
  { sku: 'netflix-4k', name: 'Netflix 4K UHD', platform: 'Streaming', priceUsd: 9.99 },
  { sku: 'youtube-premium', name: 'YouTube Premium', platform: 'Streaming', priceUsd: 7.99 },
  { sku: 'prime-video', name: 'Prime Video Pass', platform: 'Streaming', priceUsd: 6.49 },
  { sku: 'chatgpt-pro', name: 'ChatGPT Pro', platform: 'AI Tools', priceUsd: 19.99 },
  { sku: 'capcut-pro', name: 'CapCut Pro', platform: 'Creative AI', priceUsd: 8.99 },
  { sku: 'xbox-game-pass', name: 'Xbox Game Pass', platform: 'Xbox', priceUsd: 11.99 },
  { sku: 'microsoft-office', name: 'Microsoft 365', platform: 'Windows / Office', priceUsd: 14.99 },
  { sku: 'pb-all-access', name: 'PlayBeat All-Access', platform: 'Bundle Plan', priceUsd: 12.0 },
  { sku: 'spotify-duo-pro', name: 'Spotify HiFi Studio', platform: 'Music', priceUsd: 6.99 },
  { sku: 'nord-cyber-vpn', name: 'CyberShield VPN Pro', platform: 'Security', priceUsd: 5.49 },
  { sku: 'adobe-creative-pass', name: 'Creative Cloud Pro', platform: 'Software', priceUsd: 24.99 },
  { sku: 'cyber-drift-2099', name: 'Neon Drift 2099', platform: 'Steam', priceUsd: 29.99 },
  { sku: 'valor-credits-5000', name: '5,000 Cyber Credits', platform: 'Game Credits', priceUsd: 19.99 },
  { sku: 'arena-tournament-pass', name: 'PlayBeat Pro Circuit', platform: 'Tournament', priceUsd: 9.99 },
  { sku: 'playbeat-ai-studio', name: 'PlayBeat AI Studio', platform: 'AI Studio', priceUsd: 18.0 },
  { sku: 'midjourney-pro-pack', name: 'VisionForge Fast GPU', platform: 'Image & Video AI', priceUsd: 15.99 },
  { sku: 'voice-synth-ultra', name: 'VoiceSynth Ultra', platform: 'Audio AI', priceUsd: 11.49 },
  { sku: 'creator-brand-kit', name: 'Cyberpunk Stream Overlays', platform: 'Business Service', priceUsd: 49.0 },
  { sku: 'ai-workflow-setup', name: 'AI Workflow Automation', platform: 'Business Service', priceUsd: 89.0 },
  { sku: 'security-audit-pro', name: 'Digital Account Hardening', platform: 'Business Service', priceUsd: 35.0 },
];

const GA4_RE = /^G-[A-Z0-9]{4,16}$/i;
const ADSENSE_CLIENT_RE = /^ca-pub-\d{10,20}$/;
const ADSENSE_PUB_RE = /^(ca-)?pub-\d{10,20}$/;
const ADSENSE_SLOT_RE = /^\d{6,16}$/;
const GITHUB_REPO_RE = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;

const enc = new TextEncoder();

function jsonResponse(payload: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...(extraHeaders || {}),
    },
  });
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(byteLen: number): string {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

async function sha256Base64Url(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(input));
  return toBase64Url(new Uint8Array(digest));
}

async function hmacSha256Hex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return toHex(new Uint8Array(sig));
}

async function hmacSha256Base64Url(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return toBase64Url(new Uint8Array(sig));
}

async function hashPasscodePbkdf2(passcode: string, saltHex: string): Promise<string> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passcode),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations: 100_000,
      hash: 'SHA-256',
    },
    baseKey,
    256,
  );
  return toHex(new Uint8Array(bits));
}

function getGoogleClientId(env: Env): string {
  return (env.GOOGLE_CLIENT_ID || env.GOOGLE_OAUTH_INSTALLED_CLIENT_ID || '').trim();
}

function getGoogleClientSecret(env: Env): string {
  return (env.GOOGLE_CLIENT_SECRET || env.GOOGLE_OAUTH_INSTALLED_CLIENT_SECRET || '').trim();
}

function getEnvPasscode(env: Env): string {
  return (env.ADMIN_PASSCODE || env.ADMIN_PASSWORD || '').trim();
}

function getUsdToPkrRate(env: Env): number {
  const r = Number(env.USD_TO_PKR_RATE || 278.5);
  return Number.isFinite(r) && r > 0 ? r : 278.5;
}

async function getHmacSecret(env: Env): Promise<string> {
  const explicit = (
    env.SESSION_SECRET ||
    env.ADMIN_PASSCODE ||
    env.ADMIN_PASSWORD ||
    getGoogleClientSecret(env) ||
    ''
  ).trim();
  if (explicit) return explicit;
  if (env.PLAYBEAT_KV) {
    const existing = await env.PLAYBEAT_KV.get(KV_HMAC_SECRET);
    if (existing) return existing;
    const generated = randomHex(32);
    await env.PLAYBEAT_KV.put(KV_HMAC_SECRET, generated);
    return generated;
  }
  return randomHex(32);
}

async function signBearerToken(env: Env, session: EdgeUserSession): Promise<string> {
  const secret = await getHmacSecret(env);
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const payload = toBase64Url(enc.encode(JSON.stringify({ session, exp })));
  const sig = await hmacSha256Base64Url(secret, payload);
  return `${payload}.${sig}`;
}

async function verifyBearerToken(env: Env, authHeader: string | null): Promise<EdgeUserSession | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const secret = await getHmacSecret(env);
  const expected = await hmacSha256Base64Url(secret, payload);
  if (!constantTimeEqual(sig, expected)) return null;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as {
      session: EdgeUserSession;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed.session;
  } catch {
    return null;
  }
}

async function kvReadJson<T>(env: Env, key: string, fallback: T): Promise<T> {
  if (!env.PLAYBEAT_KV) return fallback;
  try {
    const raw = await env.PLAYBEAT_KV.get(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function kvWriteJson(env: Env, key: string, value: unknown, ttlSeconds?: number): Promise<void> {
  if (!env.PLAYBEAT_KV) return;
  await env.PLAYBEAT_KV.put(
    key,
    JSON.stringify(value),
    ttlSeconds ? { expirationTtl: ttlSeconds } : undefined,
  );
}

async function getOrdersState(env: Env): Promise<{ orders: EdgeOrder[]; webhookLogs: EdgeWebhookLog[] }> {
  return kvReadJson(env, KV_ORDERS, { orders: [], webhookLogs: [] });
}

async function saveOrder(env: Env, order: EdgeOrder): Promise<EdgeOrder> {
  const state = await getOrdersState(env);
  const idx = state.orders.findIndex((o) => o.orderId === order.orderId);
  if (idx >= 0) state.orders[idx] = order;
  else state.orders.unshift(order);
  state.orders = state.orders.slice(0, 250);
  await kvWriteJson(env, KV_ORDERS, state);
  return order;
}

async function appendWebhookLog(env: Env, log: EdgeWebhookLog): Promise<void> {
  const state = await getOrdersState(env);
  state.webhookLogs.unshift(log);
  state.webhookLogs = state.webhookLogs.slice(0, 120);
  await kvWriteJson(env, KV_ORDERS, state);
}

const FIREBASE_PROJECT_ID_EDGE = 'gen-lang-client-0032121501';
const FIREBASE_JWK_URL_EDGE =
  'https://www.googleapis.com/robot/v1/metadata/jwk/securetoken@system.gserviceaccount.com';
const USER_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface EdgeJwkKey extends JsonWebKey {
  kid?: string;
}

let edgeJwkCache: { keys: EdgeJwkKey[]; expiresAt: number } = { keys: [], expiresAt: 0 };

async function getEdgeFirebaseJwks(): Promise<EdgeJwkKey[]> {
  if (edgeJwkCache.keys.length > 0 && Date.now() < edgeJwkCache.expiresAt) {
    return edgeJwkCache.keys;
  }
  const res = await fetch(FIREBASE_JWK_URL_EDGE);
  if (!res.ok) {
    throw new Error(`Unable to fetch Firebase verification keys (HTTP ${res.status}).`);
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const match = cacheControl.match(/max-age=(\d+)/i);
  const maxAge = match ? Number(match[1]) : 3600;
  const body = (await res.json()) as { keys?: EdgeJwkKey[] };
  if (!Array.isArray(body.keys) || body.keys.length === 0) {
    throw new Error('Firebase public JWK set is empty.');
  }
  edgeJwkCache = {
    keys: body.keys,
    expiresAt: Date.now() + Math.max(300, Math.min(86400, maxAge)) * 1000,
  };
  return edgeJwkCache.keys;
}

async function verifyEdgeFirebaseToken(idToken: string): Promise<{
  email: string;
  name: string;
  picture?: string;
}> {
  const parts = String(idToken || '').trim().split('.');
  if (parts.length !== 3) throw new Error('Malformed Firebase ID token.');
  const [headerB64, payloadB64, sigB64] = parts;
  const decoder = new TextDecoder();
  const header = JSON.parse(decoder.decode(fromBase64Url(headerB64))) as { alg?: string; kid?: string };
  const payload = JSON.parse(decoder.decode(fromBase64Url(payloadB64))) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    name?: string;
    picture?: string;
  };
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported Firebase token signature algorithm.');
  }
  const keys = await getEdgeFirebaseJwks();
  let matched = keys.find((k) => k.kid === header.kid);
  if (!matched) {
    edgeJwkCache.expiresAt = 0;
    matched = (await getEdgeFirebaseJwks()).find((k) => k.kid === header.kid);
  }
  if (!matched) throw new Error('Firebase token signing key not recognized.');

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    matched,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const verified = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    fromBase64Url(sigB64),
    enc.encode(`${headerB64}.${payloadB64}`),
  );
  if (!verified) throw new Error('Firebase ID token signature verification failed.');

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID_EDGE) throw new Error('Firebase token audience mismatch.');
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID_EDGE}`) {
    throw new Error('Firebase token issuer mismatch.');
  }
  if (!payload.sub) throw new Error('Firebase token missing subject.');
  if (!payload.exp || payload.exp <= nowSec) throw new Error('Firebase ID token has expired.');
  if (payload.iat && payload.iat > nowSec + 300) throw new Error('Firebase ID token issued in the future.');
  const rawEmail = String(payload.email || '').trim().toLowerCase();
  if (!USER_EMAIL_RE.test(rawEmail)) {
    throw new Error('Firebase account does not include a valid email address.');
  }
  return {
    email: rawEmail,
    name: (payload.name || rawEmail.split('@')[0] || 'PlayBeat Member').trim().slice(0, 100),
    picture:
      typeof payload.picture === 'string' && payload.picture.startsWith('https://')
        ? payload.picture.slice(0, 400)
        : undefined,
  };
}

async function userKvKey(email: string): Promise<string> {
  const hash = await sha256Base64Url(email.trim().toLowerCase());
  return `user:v1:${hash}`;
}

function makeFreshEdgeUser(params: {
  email: string;
  name?: string;
  phone?: string;
  country?: string;
  preferredCurrency?: 'USD' | 'PKR';
  picture?: string;
  provider: 'password' | 'google' | 'firebase';
  passwordSalt?: string;
  passwordHash?: string;
}): EdgeUserRecord {
  const email = params.email.trim().toLowerCase();
  const now = new Date().toISOString();
  return {
    profile: {
      id: `usr_${randomHex(8)}`,
      email,
      name: (params.name || email.split('@')[0] || 'PlayBeat Member').trim().slice(0, 100),
      phone: (params.phone || '').trim().slice(0, 32),
      country: (params.country || '').trim().slice(0, 64),
      preferredCurrency: params.preferredCurrency === 'PKR' ? 'PKR' : 'USD',
      picture:
        params.picture && params.picture.startsWith('https://')
          ? params.picture.slice(0, 400)
          : undefined,
      provider: params.provider,
      createdAt: now,
      updatedAt: now,
    },
    passwordSalt: params.passwordSalt,
    passwordHash: params.passwordHash,
    wishlistSkus: [],
    notifications: [],
  };
}

async function getOrCreateEdgeUser(env: Env, session: EdgeUserSession): Promise<EdgeUserRecord> {
  const key = await userKvKey(session.email);
  const existing = await kvReadJson<EdgeUserRecord | null>(env, key, null);
  if (existing) return existing;
  const provider: 'password' | 'google' | 'firebase' =
    session.provider === 'firebase'
      ? 'firebase'
      : session.provider === 'google'
        ? 'google'
        : 'password';
  const fresh = makeFreshEdgeUser({
    email: session.email,
    name: session.name,
    picture: session.picture,
    provider,
  });
  await kvWriteJson(env, key, fresh);
  return fresh;
}

function isSubscriptionEdgeItem(item: EdgeOrder['items'][number]): boolean {
  const sku = item.sku.toLowerCase();
  const platform = item.platform.toLowerCase();
  if (
    platform.includes('playbeat tv') ||
    platform.includes('streaming') ||
    platform.includes('bundle') ||
    platform.includes('security') ||
    platform.includes('ai') ||
    platform.includes('music')
  ) {
    return true;
  }
  return [
    'netflix',
    'youtube',
    'prime-video',
    'pb-all-access',
    'spotify',
    'nord',
    'vpn',
    'adobe',
    'chatgpt',
    'capcut',
    'xbox-game-pass',
    'playbeat-ai-studio',
    'midjourney',
    'voice-synth',
    'tv',
  ].some((token) => sku.includes(token));
}

async function buildEdgeUserDashboard(env: Env, session: EdgeUserSession) {
  const [record, ordersState, inquiries] = await Promise.all([
    getOrCreateEdgeUser(env, session),
    getOrdersState(env),
    kvReadJson<Array<Record<string, unknown>>>(env, KV_INQUIRIES, []),
  ]);
  const email = session.email.trim().toLowerCase();
  const orders = ordersState.orders.filter((o) => o.customerEmail.trim().toLowerCase() === email);
  const userInquiries = inquiries.filter(
    (inq) => String(inq.customerEmail || '').trim().toLowerCase() === email,
  );
  const subscriptions: Array<{
    id: string;
    orderId: string;
    sku: string;
    name: string;
    platform: string;
    keyCode?: string;
    status: 'Active' | 'Pending';
    startedAt: string;
    unitPriceUsd: number;
  }> = [];
  for (const order of orders) {
    if (
      order.status !== 'PAID_FULFILLED' &&
      order.status !== 'PENDING_VERIFICATION' &&
      order.status !== 'PROCESSING'
    ) {
      continue;
    }
    for (const item of order.items) {
      if (!isSubscriptionEdgeItem(item)) continue;
      const key = order.issuedKeys.find((k) => k.sku === item.sku);
      subscriptions.push({
        id: `${order.orderId}_${item.sku}`,
        orderId: order.orderId,
        sku: item.sku,
        name: item.name,
        platform: item.platform,
        keyCode: key?.keyCode,
        status: order.status === 'PAID_FULFILLED' ? 'Active' : 'Pending',
        startedAt: order.createdAt,
        unitPriceUsd: item.unitPriceUsd,
      });
    }
  }
  return {
    profile: record.profile,
    subscriptions,
    orders,
    notifications: record.notifications,
    wishlistSkus: record.wishlistSkus,
    inquiries: userInquiries,
  };
}

async function appendEdgeOrderNotification(
  env: Env,
  customerEmail: string,
  payload: { title: string; detail: string; type?: 'order' | 'account' | 'system' },
): Promise<void> {
  const email = customerEmail.trim().toLowerCase();
  if (!USER_EMAIL_RE.test(email)) return;
  const key = await userKvKey(email);
  const existing = await kvReadJson<EdgeUserRecord | null>(env, key, null);
  if (!existing) return;
  const now = new Date();
  const note: EdgeUserNotification = {
    id: `ntf_${now.getTime()}_${randomHex(2)}`,
    title: payload.title.slice(0, 120),
    detail: payload.detail.slice(0, 240),
    time: 'Just now',
    unread: true,
    type: payload.type || 'order',
    createdAt: now.toISOString(),
  };
  existing.notifications = [note, ...existing.notifications].slice(0, 40);
  await kvWriteJson(env, key, existing);
}

function defaultAnalyticsState(env: Env): EdgeAnalyticsState {
  const rawAdClient = (env.ADSENSE_CLIENT_ID || env.GOOGLE_ADSENSE_CLIENT_ID || 'ca-pub-8299018145418498').trim();
  const adClient = ADSENSE_CLIENT_RE.test(rawAdClient) ? rawAdClient : 'ca-pub-8299018145418498';
  const rawAdPub = (env.ADSENSE_PUBLISHER_ID || (adClient ? adClient.replace(/^ca-/, '') : 'pub-8299018145418498')).trim();
  const adPub = ADSENSE_PUB_RE.test(rawAdPub) ? rawAdPub.replace(/^ca-/, '') : 'pub-8299018145418498';
  const rawGa = (env.GA_MEASUREMENT_ID || 'G-3B2WXX8B62').trim();
  const gaId = GA4_RE.test(rawGa) ? rawGa.toUpperCase() : 'G-3B2WXX8B62';
  return {
    totalPageViews: 0,
    sessionIds: [],
    productClicks: 0,
    addToCartCount: 0,
    checkoutStarts: 0,
    byCategory: {},
    dailyViews: {},
    recentEvents: [],
    integrations: {
      gaMeasurementId: gaId,
      adsenseClientId: adClient,
      adsensePublisherId: adPub,
      adsenseSlotHome: (env.ADSENSE_SLOT_HOME || '').trim(),
      adsenseSlotCategory: (env.ADSENSE_SLOT_CATEGORY || '').trim(),
      cfEnvironment: 'Production',
      updatedAt: new Date().toISOString(),
    },
  };
}

async function getAnalyticsState(env: Env): Promise<EdgeAnalyticsState> {
  const def = defaultAnalyticsState(env);
  const stored = await kvReadJson<Partial<EdgeAnalyticsState>>(env, KV_ANALYTICS, {});
  const mergedInt = {
    ...def.integrations,
    ...(stored.integrations || {}),
  };
  if (def.integrations.gaMeasurementId) mergedInt.gaMeasurementId = def.integrations.gaMeasurementId;
  if (def.integrations.adsenseClientId) mergedInt.adsenseClientId = def.integrations.adsenseClientId;
  if (def.integrations.adsensePublisherId) mergedInt.adsensePublisherId = def.integrations.adsensePublisherId;
  if (def.integrations.adsenseSlotHome) mergedInt.adsenseSlotHome = def.integrations.adsenseSlotHome;
  if (def.integrations.adsenseSlotCategory) mergedInt.adsenseSlotCategory = def.integrations.adsenseSlotCategory;

  return {
    totalPageViews: Number(stored.totalPageViews || 0),
    sessionIds: Array.isArray(stored.sessionIds) ? stored.sessionIds.slice(-1000) : [],
    productClicks: Number(stored.productClicks || 0),
    addToCartCount: Number(stored.addToCartCount || 0),
    checkoutStarts: Number(stored.checkoutStarts || 0),
    byCategory: stored.byCategory || {},
    dailyViews: stored.dailyViews || {},
    recentEvents: Array.isArray(stored.recentEvents) ? stored.recentEvents : [],
    integrations: mergedInt,
  };
}

function getBaseCatalog(): {
  digitalProducts: EdgeDigitalProduct[];
  businessServices: EdgeBusinessService[];
  liveTvPlans: EdgeLiveTvPlan[];
  lastPublishedSyncAt: string;
} {
  const seed = catalogSeed as unknown as {
    digitalProducts?: EdgeDigitalProduct[];
    businessServices?: EdgeBusinessService[];
    liveTvPlans?: EdgeLiveTvPlan[];
    lastPublishedSyncAt?: string;
  };
  return {
    digitalProducts: Array.isArray(seed.digitalProducts) ? seed.digitalProducts : [],
    businessServices: Array.isArray(seed.businessServices) ? seed.businessServices : [],
    liveTvPlans: Array.isArray(seed.liveTvPlans) ? seed.liveTvPlans : [],
    lastPublishedSyncAt: seed.lastPublishedSyncAt || new Date().toISOString(),
  };
}

async function getEffectiveCatalog(env: Env) {
  const base = getBaseCatalog();
  const synced = await kvReadJson<{ digitalProducts?: EdgeDigitalProduct[]; syncedAt?: string }>(
    env,
    KV_CATALOG_SYNCED,
    {},
  );
  const rate = getUsdToPkrRate(env);
  const digitalRaw =
    Array.isArray(synced.digitalProducts) && synced.digitalProducts.length > 0
      ? synced.digitalProducts
      : base.digitalProducts;

  return {
    digitalProducts: digitalRaw
      .filter((p) => p.published !== false)
      .map((p) => ({
        sku: p.publicCode || p.sku,
        publicCode: p.publicCode,
        name: p.name,
        category: p.category,
        platform: p.platform,
        region: p.region || 'Worldwide',
        originalPriceUsd: p.originalPriceUsd,
        priceUsd: p.priceUsd,
        pricePkr: Math.round(p.priceUsd * rate),
        discountPercent: p.discountPercent,
        stockCount: p.stockCount,
        stockStatus: p.stockStatus,
        deliveryType: p.deliveryType || 'Instant Digital Key',
        imageUrl: p.imageUrl || '/src/assets/images/cat_pc_keys_1795024331948.jpg',
        description: p.description,
        activationGuide: p.activationGuide,
        featured: Boolean(p.featured),
        published: true,
      })),
    businessServices: base.businessServices
      .filter((s) => s.published !== false)
      .map((s) => {
        const slug = s.sku.replace(/^PB-SVC-/i, '').toLowerCase();
        return {
          ...s,
          recommendedPkr: s.recommendedPkr || Math.round(s.optionalUsd * rate),
          imageUrl:
            s.imageUrl && s.imageUrl.startsWith('/')
              ? s.imageUrl
              : slug
                ? `/img/services/${slug}.jpg`
                : '/src/assets/images/cat_software_cards_1795024408469.jpg',
        };
      }),
    liveTvPlans: base.liveTvPlans
      .filter((t) => t.published !== false)
      .map((t) => ({
        ...t,
        pricePkr: Math.round(t.priceUsd * rate),
        imageUrl: t.imageUrl || '/assets/playbeat/cta-showcase.webp',
      })),
    lastPublishedSyncAt: synced.syncedAt || base.lastPublishedSyncAt,
  };
}

async function computeAuthoritativeCart(
  env: Env,
  cartItems: Array<{ sku: string; quantity: number }>,
  promoCode?: string,
) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error('Shopping cart is empty.');
  }
  const cat = await getEffectiveCatalog(env);
  const rawBase = getBaseCatalog();
  const rate = getUsdToPkrRate(env);

  const items = cartItems.map((entry) => {
    const sku = String(entry?.sku || '').trim();
    const quantity = Math.max(1, Math.min(20, Math.floor(Number(entry?.quantity) || 1)));

    const prod =
      rawBase.digitalProducts.find((p) => p.sku === sku || p.publicCode === sku) ||
      cat.digitalProducts.find((p) => p.sku === sku || p.publicCode === sku);
    if (prod) {
      if (prod.stockStatus === 'Out of Stock') throw new Error(`Product out of stock: ${sku}`);
      return {
        sku: prod.sku,
        name: prod.name,
        platform: prod.platform,
        quantity,
        unitPriceUsd: prod.priceUsd,
        unitPricePkr: Math.round(prod.priceUsd * rate),
      };
    }

    const svc = cat.businessServices.find((s) => s.sku === sku || s.id === sku);
    if (svc) {
      return {
        sku: svc.sku,
        name: svc.name,
        platform: 'Business Service',
        quantity,
        unitPriceUsd: svc.optionalUsd,
        unitPricePkr: svc.recommendedPkr || Math.round(svc.optionalUsd * rate),
      };
    }

    const tv = cat.liveTvPlans.find((t) => t.sku === sku || t.id === sku);
    if (tv) {
      return {
        sku: tv.sku,
        name: tv.name,
        platform: 'Playbeat TV',
        quantity,
        unitPriceUsd: tv.priceUsd,
        unitPricePkr: Math.round(tv.priceUsd * rate),
      };
    }

    const curated = CURATED_ITEMS.find((c) => c.sku === sku);
    if (curated) {
      return {
        sku: curated.sku,
        name: curated.name,
        platform: curated.platform,
        quantity,
        unitPriceUsd: curated.priceUsd,
        unitPricePkr: Math.round(curated.priceUsd * rate),
      };
    }

    throw new Error(`Unavailable or unknown product SKU: ${sku}`);
  });

  const subtotalUsd = Number(
    items.reduce((sum, item) => sum + item.unitPriceUsd * item.quantity, 0).toFixed(2),
  );
  const subtotalPkr = Math.round(items.reduce((sum, item) => sum + item.unitPricePkr * item.quantity, 0));
  const normalizedPromo = String(promoCode || '').trim().toUpperCase();
  const discountRate = normalizedPromo && PROMO_CODES[normalizedPromo] ? PROMO_CODES[normalizedPromo] : 0;
  const discountUsd = Number((subtotalUsd * discountRate).toFixed(2));
  const totalUsd = Number(Math.max(0.01, subtotalUsd - discountUsd).toFixed(2));
  const totalPkr = Math.max(1, Math.round(subtotalPkr * (1 - discountRate)));

  return {
    items,
    subtotalUsd,
    discountUsd,
    promoCode: discountRate > 0 ? normalizedPromo : undefined,
    totalUsd,
    totalPkr,
  };
}

function fulfillOrderEdge(order: EdgeOrder): EdgeOrder {
  if (order.issuedKeys.length > 0 && order.status === 'PAID_FULFILLED') return order;
  const issuedKeys: EdgeOrder['issuedKeys'] = [];
  for (const item of order.items) {
    for (let i = 0; i < item.quantity; i++) {
      if (item.platform === 'Business Service') {
        issuedKeys.push({
          sku: item.sku,
          productName: item.name,
          platform: item.platform,
          keyCode: `PB-PROJECT-ONBOARD-${randomHex(3).toUpperCase()}`,
          source: 'PlayBeat Fulfillment',
        });
      } else if (item.platform === 'Playbeat TV') {
        const d = () => String(Math.floor(1000 + Math.random() * 9000));
        issuedKeys.push({
          sku: item.sku,
          productName: item.name,
          platform: item.platform,
          keyCode: item.sku.includes('XTREAM')
            ? `XTREAM: playbeat.live | U:pb_${d()} | P:tv_${d()}`
            : `ACTIVECODE: ${d()}-${d()}-${d()}-${d()}`,
          source: 'PlayBeat Fulfillment',
        });
      } else {
        issuedKeys.push({
          sku: item.sku,
          productName: item.name,
          platform: item.platform,
          keyCode: `PB-${randomHex(2).toUpperCase()}-${randomHex(2).toUpperCase()}-${randomHex(2).toUpperCase()}`,
          source: 'PlayBeat Digital Inventory',
        });
      }
    }
  }
  return {
    ...order,
    status: 'PAID_FULFILLED',
    statusDetail: 'Payment verified and PlayBeat digital delivery issued.',
    issuedKeys,
    updatedAt: new Date().toISOString(),
  };
}

async function resolveUserSession(request: Request, env: Env): Promise<EdgeUserSession | null> {
  const bearer = await verifyBearerToken(env, request.headers.get('Authorization'));
  if (bearer) return bearer;
  const cookies = parseCookies(request.headers.get('Cookie'));
  const sessionId = cookies['oauth_session'];
  if (!sessionId || !env.PLAYBEAT_KV) return null;
  const session = await kvReadJson<EdgeUserSession | null>(env, `auth:sess:${sessionId}`, null);
  return session;
}

function isAllowedOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const reqUrl = new URL(request.url);
    if (parsed.origin === reqUrl.origin) return true;
    const primary = (env.PRIMARY_DOMAIN || 'playbeat.digital').trim().toLowerCase();
    const admin = (env.ADMIN_DOMAIN || 'admin.playbeat.digital').trim().toLowerCase();
    return (
      parsed.hostname.toLowerCase() === primary ||
      parsed.hostname.toLowerCase() === admin ||
      parsed.hostname.endsWith('.pages.dev') ||
      parsed.hostname.endsWith('.workers.dev')
    );
  } catch {
    return false;
  }
}

function renderOAuthHtml(success: boolean, detail?: string): Response {
  const safeDetail = String(detail || 'Authentication cancelled or failed')
    .replace(/[<>&"'`]/g, '')
    .slice(0, 140);
  const payload = JSON.stringify({
    type: 'OAUTH_AUTH_SUCCESS',
    ok: success,
    error: success ? undefined : safeDetail,
  });
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${
      success ? 'PlayBeat Authentication Complete' : 'PlayBeat Authentication Error'
    }</title><style>body{font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}.box{max-width:400px;padding:24px;border-radius:14px;background:#1e293b;border:1px solid #334155;text-align:center}p{color:#cbd5e1;font-size:14px}</style></head><body><div class="box"><h2>${
      success ? 'Signed In with Google' : 'Sign-In Incomplete'
    }</h2><p>${
      success ? 'Closing this window and returning to PlayBeat Digital...' : safeDetail
    }</p></div><script>(function(){var m=${payload};try{if(window.opener&&!window.opener.closed){window.opener.postMessage(m,window.location.origin);}}catch(e){}setTimeout(function(){window.close();},450);})();</script></body></html>`,
    {
      status: success ? 200 : 400,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    },
  );
}

function getCloudflareReadinessEdge(env: Env) {
  const accountId = Boolean((env.CLOUDFLARE_ACCOUNT_ID || '').trim());
  const apiToken = Boolean((env.CLOUDFLARE_API_TOKEN || '').trim());
  const zoneId = Boolean((env.CLOUDFLARE_ZONE_ID || '').trim());
  const pagesProject = Boolean((env.CLOUDFLARE_PAGES_PROJECT || '').trim());
  const deployHook = Boolean((env.CLOUDFLARE_DEPLOY_HOOK_URL || '').trim());
  const githubToken = Boolean((env.GITHUB_TOKEN || '').trim());
  const rawRepo = (env.GITHUB_REPOSITORY || 'uzzirulzz-cyber/Playbeatstore').trim();

  return {
    primaryDomain: (env.PRIMARY_DOMAIN || 'playbeat.digital').trim(),
    adminDomain: (env.ADMIN_DOMAIN || 'admin.playbeat.digital').trim(),
    githubRepo: GITHUB_REPO_RE.test(rawRepo) ? rawRepo : 'uzzirulzz-cyber/Playbeatstore',
    workflowFile: '.github/workflows/deploy.yml',
    secrets: { accountId, apiToken, zoneId, pagesProject, deployHook, githubToken },
    readyForDeploy: deployHook || (accountId && apiToken && pagesProject) || githubToken,
    lastDeployAttempt: null,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();
    const primaryDomain = (env.PRIMARY_DOMAIN || 'playbeat.digital').toLowerCase();
    const adminDomain = (env.ADMIN_DOMAIN || 'admin.playbeat.digital').toLowerCase();
    const isAdminSurface = url.hostname.toLowerCase() === adminDomain || pathname.startsWith('/admin');

    // Optional upstream proxy mode when ORIGIN_APP_URL is explicitly configured
    const originBase = (env.ORIGIN_APP_URL || '').trim().replace(/\/+$/, '');
    if (originBase && (pathname.startsWith('/api/') || pathname.startsWith('/auth/'))) {
      const targetUrl = new URL(pathname + url.search, originBase);
      const fwd = new Headers(request.headers);
      fwd.set('X-Forwarded-Host', url.host);
      fwd.set('X-PlayBeat-Surface', isAdminSurface ? 'admin' : 'storefront');
      return fetch(targetUrl.toString(), {
        method,
        headers: fwd,
        body: method === 'GET' || method === 'HEAD' ? undefined : request.body,
        redirect: 'manual',
      });
    }

    try {
      // 1. AdSense /ads.txt (dynamic override or static asset fallback)
      if (pathname === '/ads.txt' && method === 'GET') {
        const analytics = await getAnalyticsState(env);
        const pub = analytics.integrations.adsensePublisherId;
        if (pub) {
          return new Response(
            `google.com, ${pub.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`,
            {
              status: 200,
              headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Cache-Control': 'public, max-age=3600',
              },
            },
          );
        }
        if (env.ASSETS) return env.ASSETS.fetch(request);
      }

      // 2. Public Health, Config, Catalog, Cart Quote
      if (pathname === '/api/health' && method === 'GET') {
        return jsonResponse({ ok: true, store: 'PlayBeat Digital', edge: 'cloudflare', timestamp: new Date().toISOString() });
      }

      if (pathname === '/api/config' && method === 'GET') {
        const analytics = await getAnalyticsState(env);
        const rapidBase = (env.RAPID_BASE_URL || 'https://secure.rapid-gateway.com').replace(/\/+$/, '');
        return jsonResponse({
          storeName: 'PlayBeat Digital',
          pkrPerUsd: getUsdToPkrRate(env),
          defaultRail: 'rapid',
          paypal: {
            enabled: Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET),
            environment: env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox',
          },
          rapid: {
            enabled: Boolean(env.RAPID_MERCHANT_ID && env.RAPID_CLIENT_ID && env.RAPID_CLIENT_SECRET),
            merchantId: env.RAPID_MERCHANT_ID || '',
            environment: env.RAPID_ENV === 'LIVE' ? 'LIVE' : 'TEST',
            sdkUrl: `${rapidBase}/sdk/v1/rapidpay.js`,
          },
          electronicFirst: { configured: Boolean(env.ELECTRONICFIRST_API_KEY) },
          googleAuth: {
            enabled: Boolean(getGoogleClientId(env) && getGoogleClientSecret(env)),
            redirectUri: `${url.origin}/auth/callback`,
          },
          analytics: {
            enabled: Boolean(analytics.integrations.gaMeasurementId),
            measurementId: analytics.integrations.gaMeasurementId,
          },
          adsense: {
            enabled: Boolean(analytics.integrations.adsenseClientId),
            clientId: analytics.integrations.adsenseClientId,
            publisherId: analytics.integrations.adsensePublisherId,
            slotHome: analytics.integrations.adsenseSlotHome,
            slotCategory: analytics.integrations.adsenseSlotCategory,
          },
          domains: { primary: primaryDomain, admin: adminDomain },
          googleCloud: {
            apiKeyConfigured: Boolean((env.GOOGLE_API_KEY || '').trim()),
            firebaseProjectId: 'gen-lang-client-0032121501',
            adsensePlatformApiEnabled: Boolean((env.GOOGLE_API_KEY || '').trim()),
          },
        });
      }

      if (pathname === '/api/storefront/catalog' && method === 'GET') {
        return jsonResponse(await getEffectiveCatalog(env));
      }

      if (pathname === '/api/cart/quote' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          items?: Array<{ sku: string; quantity: number }>;
          promoCode?: string;
        };
        const quote = await computeAuthoritativeCart(env, body.items || [], body.promoCode);
        return jsonResponse(quote);
      }

      if (pathname === '/api/analytics/event' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          type?: string;
          label?: string;
          path?: string;
          sessionKey?: string;
          categoryLabel?: string;
          valueUsd?: number;
        };
        const allowed = new Set([
          'page_view',
          'category_view',
          'product_view',
          'add_to_cart',
          'checkout_start',
          'order_completed',
        ]);
        if (!body.type || !allowed.has(body.type)) {
          return jsonResponse({ error: 'Invalid analytics event type.' }, 400);
        }
        const data = await getAnalyticsState(env);
        const today = new Date().toISOString().slice(0, 10);
        if (body.type === 'page_view') {
          data.totalPageViews += 1;
          data.dailyViews[today] = (data.dailyViews[today] || 0) + 1;
        } else if (body.type === 'category_view') {
          const catKey = (body.categoryLabel || body.label || 'home').slice(0, 48);
          data.byCategory[catKey] = (data.byCategory[catKey] || 0) + 1;
          data.dailyViews[today] = (data.dailyViews[today] || 0) + 1;
        } else if (body.type === 'product_view') {
          data.productClicks += 1;
        } else if (body.type === 'add_to_cart') {
          data.addToCartCount += 1;
        } else if (body.type === 'checkout_start') {
          data.checkoutStarts += 1;
        }
        if (body.sessionKey && !data.sessionIds.includes(body.sessionKey)) {
          data.sessionIds.push(body.sessionKey.slice(0, 64));
          data.sessionIds = data.sessionIds.slice(-1000);
        }
        data.recentEvents.unshift({
          id: `evt_${Date.now()}_${randomHex(2)}`,
          type: body.type,
          label: String(body.label || 'storefront').slice(0, 120),
          path: String(body.path || '/').slice(0, 120),
          valueUsd: typeof body.valueUsd === 'number' && Number.isFinite(body.valueUsd) ? body.valueUsd : undefined,
          timestamp: new Date().toISOString(),
        });
        data.recentEvents = data.recentEvents.slice(0, 80);
        await kvWriteJson(env, KV_ANALYTICS, data);
        return jsonResponse({ ok: true });
      }

      if (pathname === '/api/services/inquiries' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as Record<string, string>;
        const name = String(body.customerName || '').trim();
        const email = String(body.customerEmail || '').trim();
        if (!name || !email.includes('@')) {
          return jsonResponse({ error: 'Name and a valid email address are required.' }, 400);
        }
        const inquiries = await kvReadJson<Array<Record<string, unknown>>>(env, KV_INQUIRIES, []);
        const inquiry = {
          id: `INQ-${Date.now().toString().slice(-6)}`,
          serviceId: String(body.serviceId || 'custom').slice(0, 64),
          serviceName: String(body.serviceName || 'PlayBeat Business Service').slice(0, 140),
          customerName: name.slice(0, 100),
          customerEmail: email.slice(0, 140),
          customerPhone: String(body.customerPhone || '').trim().slice(0, 40),
          companyName: String(body.companyName || '').trim().slice(0, 120),
          notes: String(body.notes || '').trim().slice(0, 1000),
          status: 'NEW',
          createdAt: new Date().toISOString(),
        };
        inquiries.unshift(inquiry);
        await kvWriteJson(env, KV_INQUIRIES, inquiries.slice(0, 100));
        return jsonResponse({ inquiry }, 201);
      }

      // 3. Orders & Checkout APIs
      if (pathname === '/api/orders' && method === 'GET') {
        const state = await getOrdersState(env);
        return jsonResponse({ orders: state.orders });
      }

      if (pathname === '/api/orders/manual' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          items?: Array<{ sku: string; quantity: number }>;
          promoCode?: string;
          customerEmail?: string;
          customerMobile?: string;
          manualChannel?: string;
          manualReference?: string;
          manualSenderAccount?: string;
          currency?: 'USD' | 'PKR';
        };
        if (!body.customerEmail || !String(body.customerEmail).includes('@')) {
          return jsonResponse({ error: 'Valid customer email is required.' }, 400);
        }
        const cart = await computeAuthoritativeCart(env, body.items || [], body.promoCode);
        const now = new Date().toISOString();
        const orderId = `PB-${Date.now().toString().slice(-6)}-${randomHex(2).toUpperCase()}`;
        const order: EdgeOrder = {
          orderId,
          createdAt: now,
          updatedAt: now,
          customerEmail: String(body.customerEmail).trim(),
          customerMobile: String(body.customerMobile || '').trim(),
          paymentRail: 'manual',
          manualChannel: body.manualChannel || 'Bank Transfer (IBAN)',
          manualReference: String(body.manualReference || '').trim() || `MAN-${orderId}`,
          manualSenderAccount: String(body.manualSenderAccount || '').trim() || 'Customer Wallet',
          currency: body.currency === 'PKR' ? 'PKR' : 'USD',
          subtotalUsd: cart.subtotalUsd,
          discountUsd: cart.discountUsd,
          promoCode: cart.promoCode,
          totalUsd: cart.totalUsd,
          totalPkr: cart.totalPkr,
          status: 'PENDING_VERIFICATION',
          statusDetail: `Awaiting merchant verification for ${body.manualChannel || 'Bank Transfer (IBAN)'} transfer.`,
          items: cart.items,
          issuedKeys: [],
        };
        await saveOrder(env, order);
        await appendEdgeOrderNotification(env, order.customerEmail, {
          title: `Order ${order.orderId} Pending Verification`,
          detail: `Submitted via ${order.manualChannel} ($${order.totalUsd.toFixed(2)} USD).`,
          type: 'order',
        });
        return jsonResponse({ order }, 201);
      }

      if (pathname === '/api/rapid/create-checkout' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          items?: Array<{ sku: string; quantity: number }>;
          promoCode?: string;
          customerEmail?: string;
          customerMobile?: string;
          testScenario?: string;
        };
        if (!body.customerEmail || !String(body.customerEmail).includes('@')) {
          return jsonResponse({ error: 'Valid customer email is required.' }, 400);
        }
        const cart = await computeAuthoritativeCart(env, body.items || [], body.promoCode);
        const now = new Date().toISOString();
        const orderId = `PB-${Date.now().toString().slice(-6)}-${randomHex(2).toUpperCase()}`;
        const sessionId = `RG-${randomHex(6).toUpperCase()}`;
        const rapidEnv = env.RAPID_ENV === 'LIVE' ? 'LIVE' : 'TEST';
        const order: EdgeOrder = {
          orderId,
          createdAt: now,
          updatedAt: now,
          customerEmail: String(body.customerEmail).trim(),
          customerMobile: String(body.customerMobile || '').trim(),
          paymentRail: 'rapid',
          currency: 'PKR',
          subtotalUsd: cart.subtotalUsd,
          discountUsd: cart.discountUsd,
          promoCode: cart.promoCode,
          totalUsd: cart.totalUsd,
          totalPkr: cart.totalPkr,
          status: 'AWAITING_PAYMENT',
          statusDetail: `Rapid Gateway ${rapidEnv} session created.`,
          items: cart.items,
          rapidSessionId: sessionId,
          rapidEnvironment: rapidEnv,
          rapidTestScenario: body.testScenario || 'SUCCESS',
          issuedKeys: [],
        };
        await saveOrder(env, order);
        return jsonResponse({ order }, 201);
      }

      if (pathname === '/api/rapid/simulate-test' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { orderId?: string; scenario?: string };
        const state = await getOrdersState(env);
        const existing = state.orders.find((o) => o.orderId === body.orderId);
        if (!existing) return jsonResponse({ error: 'Order not found.' }, 404);
        const scenario = body.scenario === 'FAIL' ? 'FAIL' : 'SUCCESS';
        const updated =
          scenario === 'SUCCESS'
            ? fulfillOrderEdge(existing)
            : {
                ...existing,
                status: 'FAILED',
                statusDetail: 'Rapid Gateway TEST payment declined.',
                updatedAt: new Date().toISOString(),
              };
        await saveOrder(env, updated);
        if (updated.status === 'PAID_FULFILLED') {
          await appendEdgeOrderNotification(env, updated.customerEmail, {
            title: `Order ${updated.orderId} Fulfilled`,
            detail: `Issued ${updated.issuedKeys.length} digital key${updated.issuedKeys.length === 1 ? '' : 's'} ($${updated.totalUsd.toFixed(2)} USD).`,
            type: 'order',
          });
        }
        return jsonResponse({ order: updated });
      }

      // 4. Google OAuth 2.0 + Admin Passcode Auth
      if (pathname === '/api/auth/url' && method === 'GET') {
        const clientId = getGoogleClientId(env);
        const clientSecret = getGoogleClientSecret(env);
        if (!clientId || !clientSecret) {
          return jsonResponse({ error: 'Google OAuth client credentials are not configured.' }, 500);
        }
        const state = randomHex(24);
        const nonce = randomHex(24);
        const verifier = randomHex(32);
        const challenge = await sha256Base64Url(verifier);
        const redirectUri = `${url.origin}/auth/callback`;
        await kvWriteJson(env, `auth:state:${state}`, { nonce, verifier, redirectUri }, 600);

        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: 'openid email profile',
          state,
          code_challenge: challenge,
          code_challenge_method: 'S256',
          access_type: 'online',
          prompt: 'select_account',
        });

        return new Response(
          JSON.stringify({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, redirectUri }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Set-Cookie': `oauth_state_nonce=${encodeURIComponent(nonce)}; HttpOnly; Secure; SameSite=None; Path=/auth/callback; Max-Age=600`,
            },
          },
        );
      }

      if ((pathname === '/auth/callback' || pathname === '/auth/callback/') && method === 'GET') {
        const errParam = url.searchParams.get('error');
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');
        const cookies = parseCookies(request.headers.get('Cookie'));
        const stateNonce = cookies['oauth_state_nonce'];
        if (errParam || !code || !state || !stateNonce) {
          return renderOAuthHtml(false, errParam || 'Invalid or expired OAuth state');
        }
        const saved = await kvReadJson<{ nonce: string; verifier: string; redirectUri: string } | null>(
          env,
          `auth:state:${state}`,
          null,
        );
        if (env.PLAYBEAT_KV) await env.PLAYBEAT_KV.delete(`auth:state:${state}`);
        if (!saved || !constantTimeEqual(saved.nonce, stateNonce)) {
          return renderOAuthHtml(false, 'OAuth state verification failed');
        }

        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: getGoogleClientId(env),
            client_secret: getGoogleClientSecret(env),
            redirect_uri: saved.redirectUri,
            grant_type: 'authorization_code',
            code_verifier: saved.verifier,
          }),
        });
        if (!tokenRes.ok) return renderOAuthHtml(false, 'Google token exchange failed');
        const tokens = (await tokenRes.json()) as { access_token?: string };
        if (!tokens.access_token) return renderOAuthHtml(false, 'Missing Google access token');

        const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: { Authorization: `Bearer ${tokens.access_token}` },
        });
        if (!profileRes.ok) return renderOAuthHtml(false, 'Unable to read Google profile');
        const profile = (await profileRes.json()) as {
          email?: string;
          email_verified?: boolean;
          name?: string;
          picture?: string;
        };
        if (!profile.email || !profile.email_verified) {
          return renderOAuthHtml(false, 'Verified Google email is required');
        }

        const allowRaw = (env.ADMIN_EMAILS || '').trim();
        const allowList = allowRaw
          ? allowRaw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
          : [];
        let role: 'admin' | 'member' = 'member';
        if (allowList.length > 0) {
          if (allowList.includes(profile.email.toLowerCase())) role = 'admin';
        } else {
          const authMeta = await kvReadJson<{ ownerEmail?: string }>(env, KV_ADMIN_AUTH, {});
          if (!authMeta.ownerEmail) {
            await kvWriteJson(env, KV_ADMIN_AUTH, { ...authMeta, ownerEmail: profile.email.toLowerCase() });
            role = 'admin';
          } else if (authMeta.ownerEmail.toLowerCase() === profile.email.toLowerCase()) {
            role = 'admin';
          }
        }

        const sessionId = randomHex(24);
        const sessionUser: EdgeUserSession = {
          email: profile.email,
          name: profile.name || profile.email.split('@')[0],
          picture: profile.picture,
          role,
          provider: 'google',
          authenticatedAt: new Date().toISOString(),
        };
        await kvWriteJson(env, `auth:sess:${sessionId}`, sessionUser, 7 * 24 * 3600);
        await appendWebhookLog(env, {
          id: `oauth_${Date.now()}`,
          receivedAt: new Date().toISOString(),
          provider: 'google-oauth',
          eventType: 'oauth.login',
          signatureValid: true,
          payloadSummary: `Google sign-in verified for ${sessionUser.email} (${sessionUser.role})`,
        });

        const htmlRes = renderOAuthHtml(true);
        const hdrs = new Headers(htmlRes.headers);
        hdrs.append(
          'Set-Cookie',
          `oauth_session=${encodeURIComponent(sessionId)}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=${7 * 24 * 3600}`,
        );
        hdrs.append(
          'Set-Cookie',
          'oauth_state_nonce=; HttpOnly; Secure; SameSite=None; Path=/auth/callback; Max-Age=0',
        );
        return new Response(htmlRes.body, { status: 200, headers: hdrs });
      }

      if (pathname === '/api/auth/status' && method === 'GET') {
        const user = await resolveUserSession(request, env);
        const envPass = Boolean(getEnvPasscode(env));
        const storedAdmin = await kvReadJson<{ salt?: string; hash?: string }>(env, KV_ADMIN_AUTH, {});
        const needsAdminSetup = !envPass && !(storedAdmin.salt && storedAdmin.hash);
        return jsonResponse({
          connected: Boolean(user),
          configured: Boolean(getGoogleClientId(env) && getGoogleClientSecret(env)),
          needsAdminSetup,
          envPasscodeConfigured: envPass,
          redirectUri: `${url.origin}/auth/callback`,
          user,
        });
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        if (!isAllowedOrigin(request, env)) return jsonResponse({ error: 'Forbidden origin.' }, 403);
        const cookies = parseCookies(request.headers.get('Cookie'));
        if (cookies['oauth_session'] && env.PLAYBEAT_KV) {
          await env.PLAYBEAT_KV.delete(`auth:sess:${cookies['oauth_session']}`);
        }
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Set-Cookie': 'oauth_session=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0',
          },
        });
      }

      if (pathname === '/api/admin/claim' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { passcode?: string; email?: string };
        if (getEnvPasscode(env)) {
          return jsonResponse({ error: 'ADMIN_PASSCODE is already set in environment secrets.' }, 400);
        }
        const existing = await kvReadJson<{ salt?: string; hash?: string }>(env, KV_ADMIN_AUTH, {});
        if (existing.salt && existing.hash) {
          return jsonResponse({ error: 'Admin console is already claimed. Sign in with your passcode.' }, 400);
        }
        const pass = String(body.passcode || '').trim();
        if (pass.length < 6) {
          return jsonResponse({ error: 'Passcode must be at least 6 characters.' }, 400);
        }
        const salt = randomHex(16);
        const hash = await hashPasscodePbkdf2(pass, salt);
        const ownerEmail = (body.email && body.email.includes('@') ? body.email : `admin@${primaryDomain}`).trim();
        await kvWriteJson(env, KV_ADMIN_AUTH, { ownerEmail, salt, hash });
        const user: EdgeUserSession = {
          email: ownerEmail,
          name: 'PlayBeat Owner',
          role: 'admin',
          provider: 'admin-passcode',
          authenticatedAt: new Date().toISOString(),
        };
        const token = await signBearerToken(env, user);
        return jsonResponse({ token, user }, 201);
      }

      if (pathname === '/api/admin/login' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { passcode?: string };
        const pass = String(body.passcode || '').trim();
        const envPass = getEnvPasscode(env);
        let verifiedEmail = `admin@${primaryDomain}`;

        if (envPass) {
          const [h1, h2] = await Promise.all([sha256Base64Url(pass), sha256Base64Url(envPass)]);
          if (!constantTimeEqual(h1, h2)) {
            return jsonResponse({ error: 'Invalid admin passcode.' }, 401);
          }
        } else {
          const stored = await kvReadJson<{ ownerEmail?: string; salt?: string; hash?: string }>(
            env,
            KV_ADMIN_AUTH,
            {},
          );
          if (!stored.salt || !stored.hash) {
            return jsonResponse({ error: 'Admin console is not claimed yet.' }, 401);
          }
          const check = await hashPasscodePbkdf2(pass, stored.salt);
          if (!constantTimeEqual(check, stored.hash)) {
            return jsonResponse({ error: 'Invalid admin passcode.' }, 401);
          }
          verifiedEmail = stored.ownerEmail || verifiedEmail;
        }

        const user: EdgeUserSession = {
          email: verifiedEmail,
          name: 'PlayBeat Admin',
          role: 'admin',
          provider: 'admin-passcode',
          authenticatedAt: new Date().toISOString(),
        };
        const token = await signBearerToken(env, user);
        return jsonResponse({ token, user });
      }

      // 4b. Customer Account & Argon Dashboard APIs
      if (pathname === '/api/user/register' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          name?: string;
          email?: string;
          password?: string;
          phone?: string;
          country?: string;
          preferredCurrency?: 'USD' | 'PKR';
        };
        const rawEmail = String(body.email || '').trim();
        const password = String(body.password || '');
        if (!USER_EMAIL_RE.test(rawEmail) || rawEmail.length > 160) {
          return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
        }
        if (password.length < 6 || password.length > 128) {
          return jsonResponse({ error: 'Password must be between 6 and 128 characters.' }, 400);
        }
        const email = rawEmail.toLowerCase();
        const key = await userKvKey(email);
        const existing = await kvReadJson<EdgeUserRecord | null>(env, key, null);
        if (existing?.passwordHash) {
          return jsonResponse({ error: 'An account with this email already exists. Please sign in.' }, 400);
        }
        const salt = randomHex(16);
        const hash = await hashPasscodePbkdf2(password, salt);
        const record = makeFreshEdgeUser({
          email,
          name: body.name,
          phone: body.phone,
          country: body.country,
          preferredCurrency: body.preferredCurrency,
          provider: 'password',
          passwordSalt: salt,
          passwordHash: hash,
        });
        await kvWriteJson(env, key, record);
        const user: EdgeUserSession = {
          email,
          name: record.profile.name,
          role: 'member',
          provider: 'password',
          authenticatedAt: new Date().toISOString(),
        };
        const token = await signBearerToken(env, user);
        const dashboard = await buildEdgeUserDashboard(env, user);
        return jsonResponse({ token, user, dashboard }, 201);
      }

      if (pathname === '/api/user/login' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
        const rawEmail = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!USER_EMAIL_RE.test(rawEmail) || !password) {
          return jsonResponse({ error: 'Email and password are required.' }, 400);
        }
        const key = await userKvKey(rawEmail);
        const existing = await kvReadJson<EdgeUserRecord | null>(env, key, null);
        if (!existing || !existing.passwordHash || !existing.passwordSalt) {
          return jsonResponse({ error: 'Invalid email or password.' }, 401);
        }
        const check = await hashPasscodePbkdf2(password, existing.passwordSalt);
        if (!constantTimeEqual(check, existing.passwordHash)) {
          return jsonResponse({ error: 'Invalid email or password.' }, 401);
        }
        const user: EdgeUserSession = {
          email: rawEmail,
          name: existing.profile.name,
          picture: existing.profile.picture,
          role: 'member',
          provider: 'password',
          authenticatedAt: new Date().toISOString(),
        };
        const token = await signBearerToken(env, user);
        const dashboard = await buildEdgeUserDashboard(env, user);
        return jsonResponse({ token, user, dashboard });
      }

      if (pathname === '/api/user/firebase-auth' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { idToken?: string };
        try {
          const verified = await verifyEdgeFirebaseToken(String(body.idToken || ''));
          const key = await userKvKey(verified.email);
          const existing = await kvReadJson<EdgeUserRecord | null>(env, key, null);
          const record = existing
            ? {
                ...existing,
                profile: {
                  ...existing.profile,
                  name: existing.profile.name || verified.name,
                  picture: verified.picture || existing.profile.picture,
                  updatedAt: new Date().toISOString(),
                },
              }
            : makeFreshEdgeUser({
                email: verified.email,
                name: verified.name,
                picture: verified.picture,
                provider: 'firebase',
              });
          await kvWriteJson(env, key, record);
          const user: EdgeUserSession = {
            email: verified.email,
            name: record.profile.name,
            picture: record.profile.picture,
            role: 'member',
            provider: 'firebase',
            authenticatedAt: new Date().toISOString(),
          };
          const token = await signBearerToken(env, user);
          const dashboard = await buildEdgeUserDashboard(env, user);
          return jsonResponse({ token, user, dashboard });
        } catch (err) {
          return jsonResponse(
            { error: err instanceof Error ? err.message : 'Firebase authentication failed.' },
            401,
          );
        }
      }

      if (pathname.startsWith('/api/user/')) {
        const session = await resolveUserSession(request, env);
        if (!session) {
          return jsonResponse({ error: 'Customer authentication required.' }, 401);
        }
        const isBearer = Boolean(request.headers.get('Authorization')?.startsWith('Bearer '));
        if (!isBearer && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !isAllowedOrigin(request, env)) {
          return jsonResponse({ error: 'Forbidden origin.' }, 403);
        }

        if (pathname === '/api/user/dashboard' && method === 'GET') {
          return jsonResponse(await buildEdgeUserDashboard(env, session));
        }

        if (pathname === '/api/user/profile' && method === 'PUT') {
          const body = (await request.json().catch(() => ({}))) as {
            name?: string;
            phone?: string;
            country?: string;
            preferredCurrency?: 'USD' | 'PKR';
          };
          const record = await getOrCreateEdgeUser(env, session);
          const nextName =
            typeof body.name === 'string' && body.name.trim()
              ? body.name.trim().slice(0, 100)
              : record.profile.name;
          record.profile = {
            ...record.profile,
            name: nextName,
            phone: typeof body.phone === 'string' ? body.phone.trim().slice(0, 32) : record.profile.phone,
            country:
              typeof body.country === 'string' ? body.country.trim().slice(0, 64) : record.profile.country,
            preferredCurrency:
              body.preferredCurrency === 'PKR'
                ? 'PKR'
                : body.preferredCurrency === 'USD'
                  ? 'USD'
                  : record.profile.preferredCurrency,
            updatedAt: new Date().toISOString(),
          };
          await kvWriteJson(env, await userKvKey(session.email), record);
          return jsonResponse(await buildEdgeUserDashboard(env, { ...session, name: nextName }));
        }

        if (pathname === '/api/user/wishlist' && method === 'PUT') {
          const body = (await request.json().catch(() => ({}))) as { wishlistSkus?: unknown };
          const clean = Array.isArray(body.wishlistSkus)
            ? Array.from(
                new Set(
                  body.wishlistSkus
                    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 80)
                    .map((x) => x.trim()),
                ),
              ).slice(0, 100)
            : [];
          const record = await getOrCreateEdgeUser(env, session);
          record.wishlistSkus = clean;
          await kvWriteJson(env, await userKvKey(session.email), record);
          return jsonResponse({ wishlistSkus: clean });
        }

        if (pathname === '/api/user/notifications/read' && method === 'POST') {
          const record = await getOrCreateEdgeUser(env, session);
          record.notifications = record.notifications.map((n) => ({ ...n, unread: false }));
          await kvWriteJson(env, await userKvKey(session.email), record);
          return jsonResponse({ notifications: record.notifications });
        }

        if (pathname === '/api/user/notifications' && method === 'DELETE') {
          const record = await getOrCreateEdgeUser(env, session);
          record.notifications = [];
          await kvWriteJson(env, await userKvKey(session.email), record);
          return jsonResponse({ notifications: [] });
        }

        if (pathname === '/api/user/inquiries' && method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as Record<string, string>;
          const cleanNotes = String(body.notes || '').trim();
          if (!cleanNotes) return jsonResponse({ error: 'Please enter support or inquiry details.' }, 400);
          const record = await getOrCreateEdgeUser(env, session);
          const inquiries = await kvReadJson<Array<Record<string, unknown>>>(env, KV_INQUIRIES, []);
          const inquiry = {
            id: `INQ-${Date.now().toString().slice(-6)}`,
            serviceId: String(body.serviceId || 'support').slice(0, 64),
            serviceName: String(body.serviceName || 'Account Support Ticket').slice(0, 140),
            customerName: record.profile.name,
            customerEmail: record.profile.email,
            customerPhone: String(body.customerPhone || record.profile.phone || '').trim().slice(0, 40),
            companyName: String(body.companyName || '').trim().slice(0, 120),
            notes: cleanNotes.slice(0, 1000),
            status: 'NEW',
            createdAt: new Date().toISOString(),
          };
          inquiries.unshift(inquiry);
          await kvWriteJson(env, KV_INQUIRIES, inquiries.slice(0, 100));
          return jsonResponse({ inquiry, dashboard: await buildEdgeUserDashboard(env, session) }, 201);
        }

        return jsonResponse({ error: 'Unknown user endpoint.' }, 404);
      }

      // 5. Protected Admin Console APIs
      if (pathname.startsWith('/api/admin/')) {
        const session = await resolveUserSession(request, env);
        if (!session || session.role !== 'admin') {
          return jsonResponse({ error: 'Admin authentication required.' }, 401);
        }
        const isBearer = Boolean(request.headers.get('Authorization')?.startsWith('Bearer '));
        if (!isBearer && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !isAllowedOrigin(request, env)) {
          return jsonResponse({ error: 'Forbidden origin.' }, 403);
        }

        if (pathname === '/api/admin/dashboard' && method === 'GET') {
          const [ordersState, analytics, inquiries, catalog] = await Promise.all([
            getOrdersState(env),
            getAnalyticsState(env),
            kvReadJson<Array<Record<string, unknown>>>(env, KV_INQUIRIES, []),
            getEffectiveCatalog(env),
          ]);
          const fulfilled = ordersState.orders.filter((o) => o.status === 'PAID_FULFILLED');
          const pending = ordersState.orders.filter(
            (o) =>
              o.status === 'PENDING_VERIFICATION' ||
              o.status === 'AWAITING_PAYMENT' ||
              o.status === 'PROCESSING',
          );
          const dailySeries = [];
          for (let i = 6; i >= 0; i--) {
            const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
            const dayOrders = ordersState.orders.filter((o) => o.createdAt.slice(0, 10) === d);
            const revUsd = Number(
              dayOrders
                .filter((o) => o.status === 'PAID_FULFILLED')
                .reduce((s, o) => s + o.totalUsd, 0)
                .toFixed(2),
            );
            dailySeries.push({
              date: d,
              views: analytics.dailyViews[d] || 0,
              orders: dayOrders.length,
              revenueUsd: revUsd,
            });
          }

          return jsonResponse({
            summary: {
              totalRevenueUsd: Number(fulfilled.reduce((s, o) => s + o.totalUsd, 0).toFixed(2)),
              totalRevenuePkr: Math.round(fulfilled.reduce((s, o) => s + o.totalPkr, 0)),
              totalOrders: ordersState.orders.length,
              fulfilledOrders: fulfilled.length,
              pendingOrders: pending.length,
              totalInquiries: inquiries.length,
              digitalProductCount: catalog.digitalProducts.length,
              serviceCount: catalog.businessServices.length,
            },
            orders: ordersState.orders,
            inquiries,
            webhookLogs: ordersState.webhookLogs,
            analytics: {
              totalPageViews: analytics.totalPageViews,
              uniqueSessions: analytics.sessionIds.length,
              productClicks: analytics.productClicks,
              addToCartCount: analytics.addToCartCount,
              checkoutStarts: analytics.checkoutStarts,
              byCategory: analytics.byCategory,
              dailySeries,
              recentEvents: analytics.recentEvents,
            },
            integrations: analytics.integrations,
            cloudflare: getCloudflareReadinessEdge(env),
            storeConfig: {
              storeName: 'PlayBeat Digital',
              pkrPerUsd: getUsdToPkrRate(env),
              defaultRail: 'rapid',
              paypal: {
                enabled: Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET),
                environment: env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox',
              },
              rapid: {
                enabled: Boolean(env.RAPID_MERCHANT_ID && env.RAPID_CLIENT_ID && env.RAPID_CLIENT_SECRET),
                merchantId: env.RAPID_MERCHANT_ID || '',
                environment: env.RAPID_ENV === 'LIVE' ? 'LIVE' : 'TEST',
                sdkUrl: `${(env.RAPID_BASE_URL || 'https://secure.rapid-gateway.com').replace(/\/+$/, '')}/sdk/v1/rapidpay.js`,
              },
              electronicFirst: { configured: Boolean(env.ELECTRONICFIRST_API_KEY) },
              googleAuth: {
                enabled: Boolean(getGoogleClientId(env) && getGoogleClientSecret(env)),
                redirectUri: `${url.origin}/auth/callback`,
              },
              analytics: {
                enabled: Boolean(analytics.integrations.gaMeasurementId),
                measurementId: analytics.integrations.gaMeasurementId,
              },
              adsense: {
                enabled: Boolean(analytics.integrations.adsenseClientId),
                clientId: analytics.integrations.adsenseClientId,
                publisherId: analytics.integrations.adsensePublisherId,
                slotHome: analytics.integrations.adsenseSlotHome,
                slotCategory: analytics.integrations.adsenseSlotCategory,
              },
              domains: { primary: primaryDomain, admin: adminDomain },
              googleCloud: {
                apiKeyConfigured: Boolean((env.GOOGLE_API_KEY || '').trim()),
                firebaseProjectId: 'gen-lang-client-0032121501',
                adsensePlatformApiEnabled: Boolean((env.GOOGLE_API_KEY || '').trim()),
              },
            },
          });
        }

        if (pathname.startsWith('/api/admin/orders/') && pathname.endsWith('/approve') && method === 'POST') {
          const orderId = decodeURIComponent(
            pathname.slice('/api/admin/orders/'.length, -'/approve'.length),
          ).trim();
          const state = await getOrdersState(env);
          const found = state.orders.find((o) => o.orderId === orderId);
          if (!found) return jsonResponse({ error: `Order ${orderId} not found.` }, 400);
          const updated = fulfillOrderEdge(found);
          await saveOrder(env, updated);
          await appendEdgeOrderNotification(env, updated.customerEmail, {
            title: `Order ${updated.orderId} Approved & Fulfilled`,
            detail: `Issued ${updated.issuedKeys.length} digital key${updated.issuedKeys.length === 1 ? '' : 's'} ($${updated.totalUsd.toFixed(2)} USD).`,
            type: 'order',
          });
          return jsonResponse({ order: updated });
        }

        if (pathname.startsWith('/api/admin/inquiries/') && pathname.endsWith('/review') && method === 'POST') {
          const id = decodeURIComponent(
            pathname.slice('/api/admin/inquiries/'.length, -'/review'.length),
          ).trim();
          const list = await kvReadJson<Array<{ id: string; status: string }>>(env, KV_INQUIRIES, []);
          const idx = list.findIndex((i) => i.id === id);
          if (idx < 0) return jsonResponse({ error: `Inquiry ${id} not found.` }, 400);
          list[idx] = { ...list[idx], status: list[idx].status === 'REVIEWED' ? 'NEW' : 'REVIEWED' };
          await kvWriteJson(env, KV_INQUIRIES, list);
          return jsonResponse({ inquiry: list[idx] });
        }

        if (pathname === '/api/admin/integrations' && method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as Partial<
            EdgeAnalyticsState['integrations']
          >;
          const data = await getAnalyticsState(env);
          const nextGa = typeof body.gaMeasurementId === 'string' ? body.gaMeasurementId.trim() : data.integrations.gaMeasurementId;
          const nextAdClient = typeof body.adsenseClientId === 'string' ? body.adsenseClientId.trim() : data.integrations.adsenseClientId;
          const nextAdPub = typeof body.adsensePublisherId === 'string' ? body.adsensePublisherId.trim() : data.integrations.adsensePublisherId;
          const nextSlotHome = typeof body.adsenseSlotHome === 'string' ? body.adsenseSlotHome.trim() : data.integrations.adsenseSlotHome;
          const nextSlotCategory = typeof body.adsenseSlotCategory === 'string' ? body.adsenseSlotCategory.trim() : data.integrations.adsenseSlotCategory;

          if (nextGa && !GA4_RE.test(nextGa)) return jsonResponse({ error: 'Invalid GA4 Measurement ID.' }, 400);
          if (nextAdClient && !ADSENSE_CLIENT_RE.test(nextAdClient)) return jsonResponse({ error: 'Invalid AdSense Client ID.' }, 400);
          if (nextAdPub && !ADSENSE_PUB_RE.test(nextAdPub)) return jsonResponse({ error: 'Invalid AdSense Publisher ID.' }, 400);
          if (nextSlotHome && !ADSENSE_SLOT_RE.test(nextSlotHome)) return jsonResponse({ error: 'Invalid AdSense Home Slot ID.' }, 400);
          if (nextSlotCategory && !ADSENSE_SLOT_RE.test(nextSlotCategory)) return jsonResponse({ error: 'Invalid AdSense Category Slot ID.' }, 400);

          data.integrations = {
            gaMeasurementId: nextGa.toUpperCase(),
            adsenseClientId: nextAdClient,
            adsensePublisherId: nextAdPub.replace(/^ca-/, ''),
            adsenseSlotHome: nextSlotHome,
            adsenseSlotCategory: nextSlotCategory,
            cfEnvironment: body.cfEnvironment === 'Preview' || body.cfEnvironment === 'Staging' ? body.cfEnvironment : 'Production',
            updatedAt: new Date().toISOString(),
          };
          await kvWriteJson(env, KV_ANALYTICS, data);
          return jsonResponse({ integrations: data.integrations });
        }

        if (pathname === '/api/admin/cloudflare/deploy' && method === 'POST') {
          const readiness = getCloudflareReadinessEdge(env);
          const githubToken = (env.GITHUB_TOKEN || '').trim();
          const hookUrl = (env.CLOUDFLARE_DEPLOY_HOOK_URL || '').trim();
          if (hookUrl && hookUrl.startsWith('https://api.cloudflare.com/')) {
            const hookRes = await fetch(hookUrl, { method: 'POST' });
            const ok = hookRes.ok;
            return jsonResponse(
              {
                ok,
                readiness,
                message: ok
                  ? 'Cloudflare deployment triggered via deploy hook.'
                  : `Deploy hook returned HTTP ${hookRes.status}.`,
              },
              ok ? 200 : 400,
            );
          }
          if (githubToken) {
            const ghRes = await fetch(
              `https://api.github.com/repos/${readiness.githubRepo}/actions/workflows/deploy.yml/dispatches`,
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${githubToken}`,
                  Accept: 'application/vnd.github+json',
                  'User-Agent': 'PlayBeat-Edge',
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ ref: 'main' }),
              },
            );
            const ok = ghRes.ok;
            return jsonResponse(
              {
                ok,
                readiness,
                message: ok
                  ? `Dispatched ${readiness.githubRepo} (.github/workflows/deploy.yml).`
                  : `GitHub dispatch returned HTTP ${ghRes.status}.`,
              },
              ok ? 200 : 400,
            );
          }
          return jsonResponse(
            {
              ok: false,
              readiness,
              message:
                'Pushing to main on uzzirulzz-cyber/Playbeatstore deploys to Cloudflare automatically. Add GITHUB_TOKEN or CLOUDFLARE_DEPLOY_HOOK_URL to trigger directly from this console.',
            },
            400,
          );
        }

        return jsonResponse({ error: 'Unknown admin endpoint.' }, 404);
      }

      // 6. Static Assets & Single-Page Application fallback via ASSETS binding
      if (env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        const hdrs = new Headers(assetRes.headers);
        hdrs.set('X-Content-Type-Options', 'nosniff');
        hdrs.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        hdrs.set('X-PlayBeat-Edge', isAdminSurface ? adminDomain : primaryDomain);
        return new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers: hdrs,
        });
      }

      return jsonResponse({ error: 'Assets binding not configured.' }, 503);
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : 'Edge internal error.' }, 500);
    }
  },
};
