import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AuthUserSession,
  OrderRecord,
  UserDashboardPayload,
  UserNotificationItem,
  UserProfileRecord,
  UserSubscriptionItem,
} from '../src/types/store.ts';
import { listServiceInquiries } from './catalogStore.ts';
import { issueSignedBearerToken } from './oauthService.ts';
import { listOrders } from './ordersStore.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const USERS_FILE = path.resolve(DATA_DIR, 'users.json');
const FIREBASE_PROJECT_ID = 'gen-lang-client-0032121501';
const FIREBASE_JWK_URL =
  'https://www.googleapis.com/robot/v1/metadata/jwk/securetoken@system.gserviceaccount.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface StoredUserRecord {
  profile: UserProfileRecord;
  passwordSalt?: string;
  passwordHash?: string;
  wishlistSkus: string[];
  notifications: UserNotificationItem[];
}

interface UsersFileData {
  users: Record<string, StoredUserRecord>;
}

interface JwkKey extends crypto.JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

const jwkCache: {
  keys: JwkKey[];
  expiresAt: number;
} = {
  keys: [],
  expiresAt: 0,
};

function ensureUsersFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) {
    const initial: UsersFileData = { users: {} };
    fs.writeFileSync(USERS_FILE, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readUsersData(): UsersFileData {
  ensureUsersFile();
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<UsersFileData>;
    return {
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
    };
  } catch {
    return { users: {} };
  }
}

function writeUsersData(data: UsersFileData): void {
  ensureUsersFile();
  fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function buildFreshRecord(params: {
  email: string;
  name?: string;
  phone?: string;
  country?: string;
  preferredCurrency?: 'USD' | 'PKR';
  picture?: string;
  provider: 'password' | 'google' | 'firebase';
  passwordSalt?: string;
  passwordHash?: string;
}): StoredUserRecord {
  const email = normalizeEmail(params.email);
  const now = new Date().toISOString();
  const safeName = (params.name || email.split('@')[0] || 'PlayBeat Member').trim().slice(0, 100);
  return {
    profile: {
      id: `usr_${crypto.createHash('sha256').update(email).digest('hex').slice(0, 16)}`,
      email,
      name: safeName,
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

function isSubscriptionOrderItem(item: OrderRecord['items'][number]): boolean {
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

function deriveUserSubscriptions(orders: OrderRecord[]): UserSubscriptionItem[] {
  const subs: UserSubscriptionItem[] = [];
  for (const order of orders) {
    if (order.status !== 'PAID_FULFILLED' && order.status !== 'PENDING_VERIFICATION' && order.status !== 'PROCESSING') {
      continue;
    }
    for (const item of order.items) {
      if (!isSubscriptionOrderItem(item)) continue;
      const matchingKey = order.issuedKeys.find((k) => k.sku === item.sku);
      subs.push({
        id: `${order.orderId}_${item.sku}`,
        orderId: order.orderId,
        sku: item.sku,
        name: item.name,
        platform: item.platform,
        keyCode: matchingKey?.keyCode,
        status: order.status === 'PAID_FULFILLED' ? 'Active' : 'Pending',
        startedAt: order.createdAt,
        unitPriceUsd: item.unitPriceUsd,
      });
    }
  }
  return subs;
}

export function ensureUserRecordForSession(session: AuthUserSession): StoredUserRecord {
  const email = normalizeEmail(session.email);
  const data = readUsersData();
  const existing = data.users[email];
  if (existing) {
    return existing;
  }
  const provider: 'password' | 'google' | 'firebase' =
    session.provider === 'firebase'
      ? 'firebase'
      : session.provider === 'google'
        ? 'google'
        : 'password';
  const created = buildFreshRecord({
    email,
    name: session.name,
    picture: session.picture,
    provider,
  });
  data.users[email] = created;
  writeUsersData(data);
  return created;
}

export function buildUserDashboard(session: AuthUserSession): UserDashboardPayload {
  const record = ensureUserRecordForSession(session);
  const email = normalizeEmail(session.email);
  const orders = listOrders().filter((o) => normalizeEmail(o.customerEmail) === email);
  const inquiries = listServiceInquiries().filter((i) => normalizeEmail(i.customerEmail) === email);
  const subscriptions = deriveUserSubscriptions(orders);

  return {
    profile: record.profile,
    subscriptions,
    orders,
    notifications: record.notifications,
    wishlistSkus: record.wishlistSkus,
    inquiries,
  };
}

export function registerUserAccount(params: {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  country?: string;
  preferredCurrency?: 'USD' | 'PKR';
}): { token: string; user: AuthUserSession; dashboard: UserDashboardPayload } {
  const rawEmail = String(params.email || '').trim();
  const password = String(params.password || '');
  const name = String(params.name || '').trim();

  if (!EMAIL_RE.test(rawEmail) || rawEmail.length > 160) {
    throw new Error('Please provide a valid email address.');
  }
  if (password.length < 6 || password.length > 128) {
    throw new Error('Password must be between 6 and 128 characters.');
  }

  const email = normalizeEmail(rawEmail);
  const data = readUsersData();
  if (data.users[email]?.passwordHash) {
    throw new Error('An account with this email already exists. Please sign in.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  const record = buildFreshRecord({
    email,
    name: name || email.split('@')[0],
    phone: params.phone,
    country: params.country,
    preferredCurrency: params.preferredCurrency,
    provider: 'password',
    passwordSalt: salt,
    passwordHash: hash,
  });

  data.users[email] = record;
  writeUsersData(data);

  const user: AuthUserSession = {
    email,
    name: record.profile.name,
    role: 'member',
    provider: 'password',
    authenticatedAt: new Date().toISOString(),
  };
  return {
    token: issueSignedBearerToken(user),
    user,
    dashboard: buildUserDashboard(user),
  };
}

export function loginUserAccount(params: {
  email?: string;
  password?: string;
}): { token: string; user: AuthUserSession; dashboard: UserDashboardPayload } {
  const rawEmail = String(params.email || '').trim();
  const password = String(params.password || '');
  if (!EMAIL_RE.test(rawEmail) || !password) {
    throw new Error('Email and password are required.');
  }

  const email = normalizeEmail(rawEmail);
  const data = readUsersData();
  const existing = data.users[email];
  if (!existing || !existing.passwordHash || !existing.passwordSalt) {
    throw new Error('Invalid email or password.');
  }

  const candidate = crypto.scryptSync(password, existing.passwordSalt, 64);
  const stored = Buffer.from(existing.passwordHash, 'hex');
  if (candidate.length !== stored.length || !crypto.timingSafeEqual(candidate, stored)) {
    throw new Error('Invalid email or password.');
  }

  const user: AuthUserSession = {
    email,
    name: existing.profile.name,
    picture: existing.profile.picture,
    role: 'member',
    provider: 'password',
    authenticatedAt: new Date().toISOString(),
  };
  return {
    token: issueSignedBearerToken(user),
    user,
    dashboard: buildUserDashboard(user),
  };
}

async function getFirebaseJwks(): Promise<JwkKey[]> {
  if (jwkCache.keys.length > 0 && Date.now() < jwkCache.expiresAt) {
    return jwkCache.keys;
  }
  const res = await fetch(FIREBASE_JWK_URL, {
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Unable to fetch Firebase verification keys (HTTP ${res.status}).`);
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  const body = (await res.json()) as { keys?: JwkKey[] };
  if (!Array.isArray(body.keys) || body.keys.length === 0) {
    throw new Error('Firebase public JWK set is empty.');
  }
  jwkCache.keys = body.keys;
  jwkCache.expiresAt = Date.now() + Math.max(300, Math.min(86400, maxAgeSec)) * 1000;
  return jwkCache.keys;
}

export async function authenticateFirebaseIdToken(idToken: string): Promise<{
  token: string;
  user: AuthUserSession;
  dashboard: UserDashboardPayload;
}> {
  const parts = String(idToken || '').trim().split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    throw new Error('Invalid Firebase ID token encoding.');
  }

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported Firebase token signature algorithm.');
  }

  const keys = await getFirebaseJwks();
  let matchedKey = keys.find((k) => k.kid === header.kid);
  if (!matchedKey) {
    jwkCache.expiresAt = 0;
    const refreshed = await getFirebaseJwks();
    matchedKey = refreshed.find((k) => k.kid === header.kid);
  }
  if (!matchedKey) {
    throw new Error('Firebase token signing key not recognized.');
  }

  const publicKey = crypto.createPublicKey({ key: matchedKey, format: 'jwk' });
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signatureValid = verifier.verify(publicKey, Buffer.from(sigB64, 'base64url'));
  if (!signatureValid) {
    throw new Error('Firebase ID token signature verification failed.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Firebase token audience mismatch.');
  }
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error('Firebase token issuer mismatch.');
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Firebase token missing subject.');
  }
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Firebase ID token has expired.');
  }
  if (payload.iat && payload.iat > nowSec + 300) {
    throw new Error('Firebase ID token issued in the future.');
  }

  const rawEmail = String(payload.email || '').trim();
  if (!EMAIL_RE.test(rawEmail)) {
    throw new Error('Firebase account does not include a valid email address.');
  }

  const email = normalizeEmail(rawEmail);
  const data = readUsersData();
  const existing = data.users[email];
  const displayName = (payload.name || existing?.profile.name || email.split('@')[0]).trim().slice(0, 100);
  const picture =
    typeof payload.picture === 'string' && payload.picture.startsWith('https://')
      ? payload.picture.slice(0, 400)
      : existing?.profile.picture;

  if (!existing) {
    data.users[email] = buildFreshRecord({
      email,
      name: displayName,
      picture,
      provider: 'firebase',
    });
  } else {
    data.users[email] = {
      ...existing,
      profile: {
        ...existing.profile,
        name: existing.profile.name || displayName,
        picture: picture || existing.profile.picture,
        updatedAt: new Date().toISOString(),
      },
    };
  }
  writeUsersData(data);

  const user: AuthUserSession = {
    email,
    name: data.users[email].profile.name,
    picture: data.users[email].profile.picture,
    role: 'member',
    provider: 'firebase',
    authenticatedAt: new Date().toISOString(),
  };

  return {
    token: issueSignedBearerToken(user),
    user,
    dashboard: buildUserDashboard(user),
  };
}

export function updateUserProfile(
  session: AuthUserSession,
  updates: {
    name?: string;
    phone?: string;
    country?: string;
    preferredCurrency?: 'USD' | 'PKR';
  },
): UserDashboardPayload {
  const email = normalizeEmail(session.email);
  ensureUserRecordForSession(session);
  const data = readUsersData();
  const current = data.users[email];

  const nextName =
    typeof updates.name === 'string' && updates.name.trim()
      ? updates.name.trim().slice(0, 100)
      : current.profile.name;
  const nextPhone =
    typeof updates.phone === 'string' ? updates.phone.trim().slice(0, 32) : current.profile.phone;
  const nextCountry =
    typeof updates.country === 'string'
      ? updates.country.trim().slice(0, 64)
      : current.profile.country;
  const nextCurrency: 'USD' | 'PKR' =
    updates.preferredCurrency === 'PKR'
      ? 'PKR'
      : updates.preferredCurrency === 'USD'
        ? 'USD'
        : current.profile.preferredCurrency;

  data.users[email] = {
    ...current,
    profile: {
      ...current.profile,
      name: nextName,
      phone: nextPhone,
      country: nextCountry,
      preferredCurrency: nextCurrency,
      updatedAt: new Date().toISOString(),
    },
  };
  writeUsersData(data);

  return buildUserDashboard({ ...session, name: nextName });
}

export function updateUserWishlist(session: AuthUserSession, wishlistSkus: unknown): string[] {
  const email = normalizeEmail(session.email);
  ensureUserRecordForSession(session);
  const clean = Array.isArray(wishlistSkus)
    ? Array.from(
        new Set(
          wishlistSkus
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 80)
            .map((x) => x.trim()),
        ),
      ).slice(0, 100)
    : [];

  const data = readUsersData();
  data.users[email] = {
    ...data.users[email],
    wishlistSkus: clean,
  };
  writeUsersData(data);
  return clean;
}

export function markUserNotificationsRead(session: AuthUserSession): UserNotificationItem[] {
  const email = normalizeEmail(session.email);
  ensureUserRecordForSession(session);
  const data = readUsersData();
  const next = data.users[email].notifications.map((n) => ({ ...n, unread: false }));
  data.users[email] = { ...data.users[email], notifications: next };
  writeUsersData(data);
  return next;
}

export function clearUserNotifications(session: AuthUserSession): UserNotificationItem[] {
  const email = normalizeEmail(session.email);
  ensureUserRecordForSession(session);
  const data = readUsersData();
  data.users[email] = { ...data.users[email], notifications: [] };
  writeUsersData(data);
  return [];
}

export function appendUserOrderNotification(
  customerEmail: string,
  payload: { title: string; detail: string; type?: 'order' | 'account' | 'system' },
): void {
  const email = normalizeEmail(customerEmail);
  if (!EMAIL_RE.test(email)) return;
  const data = readUsersData();
  const existing = data.users[email];
  if (!existing) return;

  const now = new Date();
  const note: UserNotificationItem = {
    id: `ntf_${now.getTime()}_${crypto.randomBytes(2).toString('hex')}`,
    title: payload.title.slice(0, 120),
    detail: payload.detail.slice(0, 240),
    time: 'Just now',
    unread: true,
    type: payload.type || 'order',
    createdAt: now.toISOString(),
  };
  data.users[email] = {
    ...existing,
    notifications: [note, ...existing.notifications].slice(0, 40),
  };
  writeUsersData(data);
}
