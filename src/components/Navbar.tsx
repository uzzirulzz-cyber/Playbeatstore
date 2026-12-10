import React, { useState } from 'react';
import { CyberButton } from './CyberButton';
import { CyberIcon, type CyberIconName } from './CyberIcons';
import type { StoreNotification, StoreView } from '../data/catalog';

interface NavbarProps {
  activeView: StoreView;
  onSelectView: (view: StoreView) => void;
  cartCount: number;
  notifications: StoreNotification[];
  onMarkNotificationsRead: () => void;
  onClearNotifications: () => void;
  onOpenSearch: () => void;
  onOpenCart: () => void;
  onOpenAccount: (tab: 'signin' | 'signup' | 'profile' | 'library' | 'wishlist') => void;
  userName: string | null;
}

const NAV_ITEMS: { id: StoreView; label: string; icon: CyberIconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'subscriptions', label: 'Subscriptions', icon: 'renew' },
  { id: 'games', label: 'Games', icon: 'pad' },
  { id: 'ai-tools', label: 'AI Tools', icon: 'chip' },
  { id: 'services', label: 'Services', icon: 'layers' },
];

export function Navbar({
  activeView,
  onSelectView,
  cartCount,
  notifications,
  onMarkNotificationsRead,
  onClearNotifications,
  onOpenSearch,
  onOpenCart,
  onOpenAccount,
  userName,
}: NavbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleToggleNotif = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unreadCount > 0) {
      onMarkNotificationsRead();
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[rgba(160,170,220,0.16)] bg-[rgba(6,8,18,0.88)] backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-5 py-3 lg:px-10">
        <div className="flex flex-wrap items-center gap-3 lg:gap-4">
          <a
            href="#top"
            className="cp-logo"
            onClick={(e) => {
              e.preventDefault();
              onSelectView('home');
            }}
          >
            <CyberIcon name="play-f" filled />
            PLAYBEAT
          </a>

          <span className="hidden h-7 w-px bg-[rgba(160,170,220,0.18)] sm:inline-block" aria-hidden="true" />

          <nav className="flex flex-wrap items-center gap-1.5" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`cp-navlink ${isActive ? 'active' : ''}`}
                >
                  <CyberIcon name={item.icon} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5">
          <CyberButton
            variant="glass"
            size="icon"
            icon="search"
            aria-label="Search storefront"
            onClick={onOpenSearch}
          />

          <CyberButton
            variant="glass"
            size="icon"
            icon="cart"
            badge={cartCount}
            aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
            onClick={onOpenCart}
          />

          <div className="relative">
            <CyberButton
              variant="glass"
              size="icon"
              icon="bell"
              dot={unreadCount > 0}
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
              aria-expanded={notifOpen}
              onClick={handleToggleNotif}
            />

            {notifOpen && (
              <div
                role="region"
                aria-label="Store notifications"
                className="pb-card absolute right-0 mt-3 w-80 p-4 shadow-2xl z-50"
              >
                <div className="mb-3 flex items-center justify-between border-b border-[rgba(160,170,220,0.14)] pb-2.5">
                  <span className="font-display text-xs font-bold tracking-wider text-white">
                    Notifications ({notifications.length})
                  </span>
                  <div className="flex items-center gap-3">
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearNotifications}
                        className="text-xs font-semibold text-[#ff8aa1] hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-[#19e3f3] hover:underline cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
                {notifications.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#9aa2bd]">
                    All caught up — zero notifications.
                  </p>
                ) : (
                  <ul className="space-y-2.5 max-h-72 overflow-y-auto">
                    {notifications.map((note) => (
                      <li
                        key={note.id}
                        className="rounded-lg border border-[rgba(160,170,220,0.12)] bg-[rgba(4,5,13,0.65)] p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{note.title}</span>
                          <span className="text-[11px] text-[#8d95b2] tabular-nums">{note.time}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#9aa2bd] leading-relaxed">{note.detail}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <CyberButton
            variant="glass"
            size="icon"
            icon="user"
            aria-label="Profile and library"
            onClick={() => onOpenAccount('profile')}
          />

          {userName ? (
            <CyberButton
              variant="cyber"
              size="sm"
              icon="user"
              onClick={() => onOpenAccount('profile')}
            >
              {userName}
            </CyberButton>
          ) : (
            <>
              <CyberButton
                variant="glass"
                size="sm"
                icon="lock"
                onClick={() => onOpenAccount('signin')}
              >
                Sign In
              </CyberButton>
              <CyberButton
                variant="dual"
                size="sm"
                onClick={() => onOpenAccount('signup')}
              >
                Sign Up
              </CyberButton>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
