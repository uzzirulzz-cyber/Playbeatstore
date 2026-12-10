import React, { useMemo, useState } from 'react';
import { CyberButton } from './CyberButton';
import { ProductThumbnail } from './ProductThumbnail';
import {
  AI_TOOL_ITEMS,
  GAME_ITEMS,
  SERVICE_ITEMS,
  SUBSCRIPTION_PLANS,
  type CatalogItem,
  type StoreView,
} from '../data/catalog';

interface CategoryViewProps {
  onBackHome: () => void;
  onAddToCart: (item: CatalogItem) => void;
  onBuyNow: (item: CatalogItem) => void;
  onToggleWishlist: (itemId: string) => void;
  wishlistIds: string[];
  buttonStates: Record<string, 'idle' | 'loading' | 'success'>;
  onOpenActionModal: (payload: {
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
  }) => void;
  activePlanStatus: 'none' | 'active' | 'renewed' | 'cancelled';
  onRenewPlan: () => void;
  onSwitchView: (view: StoreView) => void;
  repoItems?: CatalogItem[];
  pkrPerUsd: number;
}

export function SubscriptionsView({
  onBackHome,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  wishlistIds,
  buttonStates,
  onOpenActionModal,
  activePlanStatus,
  onRenewPlan,
  repoItems = [],
  pkrPerUsd,
}: CategoryViewProps) {
  const [subFilter, setSubFilter] = useState<string>('All');
  const filterTabs = ['All', 'PlayBeat LIVE TV', 'Console Subscriptions', 'Software Keys', 'Security & VPN'];

  const filteredRepoSubs = useMemo(() => {
    if (subFilter === 'All') return repoItems;
    return repoItems.filter((item) => item.categoryLabel === subFilter);
  }, [repoItems, subFilter]);

  return (
    <section className="mx-auto max-w-[1360px] space-y-10 px-5 py-10 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="pb-eyebrow mb-2">Category 01 · Recurring Access &amp; Software Keys</p>
          <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
            Subscriptions, LIVE TV &amp; Software Keys
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9aa2bd]">
            Manage your active PlayBeat membership or subscribe to genuine 4K streaming, console
            passes, PlayBeat LIVE TV lines, VPNs, and Windows/Office retail keys.
          </p>
        </div>
        <CyberButton variant="outline" size="sm" icon="back" onClick={onBackHome}>
          Back to Home
        </CyberButton>
      </div>

      {/* Active Subscription Bar (only displayed once user has subscribed) */}
      {activePlanStatus === 'none' ? (
        <div className="pb-card flex flex-wrap items-center justify-between gap-6 border-[rgba(160,170,220,0.22)] p-6">
          <div>
            <div className="text-xs font-semibold text-[#19e3f3]">Subscription Status · Clean Start</div>
            <h2 className="font-display mt-1 text-xl font-bold text-white">No Active Subscriptions</h2>
            <p className="mt-1 text-xs text-[#9aa2bd]">
              You currently have zero active subscriptions. Pick any streaming, LIVE TV, console, or
              software pass below to get started.
            </p>
          </div>
          <CyberButton
            variant="glass"
            size="sm"
            icon="down"
            onClick={() => {
              document.getElementById('subscription-plans-grid')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Browse Plans Below
          </CyberButton>
        </div>
      ) : (
        <div className="pb-card flex flex-wrap items-center justify-between gap-6 border-[rgba(25,227,243,0.3)] p-6">
          <div>
            <div className="flex items-center gap-2.5 text-xs text-[#9aa2bd]">
              <span>Active Membership</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  activePlanStatus === 'cancelled'
                    ? 'font-semibold text-[#ff3860]'
                    : 'font-semibold text-[#2bffa3]'
                }
              >
                {activePlanStatus === 'cancelled'
                  ? 'Cancellation Scheduled'
                  : activePlanStatus === 'renewed'
                    ? 'Renewed (+30 Days)'
                    : 'Active · Verified Purchase'}
              </span>
            </div>
            <h2 className="font-display mt-1 text-xl font-bold text-white">
              PlayBeat Subscription Pass
            </h2>
            <p className="mt-1 text-xs text-[#9aa2bd]">
              Your verified subscription order is active. View keys and billing details inside your Account Dashboard.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <CyberButton
              variant="glass"
              size="sm"
              icon="gear"
              onClick={() =>
                onOpenActionModal({
                  mode: 'manage-plan',
                  title: 'Manage Subscription Plan',
                  subtitle: 'Adjust billing cadence, connected profiles, or payment preferences.',
                })
              }
            >
              Manage Plan
            </CyberButton>
            <CyberButton variant="neon" size="sm" icon="renew" onClick={onRenewPlan}>
              {activePlanStatus === 'renewed' ? 'Renewed' : 'Renew'}
            </CyberButton>
            <CyberButton
              variant="danger"
              size="sm"
              icon="x"
              onClick={() =>
                onOpenActionModal({
                  mode: 'cancel-plan',
                  title: 'Cancel Subscription Plan',
                  subtitle: 'Confirm if you want to schedule cancellation at the end of your current cycle.',
                })
              }
            >
              Cancel Plan
            </CyberButton>
          </div>
        </div>
      )}

      {/* Plans Grid */}
      <div id="subscription-plans-grid" className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {SUBSCRIPTION_PLANS.map((plan, index) => {
          const btnState = buttonStates[plan.id] ?? 'idle';
          const pkrPrice = plan.pricePkr ?? Math.round(plan.price * pkrPerUsd);

          return (
            <article key={plan.id} className="pb-card pb-item-card group flex flex-col justify-between p-6">
              <div>
                <ProductThumbnail item={plan} />
                <div className="mb-3 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#8d95b2]">
                      {plan.categoryLabel} · {plan.delivery}
                    </div>
                    <h3 className="mt-0.5 text-lg font-bold text-white">{plan.name}</h3>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display text-xl font-bold text-white tabular-nums">
                      ${plan.price.toFixed(2)}
                      <span className="text-xs font-normal text-[#9aa2bd]">{plan.billingLabel}</span>
                    </div>
                    <div className="text-xs text-[#8d95b2] tabular-nums">
                      ₨{pkrPrice.toLocaleString()} PKR
                    </div>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-[#9aa2bd]">{plan.description}</p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[rgba(160,170,220,0.12)] pt-5">
                {index === 0 ? (
                  <CyberButton
                    variant="dual"
                    icon="bolt"
                    price={`$${plan.price.toFixed(0)}/mo`}
                    onClick={() => onBuyNow(plan)}
                  >
                    Subscribe
                  </CyberButton>
                ) : (
                  <CyberButton
                    variant="fill"
                    icon="star"
                    iconPosition="right"
                    onClick={() => onBuyNow(plan)}
                  >
                    Upgrade Plan
                  </CyberButton>
                )}

                <CyberButton
                  variant="gradient"
                  size="sm"
                  icon="rocket"
                  onClick={() =>
                    onOpenActionModal({
                      mode: 'trial',
                      title: `Start 7-Day Free Trial — ${plan.name}`,
                      subtitle: 'Instant sandbox trial activated for this session. Cancel anytime.',
                      item: plan,
                    })
                  }
                >
                  Start Free Trial
                </CyberButton>

                <CyberButton
                  variant={btnState === 'success' ? 'success' : 'outline'}
                  size="sm"
                  loading={btnState === 'loading'}
                  icon={btnState === 'success' ? 'check' : 'cart'}
                  onClick={() => onAddToCart(plan)}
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

      {/* Repository Worldwide Console, TV & Software Keys */}
      {repoItems.length > 0 && (
        <div className="space-y-6 pt-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="pb-eyebrow mb-1">Worldwide Keys &amp; PlayBeat LIVE TV</p>
              <h2 className="font-display text-2xl font-bold text-white">
                Console Passes, TV Lines &amp; Licenses
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {filterTabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSubFilter(tab)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    subFilter === tab
                      ? 'border-[#19e3f3] bg-[rgba(25,227,243,0.14)] text-white'
                      : 'border-[rgba(160,170,220,0.2)] bg-[rgba(8,12,28,0.65)] text-[#9aa2bd] hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRepoSubs.map((item) => {
              const btnState = buttonStates[item.id] ?? 'idle';
              const inWishlist = wishlistIds.includes(item.id);
              const pkrPrice = item.pricePkr ?? Math.round(item.price * pkrPerUsd);

              return (
                <article key={item.id} className="pb-card pb-item-card group flex flex-col justify-between p-5">
                  <div>
                    <ProductThumbnail
                      item={item}
                      topRightSlot={
                        <CyberButton
                          variant={inWishlist ? 'neon' : 'outline'}
                          size="icon"
                          icon="heart"
                          iconFilled={inWishlist}
                          aria-label={`Wishlist ${item.name}`}
                          onClick={() => onToggleWishlist(item.id)}
                        />
                      }
                    />
                    <div className="text-xs text-[#8d95b2]">
                      {item.categoryLabel} · {item.subtitle}
                    </div>
                    <h3 className="mt-1 text-base font-bold text-white">{item.name}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9aa2bd] line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 space-y-2.5 border-t border-[rgba(160,170,220,0.12)] pt-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-[#8d95b2] tabular-nums">
                        ₨{pkrPrice.toLocaleString()} PKR
                      </span>
                      <span className="font-display text-lg font-bold text-white tabular-nums">
                        ${item.price.toFixed(2)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <CyberButton variant="dual" size="sm" fullWidth icon="bolt" onClick={() => onBuyNow(item)}>
                        Buy Now
                      </CyberButton>
                      <CyberButton
                        variant={btnState === 'success' ? 'success' : 'fill'}
                        size="sm"
                        fullWidth
                        loading={btnState === 'loading'}
                        icon={btnState === 'success' ? 'check' : 'cart'}
                        onClick={() => onAddToCart(item)}
                      >
                        {btnState === 'loading' ? 'Adding…' : btnState === 'success' ? 'Added' : 'Add to Cart'}
                      </CyberButton>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export function GamesView({
  onBackHome,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  wishlistIds,
  buttonStates,
  onOpenActionModal,
  repoItems = [],
  pkrPerUsd,
}: CategoryViewProps) {
  const [gameFilter, setGameFilter] = useState<'All' | 'PC Games' | 'Gift Cards'>('All');

  const combinedGames = useMemo(() => {
    const repoFiltered =
      gameFilter === 'All'
        ? repoItems
        : repoItems.filter((item) => item.categoryLabel === gameFilter);
    return gameFilter === 'All' ? [...GAME_ITEMS, ...repoFiltered] : repoFiltered;
  }, [repoItems, gameFilter]);

  return (
    <section className="mx-auto max-w-[1360px] space-y-10 px-5 py-10 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="pb-eyebrow mb-2">Category 02 · Interactive Arena &amp; Key Vault</p>
          <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
            Games, Credits &amp; Gift Cards
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9aa2bd]">
            Launch instant worldwide Steam, Xbox, PlayStation, and Nintendo digital keys, test
            playable demos, or top up wallet gift cards in USD and PKR.
          </p>
        </div>
        <CyberButton variant="outline" size="sm" icon="back" onClick={onBackHome}>
          Back to Home
        </CyberButton>
      </div>

      {/* Featured Game Hero Banner */}
      <div className="pb-card flex flex-wrap items-center justify-between gap-6 border-[rgba(247,45,209,0.3)] p-7">
        <div className="max-w-xl">
          <div className="mb-2 text-xs font-semibold text-[#19e3f3]">
            Featured Release · Instant Steam &amp; Cloud Key
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">Neon Drift 2099</h2>
          <p className="mt-2 text-sm text-[#9aa2bd]">
            High-speed cyberpunk heist action. Launch the live interactive preview, test the free
            demo, or register your squad for this weekend&apos;s tournament bracket.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3.5">
          <CyberButton
            variant="glitch"
            icon="play"
            onClick={() =>
              onOpenActionModal({
                mode: 'demo',
                title: 'Play Now — Neon Drift 2099',
                subtitle: 'Session launcher initialized. Frame rate locked and cloud save ready.',
                item: GAME_ITEMS[0],
              })
            }
          >
            Play Now
          </CyberButton>
          <CyberButton
            variant="outline"
            size="sm"
            icon="play"
            onClick={() =>
              onOpenActionModal({
                mode: 'demo',
                title: 'Free Demo — Neon Drift 2099',
                subtitle: 'Includes District 01 time trial and co-op training arena.',
                item: GAME_ITEMS[0],
              })
            }
          >
            Play Free Demo
          </CyberButton>
          <CyberButton
            variant="slide"
            size="sm"
            icon="star"
            onClick={() =>
              onOpenActionModal({
                mode: 'tournament',
                title: 'Join PlayBeat Pro Circuit',
                subtitle: 'Register your squad tag for the 64-team cyberpunk bracket.',
                item: GAME_ITEMS[2],
              })
            }
          >
            Join Tournament
          </CyberButton>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-xl font-bold text-white">
          Worldwide Digital Keys ({combinedGames.length})
        </h2>
        <div className="flex flex-wrap gap-2">
          {(['All', 'PC Games', 'Gift Cards'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setGameFilter(tab)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                gameFilter === tab
                  ? 'border-[#19e3f3] bg-[rgba(25,227,243,0.14)] text-white'
                  : 'border-[rgba(160,170,220,0.2)] bg-[rgba(8,12,28,0.65)] text-[#9aa2bd] hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Games Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {combinedGames.map((game) => {
          const isOut = game.stockStatus === 'out-of-stock';
          const btnState = buttonStates[game.id] ?? 'idle';
          const inWishlist = wishlistIds.includes(game.id);
          const pkrPrice = game.pricePkr ?? Math.round(game.price * pkrPerUsd);

          return (
            <article key={game.id} className="pb-card pb-item-card group flex flex-col justify-between p-5">
              <div>
                <ProductThumbnail
                  item={game}
                  topRightSlot={
                    <CyberButton
                      variant={inWishlist ? 'neon' : 'outline'}
                      size="icon"
                      icon="heart"
                      iconFilled={inWishlist}
                      aria-label={inWishlist ? `Remove ${game.name} from wishlist` : `Wishlist ${game.name}`}
                      onClick={() => onToggleWishlist(game.id)}
                    />
                  }
                />
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-[#8d95b2] truncate">
                      {game.categoryLabel} · {game.delivery}
                    </div>
                    <h3 className="mt-0.5 text-base font-bold text-white truncate">{game.name}</h3>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-display text-lg font-bold text-white tabular-nums block">
                      ${game.price.toFixed(2)}
                    </span>
                    <span className="text-[11px] text-[#8d95b2] tabular-nums">
                      ₨{pkrPrice.toLocaleString()}
                    </span>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#9aa2bd] line-clamp-2">{game.description}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[rgba(160,170,220,0.12)] pt-4">
                {isOut ? (
                  <CyberButton variant="cyber" size="sm" fullWidth disabled>
                    Out of Stock
                  </CyberButton>
                ) : (
                  <div className="grid w-full grid-cols-2 gap-2">
                    <CyberButton variant="cyber" size="sm" fullWidth onClick={() => onBuyNow(game)}>
                      Buy Now
                    </CyberButton>
                    <CyberButton
                      variant={btnState === 'success' ? 'success' : 'fill'}
                      size="sm"
                      fullWidth
                      loading={btnState === 'loading'}
                      icon={btnState === 'success' ? 'check' : 'cart'}
                      onClick={() => onAddToCart(game)}
                    >
                      {btnState === 'loading'
                        ? 'Processing…'
                        : btnState === 'success'
                          ? 'Added'
                          : 'Add to Cart'}
                    </CyberButton>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function AiToolsView({
  onBackHome,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  wishlistIds,
  buttonStates,
  onOpenActionModal,
  pkrPerUsd,
}: CategoryViewProps) {
  const [promptText, setPromptText] = useState('Cyberpunk audio reactive storefront banner');
  const [generating, setGenerating] = useState(false);
  const [generatedOutput, setGeneratedOutput] = useState<string | null>(null);

  const handleGenerate = () => {
    setGenerating(true);
    window.setTimeout(() => {
      setGenerating(false);
      setGeneratedOutput(
        `Studio Preset Ready: "${promptText.trim() || 'Cyberpunk Visual Kit'}" — 4K vector shader palette (#19E3F3 / #F72DD1) & animated transition tokens compiled.`
      );
    }, 650);
  };

  return (
    <section className="mx-auto max-w-[1360px] space-y-10 px-5 py-10 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="pb-eyebrow mb-2">Category 03 · Creative Intelligence</p>
          <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
            AI Tools &amp; Studio Suites
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9aa2bd]">
            Access multi-model creative studios, fast GPU render packs, and audio synthesis tools
            with instant seat provisioning.
          </p>
        </div>
        <CyberButton variant="outline" size="sm" icon="back" onClick={onBackHome}>
          Back to Home
        </CyberButton>
      </div>

      {/* Interactive AI Studio Launcher */}
      <div className="pb-card space-y-4 border-[rgba(25,227,243,0.3)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">PlayBeat AI Studio Sandbox</h2>
            <p className="mt-1 text-xs text-[#9aa2bd]">
              Test a quick prompt preset or launch the full AI Studio workspace preview.
            </p>
          </div>
          <CyberButton
            variant="particle"
            icon="chip"
            onClick={() =>
              onOpenActionModal({
                mode: 'studio',
                title: 'PlayBeat AI Studio Launched',
                subtitle: 'Session workspace connected with multi-model creative presets.',
                item: AI_TOOL_ITEMS[0],
              })
            }
          >
            Launch AI Studio
          </CyberButton>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="ai-sandbox-prompt" className="sr-only">
            Studio prompt
          </label>
          <input
            id="ai-sandbox-prompt"
            type="text"
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            placeholder="Describe a digital preset to compile..."
            className="min-w-[240px] flex-1 rounded-xl border border-[rgba(160,170,220,0.22)] bg-[rgba(4,5,13,0.8)] px-4 py-2.5 text-sm text-white focus:border-[#19e3f3] focus:outline-none"
          />
          <CyberButton
            variant="gradient"
            size="sm"
            icon="bolt"
            loading={generating}
            onClick={handleGenerate}
          >
            {generating ? 'Generating…' : 'Generate'}
          </CyberButton>
        </div>

        {generatedOutput && (
          <div className="rounded-xl border border-[rgba(25,227,243,0.35)] bg-[rgba(25,227,243,0.06)] px-4 py-3 text-xs text-[#d7ddf2]">
            {generatedOutput}
          </div>
        )}
      </div>

      {/* AI Tools Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {AI_TOOL_ITEMS.map((tool) => {
          const btnState = buttonStates[tool.id] ?? 'idle';
          const inWishlist = wishlistIds.includes(tool.id);
          const pkrPrice = tool.pricePkr ?? Math.round(tool.price * pkrPerUsd);

          return (
            <article key={tool.id} className="pb-card pb-item-card group flex flex-col justify-between p-5">
              <div>
                <ProductThumbnail
                  item={tool}
                  topRightSlot={
                    <CyberButton
                      variant={inWishlist ? 'neon' : 'outline'}
                      size="icon"
                      icon="heart"
                      iconFilled={inWishlist}
                      aria-label={`Wishlist ${tool.name}`}
                      onClick={() => onToggleWishlist(tool.id)}
                    />
                  }
                />
                <div className="text-xs text-[#8d95b2]">
                  {tool.categoryLabel} · {tool.delivery}
                </div>
                <h3 className="mt-1 text-lg font-bold text-white">{tool.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#9aa2bd]">{tool.description}</p>
              </div>

              <div className="mt-6 space-y-2.5 border-t border-[rgba(160,170,220,0.12)] pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-[#8d95b2] tabular-nums">
                    ₨{pkrPrice.toLocaleString()} PKR
                  </span>
                  <span className="font-display text-lg font-bold text-white tabular-nums">
                    ${tool.price.toFixed(2)}
                    <span className="text-xs font-normal text-[#9aa2bd]">{tool.billingLabel}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <CyberButton
                    variant="cyber"
                    size="sm"
                    fullWidth
                    onClick={() =>
                      onOpenActionModal({
                        mode: 'trial',
                        title: `Try ${tool.name} Free`,
                        subtitle: '100 sandbox credits unlocked for this interactive preview session.',
                        item: tool,
                      })
                    }
                  >
                    Try Free
                  </CyberButton>
                  <CyberButton
                    variant="dual"
                    size="sm"
                    fullWidth
                    icon="rocket"
                    onClick={() => onBuyNow(tool)}
                  >
                    Upgrade AI
                  </CyberButton>
                </div>

                <CyberButton
                  variant={btnState === 'success' ? 'success' : 'fill'}
                  size="sm"
                  fullWidth
                  loading={btnState === 'loading'}
                  icon={btnState === 'success' ? 'check' : 'cart'}
                  onClick={() => onAddToCart(tool)}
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
  );
}

export function ServicesView({
  onBackHome,
  onAddToCart,
  buttonStates,
  onOpenActionModal,
  repoItems = [],
  pkrPerUsd,
}: CategoryViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const allServices = useMemo(() => [...SERVICE_ITEMS, ...repoItems], [repoItems]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(allServices.map((s) => s.categoryLabel)));
    return ['All', ...unique];
  }, [allServices]);

  const filteredServices = useMemo(() => {
    if (selectedCategory === 'All') return allServices;
    return allServices.filter((s) => s.categoryLabel === selectedCategory);
  }, [allServices, selectedCategory]);

  return (
    <section className="mx-auto max-w-[1360px] space-y-10 px-5 py-10 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="pb-eyebrow mb-2">Category 04 · Specialist &amp; Enterprise Studio</p>
          <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
            Digital Services &amp; Enterprise Platforms
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9aa2bd]">
            Book custom web platforms, e-commerce marketplaces, omnichannel CRMs, AI automation, and
            cybersecurity audits directly via checkout or request a tailored quote.
          </p>
        </div>
        <CyberButton variant="outline" size="sm" icon="back" onClick={onBackHome}>
          Back to Home
        </CyberButton>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === cat
                ? 'border-[#19e3f3] bg-[rgba(25,227,243,0.14)] text-white'
                : 'border-[rgba(160,170,220,0.2)] bg-[rgba(8,12,28,0.65)] text-[#9aa2bd] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filteredServices.map((service) => {
          const btnState = buttonStates[service.id] ?? 'idle';
          const pkrPrice = service.pricePkr ?? Math.round(service.price * pkrPerUsd);

          return (
            <article key={service.id} className="pb-card pb-item-card group flex flex-col justify-between p-5">
              <div>
                <ProductThumbnail item={service} />
                <div className="mb-2 flex items-start justify-between gap-3">
                  <h3 className="text-base font-bold text-white leading-snug">{service.name}</h3>
                  <div className="text-right shrink-0">
                    <span className="font-display text-lg font-bold text-white tabular-nums block">
                      ${service.price.toFixed(0)}
                    </span>
                    <span className="text-[11px] text-[#8d95b2] tabular-nums">
                      ₨{pkrPrice.toLocaleString()}
                    </span>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#9aa2bd] line-clamp-3">
                  {service.description}
                </p>
              </div>

              <div className="mt-6 space-y-2.5 border-t border-[rgba(160,170,220,0.12)] pt-4">
                <div className="grid grid-cols-2 gap-2">
                  <CyberButton
                    variant="dual"
                    size="sm"
                    fullWidth
                    icon="tag"
                    onClick={() =>
                      onOpenActionModal({
                        mode: 'quote',
                        title: `Get a Quote — ${service.name}`,
                        subtitle: 'Send your project requirements directly to PlayBeat Digital.',
                        item: service,
                      })
                    }
                  >
                    Get a Quote
                  </CyberButton>
                  <CyberButton
                    variant="fill"
                    size="sm"
                    fullWidth
                    icon="layers"
                    onClick={() =>
                      onOpenActionModal({
                        mode: 'book',
                        title: `Book — ${service.name}`,
                        subtitle: 'Reserve a specialist kickoff slot or add directly to checkout.',
                        item: service,
                      })
                    }
                  >
                    Book Service
                  </CyberButton>
                </div>

                <CyberButton
                  variant={btnState === 'success' ? 'success' : 'slide'}
                  size="sm"
                  fullWidth
                  loading={btnState === 'loading'}
                  icon={btnState === 'success' ? 'check' : 'user'}
                  onClick={() => onAddToCart(service)}
                >
                  {btnState === 'loading'
                    ? 'Processing…'
                    : btnState === 'success'
                      ? 'Added to Cart'
                      : 'Hire an Expert'}
                </CyberButton>
              </div>
            </article>
          );
        })}
      </div>

      {/* Specialist Support Strip */}
      <div className="pb-card flex flex-wrap items-center justify-between gap-6 border-[rgba(31,139,255,0.3)] p-6">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Need a Custom Digital Bundle or Enterprise Seat Setup?
          </h2>
          <p className="mt-1 text-xs text-[#9aa2bd]">
            Our specialist desk responds around the clock for custom quotes and onboarding.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <CyberButton
            variant="neon"
            size="sm"
            icon="chat"
            onClick={() =>
              onOpenActionModal({
                mode: 'support',
                title: 'Contact Specialist Support',
                subtitle: 'Send a direct inquiry to the PlayBeat 24/7 digital support desk.',
              })
            }
          >
            Contact Support
          </CyberButton>
          <CyberButton
            variant="glass"
            size="sm"
            icon="chat"
            onClick={() =>
              onOpenActionModal({
                mode: 'support',
                title: '24/7 Live Support Desk',
                subtitle: 'Get help with activation keys, billing, or plan renewals.',
              })
            }
          >
            24/7 Support
          </CyberButton>
        </div>
      </div>
    </section>
  );
}
