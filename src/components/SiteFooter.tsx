import React from 'react';
import { ASSETS } from '../constants/assets';
import { NavigateFn, RoutePath } from '../types/navigation';

interface SiteFooterProps {
  currentRoute: RoutePath;
  onNavigate: NavigateFn;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ currentRoute, onNavigate }) => {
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
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-lg object-cover"
                src={ASSETS.logo}
              />
              <span className="text-xl font-bold tracking-tight text-white">Musica</span>
            </a>
            <p className="text-sm text-white/60 max-w-sm leading-relaxed">
              Connecting people musically and socially. Discover what your friends are listening to, express your identity and experience music together.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Explore</h4>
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
            <h4 className="text-sm font-semibold text-white mb-4">Information</h4>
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
                  href="/community-guidelines"
                  data-path="safety-centre"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/community-guidelines');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Safety Centre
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
              <li>
                <a
                  href="/admin"
                  data-path="admin"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/admin');
                  }}
                  className={`hover:text-white transition-colors ${
                    currentRoute === '/admin' ? 'text-[#ffafd6] font-medium' : ''
                  }`}
                >
                  Newsletter Admin
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Legal</h4>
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
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/40">
          <p>© 2026 Musica. Built in Cork, Ireland.</p>
          <p className="text-white/60">
            Engineered by Rhys Kavanagh
            <br />
            Designed by Alannah Field
          </p>
        </div>
      </div>
    </footer>
  );
};
