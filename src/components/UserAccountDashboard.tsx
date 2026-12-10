import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Copy,
  Heart,
  KeyRound,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Receipt,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { CatalogItem, StoreView } from '../data/catalog';
import { PLAYBEAT_EMBLEM_B64, HERO_STARS } from '../data/heroAssets';
import { signInWithFirebaseGoogle, signOutFirebase } from '../lib/firebase';
import type { AuthUserSession, OrderRecord, UserDashboardPayload } from '../types/store';

export type AccountDashboardSection =
  | 'overview'
  | 'subscriptions'
  | 'orders'
  | 'profile'
  | 'wishlist'
  | 'notifications'
  | 'support';

interface UserAccountDashboardProps {
  onBackToStore: () => void;
  onSelectStoreView: (view: StoreView) => void;
  userToken: string | null;
  onUserTokenChange: (token: string | null) => void;
  onAuthenticatedUser: (
    user: AuthUserSession | null,
    dashboard?: UserDashboardPayload | null,
  ) => void;
  allItems: CatalogItem[];
  wishlistIds: string[];
  onToggleWishlist: (itemId: string) => void;
  onAddToCart: (item: CatalogItem) => void;
  onClearLocalNotifications: () => void;
  pkrPerUsd: number;
  initialAuthTab?: 'signin' | 'signup';
  initialSection?: AccountDashboardSection;
}

const SECTION_META: Array<{
  id: AccountDashboardSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'subscriptions', label: 'My Subscriptions', icon: Layers },
  { id: 'orders', label: 'Orders & Keys', icon: Receipt },
  { id: 'profile', label: 'Profile & Billing', icon: User },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'support', label: 'Support', icon: LifeBuoy },
];

export function UserAccountDashboard({
  onBackToStore,
  onSelectStoreView,
  userToken,
  onUserTokenChange,
  onAuthenticatedUser,
  allItems,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onClearLocalNotifications,
  pkrPerUsd,
  initialAuthTab = 'signin',
  initialSection = 'overview',
}: UserAccountDashboardProps) {
  const [section, setSection] = useState<AccountDashboardSection>(initialSection);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [dashboard, setDashboard] = useState<UserDashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState<boolean>(true);
  const [dashError, setDashError] = useState<string | null>(null);

  // Auth Gate Form State
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(initialAuthTab);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authCountry, setAuthCountry] = useState('');
  const [authCurrency, setAuthCurrency] = useState<'USD' | 'PKR'>('USD');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Orders & Keys Filter State
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<'all' | 'fulfilled' | 'pending'>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Profile Edit State
  const [profName, setProfName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profCountry, setProfCountry] = useState('');
  const [profCurrency, setProfCurrency] = useState<'USD' | 'PKR'>('USD');
  const [profSaving, setProfSaving] = useState(false);
  const [profMsg, setProfMsg] = useState<string | null>(null);

  // Support Ticket State
  const [ticketSubject, setTicketSubject] = useState('Order / Key Activation Help');
  const [ticketNotes, setTicketNotes] = useState('');
  const [ticketBusy, setTicketBusy] = useState(false);
  const [ticketMsg, setTicketMsg] = useState<string | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setAuthMode(initialAuthTab);
  }, [initialAuthTab]);

  const buildHeaders = useCallback(
    (hasJsonBody = false): Record<string, string> => {
      const headers: Record<string, string> = {};
      if (hasJsonBody) headers['Content-Type'] = 'application/json';
      if (userToken) headers['Authorization'] = `Bearer ${userToken}`;
      return headers;
    },
    [userToken],
  );

  const hydrateDashboard = useCallback(
    (payload: UserDashboardPayload) => {
      setDashboard(payload);
      setProfName(payload.profile.name);
      setProfPhone(payload.profile.phone);
      setProfCountry(payload.profile.country);
      setProfCurrency(payload.profile.preferredCurrency);
      onAuthenticatedUser(
        {
          email: payload.profile.email,
          name: payload.profile.name,
          picture: payload.profile.picture,
          role: 'member',
          provider: payload.profile.provider,
          authenticatedAt: payload.profile.updatedAt,
        },
        payload,
      );
    },
    [onAuthenticatedUser],
  );

  const fetchDashboard = useCallback(async () => {
    setLoadingDash(true);
    setDashError(null);
    try {
      const res = await fetch('/api/user/dashboard', {
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (res.status === 401) {
        setDashboard(null);
        return;
      }
      const data = (await res.json()) as UserDashboardPayload & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not load account dashboard.');
      hydrateDashboard(data);
    } catch (err) {
      setDashError(err instanceof Error ? err.message : 'Unable to reach account API.');
    } finally {
      setLoadingDash(false);
    }
  }, [buildHeaders, hydrateDashboard]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = authMode === 'signup' ? '/api/user/register' : '/api/user/login';
      const bodyPayload =
        authMode === 'signup'
          ? {
              name: authName.trim(),
              email: authEmail.trim(),
              password: authPassword,
              phone: authPhone.trim(),
              country: authCountry.trim(),
              preferredCurrency: authCurrency,
            }
          : {
              email: authEmail.trim(),
              password: authPassword,
            };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const data = (await res.json()) as {
        token?: string;
        dashboard?: UserDashboardPayload;
        error?: string;
      };
      if (!res.ok || !data.token || !data.dashboard) {
        throw new Error(data.error || 'Authentication failed.');
      }
      onUserTokenChange(data.token);
      hydrateDashboard(data.dashboard);
      setAuthPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const fbUser = await signInWithFirebaseGoogle();
      const idToken = await fbUser.getIdToken();
      const res = await fetch('/api/user/firebase-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = (await res.json()) as {
        token?: string;
        dashboard?: UserDashboardPayload;
        error?: string;
      };
      if (!res.ok || !data.token || !data.dashboard) {
        throw new Error(data.error || 'Google authentication verification failed.');
      }
      onUserTokenChange(data.token);
      hydrateDashboard(data.dashboard);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    onUserTokenChange(null);
    setDashboard(null);
    onAuthenticatedUser(null, null);
    await signOutFirebase().catch(() => {});
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfSaving(true);
    setProfMsg(null);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          name: profName.trim(),
          phone: profPhone.trim(),
          country: profCountry.trim(),
          preferredCurrency: profCurrency,
        }),
      });
      const data = (await res.json()) as UserDashboardPayload & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Profile update failed.');
      hydrateDashboard(data);
      setProfMsg('Profile settings saved.');
    } catch (err) {
      setProfMsg(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setProfSaving(false);
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      const res = await fetch('/api/user/notifications/read', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { notifications: UserDashboardPayload['notifications'] };
      setDashboard((prev) => (prev ? { ...prev, notifications: data.notifications } : prev));
    } catch {
      // Ignore transient network errors
    }
  };

  const handleClearNotifications = async () => {
    try {
      const res = await fetch('/api/user/notifications', {
        method: 'DELETE',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (!res.ok) return;
      setDashboard((prev) => (prev ? { ...prev, notifications: [] } : prev));
      onClearLocalNotifications();
    } catch {
      // Ignore transient errors
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketBusy(true);
    setTicketMsg(null);
    try {
      const res = await fetch('/api/user/inquiries', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          serviceId: 'account-support',
          serviceName: ticketSubject,
          notes: ticketNotes.trim(),
        }),
      });
      const data = (await res.json()) as {
        inquiry?: { id: string };
        dashboard?: UserDashboardPayload;
        error?: string;
      };
      if (!res.ok || !data.dashboard) throw new Error(data.error || 'Unable to submit ticket.');
      hydrateDashboard(data.dashboard);
      setTicketNotes('');
      setTicketMsg(`Ticket ${data.inquiry?.id || ''} created and routed to support.`);
    } catch (err) {
      setTicketMsg(err instanceof Error ? err.message : 'Ticket submission failed.');
    } finally {
      setTicketBusy(false);
    }
  };

  const handleCopyCode = (code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedKey(code);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleSyncToggleWishlist = async (itemId: string) => {
    onToggleWishlist(itemId);
    const currentSkus = dashboard?.wishlistSkus ?? wishlistIds;
    const next = currentSkus.includes(itemId)
      ? currentSkus.filter((id) => id !== itemId)
      : [...currentSkus, itemId];
    setDashboard((prev) => (prev ? { ...prev, wishlistSkus: next } : prev));
    try {
      await fetch('/api/user/wishlist', {
        method: 'PUT',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({ wishlistSkus: next }),
      });
    } catch {
      // Handled via optimistic update + next dashboard refresh
    }
  };

  const effectiveWishlistIds = useMemo(() => {
    if (!dashboard) return wishlistIds;
    return Array.from(new Set([...dashboard.wishlistSkus, ...wishlistIds]));
  }, [dashboard, wishlistIds]);

  const wishlistCatalogItems = useMemo(
    () => allItems.filter((item) => effectiveWishlistIds.includes(item.id) || effectiveWishlistIds.includes(item.sku)),
    [allItems, effectiveWishlistIds],
  );

  const filteredOrders = useMemo(() => {
    const orders = dashboard?.orders ?? [];
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order: OrderRecord) => {
      if (orderFilter === 'fulfilled' && order.status !== 'PAID_FULFILLED') return false;
      if (orderFilter === 'pending' && order.status === 'PAID_FULFILLED') return false;
      if (!q) return true;
      return (
        order.orderId.toLowerCase().includes(q) ||
        order.items.some((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)) ||
        order.issuedKeys.some((k) => k.keyCode.toLowerCase().includes(q))
      );
    });
  }, [dashboard?.orders, orderFilter, orderSearch]);

  const totalSpentUsd = useMemo(
    () =>
      (dashboard?.orders ?? [])
        .filter((o) => o.status === 'PAID_FULFILLED')
        .reduce((sum, o) => sum + o.totalUsd, 0),
    [dashboard?.orders],
  );

  const unreadNotifCount = (dashboard?.notifications ?? []).filter((n) => n.unread).length;
  const activeSubCount = (dashboard?.subscriptions ?? []).filter((s) => s.status === 'Active').length;
  const pendingSubCount = (dashboard?.subscriptions ?? []).filter((s) => s.status === 'Pending').length;

  const fontStyle = { fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' };
  const monoStyle = { fontFamily: '"JetBrains Mono", monospace' };

  // ---------------------------------------------------------------------------
  // Loading View
  // ---------------------------------------------------------------------------
  if (loadingDash && !dashboard) {
    return (
      <div className="min-h-screen bg-[#f8f9fe] text-[#172b4d] flex items-center justify-center p-6" style={fontStyle}>
        <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg border border-[#e9ecef] text-center space-y-3">
          <div className="mx-auto h-10 w-10 rounded-xl bg-gradient-to-tr from-[#5e72e4] to-[#11cdef] flex items-center justify-center text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-bold text-[#172b4d]">Loading Account Workspace</h1>
          <p className="text-sm text-[#8898aa]">Checking verified PlayBeat session…</p>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Unauthenticated Argon Sign-In / Fresh Registration Gate
  // ---------------------------------------------------------------------------
  if (!dashboard) {
    return (
      <div className="min-h-screen bg-[#f8f9fe] text-[#172b4d] flex flex-col" style={fontStyle}>
        <div className="bg-gradient-to-r from-[#5e72e4] via-[#4b6bfb] to-[#11cdef] pb-32 pt-6 px-5 sm:px-8">
          <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-white">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-wider uppercase">PlayBeat Account</div>
                <div className="text-xs text-white/80">Argon Member Portal · playbeat.digital</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#172b4d] shadow-sm hover:bg-[#f7fafc] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4 text-[#5e72e4]" />
              Back to Storefront
            </button>
          </div>

          <div className="mx-auto max-w-xl text-center pt-10 text-white">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {authMode === 'signup' ? 'Create Your Customer Account' : 'Sign In to Account Dashboard'}
            </h1>
            <p className="mt-2 text-sm text-white/85">
              Start fresh with zero active subscriptions. Track orders, digital keys, wishlist, and profile settings.
            </p>
          </div>
        </div>

        <div className="mx-auto -mt-20 w-full max-w-md px-5 pb-16">
          <div className="rounded-xl bg-white p-6 sm:p-8 shadow-xl border border-[#e9ecef]">
            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#f4f5f7] p-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setAuthError(null);
                }}
                className={`rounded-md py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  authMode === 'signin'
                    ? 'bg-white text-[#5e72e4] shadow-sm'
                    : 'text-[#525f7f] hover:text-[#172b4d]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError(null);
                }}
                className={`rounded-md py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  authMode === 'signup'
                    ? 'bg-white text-[#5e72e4] shadow-sm'
                    : 'text-[#525f7f] hover:text-[#172b4d]'
                }`}
              >
                Create Account
              </button>
            </div>

            {dashError && (
              <div className="mb-4 rounded-lg border border-[#f5365c]/30 bg-[#f5365c]/10 px-3.5 py-2.5 text-xs text-[#c51e43]">
                {dashError}
              </div>
            )}

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleAuth()}
              className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#dee2e6] bg-white px-4 py-2.5 text-sm font-semibold text-[#172b4d] shadow-xs hover:bg-[#f8f9fe] transition-colors disabled:opacity-60 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-[#8898aa]">
              <div className="h-px flex-1 bg-[#e9ecef]" />
              <span>or use email</span>
              <div className="h-px flex-1 bg-[#e9ecef]" />
            </div>

            <form onSubmit={handlePasswordAuth} className="space-y-4">
              {authMode === 'signup' && (
                <div>
                  <label htmlFor="argon-name" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                    Full Name
                  </label>
                  <input
                    id="argon-name"
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full rounded-lg border border-[#dee2e6] bg-white px-3.5 py-2.5 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="argon-email" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                  Email Address
                </label>
                <input
                  id="argon-email"
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[#dee2e6] bg-white px-3.5 py-2.5 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="argon-password" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                  Password {authMode === 'signup' && <span className="text-[#8898aa]">(min 6 chars)</span>}
                </label>
                <input
                  id="argon-password"
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#dee2e6] bg-white px-3.5 py-2.5 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                />
              </div>

              {authMode === 'signup' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="argon-phone" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                      Phone (optional)
                    </label>
                    <input
                      id="argon-phone"
                      type="tel"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      placeholder="03001234567"
                      className="w-full rounded-lg border border-[#dee2e6] bg-white px-3 py-2 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="argon-country" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                      Country (optional)
                    </label>
                    <input
                      id="argon-country"
                      type="text"
                      value={authCountry}
                      onChange={(e) => setAuthCountry(e.target.value)}
                      placeholder="Pakistan"
                      className="w-full rounded-lg border border-[#dee2e6] bg-white px-3 py-2 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {authMode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#525f7f]">
                    Preferred Billing Currency
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['USD', 'PKR'] as const).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => setAuthCurrency(cur)}
                        className={`rounded-lg border py-2 text-xs font-bold cursor-pointer ${
                          authCurrency === cur
                            ? 'border-[#5e72e4] bg-[#5e72e4]/10 text-[#5e72e4]'
                            : 'border-[#dee2e6] text-[#525f7f]'
                        }`}
                      >
                        {cur}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {authError && (
                <div className="rounded-lg border border-[#f5365c]/30 bg-[#f5365c]/10 px-3 py-2 text-xs font-medium text-[#c51e43]">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-lg bg-[#5e72e4] py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#4e63d8] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {authBusy
                  ? 'Please wait…'
                  : authMode === 'signup'
                    ? 'Create Fresh Account'
                    : 'Sign In to Dashboard'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Authenticated Argon User Dashboard Layout
  // ---------------------------------------------------------------------------
  const initials = dashboard.profile.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'PB';

  const currentSectionLabel = SECTION_META.find((s) => s.id === section)?.label || 'Overview';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#5e72e4] to-[#11cdef] text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-[#172b4d]">PLAYBEAT</div>
              <div className="text-[11px] font-medium text-[#8898aa]">Account Portal</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#525f7f] hover:bg-[#f6f9fc] lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Account sections">
          {SECTION_META.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            const badgeCount =
              item.id === 'notifications' && unreadNotifCount > 0
                ? unreadNotifCount
                : item.id === 'wishlist' && wishlistCatalogItems.length > 0
                  ? wishlistCatalogItems.length
                  : item.id === 'subscriptions' && dashboard.subscriptions.length > 0
                    ? dashboard.subscriptions.length
                    : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileNavOpen(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#f6f9fc] text-[#5e72e4]'
                    : 'text-[#525f7f] hover:bg-[#f8f9fe] hover:text-[#172b4d]'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon className={`h-4 w-4 ${active ? 'text-[#5e72e4]' : 'text-[#8898aa]'}`} />
                  {item.label}
                </span>
                {badgeCount !== null && (
                  <span className="text-xs font-bold tabular-nums text-[#5e72e4]" style={monoStyle}>
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[#e9ecef] pt-4">
        <button
          type="button"
          onClick={onBackToStore}
          className="flex w-full items-center gap-2.5 rounded-lg border border-[#dee2e6] bg-[#f8f9fe] px-3.5 py-2.5 text-xs font-bold text-[#172b4d] hover:bg-[#eef1f8] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ShoppingBag className="h-4 w-4 text-[#5e72e4]" />
          Browse Storefront
        </button>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#f5365c] hover:bg-[#f5365c]/10 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8f9fe] text-[#172b4d] flex" style={fontStyle}>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#e9ecef] bg-white shadow-xs">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#172b4d]/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[#e9ecef] bg-white shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Argon Gradient Header */}
        <header className="bg-gradient-to-r from-[#5e72e4] via-[#4c6ef5] to-[#11cdef] text-white pb-24 pt-5 px-5 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open navigation menu"
                  className="rounded-lg bg-white/15 p-2 text-white hover:bg-white/25 lg:hidden cursor-pointer"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <div className="text-xs font-medium text-white/80">
                    Account / {currentSectionLabel}
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    {currentSectionLabel}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onBackToStore}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-[#172b4d] shadow-xs hover:bg-[#f7fafc] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-[#5e72e4]" />
                  Storefront
                </button>
                <div className="flex items-center gap-2.5 rounded-lg bg-white/15 px-3 py-1.5 backdrop-blur-xs">
                  {dashboard.profile.picture ? (
                    <img
                      src={dashboard.profile.picture}
                      alt={dashboard.profile.name}
                      className="h-7 w-7 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#5e72e4]">
                      {initials}
                    </div>
                  )}
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-xs font-bold text-white">{dashboard.profile.name}</div>
                    <div className="text-[11px] text-white/80">{dashboard.profile.email}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Overlapping 4-Card KPI Strip */}
        <main className="mx-auto -mt-14 w-full max-w-6xl flex-1 px-5 sm:px-8 pb-16 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl bg-white p-5 shadow-md border border-[#e9ecef] flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#8898aa]">
                  Active Subscriptions
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#172b4d] tabular-nums" style={monoStyle}>
                  {activeSubCount}
                </p>
                <p className="mt-2 text-xs text-[#525f7f]">
                  {activeSubCount === 0 && pendingSubCount === 0
                    ? 'No active plan'
                    : `${activeSubCount} active · ${pendingSubCount} pending`}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#5e72e4] text-white shadow-sm">
                <Layers className="h-5 w-5" />
              </div>
            </div>

            <div className="rounded-xl bg-white p-5 shadow-md border border-[#e9ecef] flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#8898aa]">
                  Total Orders
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#172b4d] tabular-nums" style={monoStyle}>
                  {dashboard.orders.length}
                </p>
                <p className="mt-2 text-xs text-[#525f7f] tabular-nums">
                  ${totalSpentUsd.toFixed(2)} USD fulfilled
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2dce89] text-white shadow-sm">
                <Receipt className="h-5 w-5" />
              </div>
            </div>

            <div className="rounded-xl bg-white p-5 shadow-md border border-[#e9ecef] flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#8898aa]">
                  Wishlist
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#172b4d] tabular-nums" style={monoStyle}>
                  {wishlistCatalogItems.length}
                </p>
                <p className="mt-2 text-xs text-[#525f7f]">
                  {wishlistCatalogItems.length === 0 ? 'Nothing saved yet' : 'Saved catalog items'}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f5365c] text-white shadow-sm">
                <Heart className="h-5 w-5" />
              </div>
            </div>

            <div className="rounded-xl bg-white p-5 shadow-md border border-[#e9ecef] flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#8898aa]">
                  Notifications
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#172b4d] tabular-nums" style={monoStyle}>
                  {dashboard.notifications.length}
                </p>
                <p className="mt-2 text-xs text-[#525f7f]">
                  {unreadNotifCount === 0 ? 'All caught up' : `${unreadNotifCount} unread updates`}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#11cdef] text-white shadow-sm">
                <Bell className="h-5 w-5" />
              </div>
            </div>
          </div>

          {/* Section Content */}
          {section === 'overview' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-6">
                {/* Subscriptions Card */}
                <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9ecef] pb-4 mb-5">
                    <div>
                      <h2 className="text-base font-bold text-[#172b4d]">Subscriptions Status</h2>
                      <p className="text-xs text-[#8898aa]">
                        Derived directly from your verified PlayBeat purchases
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectStoreView('subscriptions')}
                      className="rounded-lg bg-[#5e72e4] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4e63d8] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Browse Subscriptions
                    </button>
                  </div>

                  {dashboard.subscriptions.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                      <p className="text-sm font-bold text-[#172b4d]">No active subscriptions</p>
                      <p className="text-xs text-[#8898aa] max-w-md mx-auto">
                        Fresh accounts start with zero plans attached. Any streaming, AI tool, or LIVE TV
                        subscription you purchase will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#e9ecef]">
                      {dashboard.subscriptions.map((sub) => (
                        <div key={sub.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-bold text-[#172b4d]">{sub.name}</div>
                            <div className="text-xs text-[#8898aa]">
                              {sub.platform} · Order {sub.orderId} · {sub.status}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-bold text-[#172b4d] tabular-nums" style={monoStyle}>
                              ${sub.unitPriceUsd.toFixed(2)}
                            </div>
                            {sub.keyCode && (
                              <button
                                type="button"
                                onClick={() => handleCopyCode(sub.keyCode!)}
                                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#5e72e4] hover:underline cursor-pointer"
                              >
                                {copiedKey === sub.keyCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                {copiedKey === sub.keyCode ? 'Copied Key' : 'Copy Access Key'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Recent Orders Card */}
                <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9ecef] pb-4 mb-5">
                    <div>
                      <h2 className="text-base font-bold text-[#172b4d]">Recent Orders &amp; Keys</h2>
                      <p className="text-xs text-[#8898aa]">Latest purchases linked to {dashboard.profile.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('orders')}
                      className="text-xs font-bold text-[#5e72e4] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      View All Orders
                    </button>
                  </div>

                  {dashboard.orders.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                      <p className="text-sm font-bold text-[#172b4d]">No orders recorded yet</p>
                      <p className="text-xs text-[#8898aa]">
                        Completed checkout orders and issued keys will appear here immediately.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#e9ecef]">
                      {dashboard.orders.slice(0, 5).map((order) => (
                        <div key={order.orderId} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-bold text-[#172b4d]">{order.orderId}</div>
                            <div className="text-xs text-[#8898aa]">
                              {order.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-bold text-[#172b4d] tabular-nums" style={monoStyle}>
                              ${order.totalUsd.toFixed(2)}
                            </div>
                            <div
                              className={`text-xs font-bold ${
                                order.status === 'PAID_FULFILLED' ? 'text-[#2dce89]' : 'text-[#fb6340]'
                              }`}
                            >
                              {order.status.replace(/_/g, ' ')}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Right Column: Profile Snapshot */}
              <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef] h-fit space-y-5">
                <div className="flex items-center gap-3 border-b border-[#e9ecef] pb-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-[#5e72e4] to-[#11cdef] text-base font-extrabold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold text-[#172b4d]">{dashboard.profile.name}</h2>
                    <p className="truncate text-xs text-[#8898aa]">{dashboard.profile.email}</p>
                  </div>
                </div>

                <dl className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-[#8898aa] font-semibold">Auth Method</dt>
                    <dd className="font-bold text-[#172b4d] capitalize">{dashboard.profile.provider}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#8898aa] font-semibold">Preferred Currency</dt>
                    <dd className="font-bold text-[#172b4d]" style={monoStyle}>
                      {dashboard.profile.preferredCurrency}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#8898aa] font-semibold">Phone</dt>
                    <dd className="font-semibold text-[#525f7f]">
                      {dashboard.profile.phone || 'Not set'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#8898aa] font-semibold">Country</dt>
                    <dd className="font-semibold text-[#525f7f]">
                      {dashboard.profile.country || 'Not set'}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => setSection('profile')}
                  className="w-full rounded-lg border border-[#5e72e4] py-2 text-xs font-bold text-[#5e72e4] hover:bg-[#5e72e4]/10 transition-colors cursor-pointer"
                >
                  Edit Profile &amp; Currency
                </button>
              </section>
            </div>
          )}

          {section === 'subscriptions' && (
            <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9ecef] pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#172b4d]">My Subscriptions</h2>
                  <p className="text-xs text-[#8898aa]">
                    Active and pending digital passes purchased with {dashboard.profile.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectStoreView('subscriptions')}
                  className="rounded-lg bg-[#5e72e4] px-4 py-2 text-xs font-bold text-white hover:bg-[#4e63d8] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Explore Plans &amp; LIVE TV
                </button>
              </div>

              {dashboard.subscriptions.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <Package className="mx-auto h-10 w-10 text-[#adb5bd]" />
                  <h3 className="text-base font-bold text-[#172b4d]">Zero Active Subscriptions</h3>
                  <p className="text-xs text-[#8898aa] max-w-md mx-auto">
                    Your account starts clean with no recurring subscriptions. Browse streaming passes,
                    Xbox Game Pass, AI Suites, or PlayBeat LIVE TV to subscribe.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#e9ecef] bg-[#f6f9fc] text-[11px] font-bold uppercase tracking-wider text-[#8898aa]">
                      <tr>
                        <th className="px-4 py-3">Plan / Service</th>
                        <th className="px-4 py-3">Platform</th>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Access Key</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e9ecef]">
                      {dashboard.subscriptions.map((sub) => (
                        <tr key={sub.id}>
                          <td className="px-4 py-3.5 font-bold text-[#172b4d]">{sub.name}</td>
                          <td className="px-4 py-3.5 text-xs text-[#525f7f]">{sub.platform}</td>
                          <td className="px-4 py-3.5 text-xs text-[#525f7f]" style={monoStyle}>
                            {sub.orderId}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-bold">
                            <span className={sub.status === 'Active' ? 'text-[#2dce89]' : 'text-[#fb6340]'}>
                              {sub.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {sub.keyCode ? (
                              <button
                                type="button"
                                onClick={() => handleCopyCode(sub.keyCode!)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#dee2e6] px-2.5 py-1 text-xs font-semibold text-[#172b4d] hover:bg-[#f6f9fc] cursor-pointer"
                              >
                                {copiedKey === sub.keyCode ? <Check className="h-3.5 w-3.5 text-[#2dce89]" /> : <Copy className="h-3.5 w-3.5 text-[#5e72e4]" />}
                                {copiedKey === sub.keyCode ? 'Copied' : 'Copy Key'}
                              </button>
                            ) : (
                              <span className="text-xs text-[#8898aa]">Pending</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {section === 'orders' && (
            <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e9ecef] pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#172b4d]">Orders &amp; Issued Digital Keys</h2>
                  <p className="text-xs text-[#8898aa]">
                    All Rapid PKR, PayPal USD, and Manual orders placed with {dashboard.profile.email}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8898aa]" />
                    <input
                      type="search"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search order ID or key…"
                      className="rounded-lg border border-[#dee2e6] bg-[#f8f9fe] pl-8 pr-3 py-1.5 text-xs text-[#172b4d] focus:border-[#5e72e4] focus:bg-white focus:outline-none"
                    />
                  </div>
                  {(['all', 'fulfilled', 'pending'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setOrderFilter(f)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize cursor-pointer ${
                        orderFilter === f
                          ? 'bg-[#5e72e4] text-white'
                          : 'border border-[#dee2e6] text-[#525f7f] hover:bg-[#f6f9fc]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <KeyRound className="mx-auto h-10 w-10 text-[#adb5bd]" />
                  <p className="text-sm font-bold text-[#172b4d]">No matching orders found</p>
                  <p className="text-xs text-[#8898aa]">
                    Orders checked out using {dashboard.profile.email} appear here with instant key delivery.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => (
                    <div key={order.orderId} className="rounded-lg border border-[#e9ecef] bg-[#fcfcfd] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#172b4d]">
                            <span style={monoStyle}>{order.orderId}</span>
                            <span className="text-[#adb5bd]">·</span>
                            <span className="text-xs uppercase text-[#525f7f]">{order.paymentRail}</span>
                            <span className="text-[#adb5bd]">·</span>
                            <span
                              className={`text-xs ${
                                order.status === 'PAID_FULFILLED' ? 'text-[#2dce89]' : 'text-[#fb6340]'
                              }`}
                            >
                              {order.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-[#8898aa] mt-0.5">
                            {new Date(order.createdAt).toLocaleString()} — {order.statusDetail}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="text-sm font-extrabold text-[#172b4d]" style={monoStyle}>
                            ${order.totalUsd.toFixed(2)} USD
                          </div>
                          <div className="text-xs text-[#8898aa]" style={monoStyle}>
                            ₨{order.totalPkr.toLocaleString()} PKR
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-[#525f7f]">
                        {order.items.map((item) => (
                          <div key={`${order.orderId}-${item.sku}`} className="flex justify-between py-0.5">
                            <span>
                              {item.name} × {item.quantity} ({item.platform})
                            </span>
                            <span className="tabular-nums" style={monoStyle}>
                              ${(item.unitPriceUsd * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.issuedKeys.length > 0 && (
                        <div className="border-t border-[#e9ecef] pt-3 space-y-2">
                          {order.issuedKeys.map((k, idx) => (
                            <div
                              key={`${order.orderId}-${k.sku}-${idx}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white border border-[#dee2e6] px-3 py-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#172b4d]">{k.productName}</div>
                                <div className="truncate text-xs text-[#5e72e4]" style={monoStyle}>
                                  {k.keyCode}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyCode(k.keyCode)}
                                className="inline-flex items-center gap-1 rounded-md bg-[#5e72e4]/10 px-2.5 py-1 text-xs font-bold text-[#5e72e4] hover:bg-[#5e72e4]/20 cursor-pointer whitespace-nowrap"
                              >
                                {copiedKey === k.keyCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                {copiedKey === k.keyCode ? 'Copied' : 'Copy Key'}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === 'profile' && (
            <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef] max-w-2xl">
              <div className="border-b border-[#e9ecef] pb-4 mb-5">
                <h2 className="text-lg font-bold text-[#172b4d]">Profile &amp; Billing Preferences</h2>
                <p className="text-xs text-[#8898aa]">
                  Changes sync directly with PlayBeat account APIs
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#525f7f]">
                    Account Email (verified)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={dashboard.profile.email}
                    className="w-full rounded-lg border border-[#e9ecef] bg-[#f6f9fc] px-3.5 py-2.5 text-sm text-[#8898aa]"
                  />
                </div>

                <div>
                  <label htmlFor="prof-name" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                    Display Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full rounded-lg border border-[#dee2e6] bg-white px-3.5 py-2.5 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="prof-phone" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                      Mobile / WhatsApp
                    </label>
                    <input
                      id="prof-phone"
                      type="tel"
                      value={profPhone}
                      onChange={(e) => setProfPhone(e.target.value)}
                      placeholder="03001234567"
                      className="w-full rounded-lg border border-[#dee2e6] bg-white px-3.5 py-2.5 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-country" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                      Country / Region
                    </label>
                    <input
                      id="prof-country"
                      type="text"
                      value={profCountry}
                      onChange={(e) => setProfCountry(e.target.value)}
                      placeholder="Pakistan / Global"
                      className="w-full rounded-lg border border-[#dee2e6] bg-white px-3.5 py-2.5 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#525f7f]">
                    Preferred Checkout Currency
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {(['USD', 'PKR'] as const).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => setProfCurrency(cur)}
                        className={`rounded-lg border py-2.5 text-xs font-bold cursor-pointer ${
                          profCurrency === cur
                            ? 'border-[#5e72e4] bg-[#5e72e4]/10 text-[#5e72e4]'
                            : 'border-[#dee2e6] text-[#525f7f]'
                        }`}
                      >
                        {cur === 'USD' ? 'USD (PayPal International)' : 'PKR (Rapid Gateway / Local)'}
                      </button>
                    ))}
                  </div>
                </div>

                {profMsg && (
                  <p className="text-xs font-semibold text-[#2dce89]">{profMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={profSaving}
                  className="rounded-lg bg-[#5e72e4] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#4e63d8] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {profSaving ? 'Saving…' : 'Save Profile Changes'}
                </button>
              </form>
            </section>
          )}

          {section === 'wishlist' && (
            <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9ecef] pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#172b4d]">Saved Wishlist</h2>
                  <p className="text-xs text-[#8898aa]">Synced to your PlayBeat customer profile</p>
                </div>
                <button
                  type="button"
                  onClick={onBackToStore}
                  className="rounded-lg bg-[#5e72e4] px-4 py-2 text-xs font-bold text-white hover:bg-[#4e63d8] cursor-pointer whitespace-nowrap"
                >
                  Browse Catalog
                </button>
              </div>

              {wishlistCatalogItems.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <Heart className="mx-auto h-10 w-10 text-[#adb5bd]" />
                  <p className="text-sm font-bold text-[#172b4d]">Your wishlist is empty</p>
                  <p className="text-xs text-[#8898aa]">
                    Click the heart button on any storefront card to save items for later.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#e9ecef]">
                  {wishlistCatalogItems.map((item) => {
                    const pkr = item.pricePkr ?? Math.round(item.price * pkrPerUsd);
                    return (
                      <div key={item.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#172b4d]">{item.name}</div>
                          <div className="text-xs text-[#8898aa]">
                            {item.categoryLabel} · ${item.price.toFixed(2)} USD · ₨{pkr.toLocaleString()} PKR
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.stockStatus !== 'out-of-stock' && (
                            <button
                              type="button"
                              onClick={() => onAddToCart(item)}
                              className="rounded-lg bg-[#5e72e4] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4e63d8] cursor-pointer whitespace-nowrap"
                            >
                              Add to Cart
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleSyncToggleWishlist(item.id)}
                            className="rounded-lg border border-[#f5365c]/40 px-3 py-1.5 text-xs font-semibold text-[#f5365c] hover:bg-[#f5365c]/10 cursor-pointer whitespace-nowrap"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {section === 'notifications' && (
            <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9ecef] pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#172b4d]">Account Notifications</h2>
                  <p className="text-xs text-[#8898aa]">
                    Order updates and fulfillment notices appear here automatically
                  </p>
                </div>
                {dashboard.notifications.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleMarkNotificationsRead()}
                      className="rounded-lg border border-[#dee2e6] px-3 py-1.5 text-xs font-bold text-[#525f7f] hover:bg-[#f6f9fc] cursor-pointer whitespace-nowrap"
                    >
                      Mark All Read
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleClearNotifications()}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#f5365c]/40 px-3 py-1.5 text-xs font-bold text-[#f5365c] hover:bg-[#f5365c]/10 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Clear All
                    </button>
                  </div>
                )}
              </div>

              {dashboard.notifications.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <Bell className="mx-auto h-10 w-10 text-[#adb5bd]" />
                  <p className="text-sm font-bold text-[#172b4d]">All caught up</p>
                  <p className="text-xs text-[#8898aa]">
                    Zero notifications. Fresh accounts start clean with no preset alerts.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#e9ecef]">
                  {dashboard.notifications.map((note) => (
                    <div key={note.id} className="py-3.5 flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#172b4d]">{note.title}</span>
                          {note.unread && (
                            <span className="text-[11px] font-bold text-[#5e72e4]">New</span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#525f7f]">{note.detail}</p>
                      </div>
                      <span className="text-xs text-[#8898aa] shrink-0" style={monoStyle}>
                        {new Date(note.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === 'support' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef] space-y-4">
                <div className="border-b border-[#e9ecef] pb-4">
                  <h2 className="text-lg font-bold text-[#172b4d]">Open Support Request</h2>
                  <p className="text-xs text-[#8898aa]">
                    Submitted directly to the PlayBeat merchant support desk
                  </p>
                </div>

                <form onSubmit={handleSubmitTicket} className="space-y-4">
                  <div>
                    <label htmlFor="sup-topic" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                      Topic
                    </label>
                    <select
                      id="sup-topic"
                      value={ticketSubject}
                      onChange={(e) => setTicketSubject(e.target.value)}
                      className="w-full rounded-lg border border-[#dee2e6] bg-white px-3.5 py-2.5 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                    >
                      <option value="Order / Key Activation Help">Order / Key Activation Help</option>
                      <option value="Manual Transfer Verification">Manual Transfer Verification</option>
                      <option value="Subscription or LIVE TV Setup">Subscription or LIVE TV Setup</option>
                      <option value="Custom Business Service Quote">Custom Business Service Quote</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="sup-notes" className="mb-1 block text-xs font-semibold text-[#525f7f]">
                      Details
                    </label>
                    <textarea
                      id="sup-notes"
                      required
                      rows={4}
                      value={ticketNotes}
                      onChange={(e) => setTicketNotes(e.target.value)}
                      placeholder="Include your Order ID or question details…"
                      className="w-full rounded-lg border border-[#dee2e6] bg-white px-3.5 py-2.5 text-sm text-[#172b4d] focus:border-[#5e72e4] focus:outline-none"
                    />
                  </div>

                  {ticketMsg && <p className="text-xs font-semibold text-[#2dce89]">{ticketMsg}</p>}

                  <button
                    type="submit"
                    disabled={ticketBusy}
                    className="rounded-lg bg-[#5e72e4] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#4e63d8] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {ticketBusy ? 'Submitting…' : 'Submit Support Request'}
                  </button>
                </form>
              </section>

              <section className="rounded-xl bg-white p-6 shadow-md border border-[#e9ecef] space-y-4">
                <div className="border-b border-[#e9ecef] pb-4">
                  <h2 className="text-lg font-bold text-[#172b4d]">Your Tickets ({dashboard.inquiries.length})</h2>
                  <p className="text-xs text-[#8898aa]">History of submitted support &amp; quote requests</p>
                </div>

                {dashboard.inquiries.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#8898aa]">No support requests submitted yet.</p>
                ) : (
                  <div className="divide-y divide-[#e9ecef]">
                    {dashboard.inquiries.map((inq) => (
                      <div key={inq.id} className="py-3 space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-[#172b4d]">
                          <span>{inq.serviceName}</span>
                          <span className={inq.status === 'REVIEWED' ? 'text-[#2dce89]' : 'text-[#5e72e4]'}>
                            {inq.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#525f7f]">{inq.notes}</p>
                        <p className="text-[11px] text-[#8898aa]" style={monoStyle}>
                          {inq.id} · {new Date(inq.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
