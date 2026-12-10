export type PaymentRail = 'rapid' | 'paypal' | 'manual';

export type ManualChannel =
  | 'Bank Transfer (IBAN)'
  | 'JazzCash'
  | 'Easypaisa'
  | 'Crypto (USDT)';

export type OrderStatus =
  | 'AWAITING_PAYMENT'
  | 'PENDING_VERIFICATION'
  | 'PROCESSING'
  | 'PAID_FULFILLED'
  | 'FAILED'
  | 'EXPIRED';

export interface IssuedKey {
  sku: string;
  productName: string;
  platform: string;
  keyCode: string;
  source: string;
}

export interface OrderLineItem {
  sku: string;
  name: string;
  platform: string;
  quantity: number;
  unitPriceUsd: number;
  unitPricePkr: number;
}

export interface OrderRecord {
  orderId: string;
  createdAt: string;
  updatedAt: string;
  customerEmail: string;
  customerMobile: string;
  paymentRail: PaymentRail;
  manualChannel?: ManualChannel;
  manualReference?: string;
  manualSenderAccount?: string;
  currency: 'USD' | 'PKR';
  subtotalUsd: number;
  discountUsd: number;
  promoCode?: string;
  totalUsd: number;
  totalPkr: number;
  status: OrderStatus;
  statusDetail: string;
  items: OrderLineItem[];
  paypalOrderId?: string;
  paypalApprovalUrl?: string;
  rapidSessionId?: string;
  rapidEnvironment?: 'TEST' | 'LIVE';
  rapidTestScenario?: string;
  issuedKeys: IssuedKey[];
}

export interface CartRequestItem {
  sku: string;
  quantity: number;
}

export interface PublicStoreConfig {
  storeName: string;
  pkrPerUsd: number;
  defaultRail: PaymentRail;
  paypal: {
    enabled: boolean;
    environment: 'sandbox' | 'live';
  };
  rapid: {
    enabled: boolean;
    merchantId: string;
    environment: 'TEST' | 'LIVE';
    sdkUrl: string;
  };
  electronicFirst: {
    configured: boolean;
  };
  googleAuth?: {
    enabled: boolean;
    redirectUri: string;
  };
  analytics?: {
    enabled: boolean;
    measurementId: string;
  };
  adsense?: {
    enabled: boolean;
    clientId: string;
    publisherId: string;
    slotHome?: string;
    slotCategory?: string;
  };
  domains?: {
    primary: string;
    admin: string;
  };
  googleCloud?: {
    apiKeyConfigured: boolean;
    firebaseProjectId: string;
    adsensePlatformApiEnabled: boolean;
  };
}

export interface AuthUserSession {
  email: string;
  name: string;
  picture?: string;
  role: 'admin' | 'member';
  provider: 'google' | 'admin-passcode' | 'password' | 'firebase';
  authenticatedAt: string;
}

export interface AuthStatusResponse {
  connected: boolean;
  configured: boolean;
  needsAdminSetup: boolean;
  envPasscodeConfigured: boolean;
  redirectUri: string;
  user: AuthUserSession | null;
}

export type AnalyticsEventType =
  | 'page_view'
  | 'category_view'
  | 'product_view'
  | 'add_to_cart'
  | 'checkout_start'
  | 'order_completed';

export interface AnalyticsEventRecord {
  id: string;
  type: AnalyticsEventType;
  label: string;
  path: string;
  valueUsd?: number;
  timestamp: string;
}

export interface AnalyticsSnapshot {
  totalPageViews: number;
  uniqueSessions: number;
  productClicks: number;
  addToCartCount: number;
  checkoutStarts: number;
  byCategory: Record<string, number>;
  dailySeries: Array<{
    date: string;
    views: number;
    orders: number;
    revenueUsd: number;
  }>;
  recentEvents: AnalyticsEventRecord[];
}

export interface IntegrationSettings {
  gaMeasurementId: string;
  adsenseClientId: string;
  adsensePublisherId: string;
  adsenseSlotHome: string;
  adsenseSlotCategory: string;
  cfEnvironment: 'Production' | 'Preview' | 'Staging';
  updatedAt: string;
}

export interface CloudflareReadiness {
  primaryDomain: string;
  adminDomain: string;
  githubRepo: string;
  workflowFile: string;
  secrets: {
    accountId: boolean;
    apiToken: boolean;
    zoneId: boolean;
    pagesProject: boolean;
    deployHook: boolean;
    githubToken: boolean;
  };
  readyForDeploy: boolean;
  lastDeployAttempt?: {
    timestamp: string;
    environment: string;
    status: 'triggered' | 'failed';
    message: string;
  } | null;
}

export interface AdminWebhookLog {
  id: string;
  receivedAt: string;
  provider: 'rapid-gateway' | 'paypal' | 'electronicfirst' | 'google-oauth' | 'cloudflare';
  eventType: string;
  signatureValid: boolean;
  sessionId?: string;
  orderId?: string;
  payloadSummary: string;
}

export interface RepoDigitalProduct {
  sku: string;
  publicCode?: string;
  name: string;
  category: string;
  platform: string;
  region: string;
  originalPriceUsd: number;
  priceUsd: number;
  pricePkr: number;
  discountPercent: number;
  stockCount: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  deliveryType: string;
  imageUrl?: string;
  description: string;
  activationGuide: string;
  featured?: boolean;
  published?: boolean;
}

export interface RepoBusinessService {
  id: string;
  sku: string;
  name: string;
  category: string;
  packageLevel: string;
  recommendedPkr: number;
  optionalUsd: number;
  deliveryTime: string;
  summary: string;
  features: string[];
  imageUrl?: string;
  published?: boolean;
}

export interface RepoLiveTvPlan {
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

export interface ServiceInquiry {
  id: string;
  serviceId: string;
  serviceName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  companyName: string;
  notes: string;
  status: 'NEW' | 'REVIEWED';
  createdAt: string;
}

export interface ElectronicFirstSyncResult {
  syncedAt: string;
  source: 'live_api' | 'catalog_snapshot' | 'unavailable';
  apiConfigured: boolean;
  httpStatus: number | null;
  message: string;
  productCount: number;
  balanceInfo?: string | null;
}

export interface AdminDashboardPayload {
  summary: {
    totalRevenueUsd: number;
    totalRevenuePkr: number;
    totalOrders: number;
    fulfilledOrders: number;
    pendingOrders: number;
    totalInquiries: number;
    digitalProductCount: number;
    serviceCount: number;
  };
  orders: OrderRecord[];
  inquiries: ServiceInquiry[];
  webhookLogs: AdminWebhookLog[];
  analytics: AnalyticsSnapshot;
  integrations: IntegrationSettings;
  cloudflare: CloudflareReadiness;
  storeConfig: PublicStoreConfig;
}

export interface UserProfileRecord {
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
}

export interface UserNotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  type: 'order' | 'account' | 'system';
  createdAt: string;
}

export interface UserSubscriptionItem {
  id: string;
  orderId: string;
  sku: string;
  name: string;
  platform: string;
  keyCode?: string;
  status: 'Active' | 'Pending';
  startedAt: string;
  unitPriceUsd: number;
}

export interface UserDashboardPayload {
  profile: UserProfileRecord;
  subscriptions: UserSubscriptionItem[];
  orders: OrderRecord[];
  notifications: UserNotificationItem[];
  wishlistSkus: string[];
  inquiries: ServiceInquiry[];
}


