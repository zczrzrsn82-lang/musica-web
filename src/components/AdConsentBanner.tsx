import React, { useEffect, useState } from 'react';
import { NavigateFn, RoutePath } from '../types/navigation';
import {
  AdConsentStatus,
  ensureAdSenseScriptLoaded,
  getAdConsent,
  isAdSenseConfigured,
  setAdConsent,
  subscribeAdConfig,
  subscribeOpenAdPreferences,
} from '../utils/adSense';

interface AdConsentBannerProps {
  currentRoute: RoutePath;
  onNavigate: NavigateFn;
}

export const AdConsentBanner: React.FC<AdConsentBannerProps> = ({
  currentRoute,
  onNavigate,
}) => {
  const [configured, setConfigured] = useState<boolean>(() => isAdSenseConfigured());
  const [consent, setConsentState] = useState<AdConsentStatus>(getAdConsent);
  const [forceOpen, setForceOpen] = useState(false);

  useEffect(() => {
    const syncConfigured = () => setConfigured(isAdSenseConfigured());
    syncConfigured();
    return subscribeAdConfig(syncConfigured);
  }, []);

  useEffect(() => {
    if (configured && consent === 'accepted') {
      ensureAdSenseScriptLoaded();
    }
  }, [configured, consent]);

  useEffect(() => {
    return subscribeOpenAdPreferences(() => {
      setForceOpen(true);
    });
  }, []);

  if (!configured || currentRoute === '/hotstuff') {
    return null;
  }

  if (consent !== null && !forceOpen) {
    return null;
  }

  const handleDecision = (choice: 'accepted' | 'declined') => {
    setAdConsent(choice);
    setConsentState(choice);
    setForceOpen(false);
  };

  return (
    <div
      role="region"
      aria-label="Advertising cookie preferences"
      className="fixed bottom-3 inset-x-3 sm:inset-x-6 z-[70] pointer-events-none"
    >
      <div className="max-w-4xl mx-auto apple-glass rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-2xl shadow-black/60 pointer-events-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-white/80 leading-relaxed">
          Musica uses Google AdSense to help keep the platform free. Allow advertising cookies?
          You can change this anytime in{' '}
          <a
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/privacy');
            }}
            className="text-[#ffafd6] hover:text-white underline underline-offset-2 transition-colors"
          >
            Privacy Policy
          </a>
          .
        </p>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleDecision('declined')}
            className="min-h-[38px] px-4 py-1.5 rounded-full border border-white/15 bg-white/[0.04] text-xs font-medium text-white/85 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => handleDecision('accepted')}
            className="min-h-[38px] px-4 py-1.5 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-xs font-semibold text-white hover:opacity-95 shadow-md shadow-[#d2459a]/25 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            Accept Ads
          </button>
        </div>
      </div>
    </div>
  );
};
