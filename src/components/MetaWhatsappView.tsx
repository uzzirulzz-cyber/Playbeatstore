// Meta channel view — WhatsApp Business (AdminLTE card style).
// Reports the live state of the WhatsApp Cloud API connection: token
// permissions granted, WABA assignment, phone numbers and message
// templates when available, with honest setup guidance when it is not.

import { MessageCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { fetchMetaWhatsapp, type MetaWaba } from '../lib/metaApi';

interface MetaWhatsappViewProps {
  onShowToast: (msg: string) => void;
}

const STEPS = [
  'Meta Business Settings → Users → System users → open the Conversions API system user.',
  'Assign assets → add the WhatsApp Business Account (WABA) and the Playbeat Digital page.',
  'Grant whatsapp_business_messaging and whatsapp_business_management (already granted on this token).',
  'This panel then lists phone numbers, templates and conversations automatically.',
];

export function MetaWhatsappView({ onShowToast }: MetaWhatsappViewProps) {
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [waba, setWaba] = useState<MetaWaba | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [note, setNote] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMetaWhatsapp();
      setConnected(data.connected);
      setWaba(data.waba || null);
      setPermissions(data.permissions || []);
      setNote(data.note);
      if (data.error) setError(data.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load WhatsApp data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <div className="lte-card">
        <div className="lte-card-head">
          <div className="lte-card-title">
            <MessageCircle className="w-4 h-4 text-[#25d366]" />
            WhatsApp Business Cloud API
          </div>
          <div className="lte-card-tools">
            <button type="button" className="lte-btn lte-btn-secondary lte-btn-sm" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
        <div className="lte-card-body space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#e3e8f2]">Cloud API connection</span>
            {loading ? (
              <span className="lte-badge lte-badge-info">Checking…</span>
            ) : connected ? (
              <span className="lte-badge lte-badge-success">Connected</span>
            ) : (
              <span className="lte-badge lte-badge-warning">WABA not assigned</span>
            )}
          </div>
          {waba && (
            <>
              <div className="rounded-lg bg-[#23282d] border border-[#4b545c] p-3 space-y-1">
                <p className="text-sm font-extrabold text-white">{waba.name || waba.id}</p>
                <p className="text-xs text-[#adb5bd]">
                  Review: {waba.account_review_status || '—'} · Messaging tier: {waba.messaging_limit_tier || '—'}
                </p>
              </div>
              {waba.phoneNumbers && waba.phoneNumbers.length > 0 && (
                <div>
                  <p className="text-xs font-extrabold text-[#adb5bd] uppercase mb-1.5">Phone numbers</p>
                  {waba.phoneNumbers.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-sm text-[#e3e8f2] py-1">
                      <span className="font-mono">{p.display_phone_number || p.id}</span>
                      <span className="lte-badge lte-badge-primary">{p.verified_name || 'WhatsApp number'}</span>
                    </div>
                  ))}
                </div>
              )}
              {waba.templates && waba.templates.length > 0 && (
                <div>
                  <p className="text-xs font-extrabold text-[#adb5bd] uppercase mb-1.5">Message templates</p>
                  <div className="flex flex-wrap gap-1.5">
                    {waba.templates.map((t) => (
                      <span
                        key={t.name}
                        className={`lte-badge ${t.status === 'APPROVED' ? 'lte-badge-success' : 'lte-badge-warning'}`}
                      >
                        {t.name} · {t.status}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
          {!connected && note && <p className="text-xs text-[#ffd958] leading-relaxed">{note}</p>}
          {!note && error && <p className="text-xs text-[#fca5a5]">{error}</p>}
        </div>
      </div>

      <div className="space-y-4">
        <div className="lte-card">
          <div className="lte-card-head">
            <div className="lte-card-title">
              <ShieldCheck className="w-4 h-4 text-[#25d366]" />
              Token permissions on this system user
            </div>
          </div>
          <div className="lte-card-body">
            {permissions.length === 0 ? (
              <p className="text-sm text-[#adb5bd]">
                {loading ? 'Checking token…' : 'No WhatsApp permissions detected on the configured token.'}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {permissions.map((p) => (
                  <span key={p} className="lte-badge lte-badge-success">
                    ✓ {p}
                  </span>
                ))}
              </div>
            )}
            <p className="text-[11px] text-[#adb5bd] mt-3">
              The WhatsApp Business permissions are already granted on the Meta token — only the WABA asset
              assignment is pending on Meta's side.
            </p>
          </div>
        </div>

        <div className="lte-card">
          <div className="lte-card-head">
            <div className="lte-card-title">Finish the WhatsApp connection</div>
          </div>
          <div className="lte-card-body">
            <ol className="text-xs text-[#e3e8f2] space-y-2 list-decimal list-inside">
              {STEPS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <button
              type="button"
              className="lte-btn lte-btn-secondary lte-btn-sm mt-3"
              onClick={() => {
                void navigator.clipboard?.writeText('https://business.facebook.com/latest/settings').then(() =>
                  onShowToast('Meta Business Settings link copied.'),
                );
              }}
            >
              Copy Business Settings link
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
