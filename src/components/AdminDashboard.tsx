import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { CatalogItem } from '../data/catalog';
import { isTrustedOAuthOrigin } from '../lib/googleIntegrations';
import { FIREBASE_PROJECT_ID } from '../lib/firebase';
import type {
  AdminDashboardPayload,
  AuthStatusResponse,
  OrderRecord,
  PublicStoreConfig,
} from '../types/store';

type AdminSection =
  | 'overview'
  | 'orders'
  | 'analytics'
  | 'catalog'
  | 'auth'
  | 'cloudflare';

interface AdminDashboardProps {
  onExitAdmin: () => void;
  allCatalogItems: CatalogItem[];
  onRefreshStoreConfig: (cfg: PublicStoreConfig) => void;
}

const SECTION_ITEMS: Array<{
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders & Payments', icon: ShoppingBag },
  { id: 'analytics', label: 'Analytics & AdSense', icon: BarChart3 },
  { id: 'catalog', label: 'Catalog & Inquiries', icon: Boxes },
  { id: 'auth', label: 'Google Auth & Logs', icon: ShieldCheck },
  { id: 'cloudflare', label: 'Cloudflare Deploy', icon: Cloud },
];

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function StatusLabel({ status }: { status: OrderRecord['status'] }) {
  if (status === 'PAID_FULFILLED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Fulfilled
      </span>
    );
  }
  if (status === 'PENDING_VERIFICATION' || status === 'AWAITING_PAYMENT' || status === 'PROCESSING') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        {status === 'PENDING_VERIFICATION' ? 'Pending Review' : 'Awaiting Payment'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {status}
    </span>
  );
}

export function AdminDashboard({
  onExitAdmin,
  allCatalogItems,
  onRefreshStoreConfig,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Auth state (Bearer token held strictly in JS memory, never localStorage)
  const [bearerToken, setBearerToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [oauthConnecting, setOauthConnecting] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [claimEmailInput, setClaimEmailInput] = useState('');
  const [submittingPasscode, setSubmittingPasscode] = useState(false);

  // Dashboard payload
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [actionBanner, setActionBanner] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Section filters & form inputs
  const [environment, setEnvironment] = useState<'Production' | 'Preview' | 'Staging'>('Production');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');

  // Analytics & AdSense integration form
  const [gaId, setGaId] = useState('');
  const [adsenseClient, setAdsenseClient] = useState('');
  const [adsensePublisher, setAdsensePublisher] = useState('');
  const [slotHome, setSlotHome] = useState('');
  const [slotCategory, setSlotCategory] = useState('');
  const [savingIntegrations, setSavingIntegrations] = useState(false);

  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [deployingCf, setDeployingCf] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const authHeaders = useMemo(() => {
    const h: Record<string, string> = {};
    if (bearerToken) h['Authorization'] = `Bearer ${bearerToken}`;
    return h;
  }, [bearerToken]);

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status', {
        credentials: 'include',
        headers: authHeaders,
      });
      if (!res.ok) throw new Error('Unable to inspect auth session.');
      const data = (await res.json()) as AuthStatusResponse;
      setAuthStatus(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Auth check failed.');
    } finally {
      setAuthLoading(false);
    }
  }, [authHeaders]);

  const loadDashboard = useCallback(async () => {
    setLoadingDashboard(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        credentials: 'include',
        headers: authHeaders,
      });
      if (!res.ok) {
        if (res.status === 401) {
          setDashboard(null);
          return;
        }
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Failed to load admin console metrics.');
      }
      const data = (await res.json()) as AdminDashboardPayload;
      setDashboard(data);
      setGaId(data.integrations.gaMeasurementId);
      setAdsenseClient(data.integrations.adsenseClientId);
      setAdsensePublisher(data.integrations.adsensePublisherId);
      setSlotHome(data.integrations.adsenseSlotHome);
      setSlotCategory(data.integrations.adsenseSlotCategory);
      setEnvironment(data.integrations.cfEnvironment);
      onRefreshStoreConfig(data.storeConfig);
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to refresh console data.',
      });
    } finally {
      setLoadingDashboard(false);
    }
  }, [authHeaders, onRefreshStoreConfig]);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  useEffect(() => {
    if (authStatus?.user?.role === 'admin') {
      void loadDashboard();
    }
  }, [authStatus, loadDashboard]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        setAuthError(null);
        void loadAuthStatus();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        setAuthError(event.data?.error || 'Google authentication failed.');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [loadAuthStatus]);

  const handleGoogleConnect = async () => {
    setAuthError(null);
    setOauthConnecting(true);
    try {
      const res = await fetch('/api/auth/url', { credentials: 'include' });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Google OAuth client is not configured yet.');
      }

      const popup = window.open(data.url, 'playbeat_google_oauth', 'width=560,height=680');
      if (!popup) {
        setOauthConnecting(false);
        setAuthError('Popups were blocked. Allow popups to sign in with Google.');
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        await loadAuthStatus();
      }, 500);
    } catch (err) {
      setOauthConnecting(false);
      setAuthError(err instanceof Error ? err.message : 'Unable to start Google OAuth.');
    }
  };

  const handlePasscodeAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmittingPasscode(true);
    try {
      const endpoint = authStatus?.needsAdminSetup ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: passcodeInput,
          email: claimEmailInput || undefined,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: AuthStatusResponse['user'];
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Authentication failed.');
      }
      setBearerToken(data.token);
      setPasscodeInput('');
      setAuthStatus((prev) =>
        prev
          ? {
              ...prev,
              connected: true,
              needsAdminSetup: false,
              user: data.user || null,
            }
          : prev,
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Passcode verification failed.');
    } finally {
      setSubmittingPasscode(false);
    }
  };

  const handleSignOut = async () => {
    setBearerToken(null);
    setDashboard(null);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Ignore logout network glitch
    }
    await loadAuthStatus();
  };

  const handleApproveOrder = async (orderId: string) => {
    setActionBanner(null);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/approve`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Unable to approve order.');
      }
      setActionBanner({
        type: 'ok',
        text: `Order ${orderId} approved and ${data.order.issuedKeys.length} digital keys issued.`,
      });
      setSelectedOrder(data.order);
      await loadDashboard();
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Order approval failed.',
      });
    }
  };

  const handleToggleInquiry = async (id: string) => {
    setActionBanner(null);
    try {
      const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}/review`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error || 'Failed to update inquiry.');
      }
      await loadDashboard();
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Inquiry update failed.',
      });
    }
  };

  const handleSaveIntegrations = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingIntegrations(true);
    setActionBanner(null);
    try {
      const res = await fetch('/api/admin/integrations', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          gaMeasurementId: gaId,
          adsenseClientId: adsenseClient,
          adsensePublisherId: adsensePublisher,
          adsenseSlotHome: slotHome,
          adsenseSlotCategory: slotCategory,
          cfEnvironment: environment,
        }),
      });
      const data = (await res.json()) as {
        storeConfig?: PublicStoreConfig;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to save Analytics & AdSense settings.');
      }
      if (data.storeConfig) {
        onRefreshStoreConfig(data.storeConfig);
      }
      setActionBanner({
        type: 'ok',
        text: 'Google Analytics & AdSense settings saved. Active on playbeat.digital.',
      });
      await loadDashboard();
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save integration settings.',
      });
    } finally {
      setSavingIntegrations(false);
    }
  };

  const handleSyncCatalog = async () => {
    setSyncingCatalog(true);
    setActionBanner(null);
    try {
      const res = await fetch('/api/admin/catalog/sync', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
      });
      const data = (await res.json()) as { sync?: { message?: string }; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'ElectronicFirst catalog sync failed.');
      }
      setActionBanner({
        type: 'ok',
        text: data.sync?.message || 'Catalog synchronized.',
      });
      await loadDashboard();
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Catalog sync error.',
      });
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleCloudflareDeploy = async () => {
    setDeployingCf(true);
    setActionBanner(null);
    try {
      const res = await fetch('/api/admin/cloudflare/deploy', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ environment }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      setActionBanner({
        type: res.ok && data.ok ? 'ok' : 'err',
        text: data.message || data.error || 'Cloudflare deployment checked.',
      });
      await loadDashboard();
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Cloudflare deploy error.',
      });
    } finally {
      setDeployingCf(false);
    }
  };

  const callbackUrlDisplay =
    typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback';

  const filteredOrders = useMemo(() => {
    const list = dashboard?.orders || [];
    const q = orderSearch.trim().toLowerCase();
    return list.filter((order) => {
      if (orderStatusFilter !== 'ALL' && order.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        order.orderId.toLowerCase().includes(q) ||
        order.customerEmail.toLowerCase().includes(q) ||
        order.paymentRail.toLowerCase().includes(q)
      );
    });
  }, [dashboard, orderSearch, orderStatusFilter]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return allCatalogItems;
    return allCatalogItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q),
    );
  }, [allCatalogItems, catalogSearch]);

  const adminFontStyle: React.CSSProperties = {
    fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
  };

  // Authentication Gate
  if (authLoading) {
    return (
      <div
        style={adminFontStyle}
        className="min-h-screen bg-[#f8fafc] text-slate-900 flex items-center justify-center p-6"
      >
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900" />
          <p className="text-sm font-medium text-slate-700">Verifying admin session…</p>
        </div>
      </div>
    );
  }

  const isAdminAuthenticated = authStatus?.user?.role === 'admin';

  if (!isAdminAuthenticated) {
    return (
      <div
        style={adminFontStyle}
        className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col justify-between p-6"
      >
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
              PB
            </div>
            <span className="text-sm font-semibold text-slate-900 whitespace-nowrap">
              PlayBeat Admin Console
            </span>
          </div>
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            Back to Storefront
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </header>

        <main className="mx-auto my-10 w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mb-6">
            <p className="text-xs font-medium text-slate-500">admin.playbeat.digital</p>
            <h1 className="mt-1 text-xl font-semibold text-slate-900">
              {authStatus?.needsAdminSetup
                ? 'Claim PlayBeat Admin Access'
                : 'Sign in to Admin Console'}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Authenticate with Google OAuth 2.0 or your admin passcode to manage orders,
              Analytics, AdSense slots, and Cloudflare deployments.
            </p>
          </div>

          {authStatus?.user && authStatus.user.role !== 'admin' && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Signed in as <strong>{authStatus.user.email}</strong> (member role). Add your email
              to <code className="font-mono">ADMIN_EMAILS</code> in Settings &gt; Secrets or sign
              in with an admin passcode below.
            </div>
          )}

          {authError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={oauthConnecting}
            onClick={() => void handleGoogleConnect()}
            className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91z"
              />
            </svg>
            {oauthConnecting
              ? 'Waiting for Google Sign-In…'
              : authStatus?.configured
                ? 'Continue with Google'
                : 'Continue with Google (Set Client ID/Secret)'}
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>or admin passcode</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <form onSubmit={handlePasscodeAuth} className="space-y-3.5">
            {authStatus?.needsAdminSetup && (
              <div>
                <label htmlFor="admin-claim-email" className="mb-1 block text-xs font-medium text-slate-700">
                  Admin Email
                </label>
                <input
                  id="admin-claim-email"
                  type="email"
                  required
                  value={claimEmailInput}
                  onChange={(e) => setClaimEmailInput(e.target.value)}
                  placeholder="admin@playbeat.digital"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-passcode" className="mb-1 block text-xs font-medium text-slate-700">
                {authStatus?.needsAdminSetup ? 'Create Admin Passcode (min 8 chars)' : 'Admin Passcode'}
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                minLength={authStatus?.needsAdminSetup ? 8 : 1}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter passcode"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingPasscode}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              <Lock className="h-4 w-4" />
              {submittingPasscode
                ? 'Verifying…'
                : authStatus?.needsAdminSetup
                  ? 'Claim Admin Console'
                  : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <div className="font-medium text-slate-800">Google OAuth Redirect URI</div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-[11px] text-slate-700">
                {callbackUrlDisplay}
              </code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(callbackUrlDisplay);
                  setCopiedUri(true);
                  window.setTimeout(() => setCopiedUri(false), 1500);
                }}
                className="shrink-0 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {copiedUri ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </main>

        <footer className="mx-auto w-full max-w-5xl text-center text-xs text-slate-500">
          PlayBeat Digital · playbeat.digital / admin.playbeat.digital
        </footer>
      </div>
    );
  }

  const maxDailyViews = Math.max(
    1,
    ...(dashboard?.analytics.dailySeries.map((d) => d.views) || [1]),
  );

  return (
    <div style={adminFontStyle} className="min-h-screen bg-[#f8fafc] text-slate-900 flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left SaaS Sidebar (dashboard-05 structure) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
              PB
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-slate-900">PlayBeat Digital</div>
              <div className="truncate text-[11px] text-slate-500">admin.playbeat.digital</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin sections">
          {SECTION_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3 space-y-2.5">
          <div className="flex items-center gap-2.5 rounded-lg bg-slate-50 p-2.5">
            {authStatus.user?.picture ? (
              <img
                src={authStatus.user.picture}
                alt={authStatus.user.name}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                {(authStatus.user?.name || 'AD').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-slate-900">
                {authStatus.user?.name}
              </div>
              <div className="truncate text-[11px] text-slate-500">{authStatus.user?.email}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExitAdmin}
              className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Storefront
              <ArrowUpRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3 w-3" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb on left, concise controls on right */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm truncate">
              <span className="font-medium text-slate-500 hidden sm:inline">PlayBeat Digital</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {SECTION_ITEMS.find((s) => s.id === section)?.label}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="cf-env-select" className="sr-only">
              Cloudflare Environment
            </label>
            <select
              id="cf-env-select"
              value={environment}
              onChange={(e) =>
                setEnvironment(e.target.value as 'Production' | 'Preview' | 'Staging')
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              <option value="Production">Production</option>
              <option value="Preview">Preview</option>
              <option value="Staging">Staging</option>
            </select>

            <button
              type="button"
              onClick={() => void loadDashboard()}
              disabled={loadingDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingDashboard ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => void handleCloudflareDeploy()}
              disabled={deployingCf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Cloud className="h-3.5 w-3.5" />
              {deployingCf ? 'Deploying…' : 'Deploy'}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6">
          {actionBanner && (
            <div
              className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-xs font-medium ${
                actionBanner.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              <span>{actionBanner.text}</span>
              <button
                type="button"
                onClick={() => setActionBanner(null)}
                className="text-current opacity-70 hover:opacity-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              {dashboard && !dashboard.cloudflare.readyForDeploy && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                  <div>
                    <div className="text-xs font-semibold text-amber-900">
                      Cloudflare Deployment Secrets Needed for {dashboard.cloudflare.primaryDomain} &amp;{' '}
                      {dashboard.cloudflare.adminDomain}
                    </div>
                    <p className="mt-0.5 text-xs text-amber-800">
                      Add CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_PAGES_PROJECT
                      or CLOUDFLARE_DEPLOY_HOOK_URL in Settings &gt; Secrets to enable one-click edge
                      deployments.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection('cloudflare')}
                    className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                  >
                    Open Cloudflare Config
                  </button>
                </div>
              )}

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Total Revenue</div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    ${(dashboard?.summary.totalRevenueUsd ?? 0).toFixed(2)}
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                    ₨{(dashboard?.summary.totalRevenuePkr ?? 0).toLocaleString()} PKR settled
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Orders &amp; Fulfillment</div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {dashboard?.summary.fulfilledOrders ?? 0} / {dashboard?.summary.totalOrders ?? 0}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {dashboard?.summary.pendingOrders ?? 0} pending review or capture
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Storefront Views</div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {(dashboard?.analytics.totalPageViews ?? 0).toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {dashboard?.analytics.addToCartCount ?? 0} cart additions ·{' '}
                    {dashboard?.analytics.uniqueSessions ?? 0} sessions
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Active Catalog</div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {(dashboard?.summary.digitalProductCount ?? 0) +
                      (dashboard?.summary.serviceCount ?? 0)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {dashboard?.summary.totalInquiries ?? 0} service inquiries logged
                  </div>
                </div>
              </div>

              {/* 7-Day Activity & Service Health Matrix */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
                  <div className="mb-4 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        7-Day Storefront Traffic &amp; Orders
                      </h2>
                      <p className="text-xs text-slate-500">
                        Live telemetry from playbeat.digital &amp; settled checkout revenue
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      GA4: {dashboard?.integrations.gaMeasurementId || 'Not set'}
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-3 pt-4">
                    {(dashboard?.analytics.dailySeries || []).map((day) => {
                      const heightPct = Math.max(8, Math.round((day.views / maxDailyViews) * 100));
                      return (
                        <div key={day.date} className="flex flex-col items-center gap-2">
                          <div className="flex h-36 w-full items-end justify-center rounded-lg bg-slate-50 p-1.5">
                            <div
                              className="w-full rounded-md bg-slate-900 transition-all"
                              style={{ height: `${heightPct}%` }}
                              title={`${day.date}: ${day.views} views, ${day.orders} orders ($${day.revenueUsd})`}
                            />
                          </div>
                          <div className="text-center">
                            <div className="font-mono text-[11px] font-medium text-slate-700 tabular-nums">
                              {day.views}
                            </div>
                            <div className="text-[11px] text-slate-500">{day.date.slice(5)}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="text-sm font-semibold text-slate-900">Integrations Status</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Gateway, Auth, Analytics &amp; Edge status
                  </p>
                  <div className="mt-4 divide-y divide-slate-100">
                    {[
                      {
                        name: 'Google OAuth 2.0',
                        ready: Boolean(dashboard?.storeConfig.googleAuth?.enabled),
                        detail: dashboard?.storeConfig.googleAuth?.enabled
                          ? 'Client active'
                          : 'Needs GOOGLE_CLIENT_ID/SECRET',
                      },
                      {
                        name: 'Google Analytics 4',
                        ready: Boolean(dashboard?.integrations.gaMeasurementId),
                        detail: dashboard?.integrations.gaMeasurementId || 'Unconfigured',
                      },
                      {
                        name: 'Google AdSense',
                        ready: Boolean(dashboard?.integrations.adsenseClientId),
                        detail: dashboard?.integrations.adsenseClientId || 'Unconfigured',
                      },
                      {
                        name: 'Rapid Gateway PKR',
                        ready: Boolean(dashboard?.storeConfig.rapid.enabled),
                        detail: dashboard?.storeConfig.rapid.environment || 'TEST',
                      },
                      {
                        name: 'PayPal REST v2',
                        ready: Boolean(dashboard?.storeConfig.paypal.enabled),
                        detail: dashboard?.storeConfig.paypal.environment || 'sandbox',
                      },
                      {
                        name: 'Cloudflare Domains',
                        ready: Boolean(dashboard?.cloudflare.readyForDeploy),
                        detail: `${dashboard?.cloudflare.primaryDomain || 'playbeat.digital'}`,
                      },
                    ].map((svc) => (
                      <div key={svc.name} className="flex items-center justify-between py-2.5">
                        <div>
                          <div className="text-xs font-semibold text-slate-900">{svc.name}</div>
                          <div className="font-mono text-[11px] text-slate-500">{svc.detail}</div>
                        </div>
                        <span
                          className={`text-xs font-medium ${
                            svc.ready ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {svc.ready ? 'Active' : 'Setup'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <h2 className="text-sm font-semibold text-slate-900">Recent Storefront Orders</h2>
                  <button
                    type="button"
                    onClick={() => setSection('orders')}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    View all orders
                  </button>
                </div>
                {(!dashboard?.orders || dashboard.orders.length === 0) ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No checkout orders recorded yet. Orders submitted on playbeat.digital appear here.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Order ID</th>
                          <th className="px-4 py-2.5 font-medium">Customer</th>
                          <th className="px-4 py-2.5 font-medium">Rail</th>
                          <th className="px-4 py-2.5 font-medium">Status</th>
                          <th className="px-4 py-2.5 text-right font-medium">USD</th>
                          <th className="px-4 py-2.5 text-right font-medium">PKR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dashboard.orders.slice(0, 6).map((order) => (
                          <tr key={order.orderId} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-mono font-medium text-slate-900">
                              {order.orderId}
                            </td>
                            <td className="px-4 py-2.5 text-slate-700">{order.customerEmail}</td>
                            <td className="px-4 py-2.5 uppercase font-mono text-slate-600">
                              {order.paymentRail}
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusLabel status={order.status} />
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900">
                              ${order.totalUsd.toFixed(2)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                              ₨{order.totalPkr.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ORDERS & PAYMENTS */}
          {section === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
                  {['ALL', 'PAID_FULFILLED', 'PENDING_VERIFICATION', 'AWAITING_PAYMENT', 'FAILED'].map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOrderStatusFilter(st)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          orderStatusFilter === st
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st === 'ALL' ? 'All Orders' : st.replace(/_/g, ' ')}
                      </button>
                    ),
                  )}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Filter order ID or email…"
                    className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                {filteredOrders.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500">
                    No matching orders found.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Order</th>
                          <th className="px-4 py-2.5 font-medium">Date</th>
                          <th className="px-4 py-2.5 font-medium">Customer</th>
                          <th className="px-4 py-2.5 font-medium">Rail</th>
                          <th className="px-4 py-2.5 font-medium">Status</th>
                          <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                          <th className="px-4 py-2.5 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredOrders.map((order) => (
                          <tr key={order.orderId} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                              {order.orderId}
                            </td>
                            <td className="px-4 py-2.5 text-slate-500 tabular-nums">
                              {formatDateTime(order.createdAt)}
                            </td>
                            <td className="px-4 py-2.5 text-slate-700">{order.customerEmail}</td>
                            <td className="px-4 py-2.5 font-mono uppercase text-slate-600">
                              {order.paymentRail}
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusLabel status={order.status} />
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900">
                              ${order.totalUsd.toFixed(2)} / ₨{order.totalPkr.toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-right space-x-2 whitespace-nowrap">
                              {order.status === 'PENDING_VERIFICATION' && (
                                <button
                                  type="button"
                                  onClick={() => void handleApproveOrder(order.orderId)}
                                  className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                                >
                                  Approve &amp; Issue Keys
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(order)}
                                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {selectedOrder && (
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Order {selectedOrder.orderId}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">{selectedOrder.statusDetail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-800 mb-2">Line Items</div>
                      <ul className="space-y-1.5 text-slate-600">
                        {selectedOrder.items.map((item, idx) => (
                          <li key={idx} className="flex justify-between font-mono">
                            <span>
                              {item.quantity}x {item.name}
                            </span>
                            <span className="tabular-nums">
                              ${(item.unitPriceUsd * item.quantity).toFixed(2)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800 mb-2">
                        Issued Digital Keys ({selectedOrder.issuedKeys.length})
                      </div>
                      {selectedOrder.issuedKeys.length === 0 ? (
                        <p className="text-slate-500">Keys will generate once payment is verified.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {selectedOrder.issuedKeys.map((k, idx) => (
                            <li
                              key={idx}
                              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-800"
                            >
                              {k.productName}: {k.keyCode}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ANALYTICS & ADSENSE */}
          {section === 'analytics' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <form
                onSubmit={handleSaveIntegrations}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 lg:col-span-2"
              >
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Google Analytics 4 &amp; Google AdSense Configuration
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Configure Measurement ID &amp; Publisher IDs for playbeat.digital. Environment
                    secrets (GA_MEASUREMENT_ID / ADSENSE_CLIENT_ID) override stored values.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ga-id" className="mb-1 block text-xs font-medium text-slate-700">
                      GA4 Measurement ID
                    </label>
                    <input
                      id="ga-id"
                      type="text"
                      value={gaId}
                      onChange={(e) => setGaId(e.target.value)}
                      placeholder="G-XXXXXXXXXX"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ads-client" className="mb-1 block text-xs font-medium text-slate-700">
                      AdSense Client ID
                    </label>
                    <input
                      id="ads-client"
                      type="text"
                      value={adsenseClient}
                      onChange={(e) => setAdsenseClient(e.target.value)}
                      placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ads-pub" className="mb-1 block text-xs font-medium text-slate-700">
                      ads.txt Publisher ID
                    </label>
                    <input
                      id="ads-pub"
                      type="text"
                      value={adsensePublisher}
                      onChange={(e) => setAdsensePublisher(e.target.value)}
                      placeholder="pub-XXXXXXXXXXXXXXXX"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ads-slot-home" className="mb-1 block text-xs font-medium text-slate-700">
                      Home Ad Unit Slot ID
                    </label>
                    <input
                      id="ads-slot-home"
                      type="text"
                      value={slotHome}
                      onChange={(e) => setSlotHome(e.target.value)}
                      placeholder="1234567890"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ads-slot-cat" className="mb-1 block text-xs font-medium text-slate-700">
                      Category Ad Unit Slot ID
                    </label>
                    <input
                      id="ads-slot-cat"
                      type="text"
                      value={slotCategory}
                      onChange={(e) => setSlotCategory(e.target.value)}
                      placeholder="0987654321"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-medium text-slate-700">Live /ads.txt output</div>
                  <code className="mt-1 block font-mono text-[11px] text-slate-800">
                    {adsensePublisher || adsenseClient
                      ? `google.com, ${(adsensePublisher || adsenseClient).replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0`
                      : '# Enter your AdSense Publisher ID to serve /ads.txt automatically'}
                  </code>
                </div>

                <button
                  type="submit"
                  disabled={savingIntegrations}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {savingIntegrations ? 'Saving…' : 'Save Analytics & AdSense'}
                </button>
              </form>

              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900">Telemetry Funnel</h2>
                <div className="space-y-2.5 text-xs">
                  {[
                    ['Page Views', dashboard?.analytics.totalPageViews ?? 0],
                    ['Unique Sessions', dashboard?.analytics.uniqueSessions ?? 0],
                    ['Product Clicks', dashboard?.analytics.productClicks ?? 0],
                    ['Add to Cart Events', dashboard?.analytics.addToCartCount ?? 0],
                    ['Checkout Starts', dashboard?.analytics.checkoutStarts ?? 0],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-600">{label}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {Number(val).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-800 mb-2">Recent Live Events</h3>
                  <div className="max-h-52 space-y-1.5 overflow-y-auto text-[11px]">
                    {(dashboard?.analytics.recentEvents || []).slice(0, 12).map((ev) => (
                      <div key={ev.id} className="flex items-center justify-between gap-2 text-slate-600">
                        <span className="truncate font-mono">
                          {ev.type} · {ev.label}
                        </span>
                        <span className="shrink-0 text-slate-400 tabular-nums">
                          {formatDateTime(ev.timestamp)}
                        </span>
                      </div>
                    ))}
                    {(dashboard?.analytics.recentEvents || []).length === 0 && (
                      <p className="text-slate-400">Browse the storefront to stream events.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CATALOG & INQUIRIES */}
          {section === 'catalog' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    ElectronicFirst &amp; Business Services Catalog
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {dashboard?.summary.digitalProductCount ?? 0} digital products ·{' '}
                    {dashboard?.summary.serviceCount ?? 0} enterprise services published
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSyncCatalog()}
                  disabled={syncingCatalog}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncingCatalog ? 'animate-spin' : ''}`} />
                  {syncingCatalog ? 'Syncing…' : 'Sync ElectronicFirst API'}
                </button>
              </div>

              {/* Service Inquiries */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-3.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Customer Service Inquiries ({dashboard?.inquiries.length ?? 0})
                  </h3>
                </div>
                {(dashboard?.inquiries || []).length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No customer inquiries submitted yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">ID</th>
                          <th className="px-4 py-2.5 font-medium">Customer</th>
                          <th className="px-4 py-2.5 font-medium">Service</th>
                          <th className="px-4 py-2.5 font-medium">Status</th>
                          <th className="px-4 py-2.5 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dashboard?.inquiries.map((inq) => (
                          <tr key={inq.id}>
                            <td className="px-4 py-2.5 font-mono text-slate-900">{inq.id}</td>
                            <td className="px-4 py-2.5 text-slate-700">
                              {inq.customerName} ({inq.customerEmail})
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">{inq.serviceName}</td>
                            <td className="px-4 py-2.5 font-medium text-slate-800">{inq.status}</td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => void handleToggleInquiry(inq.id)}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                {inq.status === 'REVIEWED' ? 'Reopen' : 'Mark Reviewed'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Catalog Search Table */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    All Storefront SKUs ({filteredCatalog.length})
                  </h3>
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search SKU or title…"
                    className="w-full sm:w-64 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">SKU</th>
                        <th className="px-4 py-2.5 font-medium">Product</th>
                        <th className="px-4 py-2.5 font-medium">Category</th>
                        <th className="px-4 py-2.5 text-right font-medium">USD</th>
                        <th className="px-4 py-2.5 text-right font-medium">PKR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCatalog.slice(0, 50).map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-2 font-mono text-slate-600">{item.sku}</td>
                          <td className="px-4 py-2 font-medium text-slate-900">{item.name}</td>
                          <td className="px-4 py-2 text-slate-600">{item.categoryLabel}</td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums">
                            ${item.price.toFixed(2)}
                          </td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-600">
                            ₨{(item.pricePkr ?? Math.round(item.price * 278.5)).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* GOOGLE AUTH & LOGS */}
          {section === 'auth' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Google OAuth 2.0 Credentials &amp; Authorized Callback URI
                </h2>
                <p className="text-xs text-slate-600">
                  Your OAuth Client ID &amp; Secret stay strictly on the server via{' '}
                  <code className="font-mono">GOOGLE_CLIENT_ID</code> and{' '}
                  <code className="font-mono">GOOGLE_CLIENT_SECRET</code>. Register the exact
                  callback URL below in Google Cloud Console:
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <code className="font-mono text-xs text-slate-900">{callbackUrlDisplay}</code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(callbackUrlDisplay);
                      setCopiedUri(true);
                      window.setTimeout(() => setCopiedUri(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedUri ? 'Copied' : 'Copy URI'}
                  </button>
                </div>
                {!authStatus.configured && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    Add <code className="font-mono">GOOGLE_CLIENT_ID</code> and{' '}
                    <code className="font-mono">GOOGLE_CLIENT_SECRET</code> in Settings &gt; Secrets
                    to activate one-click Google sign-in on playbeat.digital &amp;
                    admin.playbeat.digital.
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Firebase Web SDK &amp; Restricted Google Cloud API Key
                </h3>
                <p className="text-xs text-slate-600">
                  Client authentication &amp; Firestore sync connect to Firebase project{' '}
                  <code className="font-mono font-semibold text-slate-800">{FIREBASE_PROJECT_ID}</code>,
                  while restricted Google Cloud / AdSense Platform API credentials remain server-side in{' '}
                  <code className="font-mono">GOOGLE_API_KEY</code>.
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-slate-500">Firebase Project ID</div>
                    <div className="mt-1 font-mono font-semibold text-slate-900">
                      {dashboard?.storeConfig.googleCloud?.firebaseProjectId || FIREBASE_PROJECT_ID}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-slate-500">Server GOOGLE_API_KEY</div>
                    <div
                      className={`mt-1 font-semibold ${
                        dashboard?.storeConfig.googleCloud?.apiKeyConfigured
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {dashboard?.storeConfig.googleCloud?.apiKeyConfigured
                        ? 'Configured (Server-Side)'
                        : 'Missing in Secrets'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-slate-500">AdSense Platform &amp; Telemetry APIs</div>
                    <div
                      className={`mt-1 font-semibold ${
                        dashboard?.storeConfig.googleCloud?.adsensePlatformApiEnabled
                          ? 'text-emerald-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {dashboard?.storeConfig.googleCloud?.adsensePlatformApiEnabled
                        ? 'Key Bound on Server'
                        : 'Awaiting GOOGLE_API_KEY'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-3.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Webhook, OAuth &amp; Cloudflare Event Logs
                  </h3>
                </div>
                {(dashboard?.webhookLogs || []).length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">No events logged yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Time</th>
                          <th className="px-4 py-2.5 font-medium">Provider</th>
                          <th className="px-4 py-2.5 font-medium">Event</th>
                          <th className="px-4 py-2.5 font-medium">Summary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dashboard?.webhookLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="px-4 py-2 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                              {formatDateTime(log.receivedAt)}
                            </td>
                            <td className="px-4 py-2 font-mono text-slate-800">{log.provider}</td>
                            <td className="px-4 py-2 font-mono text-slate-700">{log.eventType}</td>
                            <td className="px-4 py-2 text-slate-600">{log.payloadSummary}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CLOUDFLARE DEPLOY */}
          {section === 'cloudflare' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Cloudflare Dual-Domain Routing
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Configured via <code className="font-mono">wrangler.toml</code> and{' '}
                      <code className="font-mono">cloudflare/worker.ts</code>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCloudflareDeploy()}
                    disabled={deployingCf}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    {deployingCf ? 'Deploying…' : `Deploy ${environment}`}
                  </button>
                </div>

                <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700">GitHub Push Pipeline</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {dashboard?.cloudflare.githubRepo || 'uzzirulzz-cyber/Playbeatstore'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700">Workflow Trigger</span>
                    <span className="font-mono text-slate-700">
                      {dashboard?.cloudflare.workflowFile || '.github/workflows/deploy.yml'} (main)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700">Storefront Domain</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {dashboard?.cloudflare.primaryDomain || 'playbeat.digital'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700">Admin Console Domain</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {dashboard?.cloudflare.adminDomain || 'admin.playbeat.digital'}
                    </span>
                  </div>
                </div>

                {dashboard?.cloudflare.lastDeployAttempt && (
                  <div className="rounded-lg border border-slate-200 p-3 text-xs">
                    <div className="font-medium text-slate-800">
                      Last Deployment Check ({dashboard.cloudflare.lastDeployAttempt.environment})
                    </div>
                    <p className="mt-1 text-slate-600">
                      {dashboard.cloudflare.lastDeployAttempt.message}
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-slate-700" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Cloudflare &amp; GitHub Actions Secrets
                  </h2>
                </div>
                <p className="text-xs text-slate-500">
                  Pushing to <code className="font-mono">main</code> deploys automatically via GitHub
                  Actions using your repository secrets. Set any key below in Settings &gt; Secrets to
                  trigger deploys from this dashboard.
                </p>
                <div className="divide-y divide-slate-100 text-xs">
                  {[
                    ['GITHUB_TOKEN', dashboard?.cloudflare.secrets.githubToken],
                    ['CLOUDFLARE_DEPLOY_HOOK_URL', dashboard?.cloudflare.secrets.deployHook],
                    ['CLOUDFLARE_ACCOUNT_ID', dashboard?.cloudflare.secrets.accountId],
                    ['CLOUDFLARE_API_TOKEN', dashboard?.cloudflare.secrets.apiToken],
                    ['CLOUDFLARE_PAGES_PROJECT', dashboard?.cloudflare.secrets.pagesProject],
                    ['CLOUDFLARE_ZONE_ID', dashboard?.cloudflare.secrets.zoneId],
                  ].map(([name, isSet]) => (
                    <div key={String(name)} className="flex items-center justify-between py-2.5">
                      <code className="font-mono text-slate-800">{name}</code>
                      <span
                        className={`font-medium ${isSet ? 'text-emerald-700' : 'text-amber-700'}`}
                      >
                        {isSet ? 'Configured' : 'Missing in Secrets'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
