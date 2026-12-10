import React, { useEffect, useRef, useState } from 'react';
import { CyberButton } from './CyberButton';
import { CyberIcon } from './CyberIcons';
import { ProductThumbnail } from './ProductThumbnail';
import { type CatalogItem, type StoreView } from '../data/catalog';
import { isTrustedOAuthOrigin } from '../lib/googleIntegrations';
import { signInWithFirebaseGoogle } from '../lib/firebase';
import type {
  IssuedKey,
  ManualChannel,
  OrderRecord,
  PaymentRail,
  PublicStoreConfig,
  UserDashboardPayload,
} from '../types/store';

declare global {
  interface Window {
    RapidPay?: (publishableKey: string) => {
      mountCheckout: (
        selector: string,
        opts: {
          clientSecret: string;
          amount: number;
          currency: string;
          merchantName: string;
          onSuccess?: (payload: { sessionId: string }) => void;
          onPending?: (payload: { sessionId: string }) => void;
          onError?: (err: unknown) => void;
        },
      ) => void;
    };
  }
}

export interface CartEntry {
  item: CatalogItem;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartEntry[];
  storeConfig: PublicStoreConfig;
  defaultCustomerEmail?: string | null;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onOrderFulfilled: (order: OrderRecord, purchasedItems: CartEntry[]) => void;
}

const RAPID_SCENARIOS = [
  { value: 'AUTO', label: 'Auto (Approved Checkout)' },
  { value: 'SUCCESS', label: 'SUCCESS (Approved Payment)' },
  { value: 'FAILED', label: 'FAILED (Declined)' },
  { value: 'PENDING', label: 'PENDING (Wallet / Raast Approval)' },
  { value: 'EXPIRED', label: 'EXPIRED (Session Timed Out)' },
];

export function CartDrawer({
  open,
  onClose,
  cart,
  storeConfig,
  defaultCustomerEmail,
  onUpdateQty,
  onRemoveItem,
  onOrderFulfilled,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [promoMessage, setPromoMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');

  // Payment Gateway Checkout State
  const [activeRail, setActiveRail] = useState<PaymentRail>(storeConfig.defaultRail || 'rapid');
  const [customerEmail, setCustomerEmail] = useState(defaultCustomerEmail || '');
  const [customerMobile, setCustomerMobile] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Rapid Gateway State
  const [rapidEnv, setRapidEnv] = useState<'TEST' | 'LIVE'>(storeConfig.rapid.environment || 'TEST');
  const [rapidScenario, setRapidScenario] = useState('AUTO');
  const [rapidSession, setRapidSession] = useState<{
    sessionId: string;
    clientSecret: string;
    publishableKey: string;
    sdkUrl: string;
    amountPkr: number;
    environment: 'TEST' | 'LIVE';
    liveGatewayConnected: boolean;
    order: OrderRecord;
  } | null>(null);
  const [rapidSdkMounted, setRapidSdkMounted] = useState(false);
  const rapidMountRef = useRef<HTMLDivElement | null>(null);

  // PayPal State
  const [paypalState, setPaypalState] = useState<{
    paypalOrderId: string;
    approvalUrl: string | null;
    order: OrderRecord;
  } | null>(null);

  // Manual Payment State
  const [manualChannel, setManualChannel] = useState<ManualChannel>('Bank Transfer (IBAN)');
  const [manualSenderAccount, setManualSenderAccount] = useState('');
  const [manualReference, setManualReference] = useState('');

  // Server Quote + Completed Order
  const [serverQuote, setServerQuote] = useState<{
    subtotalUsd: number;
    discountUsd: number;
    totalUsd: number;
    totalPkr: number;
  } | null>(null);
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    setRapidEnv(storeConfig.rapid.environment || 'TEST');
  }, [storeConfig.rapid.environment]);

  useEffect(() => {
    if (open && defaultCustomerEmail && !customerEmail) {
      setCustomerEmail(defaultCustomerEmail);
    }
  }, [open, defaultCustomerEmail, customerEmail]);

  useEffect(() => {
    if (!open && step === 'confirmed') {
      setStep('cart');
      setCompletedOrder(null);
      setRapidSession(null);
      setPaypalState(null);
      setErrorMsg(null);
    }
  }, [open, step]);

  // Keep authoritative server quote synced when cart or promo changes
  useEffect(() => {
    if (!open || cart.length === 0) {
      setServerQuote(null);
      return;
    }
    let cancelled = false;
    void fetch('/api/cart/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.map((c) => ({ sku: c.item.sku, quantity: c.quantity })),
        promoCode: appliedCode ?? undefined,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.totalUsd === 'number') {
          setServerQuote({
            subtotalUsd: data.subtotalUsd,
            discountUsd: data.discountUsd,
            totalUsd: data.totalUsd,
            totalPkr: data.totalPkr,
          });
        }
      })
      .catch(() => {
        // Fallback to local calculation until checkout request
      });
    return () => {
      cancelled = true;
    };
  }, [open, cart, appliedCode]);

  if (!open) return null;

  const fallbackSubtotal = cart.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
  const subtotalUsd = serverQuote ? serverQuote.subtotalUsd : fallbackSubtotal;
  const discountUsd = serverQuote ? serverQuote.discountUsd : 0;
  const totalUsd = serverQuote ? serverQuote.totalUsd : fallbackSubtotal;
  const totalPkr = serverQuote
    ? serverQuote.totalPkr
    : Math.round(totalUsd * (storeConfig.pkrPerUsd || 278.5));

  const cartRequestPayload = () => ({
    items: cart.map((c) => ({ sku: c.item.sku, quantity: c.quantity })),
    promoCode: appliedCode ?? undefined,
    customerEmail: customerEmail.trim(),
    customerMobile: customerMobile.trim(),
  });

  const validateEmail = (): boolean => {
    if (!customerEmail.trim() || !customerEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address for digital key delivery.');
      return false;
    }
    return true;
  };

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoMessage({ type: 'err', text: 'Enter a promo code (try PLAY10 or CYBER20).' });
      return;
    }
    try {
      const res = await fetch('/api/cart/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({ sku: c.item.sku, quantity: c.quantity })),
          promoCode: code,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not validate promo code.');
      if (data.promoCode) {
        setAppliedCode(data.promoCode);
        setServerQuote({
          subtotalUsd: data.subtotalUsd,
          discountUsd: data.discountUsd,
          totalUsd: data.totalUsd,
          totalPkr: data.totalPkr,
        });
        setPromoMessage({
          type: 'ok',
          text: `Code ${data.promoCode} applied (-$${Number(data.discountUsd).toFixed(2)} USD).`,
        });
      } else {
        setPromoMessage({ type: 'err', text: 'Code not recognized. Try PLAY10 or CYBER20.' });
      }
    } catch (err) {
      setPromoMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to verify promo code.',
      });
    }
  };

  const finalizeOrder = (order: OrderRecord) => {
    const snapshot = [...cart];
    setCompletedOrder(order);
    onOrderFulfilled(order, snapshot);
    setAppliedCode(null);
    setPromoInput('');
    setPromoMessage(null);
    setStep('confirmed');
  };

  // Rapid Gateway handlers
  const handleStartRapidSession = async () => {
    setErrorMsg(null);
    if (!validateEmail()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/rapid/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...cartRequestPayload(),
          environmentOverride: rapidEnv,
          testScenario: rapidEnv === 'TEST' ? rapidScenario : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Rapid Gateway session creation failed.');
      setRapidSession(data);
      setRapidSdkMounted(false);

      if (window.RapidPay && rapidMountRef.current) {
        try {
          window.RapidPay(data.publishableKey).mountCheckout('#rp-checkout', {
            clientSecret: data.clientSecret,
            amount: data.amountPkr,
            currency: 'PKR',
            merchantName: storeConfig.storeName,
            onSuccess: (payload) => void handleVerifyRapidSession(payload.sessionId),
            onError: () => setErrorMsg('RapidPay widget reported an error. Try verifying status below.'),
          });
          setRapidSdkMounted(true);
        } catch {
          setRapidSdkMounted(false);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Rapid Gateway initialization failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyRapidSession = async (sessionIdOverride?: string) => {
    const sid = sessionIdOverride || rapidSession?.sessionId;
    if (!sid) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/rapid/session-status/${encodeURIComponent(sid)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not verify Rapid Gateway session.');
      if (data.order.status === 'PAID_FULFILLED') {
        finalizeOrder(data.order);
      } else {
        setRapidSession((prev) => (prev ? { ...prev, order: data.order } : prev));
        setErrorMsg(`Session verified as ${data.gatewayStatus}: ${data.order.statusDetail}`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Rapid verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateRapidWebhook = async () => {
    if (!rapidSession) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/rapid/simulate-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: rapidSession.sessionId,
          eventType: 'transaction.completed',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Signed webhook delivery failed.');
      await handleVerifyRapidSession(rapidSession.sessionId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Webhook simulation failed.');
      setBusy(false);
    }
  };

  // PayPal REST v2 handlers
  const handleCreatePayPalOrder = async () => {
    setErrorMsg(null);
    if (!validateEmail()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/paypal/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cartRequestPayload()),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'PayPal order creation failed.');
      setPaypalState({
        paypalOrderId: data.paypalOrderId,
        approvalUrl: data.approvalUrl,
        order: data.order,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PayPal initialization failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCapturePayPalOrder = async () => {
    if (!paypalState) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/paypal/capture-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paypalOrderId: paypalState.paypalOrderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'PayPal capture requires buyer approval first.');
      if (data.order.status === 'PAID_FULFILLED') {
        finalizeOrder(data.order);
      } else {
        setErrorMsg(`PayPal status: ${data.order.statusDetail}`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PayPal capture failed.');
    } finally {
      setBusy(false);
    }
  };

  // Manual Payment handler
  const handleSubmitManualOrder = async () => {
    setErrorMsg(null);
    if (!validateEmail()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/orders/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...cartRequestPayload(),
          manualChannel,
          manualSenderAccount: manualSenderAccount.trim(),
          manualReference: manualReference.trim(),
          currency: manualChannel === 'Crypto (USDT)' ? 'USD' : 'PKR',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Manual order creation failed.');
      finalizeOrder(data.order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not submit manual order.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyKey = (code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedKey(code);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart and payment gateway checkout"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[rgba(160,170,220,0.2)] bg-[#060813] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[rgba(160,170,220,0.16)] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {step === 'confirmed'
                ? 'Order Confirmed'
                : step === 'checkout'
                  ? 'PlayBeat Gateway Checkout'
                  : 'Your Cart'}
            </h2>
            <p className="text-xs text-[#8d95b2]">
              Server-locked USD &amp; PKR totals · Rapid · PayPal · Manual
            </p>
          </div>
          <CyberButton variant="glass" size="icon" icon="x" aria-label="Close cart" onClick={onClose} />
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === 'confirmed' && completedOrder ? (
            <div className="pb-card space-y-4 border-[rgba(43,255,163,0.4)] p-6">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#2bffa3] bg-[rgba(43,255,163,0.12)] text-[#2bffa3]">
                  <CyberIcon name="check" className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-white">
                  Order #{completedOrder.orderId}
                </h3>
                <p className="text-xs text-[#9aa2bd]">{completedOrder.statusDetail}</p>
                <div className="text-sm font-semibold text-[#19e3f3] tabular-nums">
                  ${completedOrder.totalUsd.toFixed(2)} USD · ₨{completedOrder.totalPkr.toLocaleString()} PKR
                </div>
              </div>

              {completedOrder.issuedKeys.length > 0 && (
                <div className="space-y-2 border-t border-[rgba(160,170,220,0.16)] pt-4">
                  <div className="text-xs font-semibold text-[#2bffa3]">
                    Issued Digital Keys ({completedOrder.issuedKeys.length})
                  </div>
                  {completedOrder.issuedKeys.map((k, idx) => (
                    <div
                      key={`${k.sku}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(25,227,243,0.28)] bg-[rgba(4,5,13,0.85)] p-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">{k.productName}</div>
                        <div className="truncate font-mono text-[11px] text-[#19e3f3]">{k.keyCode}</div>
                      </div>
                      <CyberButton
                        variant={copiedKey === k.keyCode ? 'success' : 'outline'}
                        size="sm"
                        onClick={() => handleCopyKey(k.keyCode)}
                      >
                        {copiedKey === k.keyCode ? 'Copied' : 'Copy'}
                      </CyberButton>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2">
                <CyberButton variant="success" fullWidth icon="check" onClick={onClose}>
                  Done
                </CyberButton>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="pb-card space-y-4 p-8 text-center">
              <p className="font-display text-base font-bold text-white">Your cart is empty</p>
              <p className="text-xs text-[#9aa2bd]">
                Add streaming passes, game keys, AI tools, or business services from the storefront.
              </p>
              <div className="pt-2">
                <CyberButton
                  variant="outline"
                  size="sm"
                  icon="arrow"
                  iconPosition="right"
                  onClick={onClose}
                >
                  Continue Shopping
                </CyberButton>
              </div>
            </div>
          ) : step === 'checkout' ? (
            <div className="space-y-4">
              {/* Order Summary */}
              <div className="pb-card space-y-2 p-4">
                <div className="text-xs font-semibold text-[#19e3f3]">Server-Locked Order Summary</div>
                {cart.map((entry) => (
                  <div
                    key={entry.item.id}
                    className="flex items-center justify-between text-xs text-[#d7ddf2] gap-2"
                  >
                    <span className="truncate">
                      {entry.item.name} × {entry.quantity}
                    </span>
                    <span className="tabular-nums shrink-0">
                      ${(entry.item.price * entry.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
                {discountUsd > 0 && (
                  <div className="flex items-center justify-between text-xs text-[#2bffa3]">
                    <span>Promo ({appliedCode})</span>
                    <span className="tabular-nums">-${discountUsd.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between border-t border-[rgba(160,170,220,0.14)] pt-2.5 text-sm font-bold text-white">
                  <span>Total Due</span>
                  <div className="text-right">
                    <span className="font-display text-base tabular-nums block">
                      ₨{totalPkr.toLocaleString()} PKR
                    </span>
                    <span className="text-[11px] text-[#9aa2bd] tabular-nums">
                      (${totalUsd.toFixed(2)} USD)
                    </span>
                  </div>
                </div>
              </div>

              {/* Delivery Contact */}
              <div className="pb-card space-y-3 p-4">
                <div>
                  <label htmlFor="co-email" className="mb-1 block text-xs font-semibold text-[#d7ddf2]">
                    Delivery Email *
                  </label>
                  <input
                    id="co-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3 py-2 text-xs text-white focus:border-[#19e3f3] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="co-mobile" className="mb-1 block text-xs font-semibold text-[#d7ddf2]">
                    Mobile (JazzCash / Easypaisa)
                  </label>
                  <input
                    id="co-mobile"
                    type="tel"
                    value={customerMobile}
                    onChange={(e) => setCustomerMobile(e.target.value)}
                    placeholder="03001234567"
                    className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3 py-2 text-xs font-mono text-white focus:border-[#19e3f3] focus:outline-none"
                  />
                </div>
              </div>

              {/* 3 Payment Rail Tabs */}
              <div className="grid grid-cols-3 gap-2" role="tablist">
                {(
                  [
                    { id: 'rapid', title: 'Rapid PKR', sub: storeConfig.rapid.environment },
                    { id: 'paypal', title: 'PayPal USD', sub: storeConfig.paypal.environment },
                    { id: 'manual', title: 'Manual Pay', sub: 'IBAN / USDT' },
                  ] as const
                ).map((rail) => (
                  <button
                    key={rail.id}
                    type="button"
                    role="tab"
                    aria-selected={activeRail === rail.id}
                    onClick={() => {
                      setActiveRail(rail.id);
                      setErrorMsg(null);
                    }}
                    className={`rounded-xl border p-2.5 text-center transition-colors cursor-pointer ${
                      activeRail === rail.id
                        ? 'border-[#19e3f3] bg-[rgba(25,227,243,0.14)] text-white'
                        : 'border-[rgba(160,170,220,0.2)] bg-[rgba(8,12,28,0.65)] text-[#9aa2bd] hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-bold">{rail.title}</div>
                    <div className="text-[10px] uppercase opacity-80">{rail.sub}</div>
                  </button>
                ))}
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-[rgba(255,56,96,0.45)] bg-[rgba(255,56,96,0.12)] px-3.5 py-2.5 text-xs text-[#ff8aa1]">
                  {errorMsg}
                </div>
              )}

              {/* RAIL 1: RAPID GATEWAY */}
              {activeRail === 'rapid' && (
                <div className="pb-card space-y-3 p-4">
                  <p className="text-xs leading-relaxed text-[#c8cde0]">
                    Pay with JazzCash, Easypaisa, Raast, Bank, or Card via Rapid Gateway
                    {storeConfig.rapid.merchantId ? ` (#${storeConfig.rapid.merchantId})` : ''}.
                  </p>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9aa2bd]">Environment</span>
                    <div className="flex gap-1.5">
                      {(['TEST', 'LIVE'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            setRapidEnv(mode);
                            setRapidSession(null);
                          }}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                            rapidEnv === mode
                              ? 'border-[#19e3f3] bg-[rgba(25,227,243,0.15)] text-white'
                              : 'border-[rgba(160,170,220,0.2)] text-[#9aa2bd]'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  {rapidEnv === 'TEST' && (
                    <div>
                      <label htmlFor="rapid-scenario" className="mb-1 block text-[11px] text-[#9aa2bd]">
                        Test Scenario
                      </label>
                      <select
                        id="rapid-scenario"
                        value={rapidScenario}
                        onChange={(e) => setRapidScenario(e.target.value)}
                        className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3 py-2 text-xs text-white focus:border-[#19e3f3] focus:outline-none"
                      >
                        {RAPID_SCENARIOS.map((sc) => (
                          <option key={sc.value} value={sc.value}>
                            {sc.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {!rapidSession ? (
                    <CyberButton
                      variant="neon"
                      fullWidth
                      loading={busy}
                      icon="bolt"
                      onClick={handleStartRapidSession}
                    >
                      {busy
                        ? 'Initializing…'
                        : `Pay ₨${totalPkr.toLocaleString()} PKR via Rapid`}
                    </CyberButton>
                  ) : (
                    <div className="space-y-3 rounded-xl border border-[rgba(25,227,243,0.35)] bg-[rgba(4,5,13,0.75)] p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#19e3f3]">
                          Session ({rapidSession.environment})
                        </span>
                        <span className="font-mono text-[11px] text-[#9aa2bd]">
                          {rapidSession.sessionId.slice(0, 18)}…
                        </span>
                      </div>
                      <div id="rp-checkout" ref={rapidMountRef} className="text-xs text-[#c8cde0]">
                        {!rapidSdkMounted && (
                          <p>{rapidSession.order.statusDetail}</p>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <CyberButton
                          variant="dual"
                          size="sm"
                          fullWidth
                          loading={busy}
                          icon="check"
                          onClick={() => void handleVerifyRapidSession()}
                        >
                          Verify Status
                        </CyberButton>
                        {rapidSession.environment === 'TEST' && (
                          <CyberButton
                            variant="outline"
                            size="sm"
                            fullWidth
                            loading={busy}
                            icon="shield"
                            onClick={() => void handleSimulateRapidWebhook()}
                          >
                            Signed Webhook
                          </CyberButton>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* RAIL 2: PAYPAL REST V2 */}
              {activeRail === 'paypal' && (
                <div className="pb-card space-y-3 p-4">
                  <p className="text-xs leading-relaxed text-[#c8cde0]">
                    Pay internationally in USD via PayPal REST v2 ({storeConfig.paypal.environment}).
                    Locked total: <strong className="text-white">${totalUsd.toFixed(2)} USD</strong>.
                  </p>
                  {!storeConfig.paypal.enabled && (
                    <p className="text-[11px] text-[#ff8a1f]">
                      Configure PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in Secrets to enable live/sandbox PayPal checkout.
                    </p>
                  )}

                  {!paypalState ? (
                    <CyberButton
                      variant="gradient"
                      fullWidth
                      loading={busy}
                      icon="card"
                      onClick={handleCreatePayPalOrder}
                    >
                      {busy ? 'Creating Order…' : `Create PayPal Order · $${totalUsd.toFixed(2)}`}
                    </CyberButton>
                  ) : (
                    <div className="space-y-3 rounded-xl border border-[rgba(25,227,243,0.35)] bg-[rgba(4,5,13,0.75)] p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#19e3f3]">PayPal Order Ready</span>
                        <span className="font-mono text-[11px] text-white">
                          {paypalState.paypalOrderId}
                        </span>
                      </div>
                      {paypalState.approvalUrl && (
                        <a
                          href={paypalState.approvalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block rounded-xl border border-[rgba(25,227,243,0.4)] bg-[rgba(25,227,243,0.1)] px-3 py-2 text-center text-xs font-bold text-[#19e3f3] hover:bg-[rgba(25,227,243,0.2)]"
                        >
                          Open PayPal Approval Page
                        </a>
                      )}
                      <CyberButton
                        variant="neon"
                        size="sm"
                        fullWidth
                        loading={busy}
                        icon="check"
                        onClick={handleCapturePayPalOrder}
                      >
                        Confirm &amp; Capture Payment
                      </CyberButton>
                    </div>
                  )}
                </div>
              )}

              {/* RAIL 3: MANUAL TRANSFER */}
              {activeRail === 'manual' && (
                <div className="pb-card space-y-3 p-4">
                  <p className="text-xs leading-relaxed text-[#c8cde0]">
                    Send <strong className="text-white">${totalUsd.toFixed(2)} USD</strong> or{' '}
                    <strong className="text-white">₨{totalPkr.toLocaleString()} PKR</strong> via Bank
                    IBAN, JazzCash, Easypaisa, or USDT and submit your reference below.
                  </p>
                  <div>
                    <label htmlFor="manual-channel" className="mb-1 block text-[11px] text-[#9aa2bd]">
                      Payment Channel
                    </label>
                    <select
                      id="manual-channel"
                      value={manualChannel}
                      onChange={(e) => setManualChannel(e.target.value as ManualChannel)}
                      className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3 py-2 text-xs text-white focus:border-[#19e3f3] focus:outline-none"
                    >
                      <option value="Bank Transfer (IBAN)">Bank Transfer (IBAN)</option>
                      <option value="JazzCash">JazzCash</option>
                      <option value="Easypaisa">Easypaisa</option>
                      <option value="Crypto (USDT)">Crypto (USDT)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="manual-sender" className="mb-1 block text-[11px] text-[#9aa2bd]">
                      Sender Account / Wallet
                    </label>
                    <input
                      id="manual-sender"
                      type="text"
                      value={manualSenderAccount}
                      onChange={(e) => setManualSenderAccount(e.target.value)}
                      placeholder="Account title or wallet address"
                      className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3 py-2 text-xs text-white focus:border-[#19e3f3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="manual-ref" className="mb-1 block text-[11px] text-[#9aa2bd]">
                      Transaction ID / Reference
                    </label>
                    <input
                      id="manual-ref"
                      type="text"
                      value={manualReference}
                      onChange={(e) => setManualReference(e.target.value)}
                      placeholder="TID / TXID"
                      className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3 py-2 text-xs text-white focus:border-[#19e3f3] focus:outline-none"
                    />
                  </div>
                  <CyberButton
                    variant="fill"
                    fullWidth
                    loading={busy}
                    icon="check"
                    onClick={handleSubmitManualOrder}
                  >
                    Submit Manual Transfer Order
                  </CyberButton>
                </div>
              )}

              <CyberButton
                variant="outline"
                size="sm"
                fullWidth
                icon="back"
                disabled={busy}
                onClick={() => setStep('cart')}
              >
                Back to Cart
              </CyberButton>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((entry) => (
                <div
                  key={entry.item.id}
                  className="pb-card flex items-center justify-between gap-3 p-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ProductThumbnail item={entry.item} variant="mini" />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-white">{entry.item.name}</h3>
                      <p className="text-xs text-[#8d95b2] tabular-nums">
                        ${entry.item.price.toFixed(2)}
                        {entry.item.billingLabel ?? ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${entry.item.name}`}
                      onClick={() => onUpdateQty(entry.item.id, -1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(160,170,220,0.22)] text-sm font-bold text-white hover:border-[#19e3f3] cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-5 text-center text-xs font-bold text-white tabular-nums">
                      {entry.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${entry.item.name}`}
                      onClick={() => onUpdateQty(entry.item.id, 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(160,170,220,0.22)] text-sm font-bold text-white hover:border-[#19e3f3] cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${entry.item.name}`}
                      onClick={() => onRemoveItem(entry.item.id)}
                      className="ml-1 text-xs text-[#ff3860] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              {/* Promo Code */}
              <form onSubmit={handleApplyPromo} className="pb-card space-y-2.5 p-4">
                <label htmlFor="promo-code-input" className="text-xs font-semibold text-white block">
                  Promo Code (Try PLAY10 or CYBER20)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    id="promo-code-input"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter promo code"
                    className="min-w-0 flex-1 rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3 py-2 text-xs text-white uppercase focus:border-[#19e3f3] focus:outline-none"
                  />
                  <CyberButton variant="slide" size="sm" type="submit" icon="tag">
                    Apply Code
                  </CyberButton>
                </div>
                {promoMessage && (
                  <p
                    className={`text-xs ${
                      promoMessage.type === 'ok' ? 'text-[#2bffa3]' : 'text-[#ff3860]'
                    }`}
                  >
                    {promoMessage.text}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {cart.length > 0 && step === 'cart' && (
          <div className="space-y-3 border-t border-[rgba(160,170,220,0.16)] bg-[rgba(6,8,18,0.96)] p-6">
            <div className="space-y-1 text-xs text-[#9aa2bd]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">${subtotalUsd.toFixed(2)}</span>
              </div>
              {discountUsd > 0 && (
                <div className="flex justify-between text-[#2bffa3]">
                  <span>Discount ({appliedCode})</span>
                  <span className="tabular-nums">-${discountUsd.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 text-sm font-bold text-white">
                <span>Total</span>
                <div className="text-right">
                  <span className="font-display text-base tabular-nums block">
                    ${totalUsd.toFixed(2)} USD
                  </span>
                  <span className="text-[11px] font-normal text-[#9aa2bd] tabular-nums">
                    ₨{totalPkr.toLocaleString()} PKR
                  </span>
                </div>
              </div>
            </div>

            <CyberButton
              variant="gradient"
              fullWidth
              icon="card"
              price={`$${totalUsd.toFixed(2)}`}
              onClick={() => setStep('checkout')}
            >
              Proceed to Gateway
            </CyberButton>

            <CyberButton
              variant="outline"
              size="sm"
              fullWidth
              icon="arrow"
              iconPosition="right"
              onClick={onClose}
            >
              Continue Shopping
            </CyberButton>
          </div>
        )}
      </aside>
    </div>
  );
}

interface SearchModalProps {
  open: boolean;
  initialQuery: string;
  allItems: CatalogItem[];
  pkrPerUsd: number;
  onClose: () => void;
  onAddToCart: (item: CatalogItem) => void;
  onSelectView: (view: StoreView) => void;
}

export function SearchModal({
  open,
  initialQuery,
  allItems,
  pkrPerUsd,
  onClose,
  onAddToCart,
  onSelectView,
}: SearchModalProps) {
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery, open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matches = allItems.filter(
    (item) =>
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search PlayBeat catalog"
        className="pb-card relative z-10 flex max-h-[75vh] w-full max-w-2xl flex-col overflow-hidden border-[rgba(25,227,243,0.35)]"
      >
        <div className="flex items-center gap-3 border-b border-[rgba(160,170,220,0.16)] p-4">
          <CyberIcon name="search" className="h-5 w-5 text-[#19e3f3]" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subscriptions, games, AI tools, or services..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-[#7882a0] focus:outline-none"
          />
          <CyberButton variant="glass" size="icon" icon="x" aria-label="Close search" onClick={onClose} />
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {matches.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#9aa2bd]">
              No products match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            matches.slice(0, 40).map((item) => {
              const pkr = item.pricePkr ?? Math.round(item.price * pkrPerUsd);
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(160,170,220,0.14)] bg-[rgba(4,5,13,0.7)] p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <ProductThumbnail item={item} variant="mini" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">{item.name}</div>
                      <div className="text-xs text-[#8d95b2] tabular-nums">
                        {item.categoryLabel} · ${item.price.toFixed(2)} (₨{pkr.toLocaleString()})
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <CyberButton
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        onSelectView(item.category);
                        onClose();
                      }}
                    >
                      View
                    </CyberButton>
                    {item.stockStatus !== 'out-of-stock' && (
                      <CyberButton
                        variant="fill"
                        size="sm"
                        icon="cart"
                        onClick={() => {
                          onAddToCart(item);
                        }}
                      >
                        Add
                      </CyberButton>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

interface AccountModalProps {
  open: boolean;
  initialTab: 'signin' | 'signup' | 'profile' | 'library' | 'wishlist';
  onClose: () => void;
  userName: string | null;
  onSignIn: (name: string) => void;
  onLogOut: () => void;
  library: CatalogItem[];
  issuedKeys: IssuedKey[];
  wishlistIds: string[];
  allItems: CatalogItem[];
  onToggleWishlist: (id: string) => void;
  onAddToCart: (item: CatalogItem) => void;
  onGoogleConnected: () => void;
  onOpenAdmin: () => void;
  onOpenDashboard: (authTab?: 'signin' | 'signup') => void;
  onUserAuthenticated?: (token: string, name: string, dashboard: UserDashboardPayload) => void;
}

export function AccountModal({
  open,
  initialTab,
  onClose,
  userName,
  onSignIn,
  onLogOut,
  library,
  issuedKeys,
  wishlistIds,
  allItems,
  onToggleWishlist,
  onAddToCart,
  onGoogleConnected,
  onOpenAdmin,
  onOpenDashboard,
  onUserAuthenticated,
}: AccountModalProps) {
  const [tab, setTab] = useState(initialTab);
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [googleConnecting, setGoogleConnecting] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const oauthPopupRef = useRef<Window | null>(null);
  const oauthPollRef = useRef<number | null>(null);

  const stopOAuthPoll = () => {
    if (oauthPollRef.current !== null) {
      window.clearInterval(oauthPollRef.current);
      oauthPollRef.current = null;
    }
  };

  useEffect(() => {
    setTab(initialTab);
    setDownloadNote(null);
    setGoogleError(null);
    setPasswordInput('');
  }, [initialTab, open]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!oauthPopupRef.current || event.source !== oauthPopupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopOAuthPoll();
        oauthPopupRef.current = null;
        setGoogleConnecting(false);
        setGoogleError(null);
        onGoogleConnected();
        setTab('profile');
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopOAuthPoll();
        oauthPopupRef.current = null;
        setGoogleConnecting(false);
        setGoogleError(event.data?.error || 'Google sign-in failed.');
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      stopOAuthPoll();
    };
  }, [onGoogleConnected]);

  if (!open) return null;

  const wishlistItems = allItems.filter((item) => wishlistIds.includes(item.id));

  const handleFirebaseGoogleSignIn = async () => {
    setGoogleError(null);
    setGoogleConnecting(true);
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
        user?: { name: string };
        dashboard?: UserDashboardPayload;
        error?: string;
      };
      if (res.ok && data.token && data.dashboard && data.user && onUserAuthenticated) {
        onUserAuthenticated(data.token, data.user.name, data.dashboard);
      } else {
        const display = fbUser.displayName || fbUser.email?.split('@')[0] || 'PlayBeat Member';
        onSignIn(display);
      }
      setGoogleConnecting(false);
      setTab('profile');
    } catch (err) {
      setGoogleConnecting(false);
      setGoogleError(err instanceof Error ? err.message : 'Firebase Google sign-in failed.');
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleError(null);
    setGoogleConnecting(true);
    try {
      const res = await fetch('/api/auth/url', { credentials: 'include' });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        await handleFirebaseGoogleSignIn();
        return;
      }
      const popup = window.open(data.url, 'playbeat_google_auth', 'width=560,height=680');
      if (!popup) {
        setGoogleConnecting(false);
        setGoogleError('Allow popups to continue with Google Sign-In.');
        return;
      }
      oauthPopupRef.current = popup;
      stopOAuthPoll();
      oauthPollRef.current = window.setInterval(() => {
        if (!popup.closed) return;
        stopOAuthPoll();
        oauthPopupRef.current = null;
        setGoogleConnecting(false);
        onGoogleConnected();
      }, 500);
    } catch (err) {
      setGoogleConnecting(false);
      setGoogleError(err instanceof Error ? err.message : 'Google Sign-In error.');
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGoogleError(null);
    setGoogleConnecting(true);
    try {
      const endpoint = tab === 'signup' ? '/api/user/register' : '/api/user/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: tab === 'signup' ? nameInput.trim() : undefined,
          email: emailInput.trim(),
          password: passwordInput,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: { name: string };
        dashboard?: UserDashboardPayload;
        error?: string;
      };
      if (!res.ok || !data.token || !data.dashboard || !data.user) {
        throw new Error(data.error || 'Authentication failed.');
      }
      if (onUserAuthenticated) {
        onUserAuthenticated(data.token, data.user.name, data.dashboard);
      } else {
        onSignIn(data.user.name);
      }
      setPasswordInput('');
      setTab('profile');
    } catch (err) {
      setGoogleError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setGoogleConnecting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="PlayBeat Account and Library"
        className="pb-card relative z-10 w-full max-w-xl overflow-hidden border-[rgba(25,227,243,0.35)] p-6"
      >
        <div className="mb-5 flex items-center justify-between border-b border-[rgba(160,170,220,0.16)] pb-4">
          <div className="flex flex-wrap gap-2">
            {!userName && (
              <>
                <button
                  type="button"
                  onClick={() => setTab('signin')}
                  className={`cp-navlink ${tab === 'signin' ? 'active' : ''}`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setTab('signup')}
                  className={`cp-navlink ${tab === 'signup' ? 'active' : ''}`}
                >
                  Sign Up
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`cp-navlink ${tab === 'profile' ? 'active' : ''}`}
            >
              Profile
            </button>
            <button
              type="button"
              onClick={() => setTab('library')}
              className={`cp-navlink ${tab === 'library' ? 'active' : ''}`}
            >
              My Library ({library.length + issuedKeys.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('wishlist')}
              className={`cp-navlink ${tab === 'wishlist' ? 'active' : ''}`}
            >
              Wishlist ({wishlistItems.length})
            </button>
          </div>
          <CyberButton variant="glass" size="icon" icon="x" aria-label="Close modal" onClick={onClose} />
        </div>

        {(tab === 'signin' || tab === 'signup') && !userName ? (
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">
              {tab === 'signin' ? 'Sign In to PlayBeat' : 'Create Your PlayBeat Pass'}
            </h2>
            <p className="text-xs text-[#9aa2bd]">
              Session preview — enter your handle to track digital keys and wishlist items.
            </p>
            {tab === 'signup' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#d7ddf2]">Display Name</label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="NovaRunner"
                  className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3.5 py-2.5 text-sm text-white focus:border-[#19e3f3] focus:outline-none"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#d7ddf2]">Email</label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@playbeat.digital"
                className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3.5 py-2.5 text-sm text-white focus:border-[#19e3f3] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#d7ddf2]">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password (min 6 characters)"
                className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3.5 py-2.5 text-sm text-white focus:border-[#19e3f3] focus:outline-none"
              />
            </div>
            <div className="space-y-3 pt-2">
              {tab === 'signin' ? (
                <CyberButton variant="glass" fullWidth type="submit" icon="lock">
                  Sign In
                </CyberButton>
              ) : (
                <CyberButton variant="fill" fullWidth type="submit" icon="spark">
                  Sign Up
                </CyberButton>
              )}

              <div className="flex items-center gap-3 text-[11px] text-[#7882a0]">
                <div className="h-px flex-1 bg-[rgba(160,170,220,0.16)]" />
                <span>or</span>
                <div className="h-px flex-1 bg-[rgba(160,170,220,0.16)]" />
              </div>

              <button
                type="button"
                disabled={googleConnecting}
                onClick={() => void handleGoogleSignIn()}
                className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[rgba(25,227,243,0.4)] bg-[rgba(255,255,255,0.06)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[rgba(25,227,243,0.14)] disabled:opacity-60 cursor-pointer"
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
                {googleConnecting ? 'Connecting Google…' : 'Continue with Google'}
              </button>

              {googleError && (
                <p className="text-center text-xs text-[#ff8aa1]">{googleError}</p>
              )}
            </div>
          </form>
        ) : tab === 'library' ? (
          <div className="space-y-3 max-h-[55vh] overflow-y-auto">
            {downloadNote && (
              <div className="rounded-xl border border-[rgba(43,255,163,0.4)] bg-[rgba(43,255,163,0.08)] px-4 py-2.5 text-xs text-[#2bffa3]">
                {downloadNote}
              </div>
            )}
            {issuedKeys.map((k, idx) => (
              <div
                key={`${k.sku}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(25,227,243,0.3)] bg-[rgba(4,5,13,0.8)] p-3.5"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white">{k.productName}</div>
                  <div className="font-mono text-xs text-[#19e3f3]">{k.keyCode}</div>
                </div>
                <CyberButton
                  variant="gradient"
                  size="sm"
                  icon="down"
                  onClick={() => {
                    void navigator.clipboard?.writeText(k.keyCode);
                    setDownloadNote(`Copied key ${k.keyCode} for ${k.productName}.`);
                  }}
                >
                  Copy Key
                </CyberButton>
              </div>
            ))}
            {library.length === 0 && issuedKeys.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#9aa2bd]">
                Complete a checkout to unlock digital keys and downloads in your session library.
              </p>
            ) : (
              library.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(160,170,220,0.14)] bg-[rgba(4,5,13,0.75)] p-3.5"
                >
                  <div>
                    <div className="text-sm font-bold text-white">{item.name}</div>
                    <div className="text-xs text-[#8d95b2]">{item.delivery} · Unlocked</div>
                  </div>
                  <CyberButton
                    variant="gradient"
                    size="sm"
                    icon="down"
                    onClick={() =>
                      setDownloadNote(`Prepared digital access bundle for ${item.name}.`)
                    }
                  >
                    Download
                  </CyberButton>
                </div>
              ))
            )}
          </div>
        ) : tab === 'wishlist' ? (
          <div className="space-y-3 max-h-[55vh] overflow-y-auto">
            {wishlistItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#9aa2bd]">
                No items in your wishlist yet. Click the heart button on any product card.
              </p>
            ) : (
              wishlistItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(160,170,220,0.14)] bg-[rgba(4,5,13,0.75)] p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ProductThumbnail item={item} variant="mini" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">{item.name}</div>
                      <div className="text-xs text-[#8d95b2] tabular-nums">
                        ${item.price.toFixed(2)}
                        {item.billingLabel ?? ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.stockStatus !== 'out-of-stock' && (
                      <CyberButton variant="fill" size="sm" icon="cart" onClick={() => onAddToCart(item)}>
                        Add to Cart
                      </CyberButton>
                    )}
                    <CyberButton
                      variant="danger"
                      size="sm"
                      icon="x"
                      onClick={() => onToggleWishlist(item.id)}
                    >
                      Remove
                    </CyberButton>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  {userName ?? 'Guest Preview Profile'}
                </h2>
                <p className="text-xs text-[#9aa2bd]">
                  {userName
                    ? 'Active PlayBeat session · Priority key delivery enabled'
                    : 'Sign in above or explore your session library and wishlist'}
                </p>
              </div>
              <CyberButton variant="neon" size="icon" icon="gear" aria-label="Preferences" onClick={() => setTab('library')} />
            </div>

            <div className="flex flex-wrap gap-3">
              <CyberButton
                variant="dual"
                size="sm"
                icon="user"
                onClick={() => {
                  onClose();
                  onOpenDashboard('signin');
                }}
              >
                Open Account Dashboard
              </CyberButton>
              <CyberButton variant="slide" size="sm" icon="down" onClick={() => setTab('library')}>
                My Library
              </CyberButton>
              <CyberButton
                variant="outline"
                size="sm"
                icon="gear"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
              >
                Admin Console
              </CyberButton>
              {userName && (
                <CyberButton
                  variant="danger"
                  size="sm"
                  icon="out"
                  onClick={() => {
                    onLogOut();
                    setTab('signin');
                  }}
                >
                  Log Out
                </CyberButton>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface ActionModalProps {
  modal: {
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
  } | null;
  onClose: () => void;
  onAddToCart: (item: CatalogItem) => void;
  onConfirmCancelPlan: () => void;
}

export function ActionModal({
  modal,
  onClose,
  onAddToCart,
  onConfirmCancelPlan,
}: ActionModalProps) {
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setSubmittedRef(null);
    setCustomerName('');
    setCustomerEmail('');
    setNotes('');
    setErr(null);
  }, [modal]);

  if (!modal) return null;

  const isCancel = modal.mode === 'cancel-plan';
  const isInquiryForm =
    modal.mode === 'quote' ||
    modal.mode === 'book' ||
    modal.mode === 'support' ||
    modal.mode === 'tournament';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (modal.mode === 'tournament') {
      setSubmittedRef(`PB-TRN-${Math.floor(100 + Math.random() * 899)}`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/services/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: modal.item?.sku || modal.mode,
          serviceName: modal.item?.name || modal.title,
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit inquiry.');
      setSubmittedRef(data.inquiry.id);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Submission failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={modal.title}
        className="pb-card relative z-10 w-full max-w-lg border-[rgba(247,45,209,0.35)] p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">{modal.title}</h2>
            <p className="mt-1 text-xs text-[#9aa2bd]">{modal.subtitle}</p>
          </div>
          <CyberButton variant="glass" size="icon" icon="x" aria-label="Close" onClick={onClose} />
        </div>

        {submittedRef ? (
          <div className="space-y-4 rounded-xl border border-[rgba(43,255,163,0.4)] bg-[rgba(43,255,163,0.08)] p-5 text-center">
            <p className="font-display text-base font-bold text-[#2bffa3]">
              Request Recorded ({submittedRef})
            </p>
            <p className="text-xs text-[#d7ddf2]">
              Your inquiry has been saved on the PlayBeat server for follow-up.
            </p>
            <CyberButton variant="success" size="sm" icon="check" onClick={onClose}>
              Done
            </CyberButton>
          </div>
        ) : isCancel ? (
          <div className="space-y-4">
            <p className="text-sm text-[#d7ddf2]">
              Your PlayBeat All-Access benefits will remain active until the end of this cycle.
            </p>
            <div className="flex flex-wrap gap-3">
              <CyberButton
                variant="danger"
                size="sm"
                icon="x"
                onClick={() => {
                  onConfirmCancelPlan();
                  onClose();
                }}
              >
                Confirm Cancellation
              </CyberButton>
              <CyberButton variant="outline" size="sm" onClick={onClose}>
                Keep Plan
              </CyberButton>
            </div>
          </div>
        ) : isInquiryForm ? (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {modal.mode !== 'tournament' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#d7ddf2]">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3 py-2 text-xs text-white focus:border-[#19e3f3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#d7ddf2]">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3 py-2 text-xs text-white focus:border-[#19e3f3] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#d7ddf2]">
                {modal.mode === 'tournament' ? 'Squad Tag & Region' : 'Project / Inquiry Details'}
              </label>
              <textarea
                rows={3}
                required
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  modal.mode === 'tournament'
                    ? 'e.g. CYBER-5 · NA-West'
                    : 'Share your goals, timeline, or activation question...'
                }
                className="w-full rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.85)] px-3.5 py-2.5 text-sm text-white focus:border-[#19e3f3] focus:outline-none"
              />
            </div>

            {err && (
              <p className="text-xs text-[#ff8aa1]">{err}</p>
            )}

            <div className="flex flex-wrap gap-3">
              <CyberButton variant="dual" size="sm" type="submit" loading={busy} icon="bolt">
                {busy ? 'Sending…' : 'Submit Request'}
              </CyberButton>
              {modal.item && (
                <CyberButton
                  variant="fill"
                  size="sm"
                  icon="cart"
                  onClick={() => {
                    onAddToCart(modal.item!);
                    onClose();
                  }}
                >
                  Add Package to Cart
                </CyberButton>
              )}
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-[rgba(25,227,243,0.3)] bg-[rgba(25,227,243,0.06)] p-4 text-xs text-[#d7ddf2]">
              Interactive preview ready. Add to cart anytime to checkout via Rapid Gateway PKR, PayPal USD, or Manual Transfer.
            </div>
            <div className="flex flex-wrap gap-3">
              {modal.item && modal.item.stockStatus !== 'out-of-stock' && (
                <CyberButton
                  variant="dual"
                  size="sm"
                  icon="bolt"
                  onClick={() => {
                    onAddToCart(modal.item!);
                    onClose();
                  }}
                >
                  Add {modal.item.name} to Cart
                </CyberButton>
              )}
              <CyberButton variant="cyber" size="sm" onClick={onClose}>
                Continue Preview
              </CyberButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
