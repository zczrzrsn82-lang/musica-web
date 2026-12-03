import React, { useEffect, useState } from 'react';
import { ASSETS } from '../constants/assets';
import { NavigateFn, RoutePath } from '../types/navigation';
import {
  isAdSenseConfigured,
  openAdPreferencesModal,
  subscribeAdConfig,
} from '../utils/adSense';

interface SiteFooterProps {
  currentRoute: RoutePath;
  onNavigate: NavigateFn;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ currentRoute, onNavigate }) => {
  const [adsConfigured, setAdsConfigured] = useState<boolean>(() => isAdSenseConfigured());

  useEffect(() => {
    const sync = () => setAdsConfigured(isAdSenseConfigured());
    sync();
    return subscribeAdConfig(sync);
  }, []);

  return (
    <footer className="border-t border-white/10 py-16 text-sm text-white/60 bg-[#0a0106] relative z-10">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-8 lg:gap-10 mb-14">
          <div className="col-span-1 sm:col-span-2 md:col-span-2 space-y-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-3"
            >
              <img
                alt="Musica Logo"
                width={32}
                height={32}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-lg object-cover"
                src={ASSETS.logoSm}
              />
              <span className="text-xl font-bold tracking-tight text-white">Musica</span>
            </a>
            <p className="text-sm text-white/60 max-w-sm leading-relaxed">
              Connecting people musically and socially. Discover what your friends are listening to, express your identity and experience music together.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://instagram.com/musica"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Musica on Instagram"
                className="w-11 h-11 rounded-full border border-white/20 bg-white/[0.06] flex items-center justify-center text-white hover:text-white hover:bg-white/15 hover:border-white/35 transition-all shadow-md shadow-black/40 cursor-pointer"
              >
                <svg className="w-5 h-5 text-[#ffafd6]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path fillRule="evenodd" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" clipRule="evenodd" />
                </svg>
              </a>
              <a
                href="https://tiktok.com/@musica__app"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Musica on TikTok"
                className="w-11 h-11 rounded-full border border-white/20 bg-white/[0.06] flex items-center justify-center text-white hover:text-white hover:bg-white/15 hover:border-white/35 transition-all shadow-md shadow-black/40 cursor-pointer"
              >
                <svg className="w-5 h-5 text-[#ffafd6]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/#dashboard"
                  data-path="dashboard"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', { hash: 'dashboard' });
                  }}
                  className="hover:text-white transition-colors"
                >
                  Dashboard
                </a>
              </li>
              <li>
                <a
                  href="/#friends"
                  data-path="friends"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', { hash: 'friends' });
                  }}
                  className="hover:text-white transition-colors"
                >
                  Friends
                </a>
              </li>
              <li>
                <a
                  href="/#groups"
                  data-path="groups"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', { hash: 'groups' });
                  }}
                  className="hover:text-white transition-colors"
                >
                  Groups
                </a>
              </li>
              <li>
                <a
                  href="/#sound-map"
                  data-path="sound-map"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', { hash: 'sound-map' });
                  }}
                  className="hover:text-white transition-colors"
                >
                  Sound Map
                </a>
              </li>
              <li>
                <a
                  href="/#live-atmosphere"
                  data-path="live-atmosphere"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', { hash: 'live-atmosphere' });
                  }}
                  className="hover:text-white transition-colors"
                >
                  Live Atmosphere
                </a>
              </li>
              <li>
                <a
                  href="/#live-atmosphere"
                  data-path="share-cards"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', { hash: 'live-atmosphere' });
                  }}
                  className="hover:text-white transition-colors"
                >
                  Share Cards
                </a>
              </li>
              <li>
                <a
                  href="/intelligence"
                  data-path="intelligence"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/intelligence');
                  }}
                  className={`hover:text-white transition-colors ${
                    currentRoute === '/intelligence' ? 'text-[#ffafd6] font-medium' : ''
                  }`}
                >
                  Musica Intelligence
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Information</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/#story"
                  data-path="about"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', { hash: 'story' });
                  }}
                  className="hover:text-white transition-colors"
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="/musica-room"
                  data-path="musica-room"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/musica-room');
                  }}
                  className={`hover:text-white transition-colors ${
                    currentRoute === '/musica-room' ? 'text-[#ffafd6] font-medium' : ''
                  }`}
                >
                  Musica Room
                </a>
              </li>
              <li>
                <a
                  href="mailto:support.musica@gmail.com"
                  data-path="support"
                  className="hover:text-white transition-colors"
                >
                  Support
                </a>
              </li>
              <li>
                <a
                  href="mailto:support.musica@gmail.com"
                  data-path="contact"
                  className="hover:text-white transition-colors"
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Legal</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/privacy"
                  data-path="privacy-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/privacy');
                  }}
                  className={`hover:text-white transition-colors ${
                    currentRoute === '/privacy' ? 'text-[#ffafd6] font-medium' : ''
                  }`}
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  data-path="terms-of-use"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/terms');
                  }}
                  className={`hover:text-white transition-colors ${
                    currentRoute === '/terms' ? 'text-[#ffafd6] font-medium' : ''
                  }`}
                >
                  Terms of Use
                </a>
              </li>
              <li>
                <a
                  href="/community-guidelines"
                  data-path="community-guidelines"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/community-guidelines');
                  }}
                  className={`hover:text-white transition-colors ${
                    currentRoute === '/community-guidelines' ? 'text-[#ffafd6] font-medium' : ''
                  }`}
                >
                  Community Guidelines
                </a>
              </li>
              {adsConfigured && (
                <li>
                  <button
                    type="button"
                    onClick={openAdPreferencesModal}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    Ad Preferences
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/80">
          <p>© 2026 Musica. Built in Cork, Ireland.</p>
          <p className="text-white/90">
            Engineered by Rhys Kavanagh
            <br />
            Designed by Alannah Field
          </p>
        </div>
      </div>
    </footer>
  );
};
