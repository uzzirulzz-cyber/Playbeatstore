import type { CyberIconName } from '../components/CyberIcons';
import type {
  RepoBusinessService,
  RepoDigitalProduct,
  RepoLiveTvPlan,
} from '../types/store';

export type StoreView = 'home' | 'subscriptions' | 'games' | 'ai-tools' | 'services';

export interface CatalogItem {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  category: Exclude<StoreView, 'home'>;
  categoryLabel: string;
  price: number;
  pricePkr?: number;
  originalPrice?: number;
  billingLabel?: string;
  letter: string;
  accentGradient: string;
  description: string;
  delivery: string;
  imageUrl?: string;
  activationGuide?: string;
  region?: string;
  stockStatus?: 'in-stock' | 'out-of-stock';
  badgeText?: string;
  source?: 'curated' | 'repo-digital' | 'repo-service' | 'repo-tv';
}

export interface StreamBrand {
  letter: string;
  name: string;
  accentGradient: string;
}

export interface QuickCategory {
  id: string;
  label: string;
  icon: CyberIconName;
  targetView: StoreView;
  filterKey?: string;
}

export interface StoreNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
}

export const QUICK_CATEGORIES: QuickCategory[] = [
  { id: 'streaming', label: 'Streaming & TV', icon: 'play-f', targetView: 'subscriptions' },
  { id: 'ai-tools', label: 'AI Tools', icon: 'spark', targetView: 'ai-tools' },
  { id: 'software', label: 'Software Keys', icon: 'layers', targetView: 'subscriptions' },
  { id: 'games', label: 'Games & Gift Cards', icon: 'pad', targetView: 'games' },
  { id: 'gadgets', label: 'Business Services', icon: 'gear', targetView: 'services' },
  { id: 'security', label: 'Security & VPN', icon: 'shield', targetView: 'subscriptions' },
  { id: 'productivity', label: 'Automation & CRM', icon: 'chart', targetView: 'services' },
];

export const FEATURED_PRODUCTS: CatalogItem[] = [
  {
    id: 'netflix-4k',
    sku: 'netflix-4k',
    name: 'Netflix 4K UHD',
    subtitle: 'Premium Subscriptions',
    category: 'subscriptions',
    categoryLabel: 'Streaming',
    price: 9.99,
    billingLabel: '/mo',
    letter: 'N',
    accentGradient: 'linear-gradient(135deg, #e50914, #8b0012)',
    description: 'Ultra HD 4K streaming across 4 screens with instant profile activation.',
    delivery: 'Instant Digital Key',
    stockStatus: 'in-stock',
    source: 'curated',
  },
  {
    id: 'youtube-premium',
    sku: 'youtube-premium',
    name: 'YouTube Premium',
    subtitle: 'Ad-Free Streaming',
    category: 'subscriptions',
    categoryLabel: 'Streaming',
    price: 7.99,
    billingLabel: '/mo',
    letter: 'Y',
    accentGradient: 'linear-gradient(135deg, #ff2d55, #b80c2f)',
    description: 'Ad-free video, background play, and YouTube Music bundled on your account.',
    delivery: 'Instant Activation',
    stockStatus: 'in-stock',
    source: 'curated',
  },
  {
    id: 'prime-video',
    sku: 'prime-video',
    name: 'Prime Video Pass',
    subtitle: 'Entertainment for Everyone',
    category: 'subscriptions',
    categoryLabel: 'Streaming',
    price: 6.49,
    billingLabel: '/mo',
    letter: 'P',
    accentGradient: 'linear-gradient(135deg, #00a8e1, #153a8a)',
    description: 'Originals, live sports, and 4K HDR downloads across mobile and TV.',
    delivery: 'Instant Digital Pass',
    stockStatus: 'in-stock',
    source: 'curated',
  },
  {
    id: 'chatgpt-pro',
    sku: 'chatgpt-pro',
    name: 'ChatGPT Pro',
    subtitle: 'Advanced AI Assistant',
    category: 'ai-tools',
    categoryLabel: 'AI Tools',
    price: 19.99,
    billingLabel: '/mo',
    letter: 'C',
    accentGradient: 'linear-gradient(135deg, #10a37f, #0d5c48)',
    description: 'Priority reasoning models, code analysis, and high-throughput studio usage.',
    delivery: 'Instant Workspace Invite',
    stockStatus: 'in-stock',
    source: 'curated',
  },
  {
    id: 'capcut-pro',
    sku: 'capcut-pro',
    name: 'CapCut Pro',
    subtitle: 'Video Editing Made Easy',
    category: 'ai-tools',
    categoryLabel: 'Creative AI',
    price: 8.99,
    billingLabel: '/mo',
    letter: 'X',
    accentGradient: 'linear-gradient(135deg, #3a3f5c, #121524)',
    description: 'AI auto-captions, 4K export, and pro motion presets without watermarks.',
    delivery: 'Instant License Key',
    stockStatus: 'in-stock',
    source: 'curated',
  },
  {
    id: 'xbox-game-pass',
    sku: 'xbox-game-pass',
    name: 'Xbox Game Pass',
    subtitle: 'Play 100+ Games',
    category: 'games',
    categoryLabel: 'Gaming',
    price: 11.99,
    billingLabel: '/mo',
    letter: 'G',
    accentGradient: 'linear-gradient(135deg, #107c10, #0a4d0a)',
    description: 'Day-one releases, cloud gaming, and EA Play across PC and console.',
    delivery: 'Instant 25-Digit Code',
    stockStatus: 'in-stock',
    source: 'curated',
  },
  {
    id: 'microsoft-office',
    sku: 'microsoft-office',
    name: 'Microsoft 365',
    subtitle: 'Productivity Suite',
    category: 'subscriptions',
    categoryLabel: 'Software',
    price: 14.99,
    billingLabel: '/yr',
    letter: 'M',
    accentGradient: 'linear-gradient(135deg, #2e6bff, #5a3bff)',
    description: 'Word, Excel, PowerPoint, and 1 TB cloud storage across 5 devices.',
    delivery: 'Instant Retail Key',
    stockStatus: 'in-stock',
    source: 'curated',
  },
];

export const STREAM_ICONS: StreamBrand[] = [
  { letter: 'N', name: 'Netflix', accentGradient: 'linear-gradient(135deg, #e50914, #8f0815)' },
  { letter: 'S', name: 'Steam', accentGradient: 'linear-gradient(135deg, #1b2838, #2a475e)' },
  { letter: 'TV', name: 'PlayBeat TV', accentGradient: 'linear-gradient(135deg, #1d5cff, #0c266e)' },
  { letter: 'Y', name: 'YouTube', accentGradient: 'linear-gradient(135deg, #ff2d55, #9c0d29)' },
  { letter: 'W', name: 'Windows', accentGradient: 'linear-gradient(135deg, #0078d4, #003a75)' },
  { letter: 'X', name: 'Xbox', accentGradient: 'linear-gradient(135deg, #16a34a, #0b5c29)' },
  { letter: 'PS', name: 'PlayStation', accentGradient: 'linear-gradient(135deg, #2563eb, #102a6b)' },
  { letter: 'AI', name: 'AI Suite', accentGradient: 'linear-gradient(135deg, #19e3f3, #7a2bff)' },
];

export const SUBSCRIPTION_PLANS: CatalogItem[] = [
  {
    id: 'pb-all-access',
    sku: 'pb-all-access',
    name: 'PlayBeat All-Access',
    subtitle: 'Streaming + AI + VPN Bundle',
    category: 'subscriptions',
    categoryLabel: 'Bundle Plan',
    price: 12.0,
    billingLabel: '/mo',
    letter: 'PB',
    accentGradient: 'linear-gradient(135deg, #c026ff, #ff2d95 55%, #ff8a1f)',
    description: 'Unified monthly pass unlocking 4K streaming slots, cloud VPN, and priority support.',
    delivery: 'Instant Activation',
    badgeText: 'Most Popular',
    source: 'curated',
  },
  {
    id: 'spotify-duo-pro',
    sku: 'spotify-duo-pro',
    name: 'Spotify HiFi Studio',
    subtitle: 'Lossless Audio Streaming',
    category: 'subscriptions',
    categoryLabel: 'Music',
    price: 6.99,
    billingLabel: '/mo',
    letter: 'S',
    accentGradient: 'linear-gradient(135deg, #1db954, #0b5d28)',
    description: 'Ad-free lossless streaming, offline playlists, and multi-device sync.',
    delivery: 'Instant Invite',
    source: 'curated',
  },
  {
    id: 'nord-cyber-vpn',
    sku: 'nord-cyber-vpn',
    name: 'CyberShield VPN Pro',
    subtitle: 'Security & Privacy',
    category: 'subscriptions',
    categoryLabel: 'Security',
    price: 5.49,
    billingLabel: '/mo',
    letter: 'VP',
    accentGradient: 'linear-gradient(135deg, #19e3f3, #1f6bff)',
    description: 'Zero-log encrypted tunnels across 65 countries for up to 10 devices.',
    delivery: 'Instant Account Key',
    source: 'curated',
  },
  {
    id: 'adobe-creative-pass',
    sku: 'adobe-creative-pass',
    name: 'Creative Cloud Pro',
    subtitle: 'Design & Motion Suite',
    category: 'subscriptions',
    categoryLabel: 'Software',
    price: 24.99,
    billingLabel: '/mo',
    letter: 'CC',
    accentGradient: 'linear-gradient(135deg, #ff2d95, #8a2bff)',
    description: 'Full suite access with 100 GB cloud storage and generative fill credits.',
    delivery: 'Instant Team Seat',
    source: 'curated',
  },
];

export const GAME_ITEMS: CatalogItem[] = [
  {
    id: 'cyber-drift-2099',
    sku: 'cyber-drift-2099',
    name: 'Neon Drift 2099',
    subtitle: 'Cyberpunk Action RPG',
    category: 'games',
    categoryLabel: 'PC · Digital Key',
    price: 29.99,
    letter: 'ND',
    accentGradient: 'linear-gradient(135deg, #19e3f3, #7a2bff)',
    description: 'Open-district synthwave racer and tactical heist campaign with co-op raids.',
    delivery: 'Instant Steam Key',
    stockStatus: 'in-stock',
    badgeText: 'Playable Demo',
    source: 'curated',
  },
  {
    id: 'valor-credits-5000',
    sku: 'valor-credits-5000',
    name: '5,000 Cyber Credits',
    subtitle: 'Cross-Platform Top-Up',
    category: 'games',
    categoryLabel: 'Game Credits',
    price: 19.99,
    letter: '5K',
    accentGradient: 'linear-gradient(135deg, #ff8a1f, #ff2d95)',
    description: 'Instant top-up code valid for battle passes, skins, and tournament entries.',
    delivery: 'Instant Redeem Code',
    stockStatus: 'in-stock',
    source: 'curated',
  },
  {
    id: 'arena-tournament-pass',
    sku: 'arena-tournament-pass',
    name: 'PlayBeat Pro Circuit',
    subtitle: 'Weekend Esports Bracket',
    category: 'games',
    categoryLabel: 'Tournament',
    price: 9.99,
    letter: 'ES',
    accentGradient: 'linear-gradient(135deg, #8a2bff, #1f6bff)',
    description: 'Entry ticket for the 64-squad ranked cup with live leaderboard verification.',
    delivery: 'Instant Bracket Slot',
    stockStatus: 'in-stock',
    source: 'curated',
  },
  {
    id: 'overdrive-collectors',
    sku: 'overdrive-collectors',
    name: 'Overdrive Founders Vault',
    subtitle: 'Limited Physical + Digital Drop',
    category: 'games',
    categoryLabel: 'Limited Edition',
    price: 59.99,
    letter: 'OF',
    accentGradient: 'linear-gradient(135deg, #334155, #0f172a)',
    description: 'Serialized soundtrack vinyl key and season-zero cosmetic vault.',
    delivery: 'Batch Sold Out',
    stockStatus: 'out-of-stock',
    badgeText: 'Sold Out',
    source: 'curated',
  },
];

export const AI_TOOL_ITEMS: CatalogItem[] = [
  {
    id: 'playbeat-ai-studio',
    sku: 'playbeat-ai-studio',
    name: 'PlayBeat AI Studio',
    subtitle: 'Multi-Model Creative Suite',
    category: 'ai-tools',
    categoryLabel: 'AI Studio',
    price: 18.0,
    billingLabel: '/mo',
    letter: 'AS',
    accentGradient: 'linear-gradient(135deg, #19e3f3, #1f6bff)',
    description: 'Unified workspace for prompt engineering, audio synthesis, and batch workflows.',
    delivery: 'Instant Studio Seat',
    source: 'curated',
  },
  {
    id: 'midjourney-pro-pack',
    sku: 'midjourney-pro-pack',
    name: 'VisionForge Fast GPU',
    subtitle: '30 Hours Fast Render',
    category: 'ai-tools',
    categoryLabel: 'Image & Video AI',
    price: 15.99,
    billingLabel: '/mo',
    letter: 'VF',
    accentGradient: 'linear-gradient(135deg, #c026ff, #ff2d95)',
    description: 'High-priority GPU render queue for concept art, textures, and upscaling.',
    delivery: 'Instant Token Pack',
    source: 'curated',
  },
  {
    id: 'voice-synth-ultra',
    sku: 'voice-synth-ultra',
    name: 'VoiceSynth Ultra',
    subtitle: 'Studio Dubbing & Narration',
    category: 'ai-tools',
    categoryLabel: 'Audio AI',
    price: 11.49,
    billingLabel: '/mo',
    letter: 'VS',
    accentGradient: 'linear-gradient(135deg, #ff8a1f, #d62bd0)',
    description: 'Low-latency multilingual voice cloning and podcast mastering toolkit.',
    delivery: 'Instant API Access',
    source: 'curated',
  },
];

export const SERVICE_ITEMS: CatalogItem[] = [
  {
    id: 'creator-brand-kit',
    sku: 'creator-brand-kit',
    name: 'Cyberpunk Stream Overlays',
    subtitle: 'Custom Brand & UI Package',
    category: 'services',
    categoryLabel: 'Design Service',
    price: 49.0,
    letter: 'UI',
    accentGradient: 'linear-gradient(135deg, #c026ff, #ff2d95 50%, #ff8a1f)',
    description: 'Tailored animated scenes, alerts, and storefront widgets delivered in 48 hours.',
    delivery: '48h Turnaround',
    source: 'curated',
  },
  {
    id: 'ai-workflow-setup',
    sku: 'ai-workflow-setup',
    name: 'AI Workflow Automation',
    subtitle: 'Dedicated Systems Engineer',
    category: 'services',
    categoryLabel: 'Engineering',
    price: 89.0,
    letter: 'AW',
    accentGradient: 'linear-gradient(135deg, #1976ff, #8a2bff)',
    description: 'Custom automation pipelines connecting your storefront, CRM, and fulfillment tools.',
    delivery: '1-on-1 Onboarding',
    source: 'curated',
  },
  {
    id: 'security-audit-pro',
    sku: 'security-audit-pro',
    name: 'Digital Account Hardening',
    subtitle: 'Security & Licensing Audit',
    category: 'services',
    categoryLabel: 'Security Service',
    price: 35.0,
    letter: 'SA',
    accentGradient: 'linear-gradient(135deg, #19e3f3, #0f5298)',
    description: 'Complete MFA setup, team seat consolidation, and encrypted vault migration.',
    delivery: 'Same-Day Session',
    source: 'curated',
  },
];

export const ALL_CATALOG_ITEMS: CatalogItem[] = [
  ...FEATURED_PRODUCTS,
  ...SUBSCRIPTION_PLANS,
  ...GAME_ITEMS,
  ...AI_TOOL_ITEMS,
  ...SERVICE_ITEMS,
];

export const INITIAL_CART_ITEMS: { item: CatalogItem; quantity: number }[] = [];

export const INITIAL_NOTIFICATIONS: StoreNotification[] = [];

export const PROMO_CODES: Record<string, number> = {
  PLAY10: 0.1,
  CYBER20: 0.2,
};

function platformGradient(platform: string): string {
  const p = platform.toLowerCase();
  if (p.includes('xbox')) return 'linear-gradient(135deg, #16a34a, #0a4d0a)';
  if (p.includes('playstation')) return 'linear-gradient(135deg, #2563eb, #102a6b)';
  if (p.includes('steam')) return 'linear-gradient(135deg, #1b2838, #1f6bff)';
  if (p.includes('nintendo')) return 'linear-gradient(135deg, #e60012, #7a000a)';
  if (p.includes('windows') || p.includes('office')) return 'linear-gradient(135deg, #0078d4, #5a3bff)';
  if (p.includes('multi-device') || p.includes('security')) return 'linear-gradient(135deg, #19e3f3, #1f6bff)';
  if (p.includes('tv')) return 'linear-gradient(135deg, #c026ff, #ff2d95)';
  return 'linear-gradient(135deg, #7a2bff, #ff2d95)';
}

function platformLetter(name: string, platform: string): string {
  const p = platform.toLowerCase();
  if (p.includes('xbox')) return 'XB';
  if (p.includes('playstation')) return 'PS';
  if (p.includes('steam')) return 'ST';
  if (p.includes('nintendo')) return 'NS';
  if (p.includes('windows')) return 'WIN';
  if (p.includes('tv')) return 'TV';
  return name.slice(0, 2).toUpperCase();
}

function cleanRepoDigitalImage(rawUrl: string | undefined, category: string, platform: string): string {
  if (rawUrl && rawUrl.startsWith('/src/assets/images/')) return rawUrl;
  const p = platform.toLowerCase();
  const c = category.toLowerCase();
  if (p.includes('xbox') || p.includes('playstation') || p.includes('nintendo')) {
    return '/src/assets/images/cat_console_pass_1795024332006.jpg';
  }
  if (c.includes('gift') || c.includes('software') || c.includes('security')) {
    return '/src/assets/images/cat_software_cards_1795024408469.jpg';
  }
  return '/src/assets/images/cat_pc_keys_1795024331948.jpg';
}

export function mapRepoProductsToCatalogItems(products: RepoDigitalProduct[]): CatalogItem[] {
  return products.map((p) => {
    const cat = p.category.toLowerCase();
    const viewCategory: Exclude<StoreView, 'home'> =
      cat.includes('game') || cat.includes('gift') ? 'games' : 'subscriptions';

    return {
      id: p.sku,
      sku: p.sku,
      name: p.name,
      subtitle: `${p.platform} · ${p.region}`,
      category: viewCategory,
      categoryLabel: p.category,
      price: p.priceUsd,
      pricePkr: p.pricePkr,
      originalPrice: p.originalPriceUsd > p.priceUsd ? p.originalPriceUsd : undefined,
      letter: platformLetter(p.name, p.platform),
      accentGradient: platformGradient(p.platform),
      description: p.description,
      delivery: p.deliveryType || 'Instant Digital Key',
      imageUrl: cleanRepoDigitalImage(p.imageUrl, p.category, p.platform),
      activationGuide: p.activationGuide,
      region: p.region,
      stockStatus: p.stockStatus === 'Out of Stock' ? 'out-of-stock' : 'in-stock',
      badgeText: p.discountPercent > 0 ? `${p.discountPercent}% OFF` : undefined,
      source: 'repo-digital',
    };
  });
}

export function mapRepoLiveTvToCatalogItems(plans: RepoLiveTvPlan[]): CatalogItem[] {
  return plans.map((plan) => ({
    id: plan.sku,
    sku: plan.sku,
    name: plan.name,
    subtitle: `${plan.lineType} · ${plan.duration}`,
    category: 'subscriptions',
    categoryLabel: 'PlayBeat LIVE TV',
    price: plan.priceUsd,
    pricePkr: plan.pricePkr,
    letter: 'TV',
    accentGradient: 'linear-gradient(135deg, #19e3f3, #c026ff 60%, #ff2d95)',
    description: plan.features.join(' · '),
    delivery: 'Instant Xtream / ActiveCode',
    imageUrl: plan.imageUrl || '/assets/playbeat/cta-showcase.webp',
    stockStatus: 'in-stock',
    badgeText: plan.duration,
    source: 'repo-tv',
  }));
}

export function mapRepoServicesToCatalogItems(services: RepoBusinessService[]): CatalogItem[] {
  return services.map((svc) => ({
    id: svc.sku,
    sku: svc.sku,
    name: svc.name,
    subtitle: `${svc.packageLevel} · ${svc.deliveryTime}`,
    category: 'services',
    categoryLabel: svc.category,
    price: svc.optionalUsd,
    pricePkr: svc.recommendedPkr,
    letter: svc.category.slice(0, 2).toUpperCase(),
    accentGradient: 'linear-gradient(135deg, #1f6bff, #8a2bff 60%, #f72dd1)',
    description: `${svc.summary} (${svc.features.slice(0, 3).join(', ')})`,
    delivery: svc.deliveryTime,
    imageUrl: svc.imageUrl || `/img/services/${svc.sku.replace(/^PB-SVC-/i, '').toLowerCase()}.jpg`,
    stockStatus: 'in-stock',
    badgeText: svc.packageLevel,
    source: 'repo-service',
  }));
}
