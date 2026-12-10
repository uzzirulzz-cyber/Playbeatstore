import React from 'react';

export type CyberIconName =
  | 'arrow'
  | 'plane'
  | 'rocket'
  | 'bolt'
  | 'spark'
  | 'home'
  | 'renew'
  | 'pad'
  | 'chip'
  | 'layers'
  | 'cart'
  | 'user'
  | 'card'
  | 'search'
  | 'bell'
  | 'heart'
  | 'down'
  | 'check'
  | 'play'
  | 'play-f'
  | 'star'
  | 'out'
  | 'gear'
  | 'lock'
  | 'tag'
  | 'x'
  | 'back'
  | 'chat'
  | 'spin'
  | 'shield'
  | 'chart'
  | 'clock';

export function CyberSprite() {
  return (
    <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
      <symbol id="i-arrow" viewBox="0 0 24 24">
        <path d="M4 12h16M14 6l6 6-6 6" />
      </symbol>
      <symbol id="i-plane" viewBox="0 0 24 24">
        <path d="M21 3 3 10.5l7 2.5 2.5 7z" />
        <path d="m10 13 11-10" />
      </symbol>
      <symbol id="i-rocket" viewBox="0 0 24 24">
        <path d="M5 19c-1 .5-2 1.5-2 2 .5 0 1.5-1 2-2zm1-4 3 3M14 4c3-1 6-1 6-1s0 3-1 6l-6 6-5-5z" />
        <circle cx="15" cy="9" r="1.3" />
      </symbol>
      <symbol id="i-bolt" viewBox="0 0 24 24">
        <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
      </symbol>
      <symbol id="i-spark" viewBox="0 0 24 24">
        <path d="M12 2c.6 5 2.2 8 8 10-5.8 2-7.4 5-8 10-.6-5-2.2-8-8-10 5.8-2 7.4-5 8-10z" />
      </symbol>
      <symbol id="i-home" viewBox="0 0 24 24">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 10v10h14V10" />
        <path d="M10 20v-5h4v5" />
      </symbol>
      <symbol id="i-renew" viewBox="0 0 24 24">
        <path d="M20.5 12a8.5 8.5 0 1 1-2.5-6" />
        <path d="M20.5 4v4.5H16" />
      </symbol>
      <symbol id="i-pad" viewBox="0 0 24 24">
        <rect x="2.5" y="7.5" width="19" height="10.5" rx="5" />
        <path d="M7 11v3.5M5.25 12.75h3.5" />
        <circle cx="15.5" cy="11.5" r="1" />
        <circle cx="18" cy="14" r="1" />
      </symbol>
      <symbol id="i-chip" viewBox="0 0 24 24">
        <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
        <rect x="10" y="10" width="4" height="4" />
        <path d="M9 2.5v4M15 2.5v4M9 17.5v4M15 17.5v4M2.5 9h4M2.5 15h4M17.5 9h4M17.5 15h4" />
      </symbol>
      <symbol id="i-layers" viewBox="0 0 24 24">
        <path d="m12 3-9.5 4.7L12 12.4l9.5-4.7z" />
        <path d="m2.5 12.2 9.5 4.7 9.5-4.7" />
        <path d="m2.5 16.4 9.5 4.7 9.5-4.7" />
      </symbol>
      <symbol id="i-cart" viewBox="0 0 24 24">
        <circle cx="9.3" cy="20" r="1.5" />
        <circle cx="17" cy="20" r="1.5" />
        <path d="M3 3.5h2.2l2.5 11.8a1.2 1.2 0 0 0 1.2 1h7.9a1.2 1.2 0 0 0 1.2-.9L20.5 8H6.2" />
      </symbol>
      <symbol id="i-user" viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 20.5c.8-4 4-6 7.5-6s6.7 2 7.5 6" />
      </symbol>
      <symbol id="i-card" viewBox="0 0 24 24">
        <rect x="2.5" y="5" width="19" height="14.5" rx="2.5" />
        <path d="M2.5 10h19" />
        <path d="M6.5 15h4" />
      </symbol>
      <symbol id="i-search" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 5 5" />
      </symbol>
      <symbol id="i-bell" viewBox="0 0 24 24">
        <path d="M6 9.5a6 6 0 0 1 12 0c0 4.8 1.8 5.8 1.8 5.8H4.2S6 14.3 6 9.5" />
        <path d="M10.4 19.5a1.9 1.9 0 0 0 3.2 0" />
      </symbol>
      <symbol id="i-heart" viewBox="0 0 24 24">
        <path d="M12 20.3C6.2 16.2 3.2 12.7 3.2 9.2a4.9 4.9 0 0 1 8.8-3 4.9 4.9 0 0 1 8.8 3c0 3.5-3 7-8.8 11.1z" />
      </symbol>
      <symbol id="i-down" viewBox="0 0 24 24">
        <path d="M12 3.5V15M6.5 10l5.5 5.5L17.5 10" />
        <path d="M4 20h16" />
      </symbol>
      <symbol id="i-check" viewBox="0 0 24 24">
        <path d="m4.5 12.5 5 5L19.5 7" />
      </symbol>
      <symbol id="i-play" viewBox="0 0 24 24">
        <path d="M7.5 5v14l11-7z" />
      </symbol>
      <symbol id="i-play-f" viewBox="0 0 24 24">
        <path d="M7.5 5v14l11-7z" />
      </symbol>
      <symbol id="i-star" viewBox="0 0 24 24">
        <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" />
      </symbol>
      <symbol id="i-out" viewBox="0 0 24 24">
        <path d="M9.5 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20h4" />
        <path d="M14 8l4 4-4 4M18 12H9" />
      </symbol>
      <symbol id="i-gear" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 2.8v2.7M12 18.5v2.7M2.8 12h2.7M18.5 12h2.7M5.4 5.4l1.9 1.9M16.7 16.7l1.9 1.9M18.6 5.4l-1.9 1.9M7.3 16.7l-1.9 1.9" />
      </symbol>
      <symbol id="i-lock" viewBox="0 0 24 24">
        <rect x="5" y="10.8" width="14" height="9.7" rx="2" />
        <path d="M8.5 10.8V7.7a3.5 3.5 0 0 1 7 0v3.1" />
        <path d="M12 14.5v2.5" />
      </symbol>
      <symbol id="i-tag" viewBox="0 0 24 24">
        <path d="M3.5 11V3.5H11L20.5 13 13 20.5z" />
        <circle cx="7.5" cy="7.5" r="1.4" />
      </symbol>
      <symbol id="i-x" viewBox="0 0 24 24">
        <path d="M6 6l12 12M18 6 6 18" />
      </symbol>
      <symbol id="i-back" viewBox="0 0 24 24">
        <path d="M14.5 5.5 8 12l6.5 6.5" />
      </symbol>
      <symbol id="i-chat" viewBox="0 0 24 24">
        <path d="M3.5 4.5h17v11h-8l-4.5 3.8v-3.8h-4.5z" />
      </symbol>
      <symbol id="i-spin" viewBox="0 0 24 24">
        <path d="M12 3a9 9 0 1 0 9 9" />
      </symbol>
      <symbol id="i-shield" viewBox="0 0 24 24">
        <path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z" />
      </symbol>
      <symbol id="i-chart" viewBox="0 0 24 24">
        <path d="M5 20V12M12 20V6M19 20v-9" />
        <path d="M3 20h18" />
      </symbol>
      <symbol id="i-clock" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </symbol>
    </svg>
  );
}

interface CyberIconProps {
  name: CyberIconName;
  className?: string;
  filled?: boolean;
}

export function CyberIcon({ name, className = '', filled = false }: CyberIconProps) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <use href={`#i-${name}`} />
    </svg>
  );
}
