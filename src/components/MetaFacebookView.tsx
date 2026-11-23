// Meta channel view — Facebook Page + Messenger inbox (AdminLTE card style).
// Lists the Playbeat Digital page and its Messenger conversations, and lets
// the admin reply directly via the Messenger Send API.

import { Facebook, MessageSquare, RefreshCw, Send, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchMetaFacebook,
  sendMessengerReply,
  type MetaConversation,
  type MetaFacebookResponse,
  type MetaPageInfo,
} from '../lib/metaApi';

interface MetaFacebookViewProps {
  onShowToast: (msg: string) => void;
}

function timeAgo(iso: string | null): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function MetaFacebookView({ onShowToast }: MetaFacebookViewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(true);
  const [page, setPage] = useState<MetaPageInfo | null>(null);
  const [conversations, setConversations] = useState<MetaConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMetaFacebook();
      setConnected(data.connected);
      setPage(data.page || null);
      setConversations(data.conversations || []);
      if (!data.connected && data.error) setError(data.error);
      else if (data.inboxError) setError(data.inboxError);
      else setError(null);
      if (data.conversations && data.conversations.length > 0) {
        setSelectedId((cur) => cur || data.conversations![0].id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load Facebook data.');
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [selectedId, conversations]);

  const selected = conversations.find((c) => c.id === selectedId) || null;

  const handleReply = async () => {
    if (!selected || !replyText.trim() || !selected.customer.id) return;
    setSending(true);
    try {
      const res = await sendMessengerReply(selected.customer.id, replyText.trim());
      if (res.ok) {
        onShowToast(`Reply sent to ${selected.customer.name}.`);
        setReplyText('');
        await load();
      } else {
        onShowToast(res.error || 'Messenger send failed.');
      }
    } catch (e) {
      onShowToast(e instanceof Error ? e.message : 'Reply failed.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-[340px_1fr] gap-4 items-start">
      {/* Left: page card + conversation list */}
      <div className="space-y-4">
        <div className="lte-card">
          <div className="lte-card-head">
            <div className="lte-card-title">
              <Facebook className="w-4 h-4 text-[#1877f2]" />
              Facebook Page
            </div>
            <div className="lte-card-tools">
              <button type="button" className="lte-btn lte-btn-secondary lte-btn-sm" onClick={() => void load()} disabled={loading}>
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
          <div className="lte-card-body">
            {loading && !page ? (
              <p className="text-sm text-[#adb5bd]">Loading page…</p>
            ) : page ? (
              <div className="space-y-1.5 text-sm">
                <p className="font-extrabold text-white">{page.name}</p>
                <p className="text-xs text-[#adb5bd]">{page.category || 'Business'}</p>
                <p className="text-xs text-[#e3e8f2]">
                  <span className="font-mono text-[#ffd958]">{page.fan_count ?? 0}</span> page fans
                </p>
                {page.link && (
                  <a href={page.link} target="_blank" rel="noreferrer" className="text-xs font-bold text-[#8ec2ff] underline">
                    Open on facebook.com ↗
                  </a>
                )}
                <div className="pt-1">
                  {connected ? (
                    <span className="lte-badge lte-badge-success">Connected · Graph API v23.0</span>
                  ) : (
                    <span className="lte-badge lte-badge-danger">Disconnected</span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#fca5a5]">{error || 'Page unavailable.'}</p>
            )}
          </div>
        </div>

        <div className="lte-card">
          <div className="lte-card-head">
            <div className="lte-card-title">
              <MessageSquare className="w-4 h-4 text-[#1877f2]" />
              Messenger Inbox
              <span className="lte-badge lte-badge-primary">{conversations.length}</span>
            </div>
          </div>
          <div className="lte-card-body !py-2.5">
            {loading && conversations.length === 0 ? (
              <p className="text-sm text-[#adb5bd] px-1 py-2">Loading conversations…</p>
            ) : conversations.length === 0 ? (
              <p className="text-sm text-[#adb5bd] px-1 py-2">
                No Messenger conversations yet. When customers message the page, threads appear here.
              </p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left rounded-lg px-3 py-2.5 mb-1.5 border cursor-pointer transition-colors ${
                    selectedId === c.id
                      ? 'bg-[#007bff22] border-[#007bff77]'
                      : 'bg-transparent border-transparent hover:bg-[#ffffff0d]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-white truncate">{c.customer.name}</span>
                    <span className="text-[10px] text-[#adb5bd] whitespace-nowrap">{timeAgo(c.updatedTime)}</span>
                  </div>
                  <p className="text-xs text-[#adb5bd] truncate mt-0.5">{c.snippet || `${c.messageCount} messages`}</p>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Right: selected thread + reply */}
      <div className="lte-card">
        <div className="lte-card-head">
          <div className="lte-card-title">
            <Users className="w-4 h-4 text-[#1877f2]" />
            {selected ? selected.customer.name : 'Conversation'}
          </div>
          {selected && (
            <div className="lte-card-tools">
              <span className="lte-badge lte-badge-info">{selected.messageCount} messages</span>
            </div>
          )}
        </div>
        <div className="lte-card-body">
          {!selected ? (
            <p className="text-sm text-[#adb5bd]">Select a conversation to read and reply.</p>
          ) : (
            <>
              <div className="lte-thread" ref={threadRef}>
                {selected.messages.length === 0 ? (
                  <p className="text-sm text-[#adb5bd]">No messages could be loaded for this thread.</p>
                ) : (
                  selected.messages.map((m) => {
                    const fromPage = m.fromId === page?.id;
                    return (
                      <div key={m.id} className={`lte-msg ${fromPage ? 'lte-msg-us' : 'lte-msg-them'}`}>
                        <div>{m.attachment ? '📎 Attachment' : m.text}</div>
                        <div className="lte-msg-time">
                          {fromPage ? 'Playbeat Digital' : m.fromName || selected.customer.name} ·{' '}
                          {new Date(m.createdAt).toLocaleString()}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="flex items-center gap-2 mt-4">
                <input
                  className="lte-msg-input"
                  placeholder="Type a reply as Playbeat Digital…"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) void handleReply();
                  }}
                  disabled={sending}
                />
                <button
                  type="button"
                  className="lte-btn"
                  onClick={() => void handleReply()}
                  disabled={sending || !replyText.trim()}
                >
                  <Send className="w-3.5 h-3.5" />
                  {sending ? 'Sending…' : 'Send'}
                </button>
              </div>
              <p className="text-[11px] text-[#adb5bd] mt-2">
                Replies use the Messenger Send API with the Playbeat Digital page token. Meta allows free-form
                replies within the 24-hour customer message window.
              </p>
            </>
          )}
          {error && <p className="text-xs text-[#fca5a5] mt-3">{error}</p>}
        </div>
      </div>
    </div>
  );
}
