import React, { useState } from 'react';
import type { CatalogItem } from '../data/catalog';

interface ProductThumbnailProps {
  item: CatalogItem;
  variant?: 'card' | 'mini';
  topRightSlot?: React.ReactNode;
}

type BrandTheme = {
  id: string;
  spotlight: string;
  ring: string;
  tag: string;
  backdropImg?: string;
};

function resolveBrandTheme(item: CatalogItem): BrandTheme {
  const name = item.name.toLowerCase();
  const id = item.id.toLowerCase();
  const cat = item.categoryLabel.toLowerCase();

  if (id.includes('netflix') || name.includes('netflix')) {
    return {
      id: 'netflix',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(229,9,20,0.42), rgba(20,6,12,0.92) 70%)',
      ring: 'rgba(229,9,20,0.45)',
      tag: '4K UHD',
    };
  }
  if (id.includes('youtube') || name.includes('youtube')) {
    return {
      id: 'youtube',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(255,0,51,0.36), rgba(14,7,18,0.94) 72%)',
      ring: 'rgba(255,45,85,0.45)',
      tag: 'AD-FREE',
    };
  }
  if (id.includes('prime-video') || name.includes('prime video')) {
    return {
      id: 'prime',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(0,168,225,0.4), rgba(5,14,34,0.94) 72%)',
      ring: 'rgba(0,168,225,0.45)',
      tag: 'PRIME',
    };
  }
  if (id.includes('chatgpt') || name.includes('chatgpt')) {
    return {
      id: 'chatgpt',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(16,163,127,0.38), rgba(6,18,24,0.94) 72%)',
      ring: 'rgba(25,227,243,0.45)',
      tag: 'GPT PRO',
    };
  }
  if (id.includes('capcut') || name.includes('capcut')) {
    return {
      id: 'capcut',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(148,163,184,0.28), rgba(9,12,24,0.96) 72%)',
      ring: 'rgba(25,227,243,0.35)',
      tag: 'PRO EDIT',
    };
  }
  if (name.includes('xbox') || id.includes('xbox')) {
    return {
      id: 'xbox',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(22,163,74,0.42), rgba(5,16,12,0.92) 72%)',
      ring: 'rgba(34,197,94,0.45)',
      tag: 'XBOX',
      backdropImg: '/src/assets/images/cat_console_pass_1795024332006.jpg',
    };
  }
  if (name.includes('playstation') || name.includes('psn')) {
    return {
      id: 'playstation',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(37,99,235,0.44), rgba(6,12,32,0.92) 72%)',
      ring: 'rgba(59,130,246,0.48)',
      tag: 'PSN',
      backdropImg: '/src/assets/images/cat_console_pass_1795024332006.jpg',
    };
  }
  if (name.includes('nintendo')) {
    return {
      id: 'nintendo',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(230,0,18,0.38), rgba(16,8,20,0.92) 72%)',
      ring: 'rgba(244,63,94,0.45)',
      tag: 'SWITCH',
      backdropImg: '/src/assets/images/cat_console_pass_1795024332006.jpg',
    };
  }
  if (
    name.includes('microsoft') ||
    name.includes('windows') ||
    name.includes('office')
  ) {
    return {
      id: 'microsoft',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(0,164,239,0.36), rgba(6,14,34,0.92) 72%)',
      ring: 'rgba(56,189,248,0.45)',
      tag: 'RETAIL KEY',
      backdropImg: '/src/assets/images/cat_software_cards_1795024408469.jpg',
    };
  }
  if (name.includes('spotify')) {
    return {
      id: 'spotify',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(29,185,84,0.4), rgba(5,16,12,0.94) 72%)',
      ring: 'rgba(29,185,84,0.45)',
      tag: 'HIFI',
    };
  }
  if (
    name.includes('vpn') ||
    name.includes('kaspersky') ||
    name.includes('bitdefender') ||
    cat.includes('security')
  ) {
    return {
      id: 'security',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(25,227,243,0.36), rgba(6,14,30,0.94) 72%)',
      ring: 'rgba(25,227,243,0.45)',
      tag: 'SHIELD',
      backdropImg: '/src/assets/images/cat_software_cards_1795024408469.jpg',
    };
  }
  if (cat.includes('live tv') || name.includes('playbeat tv')) {
    return {
      id: 'livetv',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(247,45,209,0.38), rgba(10,10,30,0.94) 72%)',
      ring: 'rgba(247,45,209,0.45)',
      tag: '4K LIVE',
    };
  }
  if (cat.includes('gift') || name.includes('steam wallet') || name.includes('gift card')) {
    return {
      id: 'giftcard',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(255,138,31,0.34), rgba(10,14,32,0.92) 72%)',
      ring: 'rgba(255,138,31,0.45)',
      tag: 'WALLET',
      backdropImg: '/src/assets/images/cat_software_cards_1795024408469.jpg',
    };
  }
  if (item.category === 'games') {
    return {
      id: 'pcgame',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(25,227,243,0.34), rgba(10,10,28,0.92) 72%)',
      ring: 'rgba(25,227,243,0.4)',
      tag: item.badgeText || 'GLOBAL KEY',
      backdropImg: '/src/assets/images/cat_pc_keys_1795024331948.jpg',
    };
  }
  if (item.category === 'ai-tools') {
    return {
      id: 'aistudio',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(192,38,255,0.4), rgba(8,10,28,0.94) 72%)',
      ring: 'rgba(247,45,209,0.45)',
      tag: 'AI SUITE',
    };
  }
  if (item.category === 'services') {
    return {
      id: 'service',
      spotlight: 'radial-gradient(circle at 50% 45%, rgba(31,107,255,0.36), rgba(6,10,24,0.94) 72%)',
      ring: 'rgba(25,227,243,0.38)',
      tag: item.badgeText || 'PRO SERVICE',
      backdropImg: item.imageUrl,
    };
  }
  return {
    id: 'playbeat',
    spotlight: 'radial-gradient(circle at 50% 45%, rgba(247,45,209,0.38), rgba(8,10,28,0.94) 72%)',
    ring: 'rgba(247,45,209,0.45)',
    tag: 'BUNDLE',
  };
}

function BrandVectorMark({ themeId, letter }: { themeId: string; letter: string }) {
  switch (themeId) {
    case 'netflix':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_22px_rgba(229,9,20,0.65)]" aria-hidden="true">
          <path d="M16 10h11v44l-11-2V10z" fill="#b1060f" />
          <path d="M37 10h11v44l-11-2V10z" fill="#b1060f" />
          <path d="M16 10h11l21 44H37L16 10z" fill="#e50914" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_22px_rgba(255,0,51,0.6)]" aria-hidden="true">
          <rect x="6" y="15" width="52" height="34" rx="10" fill="#ff0033" />
          <polygon points="27,24 27,40 42,32" fill="#ffffff" />
        </svg>
      );
    case 'prime':
      return (
        <svg viewBox="0 0 120 64" className="h-14 w-28 drop-shadow-[0_6px_18px_rgba(0,168,225,0.55)]" aria-hidden="true">
          <text
            x="60"
            y="29"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="Exo 2, sans-serif"
            fontWeight="700"
            fontSize="18"
            letterSpacing="-0.5"
          >
            prime video
          </text>
          <path
            d="M34 40c14 10 38 10 52-1"
            fill="none"
            stroke="#00a8e1"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M81 36l7 2-3 7"
            fill="none"
            stroke="#00a8e1"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'chatgpt':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_20px_rgba(25,227,243,0.45)]" aria-hidden="true">
          <g fill="none" stroke="#e6fffa" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="32" cy="32" r="9" />
            <path d="M32 11a9 9 0 0 1 9 9v10" />
            <path d="M50 21a9 9 0 0 1-4.5 12.3l-8.6 5" />
            <path d="M50 43a9 9 0 0 1-12.3 4.5l-8.6-5" />
            <path d="M32 53a9 9 0 0 1-9-9V34" />
            <path d="M14 43a9 9 0 0 1 4.5-12.3l8.6-5" />
            <path d="M14 21a9 9 0 0 1 12.3-4.5l8.6 5" />
          </g>
        </svg>
      );
    case 'capcut':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_20px_rgba(255,255,255,0.28)]" aria-hidden="true">
          <path d="M15 20l26 14-26 10V36l13-4-13-4v-8z" fill="#ffffff" />
          <path d="M49 20L23 34l26 10v-8l-13-4 13-4v-8z" fill="#e2e8f0" opacity="0.92" />
        </svg>
      );
    case 'xbox':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_24px_rgba(22,163,74,0.65)]" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#16a34a" />
          <path
            d="M19 19c6 4 11 10 13 13-5 5-11 11-15 16M45 19c-6 4-11 10-13 13 5 5 11 11 15 16"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
        </svg>
      );
    case 'microsoft':
      return (
        <svg viewBox="0 0 64 64" className="h-13 w-13 drop-shadow-[0_8px_22px_rgba(0,164,239,0.45)]" aria-hidden="true">
          <rect x="11" y="11" width="19" height="19" rx="2" fill="#f25022" />
          <rect x="34" y="11" width="19" height="19" rx="2" fill="#7fba00" />
          <rect x="11" y="34" width="19" height="19" rx="2" fill="#00a4ef" />
          <rect x="34" y="34" width="19" height="19" rx="2" fill="#ffb900" />
        </svg>
      );
    case 'playstation':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_22px_rgba(59,130,246,0.6)]" aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="12" fill="rgba(37,99,235,0.28)" stroke="#60a5fa" strokeWidth="2" />
          <text
            x="32"
            y="39"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="Orbitron, sans-serif"
            fontWeight="800"
            fontSize="20"
          >
            PS
          </text>
        </svg>
      );
    case 'nintendo':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_20px_rgba(244,63,94,0.55)]" aria-hidden="true">
          <path d="M16 14h11v36H16a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z" fill="#ef4444" />
          <path d="M37 14h11a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H37V14z" fill="none" stroke="#ffffff" strokeWidth="3" />
          <circle cx="17" cy="25" r="3.5" fill="#ffffff" />
          <circle cx="46" cy="37" r="3.5" fill="#ffffff" />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_22px_rgba(29,185,84,0.6)]" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#1db954" />
          <path d="M20 26c8-3 18-2 25 2M22 33c7-2 15-1 21 2M24 40c5-1.5 11-1 16 1.5" fill="none" stroke="#04120a" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'security':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_22px_rgba(25,227,243,0.55)]" aria-hidden="true">
          <path d="M32 10l18 7v15c0 12-7.5 19.5-18 23-10.5-3.5-18-11-18-23V17l18-7z" fill="rgba(25,227,243,0.16)" stroke="#19e3f3" strokeWidth="2.5" />
          <path d="M24 32l5.5 5.5L41 26" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'livetv':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_22px_rgba(247,45,209,0.55)]" aria-hidden="true">
          <rect x="10" y="16" width="44" height="30" rx="6" fill="rgba(247,45,209,0.18)" stroke="#f72dd1" strokeWidth="2.4" />
          <polygon points="27,24 27,38 40,31" fill="#19e3f3" />
          <path d="M22 50h20" stroke="#19e3f3" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'aistudio':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_22px_rgba(247,45,209,0.55)]" aria-hidden="true">
          <polygon points="32,10 52,22 52,42 32,54 12,42 12,22" fill="rgba(192,38,255,0.22)" stroke="#19e3f3" strokeWidth="2.2" />
          <path d="M32 18l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#f72dd1" />
        </svg>
      );
    case 'giftcard':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_22px_rgba(255,138,31,0.5)]" aria-hidden="true">
          <rect x="10" y="18" width="44" height="28" rx="6" fill="rgba(255,138,31,0.18)" stroke="#ff8a1f" strokeWidth="2.4" />
          <path d="M10 27h44M32 18v28" stroke="#19e3f3" strokeWidth="2" />
          <circle cx="43" cy="36" r="4" fill="#ff8a1f" />
        </svg>
      );
    case 'pcgame':
      return (
        <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_8px_22px_rgba(25,227,243,0.55)]" aria-hidden="true">
          <rect x="10" y="14" width="44" height="36" rx="10" fill="rgba(25,227,243,0.14)" stroke="#19e3f3" strokeWidth="2.2" />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="Orbitron, sans-serif"
            fontWeight="800"
            fontSize="16"
          >
            {letter}
          </text>
        </svg>
      );
    default:
      return (
        <div
          className="flex h-13 w-13 items-center justify-center rounded-2xl font-display text-lg font-extrabold text-white shadow-lg"
          style={{
            background: 'linear-gradient(135deg, #19e3f3, #7a2bff 55%, #f72dd1)',
          }}
        >
          {letter}
        </div>
      );
  }
}

export function ProductThumbnail({
  item,
  variant = 'card',
  topRightSlot,
}: ProductThumbnailProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = resolveBrandTheme(item);
  const backdropSrc = theme.backdropImg || item.imageUrl;
  const isServicePhoto = item.category === 'services' && Boolean(backdropSrc) && !imgFailed;

  if (variant === 'mini') {
    return (
      <div
        className="relative flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[rgba(25,227,243,0.28)]"
        style={{ background: theme.spotlight }}
      >
        {backdropSrc && !imgFailed && (
          <img
            src={backdropSrc}
            alt=""
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
        )}
        <div className="relative z-10 scale-[0.55]">
          <BrandVectorMark themeId={theme.id} letter={item.letter} />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative mb-4 aspect-[16/10] w-full overflow-hidden rounded-xl border bg-[#040713]"
      style={{
        borderColor: theme.ring,
        background: theme.spotlight,
      }}
    >
      {/* Ambient backdrop photograph or cyber-cinema texture */}
      {backdropSrc && !imgFailed ? (
        <img
          src={backdropSrc}
          alt={item.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            isServicePhoto ? 'opacity-85' : 'opacity-35 mix-blend-luminosity'
          }`}
        />
      ) : (
        <svg
          viewBox="0 0 320 200"
          className="absolute inset-0 h-full w-full opacity-25"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <pattern id={`grid-${item.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(25,227,243,0.35)" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="320" height="200" fill={`url(#grid-${item.id})`} />
        </svg>
      )}

      {/* Radial vignette so center mark always pops cleanly */}
      <div
        className="absolute inset-0"
        style={{
          background: isServicePhoto
            ? 'linear-gradient(180deg, rgba(4,6,16,0.3) 0%, rgba(4,6,16,0.86) 100%)'
            : theme.spotlight,
        }}
        aria-hidden="true"
      />

      {/* Top edge metadata & action slot */}
      <div className="relative z-10 flex items-start justify-between p-2.5">
        <span className="rounded-md border border-[rgba(255,255,255,0.14)] bg-[rgba(4,6,16,0.72)] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#19e3f3] backdrop-blur-sm">
          {theme.tag}
        </span>
        {topRightSlot}
      </div>

      {/* Centered Brand / Artwork Focal Stage */}
      {!isServicePhoto && (
        <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center pt-2 transition-transform duration-300 group-hover:scale-105">
          <BrandVectorMark themeId={theme.id} letter={item.letter} />
        </div>
      )}

      {/* Bottom subtle category / stock sheen for service photos */}
      {isServicePhoto && (
        <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between px-3 pb-2.5 text-[11px] font-semibold text-[#d7ddf2]">
          <span className="truncate">{item.categoryLabel}</span>
          <span className="font-mono text-[#19e3f3]">{item.delivery}</span>
        </div>
      )}
    </div>
  );
}
