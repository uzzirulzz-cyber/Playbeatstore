import { useEffect } from 'react';
import type { AnalyticsEventType, PublicStoreConfig } from '../types/store';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    adsbygoogle?: unknown[];
  }
}

export function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

const SESSION_KEY_STORAGE = 'pb_session_key_v1';

function getSessionKey(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY_STORAGE);
    if (existing) return existing;
    const created = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.sessionStorage.setItem(SESSION_KEY_STORAGE, created);
    return created;
  } catch {
    return 'sess_preview';
  }
}

export function trackAnalyticsEvent(params: {
  type: AnalyticsEventType;
  label: string;
  path?: string;
  categoryLabel?: string;
  valueUsd?: number;
}): void {
  const payload = {
    type: params.type,
    label: params.label,
    path: params.path || window.location.pathname || '/',
    sessionKey: getSessionKey(),
    categoryLabel: params.categoryLabel,
    valueUsd: params.valueUsd,
  };

  if (typeof window.gtag === 'function') {
    try {
      window.gtag('event', params.type, {
        event_category: params.categoryLabel || 'storefront',
        event_label: params.label,
        value: params.valueUsd,
      });
    } catch {
      // Ignore client gtag errors
    }
  }

  void fetch('/api/analytics/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // Ignore background telemetry network errors
  });
}

export function useGoogleScripts(config: PublicStoreConfig, activeSurface: 'storefront' | 'admin'): void {
  const gaId = config.analytics?.enabled ? config.analytics.measurementId : '';
  const adsenseClient = activeSurface === 'storefront' && config.adsense?.enabled
    ? config.adsense.clientId
    : '';

  useEffect(() => {
    if (!gaId || !/^G-[A-Z0-9]{4,16}$/i.test(gaId)) return;
    const scriptId = 'pb-ga4-script';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(s);
    }

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { send_page_view: true });
  }, [gaId]);

  useEffect(() => {
    if (!adsenseClient || !/^ca-pub-\d{10,20}$/.test(adsenseClient)) return;
    const scriptId = 'pb-adsense-script';
    if (document.getElementById(scriptId)) return;
    const s = document.createElement('script');
    s.id = scriptId;
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClient)}`;
    document.head.appendChild(s);
  }, [adsenseClient]);
}
