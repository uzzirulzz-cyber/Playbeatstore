import React, { useState } from 'react';
import { CyberButton } from './CyberButton';
import { CyberIcon } from './CyberIcons';
import type { StoreView } from '../data/catalog';

interface FooterProps {
  onSelectView: (view: StoreView) => void;
  onOpenSupport: (topic?: string) => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
}

export function Footer({ onSelectView, onOpenSupport, onOpenAccount, onOpenAdmin }: FooterProps) {
  const [email, setEmail] = useState('');
  const [subscribedMsg, setSubscribedMsg] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      setSubscribedMsg(null);
      return;
    }
    setEmailError(null);
    setSubscribedMsg('Subscribed for this session.');
    setEmail('');
  };

  return (
    <footer className="border-t border-[rgba(160,170,220,0.16)] bg-[rgba(4,5,13,0.88)]">
      <div className="mx-auto max-w-[1360px] px-5 pt-12 lg:px-10">
        <div className="grid grid-cols-1 gap-8 pb-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr_1.35fr]">
          <div>
            <a
              href="#top"
              className="cp-logo mb-3"
              onClick={(e) => {
                e.preventDefault();
                onSelectView('home');
              }}
            >
              <CyberIcon name="play-f" filled />
              PLAYBEAT.DIGITAL
            </a>
            <p className="text-xs leading-relaxed text-[#8d95b2]">
              The Gateway to Digital Subscriptions, Games, AI Tools, and Specialist Services.
            </p>
            <div className="mt-4">
              <CyberButton
                variant="glass"
                size="sm"
                icon="chat"
                onClick={() => onOpenSupport('24/7 Support Desk')}
              >
                24/7 Support
              </CyberButton>
            </div>
          </div>

          <div>
            <h3 className="font-display mb-3 text-xs font-bold tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="space-y-2 text-xs text-[#9aa2bd]">
              {(
                [
                  ['Home', 'home'],
                  ['Subscriptions', 'subscriptions'],
                  ['Games', 'games'],
                  ['AI Tools', 'ai-tools'],
                  ['Services', 'services'],
                ] as [string, StoreView][]
              ).map(([label, view]) => (
                <li key={view}>
                  <button
                    type="button"
                    onClick={() => onSelectView(view)}
                    className="hover:text-[#19e3f3] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display mb-3 text-xs font-bold tracking-wider text-white">
              Help &amp; Support
            </h3>
            <ul className="space-y-2 text-xs text-[#9aa2bd]">
              {['FAQs', 'Terms & Conditions', 'Privacy Policy', 'Refund Policy', 'Delivery Guide'].map(
                (topic) => (
                  <li key={topic}>
                    <button
                      type="button"
                      onClick={() => onOpenSupport(topic)}
                      className="hover:text-[#19e3f3] transition-colors cursor-pointer"
                    >
                      {topic}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <h3 className="font-display mb-3 text-xs font-bold tracking-wider text-white">
              Promo Codes
            </h3>
            <div className="space-y-2 text-xs text-[#9aa2bd]">
              <p>
                <span className="font-semibold text-[#19e3f3]">PLAY10</span> · 10% off cart
              </p>
              <p>
                <span className="font-semibold text-[#f72dd1]">CYBER20</span> · 20% off cart
              </p>
              <p className="text-[11px] text-[#7882a0]">
                Session preview only — no real payment is charged.
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-display mb-2 text-xs font-bold tracking-wider text-white">
              Stay Updated
            </h3>
            <p className="mb-3 text-xs text-[#8d95b2]">Get the latest digital drops and deals.</p>
            <form onSubmit={handleSubscribe} className="flex items-center gap-2">
              <label htmlFor="nl-email" className="sr-only">
                Email address
              </label>
              <input
                id="nl-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="min-w-0 flex-1 rounded-xl border border-[rgba(160,170,220,0.2)] bg-[rgba(255,255,255,0.05)] px-3 py-2.5 text-xs text-white placeholder:text-[#7882a0] focus:border-[#19e3f3] focus:outline-none"
              />
              <CyberButton
                variant="dual"
                size="icon"
                type="submit"
                icon="arrow"
                aria-label="Subscribe to newsletter"
              />
            </form>
            {emailError && <p className="mt-2 text-xs text-[#ff3860]">{emailError}</p>}
            {subscribedMsg && <p className="mt-2 text-xs text-[#2bffa3]">{subscribedMsg}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(160,170,220,0.14)] py-5 text-xs text-[#7985a3]">
          <span>© 2026 Playbeat Digital. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenAccount}
              className="font-semibold text-[#f72dd1] hover:underline cursor-pointer"
            >
              User Dashboard
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="font-semibold text-[#19e3f3] hover:underline cursor-pointer"
            >
              Admin Console
            </button>
            <span>playbeat.digital · Cyberpunk Digital Storefront</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
