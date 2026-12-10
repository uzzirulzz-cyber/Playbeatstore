import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdSenseSlot } from './components/AdSenseSlot';
import {
  AiToolsView,
  GamesView,
  ServicesView,
  SubscriptionsView,
} from './components/CategoryViews';
import { CyberSprite } from './components/CyberIcons';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import {
  AccountModal,
  ActionModal,
  CartDrawer,
  SearchModal,
  type CartEntry,
} from './components/Overlays';
import { UserAccountDashboard } from './components/UserAccountDashboard';
import {
  ALL_CATALOG_ITEMS,
  INITIAL_CART_ITEMS,
  INITIAL_NOTIFICATIONS,
  mapRepoLiveTvToCatalogItems,
  mapRepoProductsToCatalogItems,
  mapRepoServicesToCatalogItems,
  type CatalogItem,
  type StoreNotification,
  type StoreView,
} from './data/catalog';
import { trackAnalyticsEvent, useGoogleScripts } from './lib/googleIntegrations';
import {
  loadWishlistFromFirestore,
  saveWishlistToFirestore,
  signOutFirebase,
  subscribeFirebaseAuth,
  testFirestoreConnection,
} from './lib/firebase';
import type {
  AuthStatusResponse,
  AuthUserSession,
  IssuedKey,
  OrderRecord,
  PublicStoreConfig,
  RepoBusinessService,
  RepoDigitalProduct,
  RepoLiveTvPlan,
  UserDashboardPayload,
} from './types/store';

function detectInitialAdminMode(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  return host.startsWith('admin.') || path === '/admin' || path.startsWith('/admin/');
}

function detectInitialAccountMode(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  return path === '/account' || path.startsWith('/account/');
}

const DEFAULT_STORE_CONFIG: PublicStoreConfig = {
  storeName: 'PlayBeat Digital',
  pkrPerUsd: 278.5,
  defaultRail: 'rapid',
  paypal: { enabled: false, environment: 'sandbox' },
  rapid: {
    enabled: false,
    merchantId: '',
    environment: 'TEST',
    sdkUrl: 'https://secure.rapid-gateway.com/sdk/v1/rapidpay.js',
  },
  electronicFirst: { configured: false },
  analytics: {
    enabled: true,
    measurementId: 'G-3B2WXX8B62',
  },
  adsense: {
    enabled: true,
    clientId: 'ca-pub-8299018145418498',
    publisherId: 'pub-8299018145418498',
    slotHome: '',
    slotCategory: '',
  },
  domains: {
    primary: 'playbeat.digital',
    admin: 'admin.playbeat.digital',
  },
};

export default function App() {
  const [isAdminMode, setIsAdminMode] = useState<boolean>(detectInitialAdminMode);
  const [userAccountOpen, setUserAccountOpen] = useState<boolean>(() =>
    detectInitialAdminMode() ? false : detectInitialAccountMode(),
  );
  const [accountAuthTab, setAccountAuthTab] = useState<'signin' | 'signup'>('signin');
  const [activeView, setActiveView] = useState<StoreView>('home');

  // Start completely fresh: empty cart, empty wishlist, zero notifications, zero subscriptions
  const [cart, setCart] = useState<CartEntry[]>(INITIAL_CART_ITEMS);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<StoreNotification[]>(INITIAL_NOTIFICATIONS);
  const [buttonStates, setButtonStates] = useState<Record<string, 'idle' | 'loading' | 'success'>>({});

  // Bearer token held strictly in React state (never localStorage)
  const [userBearerToken, setUserBearerToken] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);

  const [library, setLibrary] = useState<CatalogItem[]>([]);
  const [issuedKeys, setIssuedKeys] = useState<IssuedKey[]>([]);
  const [activePlanStatus, setActivePlanStatus] = useState<'none' | 'active' | 'renewed' | 'cancelled'>('none');

  const [storeConfig, setStoreConfig] = useState<PublicStoreConfig>(DEFAULT_STORE_CONFIG);
  const [repoDigital, setRepoDigital] = useState<CatalogItem[]>([]);
  const [repoLiveTv, setRepoLiveTv] = useState<CatalogItem[]>([]);
  const [repoServices, setRepoServices] = useState<CatalogItem[]>([]);

  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [accountModal, setAccountModal] = useState<{
    open: boolean;
    tab: 'signin' | 'signup' | 'profile' | 'library' | 'wishlist';
  }>({ open: false, tab: 'signin' });

  const [actionModal, setActionModal] = useState<{
    mode:
      | 'quote'
      | 'book'
      | 'expert'
      | 'support'
      | 'demo'
      | 'tournament'
      | 'studio'
      | 'manage-plan'
      | 'cancel-plan'
      | 'trial';
    title: string;
    subtitle: string;
    item?: CatalogItem;
  } | null>(null);

  useGoogleScripts(storeConfig, isAdminMode ? 'admin' : 'storefront');

  const applyDashboardToStorefront = useCallback((dash: UserDashboardPayload) => {
    setUserName(dash.profile.name);
    setUserEmail(dash.profile.email);
    setWishlistIds(dash.wishlistSkus || []);
    setNotifications(
      (dash.notifications || []).map((n) => ({
        id: n.id,
        title: n.title,
        detail: n.detail,
        time: n.time,
        unread: n.unread,
      })),
    );
    const keys: IssuedKey[] = [];
    for (const ord of dash.orders || []) {
      if (ord.issuedKeys?.length) {
        keys.push(...ord.issuedKeys);
      }
    }
    setIssuedKeys(keys);
    setActivePlanStatus((prev) =>
      (dash.subscriptions || []).length > 0 ? (prev === 'none' ? 'active' : prev) : 'none',
    );
  }, []);

  const syncAuthProfile = useCallback(
    (tokenOverride?: string | null) => {
      const headers: Record<string, string> = {};
      const tokenToUse = tokenOverride ?? userBearerToken;
      if (tokenToUse) headers['Authorization'] = `Bearer ${tokenToUse}`;

      void fetch('/api/auth/status', { credentials: 'include', headers })
        .then((r) => (r.ok ? r.json() : null))
        .then((status: AuthStatusResponse | null) => {
          if (status?.connected && status.user) {
            setUserName(status.user.name);
            setUserEmail(status.user.email);
            void fetch('/api/user/dashboard', { credentials: 'include', headers })
              .then((dr) => (dr.ok ? dr.json() : null))
              .then((dash: UserDashboardPayload | null) => {
                if (dash?.profile) applyDashboardToStorefront(dash);
              })
              .catch(() => {});
          }
        })
        .catch(() => {
          // Ignore transient auth check errors
        });
    },
    [applyDashboardToStorefront, userBearerToken],
  );

  useEffect(() => {
    let active = true;
    syncAuthProfile();
    void testFirestoreConnection();

    const unsubscribeFb = subscribeFirebaseAuth((fbUser) => {
      if (!active) return;
      if (fbUser) {
        setFirebaseUid(fbUser.uid);
        const label = fbUser.displayName || fbUser.email?.split('@')[0] || 'PlayBeat Member';
        setUserName((prev) => prev || label);
        if (fbUser.email) setUserEmail((prev) => prev || fbUser.email);

        void fbUser
          .getIdToken()
          .then((idToken) =>
            fetch('/api/user/firebase-auth', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ idToken }),
            }),
          )
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { token?: string; dashboard?: UserDashboardPayload } | null) => {
            if (!active || !data?.token || !data.dashboard) return;
            setUserBearerToken(data.token);
            applyDashboardToStorefront(data.dashboard);
          })
          .catch(() => {
            // Ignore transient token sync issues
          });

        void loadWishlistFromFirestore(fbUser.uid)
          .then((remoteIds) => {
            if (active && remoteIds && remoteIds.length > 0) {
              setWishlistIds((prev) => Array.from(new Set([...prev, ...remoteIds])));
            }
          })
          .catch(() => {
            // Firestore rules may require owner read permissions
          });
      } else {
        setFirebaseUid(null);
      }
    });

    if (!detectInitialAdminMode() && !detectInitialAccountMode()) {
      trackAnalyticsEvent({
        type: 'page_view',
        label: 'PlayBeat Storefront Home',
        path: '/',
        categoryLabel: 'home',
      });
    }

    void Promise.all([
      fetch('/api/config').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/storefront/catalog').then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([cfg, cat]) => {
        if (!active) return;
        if (cfg && cfg.storeName) {
          setStoreConfig(cfg as PublicStoreConfig);
        }
        if (cat) {
          const digital = mapRepoProductsToCatalogItems(
            (cat.digitalProducts || []) as RepoDigitalProduct[],
          );
          const tv = mapRepoLiveTvToCatalogItems((cat.liveTvPlans || []) as RepoLiveTvPlan[]);
          const services = mapRepoServicesToCatalogItems(
            (cat.businessServices || []) as RepoBusinessService[],
          );
          setRepoDigital(digital);
          setRepoLiveTv(tv);
          setRepoServices(services);
        }
      })
      .catch(() => {
        // Keeps bundled storefront items if server is restarting
      });

    return () => {
      active = false;
      unsubscribeFb();
    };
  }, [applyDashboardToStorefront, syncAuthProfile]);

  const allCatalogItems = useMemo(
    () => [...ALL_CATALOG_ITEMS, ...repoDigital, ...repoLiveTv, ...repoServices],
    [repoDigital, repoLiveTv, repoServices],
  );

  const repoSubscriptions = useMemo(
    () => [...repoLiveTv, ...repoDigital.filter((item) => item.category === 'subscriptions')],
    [repoLiveTv, repoDigital],
  );

  const repoGames = useMemo(
    () => repoDigital.filter((item) => item.category === 'games'),
    [repoDigital],
  );

  const cartCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (actionModal) {
        setActionModal(null);
      } else if (accountModal.open) {
        setAccountModal((prev) => ({ ...prev, open: false }));
      } else if (searchOpen) {
        setSearchOpen(false);
      } else if (cartOpen) {
        setCartOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [actionModal, accountModal.open, searchOpen, cartOpen]);

  const enterAdminMode = () => {
    setUserAccountOpen(false);
    setIsAdminMode(true);
    try {
      if (!window.location.pathname.startsWith('/admin')) {
        window.history.pushState({}, '', '/admin');
      }
    } catch {
      // Ignore history restrictions in sandbox
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitAdminMode = () => {
    setIsAdminMode(false);
    try {
      if (window.location.pathname.startsWith('/admin')) {
        window.history.pushState({}, '', '/');
      }
    } catch {
      // Ignore history restrictions
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openUserDashboard = (authTab: 'signin' | 'signup' = 'signin') => {
    setIsAdminMode(false);
    setAccountAuthTab(authTab);
    setUserAccountOpen(true);
    try {
      if (!window.location.pathname.startsWith('/account')) {
        window.history.pushState({}, '', '/account');
      }
    } catch {
      // Ignore history restrictions
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitUserDashboard = () => {
    setUserAccountOpen(false);
    try {
      if (window.location.pathname.startsWith('/account')) {
        window.history.pushState({}, '', '/');
      }
    } catch {
      // Ignore history restrictions
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectView = (view: StoreView) => {
    setUserAccountOpen(false);
    try {
      if (window.location.pathname.startsWith('/account')) {
        window.history.pushState({}, '', '/');
      }
    } catch {
      // Ignore history restrictions
    }
    setActiveView(view);
    trackAnalyticsEvent({
      type: 'category_view',
      label: view,
      path: `/${view === 'home' ? '' : view}`,
      categoryLabel: view,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addItemToCart = (item: CatalogItem) => {
    setCart((prev) => {
      const existing = prev.find((entry) => entry.item.id === item.id);
      if (existing) {
        return prev.map((entry) =>
          entry.item.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry,
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const handleAddToCartWithFeedback = (item: CatalogItem) => {
    if (item.stockStatus === 'out-of-stock') return;
    setButtonStates((prev) => ({ ...prev, [item.id]: 'loading' }));
    trackAnalyticsEvent({
      type: 'add_to_cart',
      label: item.name,
      categoryLabel: item.category,
      valueUsd: item.price,
    });

    window.setTimeout(() => {
      addItemToCart(item);
      setButtonStates((prev) => ({ ...prev, [item.id]: 'success' }));

      window.setTimeout(() => {
        setButtonStates((prev) => ({ ...prev, [item.id]: 'idle' }));
      }, 1500);
    }, 320);
  };

  const handleBuyNow = (item: CatalogItem) => {
    if (item.stockStatus === 'out-of-stock') return;
    addItemToCart(item);
    trackAnalyticsEvent({
      type: 'checkout_start',
      label: item.name,
      categoryLabel: item.category,
      valueUsd: item.price,
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.item.id === id ? { ...entry, quantity: entry.quantity + delta } : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => prev.filter((entry) => entry.item.id !== id));
  };

  const handleOrderFulfilled = (order: OrderRecord, purchasedItems: CartEntry[]) => {
    trackAnalyticsEvent({
      type: 'order_completed',
      label: order.orderId,
      valueUsd: order.totalUsd,
      categoryLabel: order.paymentRail,
    });
    if (order.issuedKeys.length > 0) {
      setIssuedKeys((prev) => [...order.issuedKeys, ...prev]);
    }
    const includesSubscription = purchasedItems.some(
      (e) => e.item.category === 'subscriptions' || e.item.category === 'ai-tools',
    );
    if (includesSubscription && order.status === 'PAID_FULFILLED') {
      setActivePlanStatus('active');
    }
    setNotifications((prev) => [
      {
        id: order.orderId,
        title: `Order ${order.orderId} · ${order.status.replace(/_/g, ' ')}`,
        detail: `${purchasedItems.map((p) => p.item.name).join(', ')} ($${order.totalUsd.toFixed(2)} USD)`,
        time: 'Just now',
        unread: true,
      },
      ...prev,
    ]);
    setLibrary((prev) => {
      const next = [...prev];
      for (const entry of purchasedItems) {
        if (!next.some((libItem) => libItem.id === entry.item.id)) {
          next.unshift(entry.item);
        }
      }
      return next;
    });
    setCart([]);
  };

  const handleToggleWishlist = (itemId: string) => {
    setWishlistIds((prev) => {
      const next = prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      if (firebaseUid) {
        void saveWishlistToFirestore(firebaseUid, next).catch(() => {});
      }
      if (userBearerToken || userEmail) {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (userBearerToken) headers['Authorization'] = `Bearer ${userBearerToken}`;
        void fetch('/api/user/wishlist', {
          method: 'PUT',
          credentials: 'include',
          headers,
          body: JSON.stringify({ wishlistSkus: next }),
        }).catch(() => {});
      }
      return next;
    });
  };

  const handleMarkNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (userBearerToken || userEmail) {
      const headers: Record<string, string> = {};
      if (userBearerToken) headers['Authorization'] = `Bearer ${userBearerToken}`;
      void fetch('/api/user/notifications/read', {
        method: 'POST',
        credentials: 'include',
        headers,
      }).catch(() => {});
    }
  };

  const handleClearNotifications = () => {
    setNotifications([]);
    if (userBearerToken || userEmail) {
      const headers: Record<string, string> = {};
      if (userBearerToken) headers['Authorization'] = `Bearer ${userBearerToken}`;
      void fetch('/api/user/notifications', {
        method: 'DELETE',
        credentials: 'include',
        headers,
      }).catch(() => {});
    }
  };

  const handleQuickSearch = (query: string) => {
    setSearchInitialQuery(query);
    setSearchOpen(true);
  };

  const handleOpenSupport = (topic?: string) => {
    setActionModal({
      mode: 'support',
      title: topic ? `${topic} — PlayBeat Support` : '24/7 Digital Support',
      subtitle: 'Ask a question about instant key delivery, subscriptions, or custom orders.',
    });
  };

  if (isAdminMode) {
    return (
      <AdminDashboard
        onExitAdmin={exitAdminMode}
        allCatalogItems={allCatalogItems}
        onRefreshStoreConfig={setStoreConfig}
      />
    );
  }

  if (userAccountOpen) {
    return (
      <UserAccountDashboard
        onBackToStore={exitUserDashboard}
        onSelectStoreView={handleSelectView}
        userToken={userBearerToken}
        onUserTokenChange={setUserBearerToken}
        onAuthenticatedUser={(authUser: AuthUserSession | null, dash?: UserDashboardPayload | null) => {
          if (!authUser) {
            setUserName(null);
            setUserEmail(null);
            setNotifications([]);
            setWishlistIds([]);
            setIssuedKeys([]);
            setActivePlanStatus('none');
            return;
          }
          setUserName(authUser.name);
          setUserEmail(authUser.email);
          if (dash) applyDashboardToStorefront(dash);
        }}
        allItems={allCatalogItems}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCartWithFeedback}
        onClearLocalNotifications={() => setNotifications([])}
        pkrPerUsd={storeConfig.pkrPerUsd}
        initialAuthTab={accountAuthTab}
      />
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col">
      <CyberSprite />

      <Navbar
        activeView={activeView}
        onSelectView={handleSelectView}
        cartCount={cartCount}
        notifications={notifications}
        onMarkNotificationsRead={handleMarkNotificationsRead}
        onClearNotifications={handleClearNotifications}
        onOpenSearch={() => {
          setSearchInitialQuery('');
          setSearchOpen(true);
        }}
        onOpenCart={() => setCartOpen(true)}
        onOpenAccount={(tab) => {
          if (tab === 'signin' || tab === 'signup' || tab === 'profile') {
            openUserDashboard(tab === 'signup' ? 'signup' : 'signin');
          } else {
            setAccountModal({ open: true, tab });
          }
        }}
        userName={userName}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            onSelectView={handleSelectView}
            onAddToCart={handleAddToCartWithFeedback}
            onBuyNow={handleBuyNow}
            onToggleWishlist={handleToggleWishlist}
            wishlistIds={wishlistIds}
            buttonStates={buttonStates}
            onQuickSearch={handleQuickSearch}
            onOpenSupport={() => handleOpenSupport()}
            repoFeaturedItems={repoDigital}
            pkrPerUsd={storeConfig.pkrPerUsd}
          />
        )}

        {activeView === 'subscriptions' && (
          <SubscriptionsView
            onBackHome={() => handleSelectView('home')}
            onAddToCart={handleAddToCartWithFeedback}
            onBuyNow={handleBuyNow}
            onToggleWishlist={handleToggleWishlist}
            wishlistIds={wishlistIds}
            buttonStates={buttonStates}
            onOpenActionModal={setActionModal}
            activePlanStatus={activePlanStatus}
            onRenewPlan={() => setActivePlanStatus('renewed')}
            onSwitchView={handleSelectView}
            repoItems={repoSubscriptions}
            pkrPerUsd={storeConfig.pkrPerUsd}
          />
        )}

        {activeView === 'games' && (
          <GamesView
            onBackHome={() => handleSelectView('home')}
            onAddToCart={handleAddToCartWithFeedback}
            onBuyNow={handleBuyNow}
            onToggleWishlist={handleToggleWishlist}
            wishlistIds={wishlistIds}
            buttonStates={buttonStates}
            onOpenActionModal={setActionModal}
            activePlanStatus={activePlanStatus}
            onRenewPlan={() => setActivePlanStatus('renewed')}
            onSwitchView={handleSelectView}
            repoItems={repoGames}
            pkrPerUsd={storeConfig.pkrPerUsd}
          />
        )}

        {activeView === 'ai-tools' && (
          <AiToolsView
            onBackHome={() => handleSelectView('home')}
            onAddToCart={handleAddToCartWithFeedback}
            onBuyNow={handleBuyNow}
            onToggleWishlist={handleToggleWishlist}
            wishlistIds={wishlistIds}
            buttonStates={buttonStates}
            onOpenActionModal={setActionModal}
            activePlanStatus={activePlanStatus}
            onRenewPlan={() => setActivePlanStatus('renewed')}
            onSwitchView={handleSelectView}
            pkrPerUsd={storeConfig.pkrPerUsd}
          />
        )}

        {activeView === 'services' && (
          <ServicesView
            onBackHome={() => handleSelectView('home')}
            onAddToCart={handleAddToCartWithFeedback}
            onBuyNow={handleBuyNow}
            onToggleWishlist={handleToggleWishlist}
            wishlistIds={wishlistIds}
            buttonStates={buttonStates}
            onOpenActionModal={setActionModal}
            activePlanStatus={activePlanStatus}
            onRenewPlan={() => setActivePlanStatus('renewed')}
            onSwitchView={handleSelectView}
            repoItems={repoServices}
            pkrPerUsd={storeConfig.pkrPerUsd}
          />
        )}
        {activeView === 'home' && <AdSenseSlot config={storeConfig} slotType="home" className="pb-8" />}
        {activeView !== 'home' && <AdSenseSlot config={storeConfig} slotType="category" className="pb-8" />}
      </main>

      <Footer
        onSelectView={handleSelectView}
        onOpenSupport={handleOpenSupport}
        onOpenAccount={() => openUserDashboard('signin')}
        onOpenAdmin={enterAdminMode}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        storeConfig={storeConfig}
        defaultCustomerEmail={userEmail}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderFulfilled={handleOrderFulfilled}
      />

      <SearchModal
        open={searchOpen}
        initialQuery={searchInitialQuery}
        allItems={allCatalogItems}
        pkrPerUsd={storeConfig.pkrPerUsd}
        onClose={() => setSearchOpen(false)}
        onAddToCart={handleAddToCartWithFeedback}
        onSelectView={handleSelectView}
      />

      <AccountModal
        open={accountModal.open}
        initialTab={accountModal.tab}
        onClose={() => setAccountModal((prev) => ({ ...prev, open: false }))}
        userName={userName}
        onSignIn={(name) => setUserName(name)}
        onUserAuthenticated={(token, name, dash) => {
          setUserBearerToken(token);
          setUserName(name);
          applyDashboardToStorefront(dash);
        }}
        onLogOut={() => {
          setUserBearerToken(null);
          setUserName(null);
          setUserEmail(null);
          setNotifications([]);
          setWishlistIds([]);
          setIssuedKeys([]);
          setActivePlanStatus('none');
          void signOutFirebase().catch(() => {});
          void fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
        }}
        library={library}
        issuedKeys={issuedKeys}
        wishlistIds={wishlistIds}
        allItems={allCatalogItems}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCartWithFeedback}
        onGoogleConnected={() => syncAuthProfile()}
        onOpenAdmin={enterAdminMode}
        onOpenDashboard={(authTab) => openUserDashboard(authTab)}
      />

      <ActionModal
        modal={actionModal}
        onClose={() => setActionModal(null)}
        onAddToCart={handleAddToCartWithFeedback}
        onConfirmCancelPlan={() => setActivePlanStatus('cancelled')}
      />
    </div>
  );
}
