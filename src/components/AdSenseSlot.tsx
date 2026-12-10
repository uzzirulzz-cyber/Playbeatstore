import React, { useEffect, useRef } from 'react';
import type { PublicStoreConfig } from '../types/store';

interface AdSenseSlotProps {
  config: PublicStoreConfig;
  slotType: 'home' | 'category';
  className?: string;
}

export function AdSenseSlot({ config, slotType, className = '' }: AdSenseSlotProps) {
  const pushedRef = useRef(false);
  const clientId = config.adsense?.enabled ? config.adsense.clientId : '';
  const slotId =
    slotType === 'home'
      ? config.adsense?.slotHome || ''
      : config.adsense?.slotCategory || '';

  useEffect(() => {
    if (!clientId || !slotId || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // AdSense script blocked or pending initialization
    }
  }, [clientId, slotId]);

  if (!clientId || !slotId) {
    return null;
  }

  return (
    <aside
      aria-label="Sponsored advertisement"
      className={`mx-auto max-w-[1360px] px-5 lg:px-10 ${className}`}
    >
      <div className="pb-card overflow-hidden p-3 text-center">
        <div className="mb-1.5 text-[11px] font-medium tracking-wide text-[#7882a0]">
          Sponsored
        </div>
        <ins
          className="adsbygoogle block min-h-[90px] w-full"
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
