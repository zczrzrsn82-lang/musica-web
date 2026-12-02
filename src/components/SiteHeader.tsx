import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ASSETS } from '../constants/assets';
import { NavigateFn, RoutePath } from '../types/navigation';

interface SiteHeaderProps {
  currentRoute: RoutePath;
  onNavigate: NavigateFn;
  onOpenDownload: () => void;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  currentRoute,
  onNavigate,
  onOpenDownload,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (path: RoutePath, hash?: string) => {
    setMobileMenuOpen(false);
    onNavigate(path, hash ? { hash } : undefined);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#12020b]/85 backdrop-blur-md border-b border-white/10 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
        {/* Logo + Brand */}
        <a
          href="/"
          data-path="overview"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="flex items-center gap-3 group shrink-0"
        >
          <img
            alt="Musica"
            width={32}
            height={32}
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg object-cover shadow-md shadow-[#d2459a]/30 group-hover:scale-105 transition-transform"
            src={ASSETS.logoSm}
          />
          <span className="text-xl font-bold tracking-tight text-white whitespace-nowrap">
            Musica
          </span>
        </a>

        {/* Desktop Nav — identical across every screen */}
        <nav className="hidden xl:flex items-center gap-4 2xl:gap-5 text-sm font-medium text-white/70">
          <a
            href="/"
            data-path="overview"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/', 'overview');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentRoute === '/' ? 'text-white font-semibold' : ''
            }`}
          >
            Overview
          </a>
          <a
            href="/#friends"
            data-path="friends"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/', 'friends');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Friends
          </a>
          <a
            href="/#groups"
            data-path="groups"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/', 'groups');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Groups
          </a>
          <a
            href="/#sound-map"
            data-path="sound-map"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/', 'sound-map');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Sound Map
          </a>
          <a
            href="/#live-atmosphere"
            data-path="live-atmosphere"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/', 'live-atmosphere');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Live Atmosphere
          </a>
          <a
            href="/intelligence"
            data-path="intelligence"
            aria-current={currentRoute === '/intelligence' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/intelligence');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentRoute === '/intelligence' ? 'text-[#ffafd6] font-semibold' : ''
            }`}
          >
            Intelligence
          </a>
          <a
            href="/#story"
            data-path="our-story"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/', 'story');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Our Story
          </a>
          <a
            href="/musica-room"
            data-path="musica-room"
            aria-current={currentRoute === '/musica-room' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/musica-room');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentRoute === '/musica-room' ? 'text-[#ffafd6] font-semibold' : ''
            }`}
          >
            Musica Room
          </a>
          <a
            href="/privacy"
            data-path="privacy-policy"
            aria-current={currentRoute === '/privacy' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/privacy');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentRoute === '/privacy' ? 'text-[#ffafd6] font-semibold' : ''
            }`}
          >
            Privacy Policy
          </a>
          <a
            href="/terms"
            data-path="terms-of-use"
            aria-current={currentRoute === '/terms' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/terms');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentRoute === '/terms' ? 'text-[#ffafd6] font-semibold' : ''
            }`}
          >
            Terms of Use
          </a>
          <a
            href="/community-guidelines"
            data-path="community-guidelines"
            aria-current={currentRoute === '/community-guidelines' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/community-guidelines');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentRoute === '/community-guidelines' ? 'text-[#ffafd6] font-semibold' : ''
            }`}
          >
            Guidelines
          </a>
        </nav>

        {/* Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0 xl:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="xl:hidden w-10 h-10 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-white cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-white/10 bg-[#12020b]/95 px-6 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleNav('/', 'overview')}
              className="text-left py-2 text-white/80 hover:text-white cursor-pointer"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => handleNav('/', 'friends')}
              className="text-left py-2 text-white/80 hover:text-white cursor-pointer"
            >
              Friends
            </button>
            <button
              type="button"
              onClick={() => handleNav('/', 'groups')}
              className="text-left py-2 text-white/80 hover:text-white cursor-pointer"
            >
              Groups
            </button>
            <button
              type="button"
              onClick={() => handleNav('/', 'sound-map')}
              className="text-left py-2 text-white/80 hover:text-white cursor-pointer"
            >
              Sound Map
            </button>
            <button
              type="button"
              onClick={() => handleNav('/', 'live-atmosphere')}
              className="text-left py-2 text-white/80 hover:text-white cursor-pointer"
            >
              Live Atmosphere
            </button>
            <button
              type="button"
              onClick={() => handleNav('/intelligence')}
              className={`text-left py-2 cursor-pointer ${
                currentRoute === '/intelligence' ? 'text-[#ffafd6] font-semibold' : 'text-white/80 hover:text-white'
              }`}
            >
              Intelligence
            </button>
            <button
              type="button"
              onClick={() => handleNav('/', 'story')}
              className="text-left py-2 text-white/80 hover:text-white cursor-pointer"
            >
              Our Story
            </button>
            <button
              type="button"
              onClick={() => handleNav('/musica-room')}
              className={`text-left py-2 cursor-pointer ${
                currentRoute === '/musica-room' ? 'text-[#ffafd6] font-semibold' : 'text-white/80 hover:text-white'
              }`}
            >
              Musica Room
            </button>
            <button
              type="button"
              onClick={() => handleNav('/privacy')}
              className={`text-left py-2 cursor-pointer ${
                currentRoute === '/privacy' ? 'text-[#ffafd6] font-semibold' : 'text-white/80 hover:text-white'
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => handleNav('/terms')}
              className={`text-left py-2 cursor-pointer ${
                currentRoute === '/terms' ? 'text-[#ffafd6] font-semibold' : 'text-white/80 hover:text-white'
              }`}
            >
              Terms of Use
            </button>
            <button
              type="button"
              onClick={() => handleNav('/community-guidelines')}
              className={`text-left py-2 cursor-pointer ${
                currentRoute === '/community-guidelines' ? 'text-[#ffafd6] font-semibold' : 'text-white/80 hover:text-white'
              }`}
            >
              Community Guidelines
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
