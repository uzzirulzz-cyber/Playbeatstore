import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AuthStatusResponse, AuthUserSession } from '../src/types/store.ts';

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 5000;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

interface PendingStateEntry {
  nonceHash: string;
  codeVerifier: string;
  redirectUri: string;
  expiresAt: number;
}

interface SessionEntry {
  user: AuthUserSession;
  accessToken?: string;
  expiresAt: number;
}

interface AdminCredentialFile {
  passcodeHash?: string;
  passcodeSalt?: string;
  claimedAdminEmail?: string;
  claimedAt?: string;
}

const globalStore = globalThis as typeof globalThis & {
  __pbOAuthStates?: Map<string, PendingStateEntry>;
  __pbOAuthSessions?: Map<string, SessionEntry>;
  __pbSigningKey?: string;
};

const pendingStates = (globalStore.__pbOAuthStates ??= new Map());
const sessions = (globalStore.__pbOAuthSessions ??= new Map());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

function getSigningSecret(): string {
  const envSecret = (process.env['SESSION_SECRET'] || '').trim();
  if (envSecret) return envSecret;
  return (globalStore.__pbSigningKey ??= crypto.randomBytes(32).toString('hex'));
}

function readAdminCreds(): AdminCredentialFile {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return {};
    return JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')) as AdminCredentialFile;
  } catch {
    return {};
  }
}

function writeAdminCreds(data: AdminCredentialFile): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(data, null, 2), 'utf8');
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const rawVal = part.slice(eq + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

export function getAppUrl(): string {
  const raw = (process.env['APP_URL'] || 'http://localhost:3000').trim();
  return raw.replace(/\/+$/, '');
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  try {
    const reqOrigin = new URL(originHeader).origin;
    const expectedAppOrigin = new URL(getAppUrl()).origin;
    if (reqOrigin === expectedAppOrigin) return true;

    const primaryDomain = (process.env['PRIMARY_DOMAIN'] || 'playbeat.digital').toLowerCase();
    const adminDomain = (process.env['ADMIN_DOMAIN'] || 'admin.playbeat.digital').toLowerCase();
    const allowedOrigins = new Set([
      `https://${primaryDomain}`,
      `https://www.${primaryDomain}`,
      `https://${adminDomain}`,
      'https://playbeat.live',
    ]);
    if (process.env['NODE_ENV'] !== 'production') {
      allowedOrigins.add('http://localhost:3000');
      allowedOrigins.add('http://127.0.0.1:3000');
    }
    return allowedOrigins.has(reqOrigin);
  } catch {
    return false;
  }
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function base64UrlSha256(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('base64url');
}

function normalizeEmailList(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    (process.env['GOOGLE_CLIENT_ID'] || '').trim() &&
      (process.env['GOOGLE_CLIENT_SECRET'] || '').trim(),
  );
}

export function needsInitialAdminSetup(): boolean {
  if ((process.env['ADMIN_PASSCODE'] || '').trim()) return false;
  const creds = readAdminCreds();
  return !(creds.passcodeHash && creds.passcodeSalt);
}

export function createGoogleAuthorizationUrl(): {
  url: string;
  nonce: string;
  redirectUri: string;
} {
  const clientId = (process.env['GOOGLE_CLIENT_ID'] || '').trim();
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID is not configured in Settings > Secrets.');
  }

  const now = Date.now();
  for (const [k, v] of pendingStates.entries()) {
    if (v.expiresAt <= now) pendingStates.delete(k);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldest = pendingStates.keys().next().value;
    if (!oldest) break;
    pendingStates.delete(oldest);
  }

  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const redirectUri = getRedirectUri('/auth/callback');

  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    codeVerifier,
    redirectUri,
    expiresAt: now + STATE_TTL_MS,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: base64UrlSha256(codeVerifier),
    code_challenge_method: 'S256',
    access_type: 'offline',
    prompt: 'select_account',
  });

  return {
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    nonce,
    redirectUri,
  };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): PendingStateEntry | null {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingStates.get(incomingState);
  if (!entry) return null;
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) return null;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return null;
  }
  return entry;
}

export async function exchangeGoogleAuthCode(params: {
  code: string;
  stateEntry: PendingStateEntry;
}): Promise<{ sessionId: string; user: AuthUserSession }> {
  const clientId = (process.env['GOOGLE_CLIENT_ID'] || '').trim();
  const clientSecret = (process.env['GOOGLE_CLIENT_SECRET'] || '').trim();
  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set in Secrets.');
  }

  const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      client_secret: clientSecret,
      code: params.code,
      code_verifier: params.stateEntry.codeVerifier,
      redirect_uri: params.stateEntry.redirectUri,
    }),
    signal: AbortSignal.timeout(8000),
  });

  const tokenData = (await tokenResp.json()) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!tokenResp.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || tokenData.error || 'Google token exchange failed');
  }

  const userResp = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!userResp.ok) {
    throw new Error('Failed to retrieve Google user profile.');
  }
  const profile = (await userResp.json()) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  const email = (profile.email || '').trim().toLowerCase();
  if (!email) {
    throw new Error('Google account did not return an email address.');
  }

  const configuredAdmins = normalizeEmailList(process.env['ADMIN_EMAILS']);
  const creds = readAdminCreds();
  let role: 'admin' | 'member' = 'member';

  if (configuredAdmins.size > 0) {
    role = configuredAdmins.has(email) ? 'admin' : 'member';
  } else if (creds.claimedAdminEmail) {
    role = creds.claimedAdminEmail.toLowerCase() === email ? 'admin' : 'member';
  } else if (profile.email_verified !== false) {
    // First verified Google user claims initial workspace ownership if ADMIN_EMAILS is unset
    writeAdminCreds({
      ...creds,
      claimedAdminEmail: email,
      claimedAt: new Date().toISOString(),
    });
    role = 'admin';
  }

  const user: AuthUserSession = {
    email,
    name: (profile.name || email.split('@')[0] || 'PlayBeat User').trim(),
    picture: typeof profile.picture === 'string' && profile.picture.startsWith('https://') ? profile.picture : undefined,
    role,
    provider: 'google',
    authenticatedAt: new Date().toISOString(),
  };

  const sessionId = createSession(user, tokenData.access_token);
  return { sessionId, user };
}

function createSession(user: AuthUserSession, accessToken?: string): string {
  const now = Date.now();
  for (const [k, v] of sessions.entries()) {
    if (v.expiresAt <= now) sessions.delete(k);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldest = sessions.keys().next().value;
    if (!oldest) break;
    sessions.delete(oldest);
  }
  const sessionId = crypto.randomBytes(32).toString('hex');
  sessions.set(sessionId, {
    user,
    accessToken,
    expiresAt: now + SESSION_TTL_MS,
  });
  return sessionId;
}

export function getSessionUser(sessionId: string | undefined): AuthUserSession | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry.user;
}

export function deleteSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

// HMAC-signed Bearer token for Admin SPA passcode login (kept in JS memory, never localStorage)
export function issueSignedBearerToken(user: AuthUserSession): string {
  const payload = Buffer.from(
    JSON.stringify({
      user,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySignedBearerToken(token: string | undefined): AuthUserSession | null {
  if (!token) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      user?: AuthUserSession;
      exp?: number;
    };
    if (!decoded.user || !decoded.exp || decoded.exp <= Date.now()) return null;
    return decoded.user;
  } catch {
    return null;
  }
}

export function claimInitialAdminPasscode(passcode: string, adminEmail?: string): {
  token: string;
  user: AuthUserSession;
} {
  if ((process.env['ADMIN_PASSCODE'] || '').trim()) {
    throw new Error('Admin passcode is already managed by ADMIN_PASSCODE environment secret.');
  }
  const existing = readAdminCreds();
  if (existing.passcodeHash && existing.passcodeSalt) {
    throw new Error('Admin passcode has already been claimed. Sign in instead.');
  }
  const clean = passcode.trim();
  if (clean.length < 8 || clean.length > 128) {
    throw new Error('Admin passcode must be between 8 and 128 characters.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(clean, salt, 64).toString('hex');
  const cleanEmail = (adminEmail || existing.claimedAdminEmail || 'admin@playbeat.digital')
    .trim()
    .toLowerCase();

  writeAdminCreds({
    ...existing,
    passcodeHash: hash,
    passcodeSalt: salt,
    claimedAdminEmail: cleanEmail,
    claimedAt: new Date().toISOString(),
  });

  const user: AuthUserSession = {
    email: cleanEmail,
    name: 'PlayBeat Admin',
    role: 'admin',
    provider: 'admin-passcode',
    authenticatedAt: new Date().toISOString(),
  };
  return { token: issueSignedBearerToken(user), user };
}

export function verifyAdminPasscodeLogin(passcode: string): {
  token: string;
  user: AuthUserSession;
} {
  const clean = passcode.trim();
  if (!clean) {
    throw new Error('Passcode is required.');
  }

  const envPasscode = (process.env['ADMIN_PASSCODE'] || '').trim();
  const creds = readAdminCreds();
  let matched = false;

  if (envPasscode) {
    const a = crypto.createHash('sha256').update(clean, 'utf8').digest();
    const b = crypto.createHash('sha256').update(envPasscode, 'utf8').digest();
    matched = crypto.timingSafeEqual(a, b);
  } else if (creds.passcodeHash && creds.passcodeSalt) {
    const candidate = crypto.scryptSync(clean, creds.passcodeSalt, 64);
    const stored = Buffer.from(creds.passcodeHash, 'hex');
    matched = candidate.length === stored.length && crypto.timingSafeEqual(candidate, stored);
  } else {
    throw new Error('Admin passcode is not configured yet. Complete initial setup first.');
  }

  if (!matched) {
    throw new Error('Invalid admin passcode.');
  }

  const user: AuthUserSession = {
    email: creds.claimedAdminEmail || 'admin@playbeat.digital',
    name: 'PlayBeat Admin',
    role: 'admin',
    provider: 'admin-passcode',
    authenticatedAt: new Date().toISOString(),
  };
  return { token: issueSignedBearerToken(user), user };
}

export function resolveAuthenticatedUser(
  cookieHeader: string | undefined,
  authorizationHeader: string | undefined,
): AuthUserSession | null {
  if (authorizationHeader && authorizationHeader.startsWith('Bearer ')) {
    const bearerUser = verifySignedBearerToken(authorizationHeader.slice(7).trim());
    if (bearerUser) return bearerUser;
  }
  const cookies = parseCookies(cookieHeader);
  return getSessionUser(cookies[SESSION_COOKIE_NAME]);
}

export function getAuthStatus(
  cookieHeader: string | undefined,
  authorizationHeader: string | undefined,
): AuthStatusResponse {
  const user = resolveAuthenticatedUser(cookieHeader, authorizationHeader);
  return {
    connected: Boolean(user),
    configured: isGoogleAuthConfigured(),
    needsAdminSetup: needsInitialAdminSetup(),
    envPasscodeConfigured: Boolean((process.env['ADMIN_PASSCODE'] || '').trim()),
    redirectUri: getRedirectUri('/auth/callback'),
    user,
  };
}

export function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Google authentication successful. Closing window…'
    : 'Google authentication failed. You may close this window and try again.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>PlayBeat Google Auth</title></head>
  <body style="font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
