import React from 'react';
import { CyberButton } from './CyberButton';
import { CyberIcon } from './CyberIcons';
import { ProductThumbnail } from './ProductThumbnail';
import {
  FEATURED_PRODUCTS,
  QUICK_CATEGORIES,
  STREAM_ICONS,
  type CatalogItem,
  type StoreView,
} from '../data/catalog';
import { PLAYBEAT_EMBLEM_B64, HERO_STARS } from '../data/heroAssets';

interface HomeViewProps {
  onSelectView: (view: StoreView) => void;
  onAddToCart: (item: CatalogItem) => void;
  onBuyNow: (item: CatalogItem) => void;
  onToggleWishlist: (itemId: string) => void;
  wishlistIds: string[];
  buttonStates: Record<string, 'idle' | 'loading' | 'success'>;
  onQuickSearch: (query: string) => void;
  onOpenSupport: () => void;
  repoFeaturedItems: CatalogItem[];
  pkrPerUsd: number;
}

const HERO_CHECKS = [
  'Genuine Worldwide Keys',
  'Rapid PKR & PayPal',
  'Instant Key Delivery',
  '24/7 Support',
];

const PREMIUM_CHECKS = [
  '100% Genuine Products',
  'Instant Delivery',
  'Best USD & PKR Rates',
  'Server-Verified Checkout',
  '24/7 Support',
];

const STATS = [
  { value: '100K+', label: 'Happy Customers' },
  { value: '180+', label: 'Countries Covered' },
  { value: '99%', label: 'Positive Reviews' },
  { value: '100%', label: 'Secure & Guaranteed' },
];

const WHY_CHOOSE = [
  { title: 'Premium Quality', desc: 'Verified official subscriptions and authentic digital keys.', icon: 'star' as const },
  { title: 'Instant Delivery', desc: 'Keys and workspace invites dispatched in seconds.', icon: 'bolt' as const },
  { title: 'Multi-Rail Checkout', desc: 'Pay via Rapid Gateway (JazzCash / Easypaisa), PayPal, or IBAN.', icon: 'lock' as const },
  { title: '24/7 Support', desc: 'Real specialists ready whenever you need assistance.', icon: 'clock' as const },
  { title: 'User Friendly', desc: 'One-click library management and instant key copies.', icon: 'check' as const },
  { title: 'Best Prices', desc: 'Transparent USD & PKR pricing with active promo codes.', icon: 'tag' as const },
];

export function HomeView({
  onSelectView,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  wishlistIds,
  buttonStates,
  onQuickSearch,
  onOpenSupport,
  repoFeaturedItems,
  pkrPerUsd,
}: HomeViewProps) {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const displayProducts = [...FEATURED_PRODUCTS, ...repoFeaturedItems.slice(0, 1)];

  return (
    <div className="space-y-14 pb-16">
      {/* HERO SECTION - PlayBeat Exclusive Hero */}
      <section className="relative overflow-hidden pt-6 pb-2 sm:pt-10">
        {/* Starfield particles */}
        <div className="hero-stars" aria-hidden="true">
          {HERO_STARS.map((s, idx) => (
            <span
              key={idx}
              className="hero-star"
              style={{
                left: s.left,
                top: s.top,
                opacity: s.opacity,
                transform: `scale(${s.scale})`,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.12fr_0.95fr] lg:gap-16 lg:px-10">
          <div>
            {/* Top trust badge */}
            <div className="hero-badge-row">
              <span className="hero-badge">
                <span className="dot" />
                Trusted by 100,000+ members worldwide
              </span>
            </div>

            {/* Display Headline */}
            <h1 className="font-display mb-5 text-4xl font-extrabold leading-[1.14] tracking-tight text-white sm:text-5xl lg:text-[46px]">
              Your World of <span className="hero-title-grad">Digital Possibilities</span>
            </h1>

            {/* Lead paragraph */}
            <p className="mb-7 max-w-xl text-[15.5px] font-light leading-[1.75] text-[#9aa2bd]">
              Streaming passes, PC game keys, AI suites, LIVE TV lines, and business services — all in
              one cyberpunk storefront with Rapid PKR, PayPal USD, and instant key fulfillment.
            </p>

            {/* Feature checks with circular gradient icons */}
            <div className="mb-8 flex flex-wrap gap-x-8 gap-y-3.5">
              {HERO_CHECKS.map((item) => (
                <div key={item} className="hero-check-item">
                  <i>✓</i>
                  <span>{item}</span>
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap gap-3.5">
              <button
                type="button"
                onClick={() => scrollToSection('featured-products')}
                className="hero-btn hero-btn-primary"
              >
                <span>⚡</span> Explore Products
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('category-bar')}
                className="hero-btn hero-btn-outline"
              >
                Browse Categories →
              </button>
            </div>
          </div>

          {/* Right Column: Exclusive 3D Rotating Conic Card Stage */}
          <div className="hero-card-stage py-4">
            <div className="hero-pcard">
              <div className="hero-pcard-face">
                <div className="hero-chip-row">
                  <div className="hero-chip" aria-hidden="true" />
                  <div className="hero-tier">Founders Access</div>
                </div>

                <div className="hero-icon-wrap">
                  <div className="hero-icon-frame">
                    <img
                      src={PLAYBEAT_EMBLEM_B64}
                      alt="PlayBeat Digital"
                      className="h-[86px] w-[86px] object-contain"
                    />
                  </div>
                </div>

                <div className="hero-brand">PLAYBEAT</div>
                <div className="hero-subbrand">DIGITAL</div>
                <div className="hero-divider" />
                <div className="hero-tag">THE GATEWAY TO DIGITAL SUBSCRIPTIONS</div>

                <div className="hero-pills">
                  <button
                    type="button"
                    onClick={() => onSelectView('subscriptions')}
                    className="hero-pill hero-pill-cyber"
                  >
                    Subscriptions
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectView('ai-tools')}
                    className="hero-pill hero-pill-outline"
                  >
                    <span>⚙</span> AI Studio
                  </button>
                </div>

                <div className="hero-member-row">
                  <span>Est. 2026</span>
                  <span>playbeat.digital</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY BAR */}
      <section id="category-bar" className="mx-auto max-w-[1360px] px-5 lg:px-10">
        <div className="pb-card grid grid-cols-2 gap-2 p-3 sm:grid-cols-4 lg:grid-cols-7">
          {QUICK_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectView(cat.targetView)}
              className="group flex flex-col items-center gap-2.5 rounded-xl px-3 py-3 text-center transition-colors hover:bg-[rgba(25,227,243,0.08)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#19e3f3]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(25,227,243,0.28)] bg-[rgba(25,227,243,0.08)] text-[#19e3f3] transition-transform group-hover:scale-105">
                <CyberIcon name={cat.icon} className="h-5 w-5" filled={cat.icon === 'play-f' || cat.icon === 'spark'} />
              </span>
              <span className="text-xs font-semibold text-[#d7ddf2] group-hover:text-white">
                {cat.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section id="featured-products" className="mx-auto max-w-[1360px] px-5 lg:px-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="pb-eyebrow mb-2">Featured Catalog · PlayBeat Storefront</p>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Top Picks{' '}
              <span className="text-[#19e3f3]">for You</span>
            </h2>
            <p className="mt-1.5 text-sm text-[#9aa2bd]">
              Verified worldwide digital products, game keys, and subscriptions priced in USD &amp; PKR.
            </p>
          </div>
          <CyberButton
            variant="outline"
            size="sm"
            icon="arrow"
            iconPosition="right"
            onClick={() => onSelectView('games')}
          >
            Browse Full Catalog
          </CyberButton>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {displayProducts.map((product) => {
            const btnState = buttonStates[product.id] ?? 'idle';
            const inWishlist = wishlistIds.includes(product.id);
            const pkrPrice = product.pricePkr ?? Math.round(product.price * pkrPerUsd);

            return (
              <article
                key={product.id}
                className="pb-card pb-item-card group flex flex-col justify-between p-4"
              >
                <div>
                  <ProductThumbnail
                    item={product}
                    topRightSlot={
                      <CyberButton
                        variant={inWishlist ? 'neon' : 'outline'}
                        size="icon"
                        icon="heart"
                        iconFilled={inWishlist}
                        aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
                        onClick={() => onToggleWishlist(product.id)}
                      />
                    }
                  />

                  <div className="mb-1 flex items-center gap-2 text-xs text-[#8d95b2]">
                    <span>{product.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{product.delivery}</span>
                  </div>

                  <h3 className="text-base font-bold text-white">{product.name}</h3>
                  <p className="mt-1 text-xs text-[#9aa2bd] leading-relaxed line-clamp-2">
                    {product.description}
                  </p>
                </div>

                <div className="mt-5 space-y-2.5 border-t border-[rgba(160,170,220,0.12)] pt-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-[#8d95b2] tabular-nums">
                      ₨{pkrPrice.toLocaleString()} PKR
                    </span>
                    <span className="font-display text-lg font-bold text-white tabular-nums">
                      ${product.price.toFixed(2)}
                      <span className="text-xs font-normal text-[#9aa2bd]">
                        {product.billingLabel ?? ''}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <CyberButton
                      variant="dual"
                      size="sm"
                      fullWidth
                      icon="bolt"
                      price={`$${product.price.toFixed(2)}`}
                      onClick={() => onBuyNow(product)}
                    >
                      Buy Now
                    </CyberButton>
                  </div>

                  <CyberButton
                    variant={btnState === 'success' ? 'success' : 'fill'}
                    size="sm"
                    fullWidth
                    loading={btnState === 'loading'}
                    icon={btnState === 'success' ? 'check' : 'cart'}
                    iconPosition={btnState === 'success' ? 'left' : 'right'}
                    onClick={() => onAddToCart(product)}
                  >
                    {btnState === 'loading'
                      ? 'Processing…'
                      : btnState === 'success'
                        ? 'Added to Cart'
                        : 'Add to Cart'}
                  </CyberButton>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* PREMIUM ACCESS */}
      <section className="mx-auto max-w-[1360px] px-5 lg:px-10">
        <div className="pb-card grid grid-cols-1 items-center gap-8 border-[rgba(25,227,243,0.3)] p-7 lg:grid-cols-2 lg:p-10">
          <div>
            <p className="pb-eyebrow mb-2.5">Unlock Premium Access</p>
            <h2 className="font-display text-balance mb-3.5 text-2xl font-bold text-white sm:text-3xl">
              Premium Access Worldwide
            </h2>
            <p className="mb-6 text-sm leading-relaxed text-[#9aa2bd]">
              Get top digital subscriptions, Steam &amp; console keys, creative software, and LIVE TV
              passes — backed by Rapid Gateway PKR, PayPal USD, and instant fulfillment.
            </p>

            <div className="mb-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PREMIUM_CHECKS.map((item) => (
                <div key={item} className="flex items-center gap-2.5 text-sm font-medium text-[#d7ddf2]">
                  <CyberIcon name="check" className="h-4 w-4 text-[#f72dd1]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <CyberButton
                variant="dual"
                icon="bolt"
                onClick={() => onSelectView('subscriptions')}
              >
                Get Started Now
              </CyberButton>
              <CyberButton
                variant="glass"
                icon="chat"
                onClick={onOpenSupport}
              >
                24/7 Support
              </CyberButton>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {STREAM_ICONS.map((brand) => (
              <button
                key={brand.name}
                type="button"
                onClick={() => onQuickSearch(brand.name === 'AI Suite' ? 'AI' : brand.name)}
                className="pb-item-card flex aspect-square flex-col items-center justify-center gap-1 rounded-xl font-display text-sm font-extrabold text-white shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-[#19e3f3]"
                style={{ background: brand.accentGradient }}
                title={`Search ${brand.name}`}
              >
                <span className="text-lg">{brand.letter}</span>
                <span className="font-sans text-[11px] font-medium text-white/85">{brand.name}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="mx-auto max-w-[1360px] px-5 lg:px-10">
        <div className="pb-card grid grid-cols-2 gap-6 p-7 text-center md:grid-cols-4">
          {STATS.map((stat, idx) => (
            <div
              key={stat.label}
              className={idx < STATS.length - 1 ? 'md:border-r md:border-[rgba(160,170,220,0.14)]' : ''}
            >
              <div className="font-display text-3xl font-extrabold text-white tabular-nums">
                {stat.value}
              </div>
              <div className="mt-1.5 text-xs font-medium text-[#9aa2bd]">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* WHY CHOOSE */}
      <section className="mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-10 px-5 lg:grid-cols-[1fr_1.2fr] lg:px-10">
        <div>
          <p className="pb-eyebrow mb-2.5">Why Choose PlayBeat?</p>
          <h2 className="font-display text-balance mb-3.5 text-2xl font-bold text-white sm:text-3xl">
            Built for a Smarter Digital Life
          </h2>
          <p className="mb-6 text-sm leading-relaxed text-[#9aa2bd]">
            From streaming entertainment to AI studio suites, console passes to enterprise digital
            services — PlayBeat brings the digital ecosystem together with cyberpunk speed.
          </p>
          <CyberButton
            variant="cyber"
            size="sm"
            onClick={() => onSelectView('games')}
          >
            Explore All Categories
          </CyberButton>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {WHY_CHOOSE.map((feature) => (
            <div key={feature.title} className="pb-card pb-item-card flex items-start gap-3.5 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[rgba(25,227,243,0.28)] bg-[rgba(25,227,243,0.1)] text-[#19e3f3]">
                <CyberIcon name={feature.icon} className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">{feature.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#9aa2bd]">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA BAND */}
      <section className="mx-auto max-w-[1360px] px-5 lg:px-10">
        <div
          className="pb-card flex flex-wrap items-center justify-between gap-6 border-[rgba(247,45,209,0.3)] p-8"
          style={{
            background:
              'linear-gradient(95deg, rgba(31,107,255,0.18), rgba(138,43,255,0.22) 55%, rgba(247,45,209,0.14))',
          }}
        >
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Ready to Level Up?
            </h2>
            <p className="mt-1 text-sm text-[#c8cde0]">
              Join PlayBeat today and unlock instant digital subscriptions, games, and AI workflows.
            </p>
          </div>
          <CyberButton
            variant="gradient"
            icon="arrow"
            iconPosition="right"
            onClick={() => onSelectView('subscriptions')}
          >
            Get Started Now
          </CyberButton>
        </div>
      </section>
    </div>
  );
}
