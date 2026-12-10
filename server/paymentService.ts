import crypto from 'node:crypto';
import type {
  CartRequestItem,
  IssuedKey,
  ManualChannel,
  OrderRecord,
  PublicStoreConfig,
} from '../src/types/store.ts';
import { getEffectiveIntegrationSettings } from './analyticsStore.ts';
import { getRedirectUri, isGoogleAuthConfigured } from './oauthService.ts';
import { resolvePurchasableItem } from './catalogStore.ts';
import { dispatchPartnerOrder } from './electronicFirstService.ts';
import {
  appendWebhookLog,
  getOrderById,
  getOrderByPaypalOrderId,
  getOrderByRapidSessionId,
  saveOrder,
} from './ordersStore.ts';
import { appendUserOrderNotification } from './userAccountService.ts';

const SERVER_PROMO_CODES: Record<string, number> = {
  PLAY10: 0.1,
  CYBER20: 0.2,
};

// Ephemeral per-process fallback salt used ONLY for local TEST-mode webhook simulation when RAPID_SIGNING_SALT is unset.
const EPHEMERAL_TEST_SALT = crypto.randomBytes(32).toString('hex');

function getUsdToPkrRate(): number {
  const rate = Number(process.env.USD_TO_PKR_RATE || 278.5);
  return Number.isFinite(rate) && rate > 0 ? rate : 278.5;
}

function getPayPalBaseUrl(): string {
  return process.env.PAYPAL_ENV === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

function getRapidBaseUrl(): string {
  return (process.env.RAPID_BASE_URL || 'https://secure.rapid-gateway.com').replace(/\/+$/, '');
}

export function getPublicStoreConfig(): PublicStoreConfig {
  const rapidBase = getRapidBaseUrl();
  const integrations = getEffectiveIntegrationSettings();
  return {
    storeName: 'PlayBeat Digital',
    pkrPerUsd: getUsdToPkrRate(),
    defaultRail: 'rapid',
    paypal: {
      enabled: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
      environment: process.env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox',
    },
    rapid: {
      enabled: Boolean(
        process.env.RAPID_MERCHANT_ID &&
          process.env.RAPID_CLIENT_ID &&
          process.env.RAPID_CLIENT_SECRET,
      ),
      merchantId: process.env.RAPID_MERCHANT_ID || '',
      environment: process.env.RAPID_ENV === 'LIVE' ? 'LIVE' : 'TEST',
      sdkUrl: `${rapidBase}/sdk/v1/rapidpay.js`,
    },
    electronicFirst: {
      configured: Boolean(process.env.ELECTRONICFIRST_API_KEY),
    },
    googleAuth: {
      enabled: isGoogleAuthConfigured(),
      redirectUri: getRedirectUri('/auth/callback'),
    },
    analytics: {
      enabled: Boolean(integrations.gaMeasurementId),
      measurementId: integrations.gaMeasurementId,
    },
    adsense: {
      enabled: Boolean(integrations.adsenseClientId),
      clientId: integrations.adsenseClientId,
      publisherId: integrations.adsensePublisherId,
      slotHome: integrations.adsenseSlotHome,
      slotCategory: integrations.adsenseSlotCategory,
    },
    domains: {
      primary: (process.env.PRIMARY_DOMAIN || 'playbeat.digital').trim(),
      admin: (process.env.ADMIN_DOMAIN || 'admin.playbeat.digital').trim(),
    },
    googleCloud: {
      apiKeyConfigured: Boolean((process.env.GOOGLE_API_KEY || '').trim()),
      firebaseProjectId: 'gen-lang-client-0032121501',
      adsensePlatformApiEnabled: Boolean((process.env.GOOGLE_API_KEY || '').trim()),
    },
  };
}

export function computeAuthoritativeCart(cartItems: CartRequestItem[], promoCode?: string) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error('Shopping cart is empty.');
  }
  if (cartItems.length > 50) {
    throw new Error('Too many distinct items in cart.');
  }

  const items = cartItems.map((entry) => {
    const sku = String(entry?.sku || '').trim();
    const resolved = resolvePurchasableItem(sku);
    if (!resolved) {
      throw new Error(`Unavailable or unknown product SKU: ${sku}`);
    }
    const quantity = Math.max(1, Math.min(20, Math.floor(Number(entry.quantity) || 1)));
    return {
      sku: resolved.sku,
      name: resolved.name,
      platform: resolved.platform,
      quantity,
      unitPriceUsd: resolved.unitPriceUsd,
      unitPricePkr: resolved.unitPricePkr,
    };
  });

  const subtotalUsd = Number(
    items.reduce((sum, item) => sum + item.unitPriceUsd * item.quantity, 0).toFixed(2),
  );
  const subtotalPkr = Math.round(
    items.reduce((sum, item) => sum + item.unitPricePkr * item.quantity, 0),
  );

  const normalizedPromo = String(promoCode || '').trim().toUpperCase();
  const discountRate = normalizedPromo && SERVER_PROMO_CODES[normalizedPromo]
    ? SERVER_PROMO_CODES[normalizedPromo]
    : 0;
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

export async function fulfillOrderKeys(order: OrderRecord): Promise<OrderRecord> {
  if (order.issuedKeys.length > 0 && order.status === 'PAID_FULFILLED') {
    return order;
  }

  const issuedKeys: IssuedKey[] = [];
  for (const item of order.items) {
    if (item.platform === 'Business Service') {
      for (let i = 0; i < item.quantity; i++) {
        const ref = crypto.randomBytes(3).toString('hex').toUpperCase();
        issuedKeys.push({
          sku: item.sku,
          productName: item.name,
          platform: item.platform,
          keyCode: `PB-PROJECT-ONBOARD-${ref}`,
          source: 'PlayBeat Fulfillment',
        });
      }
      continue;
    }

    if (item.platform === 'Playbeat TV') {
      for (let i = 0; i < item.quantity; i++) {
        const digits = () => String(Math.floor(1000 + Math.random() * 9000));
        const code = item.sku.includes('XTREAM')
          ? `XTREAM: playbeat.live | U:pb_${digits()} | P:tv_${digits()}`
          : `ACTIVECODE: ${digits()}-${digits()}-${digits()}-${digits()}`;
        issuedKeys.push({
          sku: item.sku,
          productName: item.name,
          platform: item.platform,
          keyCode: code,
          source: 'PlayBeat Fulfillment',
        });
      }
      continue;
    }

    const result = await dispatchPartnerOrder(item.sku, item.quantity, order.orderId);
    for (const keyCode of result.keys) {
      issuedKeys.push({
        sku: item.sku,
        productName: item.name,
        platform: item.platform,
        keyCode,
        source: result.fulfilledViaApi ? 'ElectronicFirst Partner API' : 'PlayBeat Digital Inventory',
      });
    }
  }

  const updated: OrderRecord = {
    ...order,
    status: 'PAID_FULFILLED',
    statusDetail: 'Payment verified and PlayBeat digital delivery issued.',
    issuedKeys,
    updatedAt: new Date().toISOString(),
  };
  const saved = saveOrder(updated);
  appendUserOrderNotification(saved.customerEmail, {
    title: `Order ${saved.orderId} Fulfilled`,
    detail: `Issued ${saved.issuedKeys.length} digital key${saved.issuedKeys.length === 1 ? '' : 's'} ($${saved.totalUsd.toFixed(2)} USD).`,
    type: 'order',
  });
  return saved;
}

// 1. MANUAL PAYMENT RAIL
export function createManualOrder(params: {
  items: CartRequestItem[];
  promoCode?: string;
  customerEmail: string;
  customerMobile: string;
  manualChannel: ManualChannel;
  manualReference: string;
  manualSenderAccount: string;
  currency: 'USD' | 'PKR';
}): OrderRecord {
  const { items, subtotalUsd, discountUsd, promoCode, totalUsd, totalPkr } = computeAuthoritativeCart(
    params.items,
    params.promoCode,
  );
  const now = new Date().toISOString();
  const orderId = `PB-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const order: OrderRecord = {
    orderId,
    createdAt: now,
    updatedAt: now,
    customerEmail: params.customerEmail.trim(),
    customerMobile: params.customerMobile.trim(),
    paymentRail: 'manual',
    manualChannel: params.manualChannel,
    manualReference: params.manualReference.trim() || `MAN-${orderId}`,
    manualSenderAccount: params.manualSenderAccount.trim() || 'Customer Wallet',
    currency: params.currency,
    subtotalUsd,
    discountUsd,
    promoCode,
    totalUsd,
    totalPkr,
    status: 'PENDING_VERIFICATION',
    statusDetail: `Awaiting merchant verification for ${params.manualChannel} transfer (${params.manualReference || 'pending ref'}).`,
    items,
    issuedKeys: [],
  };

  const saved = saveOrder(order);
  appendUserOrderNotification(saved.customerEmail, {
    title: `Order ${saved.orderId} Pending Verification`,
    detail: `Submitted via ${params.manualChannel} (${saved.totalUsd.toFixed(2)} USD).`,
    type: 'order',
  });
  return saved;
}

export async function approveManualOrder(orderId: string): Promise<OrderRecord> {
  const existing = getOrderById(orderId);
  if (!existing) {
    throw new Error(`Order ${orderId} not found.`);
  }
  return fulfillOrderKeys(existing);
}

// 2. PAYPAL INTERNATIONAL CHECKOUT (REST v2 Orders API)
export async function getPayPalAccessToken(): Promise<{
  accessToken: string;
  baseUrl: string;
  mode: 'sandbox' | 'live';
}> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('PayPal credentials (PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET) are not configured in environment secrets.');
  }

  const baseUrl = getPayPalBaseUrl();
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal OAuth failed (HTTP ${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as { access_token: string };
  return {
    accessToken: data.access_token,
    baseUrl,
    mode: process.env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox',
  };
}

export async function createPayPalCheckoutOrder(params: {
  items: CartRequestItem[];
  promoCode?: string;
  customerEmail: string;
  customerMobile: string;
  returnBaseUrl: string;
}): Promise<{ order: OrderRecord; paypalOrderId: string; approvalUrl: string | null }> {
  const { items, subtotalUsd, discountUsd, promoCode, totalUsd, totalPkr } = computeAuthoritativeCart(
    params.items,
    params.promoCode,
  );
  const { accessToken, baseUrl } = await getPayPalAccessToken();
  const orderId = `PB-PP-${Date.now().toString().slice(-6)}`;

  const res = await fetch(`${baseUrl}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: orderId,
          description: `PlayBeat Digital (${items.map((i) => i.sku).join(', ').slice(0, 100)})`,
          amount: {
            currency_code: 'USD',
            value: totalUsd.toFixed(2),
          },
        },
      ],
      application_context: {
        brand_name: 'PlayBeat Digital',
        user_action: 'PAY_NOW',
        return_url: `${params.returnBaseUrl}?paypal_return=1&pb_order=${encodeURIComponent(orderId)}`,
        cancel_url: `${params.returnBaseUrl}?paypal_cancel=1&pb_order=${encodeURIComponent(orderId)}`,
      },
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal create order failed (HTTP ${res.status}): ${errText.slice(0, 200)}`);
  }

  const ppData = (await res.json()) as {
    id: string;
    status: string;
    links?: Array<{ rel: string; href: string }>;
  };
  const rawApprove = ppData.links?.find((l) => l.rel === 'approve')?.href || null;
  const approvalUrl =
    rawApprove && rawApprove.startsWith('https://') ? rawApprove : null;

  const now = new Date().toISOString();
  const saved = saveOrder({
    orderId,
    createdAt: now,
    updatedAt: now,
    customerEmail: params.customerEmail.trim(),
    customerMobile: params.customerMobile.trim(),
    paymentRail: 'paypal',
    currency: 'USD',
    subtotalUsd,
    discountUsd,
    promoCode,
    totalUsd,
    totalPkr,
    status: 'AWAITING_PAYMENT',
    statusDetail: `PayPal order ${ppData.id} created (${ppData.status}). Complete approval, then capture payment.`,
    items,
    paypalOrderId: ppData.id,
    paypalApprovalUrl: approvalUrl || undefined,
    issuedKeys: [],
  });

  return { order: saved, paypalOrderId: ppData.id, approvalUrl };
}

export async function capturePayPalCheckoutOrder(paypalOrderId: string): Promise<OrderRecord> {
  const existing = getOrderByPaypalOrderId(paypalOrderId);
  if (!existing) {
    throw new Error(`No PlayBeat order linked to PayPal Order ${paypalOrderId}.`);
  }

  const { accessToken, baseUrl } = await getPayPalAccessToken();
  const res = await fetch(
    `${baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    },
  );

  const body = (await res.json()) as {
    status?: string;
    message?: string;
    details?: Array<{ description?: string }>;
  };

  if (!res.ok) {
    const detail = body.details?.[0]?.description || body.message || `HTTP ${res.status}`;
    const updated = saveOrder({
      ...existing,
      statusDetail: `PayPal capture pending approval: ${detail}`,
      updatedAt: new Date().toISOString(),
    });
    throw new Error(updated.statusDetail);
  }

  if (body.status === 'COMPLETED') {
    return fulfillOrderKeys(existing);
  }

  return saveOrder({
    ...existing,
    status: 'PROCESSING',
    statusDetail: `PayPal order status: ${body.status || 'UNKNOWN'}`,
    updatedAt: new Date().toISOString(),
  });
}

// 3. RAPID GATEWAY LOCAL PKR CHECKOUT
export async function getRapidAccessToken(): Promise<{
  accessToken: string;
  baseUrl: string;
  environment: 'TEST' | 'LIVE';
  merchantId: string;
}> {
  const baseUrl = getRapidBaseUrl();
  const environment: 'TEST' | 'LIVE' = process.env.RAPID_ENV === 'LIVE' ? 'LIVE' : 'TEST';
  const merchantId = (process.env.RAPID_MERCHANT_ID || '').trim();
  const clientId = (process.env.RAPID_CLIENT_ID || '').trim();
  const clientSecret = (process.env.RAPID_CLIENT_SECRET || '').trim();

  if (!clientId || !clientSecret) {
    throw new Error('RAPID_CLIENT_ID and RAPID_CLIENT_SECRET are not configured in environment secrets.');
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetch(`${baseUrl}/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Rapid Gateway OAuth2 failed (HTTP ${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as { access_token: string };
  return {
    accessToken: data.access_token,
    baseUrl,
    environment,
    merchantId,
  };
}

export async function createRapidCheckoutSession(params: {
  items: CartRequestItem[];
  promoCode?: string;
  customerEmail: string;
  customerMobile: string;
  environmentOverride?: 'TEST' | 'LIVE';
  testScenario?: string;
}): Promise<{
  order: OrderRecord;
  sessionId: string;
  clientSecret: string;
  publishableKey: string;
  sdkUrl: string;
  environment: 'TEST' | 'LIVE';
  merchantId: string;
  amountPkr: number;
  liveGatewayConnected: boolean;
}> {
  const { items, subtotalUsd, discountUsd, promoCode, totalUsd, totalPkr } = computeAuthoritativeCart(
    params.items,
    params.promoCode,
  );
  const environment: 'TEST' | 'LIVE' =
    params.environmentOverride || (process.env.RAPID_ENV === 'LIVE' ? 'LIVE' : 'TEST');
  const merchantId = (process.env.RAPID_MERCHANT_ID || '').trim();
  const baseUrl = getRapidBaseUrl();
  const orderId = `PB-RP-${Date.now().toString().slice(-6)}`;

  let sessionId = `cs_${environment.toLowerCase()}_${crypto.randomBytes(8).toString('hex')}`;
  let clientSecret = `${sessionId}_secret_${crypto.randomBytes(10).toString('hex')}`;
  let publishableKey = `pk_${environment === 'LIVE' ? 'live' : 'test'}_${merchantId || 'sandbox'}`;
  let liveGatewayConnected = false;
  let gatewayNote = '';

  const hasCredentials = Boolean(process.env.RAPID_CLIENT_ID && process.env.RAPID_CLIENT_SECRET);

  if (environment === 'LIVE' && !hasCredentials) {
    throw new Error('Rapid Gateway LIVE mode requires RAPID_MERCHANT_ID, RAPID_CLIENT_ID, and RAPID_CLIENT_SECRET.');
  }

  if (hasCredentials) {
    try {
      const tokenRes = await getRapidAccessToken();
      const sessionRes = await fetch(`${baseUrl}/v1/checkout-sessions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenRes.accessToken}`,
          'Content-Type': 'application/json',
          'X-Environment': environment,
        },
        body: JSON.stringify({
          merchantId: Number(merchantId) || merchantId,
          amount: totalPkr,
          currency: 'PKR',
          basketId: orderId,
          customerEmail: params.customerEmail.trim(),
          customerMobile: params.customerMobile.trim(),
          ...(environment === 'TEST' && params.testScenario
            ? { testScenario: params.testScenario }
            : {}),
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (sessionRes.ok) {
        const sData = (await sessionRes.json()) as {
          sessionId?: string;
          clientSecret?: string;
          publishableKey?: string;
        };
        if (sData.sessionId && sData.clientSecret) {
          sessionId = sData.sessionId;
          clientSecret = sData.clientSecret;
          publishableKey = sData.publishableKey || publishableKey;
          liveGatewayConnected = true;
          gatewayNote = `Rapid Gateway ${environment} session initialized via API.`;
        }
      } else {
        const errText = await sessionRes.text();
        gatewayNote = `Rapid Gateway returned HTTP ${sessionRes.status} (${errText.slice(0, 120)}); using local TEST sandbox fallback.`;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      gatewayNote = `Rapid Gateway API unreachable (${msg}); using local TEST sandbox fallback.`;
    }
  } else {
    gatewayNote = `Rapid Gateway TEST sandbox session initialized (configure RAPID_CLIENT_ID / RAPID_CLIENT_SECRET in environment secrets for live calls).`;
  }

  const now = new Date().toISOString();
  const order = saveOrder({
    orderId,
    createdAt: now,
    updatedAt: now,
    customerEmail: params.customerEmail.trim(),
    customerMobile: params.customerMobile.trim(),
    paymentRail: 'rapid',
    currency: 'PKR',
    subtotalUsd,
    discountUsd,
    promoCode,
    totalUsd,
    totalPkr,
    status: 'AWAITING_PAYMENT',
    statusDetail: gatewayNote,
    items,
    rapidSessionId: sessionId,
    rapidEnvironment: environment,
    rapidTestScenario: params.testScenario,
    issuedKeys: [],
  });

  return {
    order,
    sessionId,
    clientSecret,
    publishableKey,
    sdkUrl: `${baseUrl}/sdk/v1/rapidpay.js`,
    environment,
    merchantId: merchantId || 'SANDBOX',
    amountPkr: totalPkr,
    liveGatewayConnected,
  };
}

export async function verifyRapidCheckoutSession(sessionId: string): Promise<{
  order: OrderRecord;
  gatewayStatus: string;
  verifiedViaApi: boolean;
}> {
  const existing = getOrderByRapidSessionId(sessionId);
  if (!existing) {
    throw new Error(`No PlayBeat order found for Rapid session ${sessionId}.`);
  }

  const baseUrl = getRapidBaseUrl();
  if (process.env.RAPID_CLIENT_ID && process.env.RAPID_CLIENT_SECRET) {
    try {
      const { accessToken } = await getRapidAccessToken();
      const res = await fetch(
        `${baseUrl}/v1/checkout-sessions/${encodeURIComponent(sessionId)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'X-Environment': existing.rapidEnvironment || 'TEST',
          },
          signal: AbortSignal.timeout(7000),
        },
      );
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = (await res.json()) as { status?: string };
        const gatewayStatus = (data.status || 'PROCESSING').toUpperCase();
        if (gatewayStatus === 'SUCCEEDED') {
          const fulfilled = await fulfillOrderKeys(existing);
          return { order: fulfilled, gatewayStatus, verifiedViaApi: true };
        }
        const mappedStatus =
          gatewayStatus === 'FAILED'
            ? 'FAILED'
            : gatewayStatus === 'EXPIRED'
              ? 'EXPIRED'
              : 'PROCESSING';
        const updated = saveOrder({
          ...existing,
          status: mappedStatus,
          statusDetail: `Verified server-side via Rapid Gateway: ${gatewayStatus}`,
          updatedAt: new Date().toISOString(),
        });
        return { order: updated, gatewayStatus, verifiedViaApi: true };
      }
    } catch {
      // Fall through to sandbox evaluation in TEST mode only
    }
  }

  if (existing.rapidEnvironment === 'LIVE') {
    throw new Error('Unable to verify LIVE Rapid Gateway session.');
  }

  const scenario = (existing.rapidTestScenario || '').toUpperCase();
  let gatewayStatus = 'SUCCEEDED';
  if (scenario && scenario !== 'AUTO') {
    gatewayStatus = scenario;
  }

  if (gatewayStatus === 'SUCCEEDED' || gatewayStatus === 'SUCCESS') {
    const fulfilled = await fulfillOrderKeys(existing);
    return { order: fulfilled, gatewayStatus: 'SUCCEEDED', verifiedViaApi: false };
  }

  const mappedStatus =
    gatewayStatus === 'PENDING'
      ? 'PROCESSING'
      : gatewayStatus === 'EXPIRED'
        ? 'EXPIRED'
        : 'FAILED';
  const updated = saveOrder({
    ...existing,
    status: mappedStatus,
    statusDetail: `Sandbox session evaluated as ${gatewayStatus}.`,
    updatedAt: new Date().toISOString(),
  });
  return { order: updated, gatewayStatus, verifiedViaApi: false };
}

function getWebhookSalt(allowEphemeralTestFallback = false): string {
  const configured = (process.env.RAPID_SIGNING_SALT || '').trim();
  if (configured) return configured;
  if (allowEphemeralTestFallback && process.env.RAPID_ENV !== 'LIVE') {
    return EPHEMERAL_TEST_SALT;
  }
  return '';
}

export function signRapidWebhookPayload(rawBody: string, allowEphemeralTestFallback = false): string {
  const salt = getWebhookSalt(allowEphemeralTestFallback);
  if (!salt) {
    throw new Error('RAPID_SIGNING_SALT is not configured.');
  }
  return crypto.createHmac('sha256', salt).update(rawBody).digest('hex');
}

export async function processRapidWebhook(params: {
  rawBody: string;
  signatureHeader: string;
  allowEphemeralTestFallback?: boolean;
}): Promise<{ signatureValid: boolean; eventType: string; orderId?: string }> {
  const salt = getWebhookSalt(Boolean(params.allowEphemeralTestFallback));
  if (!salt) {
    throw new Error('RAPID_SIGNING_SALT is not configured on the server.');
  }

  const expected = crypto.createHmac('sha256', salt).update(params.rawBody).digest('hex');
  const provided = params.signatureHeader.replace(/^sha256=/i, '').trim();
  let signatureValid = false;
  if (expected && provided && expected.length === provided.length) {
    signatureValid = crypto.timingSafeEqual(
      Buffer.from(expected, 'utf8'),
      Buffer.from(provided, 'utf8'),
    );
  }

  let parsed: {
    event?: string;
    type?: string;
    sessionId?: string;
    data?: { sessionId?: string };
  } = {};
  try {
    parsed = JSON.parse(params.rawBody);
  } catch {
    throw new Error('Invalid JSON webhook payload.');
  }

  const eventType = parsed.event || parsed.type || 'transaction.completed';
  const sessionId = parsed.sessionId || parsed.data?.sessionId;
  const order = sessionId ? getOrderByRapidSessionId(sessionId) : undefined;

  appendWebhookLog({
    id: `wh_${Date.now()}`,
    receivedAt: new Date().toISOString(),
    provider: 'rapid-gateway',
    eventType,
    signatureValid,
    sessionId,
    orderId: order?.orderId,
    payloadSummary: params.rawBody.slice(0, 180),
  });

  if (!signatureValid) {
    return { signatureValid: false, eventType, orderId: order?.orderId };
  }

  if (order) {
    if (eventType === 'transaction.completed') {
      await fulfillOrderKeys(order);
    } else if (eventType === 'transaction.failed') {
      saveOrder({
        ...order,
        status: 'FAILED',
        statusDetail: 'Marked FAILED via signed Rapid Gateway webhook (transaction.failed).',
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return { signatureValid: true, eventType, orderId: order?.orderId };
}
