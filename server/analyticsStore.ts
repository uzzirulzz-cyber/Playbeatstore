import fs from 'node:fs';
import path from 'node:path';
import type {
  AnalyticsEventRecord,
  AnalyticsEventType,
  AnalyticsSnapshot,
  IntegrationSettings,
} from '../src/types/store.ts';
import { listOrders } from './ordersStore.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const ANALYTICS_FILE = path.resolve(DATA_DIR, 'analytics.json');

const GA4_ID_RE = /^G-[A-Z0-9]{4,16}$/i;
const ADSENSE_CLIENT_RE = /^ca-pub-\d{10,20}$/;
const ADSENSE_PUB_RE = /^(ca-)?pub-\d{10,20}$/;
const ADSENSE_SLOT_RE = /^\d{6,16}$/;

interface PersistedAnalyticsData {
  totalPageViews: number;
  sessionIds: string[];
  productClicks: number;
  addToCartCount: number;
  checkoutStarts: number;
  byCategory: Record<string, number>;
  dailyViews: Record<string, number>;
  recentEvents: AnalyticsEventRecord[];
  integrations: IntegrationSettings;
}

function defaultIntegrations(): IntegrationSettings {
  const envGa = (process.env['GA_MEASUREMENT_ID'] || '').trim();
  const envAdClient = (process.env['ADSENSE_CLIENT_ID'] || '').trim();
  const envAdPub = (process.env['ADSENSE_PUBLISHER_ID'] || '').trim();

  return {
    gaMeasurementId: envGa || 'G-3B2WXX8B62',
    adsenseClientId: envAdClient || 'ca-pub-8299018145418498',
    adsensePublisherId: envAdPub || 'pub-8299018145418498',
    adsenseSlotHome: (process.env['ADSENSE_SLOT_HOME'] || '').trim(),
    adsenseSlotCategory: (process.env['ADSENSE_SLOT_CATEGORY'] || '').trim(),
    cfEnvironment: 'Production',
    updatedAt: new Date().toISOString(),
  };
}

function readAnalyticsFile(): PersistedAnalyticsData {
  try {
    if (!fs.existsSync(ANALYTICS_FILE)) {
      return {
        totalPageViews: 0,
        sessionIds: [],
        productClicks: 0,
        addToCartCount: 0,
        checkoutStarts: 0,
        byCategory: {},
        dailyViews: {},
        recentEvents: [],
        integrations: defaultIntegrations(),
      };
    }
    const parsed = JSON.parse(fs.readFileSync(ANALYTICS_FILE, 'utf8')) as Partial<PersistedAnalyticsData>;
    return {
      totalPageViews: Number(parsed.totalPageViews || 0),
      sessionIds: Array.isArray(parsed.sessionIds) ? parsed.sessionIds.slice(-1000) : [],
      productClicks: Number(parsed.productClicks || 0),
      addToCartCount: Number(parsed.addToCartCount || 0),
      checkoutStarts: Number(parsed.checkoutStarts || 0),
      byCategory: parsed.byCategory && typeof parsed.byCategory === 'object' ? parsed.byCategory : {},
      dailyViews: parsed.dailyViews && typeof parsed.dailyViews === 'object' ? parsed.dailyViews : {},
      recentEvents: Array.isArray(parsed.recentEvents) ? parsed.recentEvents : [],
      integrations: {
        ...defaultIntegrations(),
        ...(parsed.integrations || {}),
      },
    };
  } catch {
    return {
      totalPageViews: 0,
      sessionIds: [],
      productClicks: 0,
      addToCartCount: 0,
      checkoutStarts: 0,
      byCategory: {},
      dailyViews: {},
      recentEvents: [],
      integrations: defaultIntegrations(),
    };
  }
}

function writeAnalyticsFile(data: PersistedAnalyticsData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

export function getEffectiveIntegrationSettings(): IntegrationSettings {
  const stored = readAnalyticsFile().integrations;
  const envGa = (process.env['GA_MEASUREMENT_ID'] || '').trim();
  const envAdClient = (process.env['ADSENSE_CLIENT_ID'] || '').trim();
  const envAdPub = (process.env['ADSENSE_PUBLISHER_ID'] || '').trim();
  const envSlotHome = (process.env['ADSENSE_SLOT_HOME'] || '').trim();
  const envSlotCategory = (process.env['ADSENSE_SLOT_CATEGORY'] || '').trim();

  const adsenseClientId = envAdClient || stored.adsenseClientId || '';
  const derivedPub = adsenseClientId ? adsenseClientId.replace(/^ca-/, '') : '';

  return {
    gaMeasurementId: envGa || stored.gaMeasurementId || '',
    adsenseClientId,
    adsensePublisherId: envAdPub || stored.adsensePublisherId || derivedPub,
    adsenseSlotHome: envSlotHome || stored.adsenseSlotHome || '',
    adsenseSlotCategory: envSlotCategory || stored.adsenseSlotCategory || '',
    cfEnvironment: stored.cfEnvironment || 'Production',
    updatedAt: stored.updatedAt,
  };
}

export function updateIntegrationSettings(input: Partial<IntegrationSettings>): IntegrationSettings {
  const data = readAnalyticsFile();
  const nextGa = typeof input.gaMeasurementId === 'string' ? input.gaMeasurementId.trim() : data.integrations.gaMeasurementId;
  const nextAdClient = typeof input.adsenseClientId === 'string' ? input.adsenseClientId.trim() : data.integrations.adsenseClientId;
  const nextAdPub = typeof input.adsensePublisherId === 'string' ? input.adsensePublisherId.trim() : data.integrations.adsensePublisherId;
  const nextSlotHome = typeof input.adsenseSlotHome === 'string' ? input.adsenseSlotHome.trim() : data.integrations.adsenseSlotHome;
  const nextSlotCategory = typeof input.adsenseSlotCategory === 'string' ? input.adsenseSlotCategory.trim() : data.integrations.adsenseSlotCategory;

  if (nextGa && !GA4_ID_RE.test(nextGa)) {
    throw new Error('GA4 Measurement ID must match format G-XXXXXXXXXX.');
  }
  if (nextAdClient && !ADSENSE_CLIENT_RE.test(nextAdClient)) {
    throw new Error('AdSense Client ID must match format ca-pub-XXXXXXXXXXXXXXXX.');
  }
  if (nextAdPub && !ADSENSE_PUB_RE.test(nextAdPub)) {
    throw new Error('AdSense Publisher ID must match format pub-XXXXXXXXXXXXXXXX.');
  }
  if (nextSlotHome && !ADSENSE_SLOT_RE.test(nextSlotHome)) {
    throw new Error('AdSense Home Slot ID must be numeric.');
  }
  if (nextSlotCategory && !ADSENSE_SLOT_RE.test(nextSlotCategory)) {
    throw new Error('AdSense Category Slot ID must be numeric.');
  }

  const cfEnvironment =
    input.cfEnvironment === 'Preview' || input.cfEnvironment === 'Staging'
      ? input.cfEnvironment
      : 'Production';

  data.integrations = {
    gaMeasurementId: nextGa.toUpperCase(),
    adsenseClientId: nextAdClient,
    adsensePublisherId: nextAdPub.replace(/^ca-/, ''),
    adsenseSlotHome: nextSlotHome,
    adsenseSlotCategory: nextSlotCategory,
    cfEnvironment,
    updatedAt: new Date().toISOString(),
  };

  writeAnalyticsFile(data);
  return getEffectiveIntegrationSettings();
}

export function recordAnalyticsEvent(params: {
  type: AnalyticsEventType;
  label: string;
  path: string;
  sessionKey?: string;
  categoryLabel?: string;
  valueUsd?: number;
}): void {
  const data = readAnalyticsFile();
  const today = new Date().toISOString().slice(0, 10);

  if (params.type === 'page_view') {
    data.totalPageViews += 1;
    data.dailyViews[today] = (data.dailyViews[today] || 0) + 1;
  } else if (params.type === 'category_view') {
    const catKey = (params.categoryLabel || params.label || 'home').slice(0, 48);
    data.byCategory[catKey] = (data.byCategory[catKey] || 0) + 1;
    data.dailyViews[today] = (data.dailyViews[today] || 0) + 1;
  } else if (params.type === 'product_view') {
    data.productClicks += 1;
  } else if (params.type === 'add_to_cart') {
    data.addToCartCount += 1;
  } else if (params.type === 'checkout_start') {
    data.checkoutStarts += 1;
  }

  if (params.sessionKey && !data.sessionIds.includes(params.sessionKey)) {
    data.sessionIds.push(params.sessionKey);
    if (data.sessionIds.length > 1000) {
      data.sessionIds = data.sessionIds.slice(-1000);
    }
  }

  const event: AnalyticsEventRecord = {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: params.type,
    label: params.label.slice(0, 120),
    path: params.path.slice(0, 120),
    valueUsd: typeof params.valueUsd === 'number' && Number.isFinite(params.valueUsd) ? params.valueUsd : undefined,
    timestamp: new Date().toISOString(),
  };

  data.recentEvents.unshift(event);
  data.recentEvents = data.recentEvents.slice(0, 80);
  writeAnalyticsFile(data);
}

export function getAnalyticsSnapshot(): AnalyticsSnapshot {
  const data = readAnalyticsFile();
  const orders = listOrders();

  const dailySeries: AnalyticsSnapshot['dailySeries'] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => o.createdAt.slice(0, 10) === d);
    const revenueUsd = Number(
      dayOrders
        .filter((o) => o.status === 'PAID_FULFILLED')
        .reduce((sum, o) => sum + o.totalUsd, 0)
        .toFixed(2),
    );
    dailySeries.push({
      date: d,
      views: data.dailyViews[d] || 0,
      orders: dayOrders.length,
      revenueUsd,
    });
  }

  return {
    totalPageViews: data.totalPageViews,
    uniqueSessions: data.sessionIds.length,
    productClicks: data.productClicks,
    addToCartCount: data.addToCartCount,
    checkoutStarts: data.checkoutStarts,
    byCategory: data.byCategory,
    dailySeries,
    recentEvents: data.recentEvents,
  };
}
