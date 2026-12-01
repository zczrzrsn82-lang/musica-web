import React, { useEffect, useRef, useState } from 'react';
import {
  AdConsentStatus,
  ensureAdSenseScriptLoaded,
  getAdConsent,
  getAdSenseClientId,
  getAdSlotId,
  subscribeAdConfig,
  subscribeAdConsent,
} from '../utils/adSense';

interface AdSenseBannerProps {
  placement: 'home' | 'room' | 'intelligence';
  className?: string;
}

export const AdSenseBanner: React.FC<AdSenseBannerProps> = ({ placement, className = '' }) => {
  const [clientId, setClientId] = useState<string | null>(() => getAdSenseClientId());
  const [slotId, setSlotId] = useState<string | null>(() => getAdSlotId(placement));
  const [consent, setConsent] = useState<AdConsentStatus>(getAdConsent);
  const pushedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const syncIds = () => {
      setClientId(getAdSenseClientId());
      setSlotId(getAdSlotId(placement));
    };
    syncIds();
    return subscribeAdConfig(syncIds);
  }, [placement]);

  useEffect(() => {
    return subscribeAdConsent((next) => {
      setConsent(next);
    });
  }, []);

  useEffect(() => {
    if (consent !== 'accepted' || !clientId || !slotId) {
      pushedKeyRef.current = null;
      return;
    }
    const pushKey = `${clientId}:${slotId}`;
    if (pushedKeyRef.current === pushKey) return;

    const loaded = ensureAdSenseScriptLoaded();
    if (!loaded) return;

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedKeyRef.current = pushKey;
    } catch {
      // Ignore duplicate push or ad-blocker errors cleanly
    }
  }, [clientId, slotId, consent]);

  if (!clientId || !slotId || consent !== 'accepted') {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`max-w-5xl mx-auto px-6 lg:px-8 my-8 ${className}`}
    >
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-center overflow-hidden">
        <p className="text-[11px] text-white/40 mb-2">Advertisement</p>
        <ins
          key={`${clientId}:${slotId}`}
          className="adsbygoogle block min-h-[90px] w-full"
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
};
