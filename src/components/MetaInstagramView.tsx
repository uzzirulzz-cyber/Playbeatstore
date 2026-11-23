// Meta channel view — Instagram business account (AdminLTE card style).
// Shows the linked @playbeatdigital profile and its media grid with
// captions, likes and comments pulled live from the Graph API.

import { ExternalLink, Instagram, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  fetchMetaInstagram,
  type MetaInstagramMedia,
  type MetaInstagramProfile,
  type MetaInstagramResponse,
} from '../lib/metaApi';

interface MetaInstagramViewProps {
  onShowToast: (msg: string) => void;
}

export function MetaInstagramView({ onShowToast }: MetaInstagramViewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<MetaInstagramProfile | null>(null);
  const [media, setMedia] = useState<MetaInstagramMedia[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMetaInstagram();
      setProfile(data.profile || null);
      setMedia(data.media || []);
      if (!data.connected && data.error) setError(data.error);
      else if (data.mediaError) setError(data.mediaError);
      else setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load Instagram data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-3 gap-4">
        <div className="lte-card md:col-span-2">
          <div className="lte-card-head">
            <div className="lte-card-title">
              <Instagram className="w-4 h-4 text-[#e1306c]" />
              Instagram Business
            </div>
            <div className="lte-card-tools">
              <button type="button" className="lte-btn lte-btn-secondary lte-btn-sm" onClick={() => void load()} disabled={loading}>
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
          <div className="lte-card-body">
            {loading && !profile ? (
              <p className="text-sm text-[#adb5bd]">Loading profile…</p>
            ) : profile ? (
              <div className="flex items-center gap-4 flex-wrap">
                {profile.profile_picture_url && (
                  <img
                    src={profile.profile_picture_url}
                    alt={profile.username}
                    className="w-16 h-16 rounded-full border-2 border-[#e1306c] object-cover"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div className="space-y-1 min-w-0">
                  <p className="text-lg font-extrabold text-white">
                    @{profile.username}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#e3e8f2]">
                    <span>
                      <span className="font-mono font-bold text-[#ffd958]">{profile.followers_count ?? 0}</span> followers
                    </span>
                    <span>
                      <span className="font-mono font-bold text-[#ffd958]">{profile.media_count ?? 0}</span> posts
                    </span>
                  </div>
                  {profile.biography && <p className="text-xs text-[#adb5bd] max-w-md">{profile.biography}</p>}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#fca5a5]">
                {error || 'No Instagram Business account is linked to the Playbeat Digital page yet.'}
              </p>
            )}
          </div>
        </div>

        <div className="lte-card">
          <div className="lte-card-head">
            <div className="lte-card-title">Channel status</div>
          </div>
          <div className="lte-card-body space-y-2 text-xs text-[#e3e8f2]">
            <div className="flex items-center justify-between">
              <span>Graph API connection</span>
              {profile ? (
                <span className="lte-badge lte-badge-success">Connected</span>
              ) : (
                <span className="lte-badge lte-badge-warning">Not linked</span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span>Content publish rights</span>
              <span className="lte-badge lte-badge-primary">Granted</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Comment + message management</span>
              <span className="lte-badge lte-badge-primary">Granted</span>
            </div>
            <p className="text-[11px] text-[#adb5bd] pt-1">
              Linked through the Facebook Page Playbeat Digital. Convert the Instagram profile to a Business
              account and link it in Page settings to unlock DMs in this panel.
            </p>
          </div>
        </div>
      </div>

      <div className="lte-card">
        <div className="lte-card-head">
          <div className="lte-card-title">Recent posts ({media.length})</div>
        </div>
        <div className="lte-card-body">
          {loading && media.length === 0 ? (
            <p className="text-sm text-[#adb5bd]">Loading media…</p>
          ) : media.length === 0 ? (
            <p className="text-sm text-[#adb5bd]">{error || 'No media found.'}</p>
          ) : (
            <div className="lte-ig-grid">
              {media.map((m) => (
                <a
                  key={m.id}
                  className="lte-ig-tile"
                  href={m.permalink || '#'}
                  target="_blank"
                  rel="noreferrer"
                  title={m.caption || 'Instagram post'}
                >
                  <img
                    src={m.media_type === 'VIDEO' ? m.thumbnail_url || m.media_url : m.media_url}
                    alt={m.caption ? m.caption.slice(0, 60) : 'Instagram media'}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                  <div className="lte-ig-stats">
                    <span>♥ {m.like_count ?? 0}</span>
                    <span>💬 {m.comments_count ?? 0}</span>
                    <span className="ml-auto uppercase">{m.media_type === 'VIDEO' ? '▶' : m.media_type === 'CAROUSEL_ALBUM' ? '⊞' : ''}</span>
                  </div>
                </a>
              ))}
            </div>
          )}
          <div className="mt-4">
            <button
              type="button"
              className="lte-btn lte-btn-secondary lte-btn-sm"
              onClick={() => {
                void navigator.clipboard?.writeText('https://www.instagram.com/playbeatdigital/').then(() =>
                  onShowToast('Instagram profile URL copied.'),
                );
              }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              instagram.com/playbeatdigital
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
