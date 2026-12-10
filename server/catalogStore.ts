import fs from 'node:fs';
import path from 'node:path';
import type {
  RepoBusinessService,
  RepoDigitalProduct,
  RepoLiveTvPlan,
  ServiceInquiry,
} from '../src/types/store.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const CATALOG_FILE = path.resolve(DATA_DIR, 'playbeat-catalog.json');

interface CatalogState {
  digitalProducts: RepoDigitalProduct[];
  businessServices: RepoBusinessService[];
  liveTvPlans: RepoLiveTvPlan[];
  serviceInquiries: ServiceInquiry[];
  lastPublishedSyncAt: string;
}

// Curated PlayBeat cyberpunk subscriptions, AI tools, and gaming drops
// registered on the server so checkout validates every SKU authoritatively.
const CURATED_STORE_ITEMS: Array<{
  sku: string;
  name: string;
  platform: string;
  priceUsd: number;
}> = [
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

function getRate(): number {
  const rate = Number(process.env.USD_TO_PKR_RATE || 278.5);
  return Number.isFinite(rate) && rate > 0 ? rate : 278.5;
}

function readCatalogFile(): CatalogState {
  try {
    if (!fs.existsSync(CATALOG_FILE)) {
      return {
        digitalProducts: [],
        businessServices: [],
        liveTvPlans: [],
        serviceInquiries: [],
        lastPublishedSyncAt: new Date().toISOString(),
      };
    }
    const raw = fs.readFileSync(CATALOG_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CatalogState>;
    return {
      digitalProducts: Array.isArray(parsed.digitalProducts) ? parsed.digitalProducts : [],
      businessServices: Array.isArray(parsed.businessServices) ? parsed.businessServices : [],
      liveTvPlans: Array.isArray(parsed.liveTvPlans) ? parsed.liveTvPlans : [],
      serviceInquiries: Array.isArray(parsed.serviceInquiries) ? parsed.serviceInquiries : [],
      lastPublishedSyncAt: parsed.lastPublishedSyncAt || new Date().toISOString(),
    };
  } catch {
    return {
      digitalProducts: [],
      businessServices: [],
      liveTvPlans: [],
      serviceInquiries: [],
      lastPublishedSyncAt: new Date().toISOString(),
    };
  }
}

function writeCatalogFile(state: CatalogState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(CATALOG_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function serviceImageUrl(sku: string, explicit?: string): string {
  if (explicit && explicit.startsWith('/')) return explicit;
  const slug = sku.replace(/^PB-SVC-/i, '').toLowerCase();
  return slug ? `/img/services/${slug}.jpg` : '/src/assets/images/cat_software_cards_1795024408469.jpg';
}

export function getPublicCatalog(): {
  digitalProducts: RepoDigitalProduct[];
  businessServices: RepoBusinessService[];
  liveTvPlans: RepoLiveTvPlan[];
  lastPublishedSyncAt: string;
} {
  const state = readCatalogFile();
  const rate = getRate();
  return {
    digitalProducts: state.digitalProducts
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
    businessServices: state.businessServices
      .filter((s) => s.published !== false)
      .map((s) => ({
        ...s,
        recommendedPkr: s.recommendedPkr || Math.round(s.optionalUsd * rate),
        imageUrl: serviceImageUrl(s.sku, s.imageUrl),
      })),
    liveTvPlans: state.liveTvPlans
      .filter((t) => t.published !== false)
      .map((t) => ({
        ...t,
        pricePkr: Math.round(t.priceUsd * rate),
        imageUrl: t.imageUrl || '/assets/playbeat/cta-showcase.webp',
      })),
    lastPublishedSyncAt: state.lastPublishedSyncAt,
  };
}

export function replaceSyncedDigitalProducts(synced: RepoDigitalProduct[]): void {
  if (!synced.length) return;
  const state = readCatalogFile();
  const existingBySku = new Map(state.digitalProducts.map((p) => [p.sku, p]));
  state.digitalProducts = synced.map((item, idx) => {
    const prev = existingBySku.get(item.sku);
    return {
      ...item,
      publicCode: prev?.publicCode || `PB-DIG-${String(idx + 101)}`,
      featured: prev?.featured ?? idx < 7,
      published: prev ? prev.published !== false : true,
    };
  });
  state.lastPublishedSyncAt = new Date().toISOString();
  writeCatalogFile(state);
}

export function addServiceInquiry(
  payload: Omit<ServiceInquiry, 'id' | 'status' | 'createdAt'>,
): ServiceInquiry {
  const state = readCatalogFile();
  const inquiry: ServiceInquiry = {
    ...payload,
    id: `INQ-${Date.now().toString().slice(-6)}`,
    status: 'NEW',
    createdAt: new Date().toISOString(),
  };
  state.serviceInquiries.unshift(inquiry);
  state.serviceInquiries = state.serviceInquiries.slice(0, 100);
  writeCatalogFile(state);
  return inquiry;
}

export function listServiceInquiries(): ServiceInquiry[] {
  return readCatalogFile().serviceInquiries;
}

export function markInquiryReviewed(id: string): ServiceInquiry {
  const state = readCatalogFile();
  const idx = state.serviceInquiries.findIndex((item) => item.id === id);
  if (idx < 0) {
    throw new Error(`Inquiry ${id} not found.`);
  }
  state.serviceInquiries[idx] = {
    ...state.serviceInquiries[idx],
    status: state.serviceInquiries[idx].status === 'REVIEWED' ? 'NEW' : 'REVIEWED',
  };
  writeCatalogFile(state);
  return state.serviceInquiries[idx];
}

export function getCatalogCounts(): { digitalProductCount: number; serviceCount: number } {
  const state = readCatalogFile();
  return {
    digitalProductCount: state.digitalProducts.filter((p) => p.published !== false).length,
    serviceCount: state.businessServices.filter((s) => s.published !== false).length,
  };
}

export function resolvePurchasableItem(sku: string): {
  sku: string;
  name: string;
  platform: string;
  unitPriceUsd: number;
  unitPricePkr: number;
} | null {
  const state = readCatalogFile();
  const rate = getRate();

  const prod = state.digitalProducts.find((p) => p.sku === sku || p.publicCode === sku);
  if (prod) {
    if (prod.stockStatus === 'Out of Stock') return null;
    return {
      sku: prod.sku,
      name: prod.name,
      platform: prod.platform,
      unitPriceUsd: prod.priceUsd,
      unitPricePkr: Math.round(prod.priceUsd * rate),
    };
  }

  const svc = state.businessServices.find((s) => s.sku === sku || s.id === sku);
  if (svc) {
    return {
      sku: svc.sku,
      name: svc.name,
      platform: 'Business Service',
      unitPriceUsd: svc.optionalUsd,
      unitPricePkr: svc.recommendedPkr || Math.round(svc.optionalUsd * rate),
    };
  }

  const tv = state.liveTvPlans.find((t) => t.sku === sku || t.id === sku);
  if (tv) {
    return {
      sku: tv.sku,
      name: tv.name,
      platform: 'Playbeat TV',
      unitPriceUsd: tv.priceUsd,
      unitPricePkr: Math.round(tv.priceUsd * rate),
    };
  }

  const curated = CURATED_STORE_ITEMS.find((c) => c.sku === sku);
  if (curated) {
    return {
      sku: curated.sku,
      name: curated.name,
      platform: curated.platform,
      unitPriceUsd: curated.priceUsd,
      unitPricePkr: Math.round(curated.priceUsd * rate),
    };
  }

  return null;
}
