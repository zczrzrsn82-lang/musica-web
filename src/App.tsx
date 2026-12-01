/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { DownloadModal } from './components/DownloadModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { FirebaseProvider, useFirebase } from './context/FirebaseContext';
import { AdminPage } from './pages/AdminPage';
import { CommunityGuidelinesPage } from './pages/CommunityGuidelinesPage';
import { HomePage } from './pages/HomePage';
import { IntelligencePage } from './pages/IntelligencePage';
import { MusicaRoomPage } from './pages/MusicaRoomPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsOfUsePage } from './pages/TermsOfUsePage';
import { NavigateOptions, RoutePath } from './types/navigation';

function normalizePath(pathname: string): RoutePath {
  const clean = (pathname.replace(/\/+$/, '') || '/').toLowerCase();
  if (clean === '/intelligence') return '/intelligence';
  if (clean === '/musica-room') return '/musica-room';
  if (clean === '/privacy') return '/privacy';
  if (clean === '/community-guidelines') return '/community-guidelines';
  if (clean === '/terms') return '/terms';
  if (clean === '/hotstuff') return '/hotstuff';
  return '/';
}

const PAGE_TITLES: Record<RoutePath, string> = {
  '/': 'Musica — Music Brings Us Together',
  '/intelligence': 'Musica Intelligence — Understanding More Than Words',
  '/musica-room': 'Musica Room — Official Updates & Release Notes',
  '/privacy': 'Musica — Privacy Policy',
  '/community-guidelines': 'Musica — Community Guidelines',
  '/terms': 'Musica — Terms of Use',
  '/hotstuff': 'Musica',
};

function AppContent() {
  const { user, signOut } = useFirebase();
  const [currentRoute, setCurrentRoute] = useState<RoutePath>(() =>
    normalizePath(window.location.pathname)
  );
  const [downloadOpen, setDownloadOpen] = useState(false);

  const scrollToHash = useCallback((hash?: string, instantTop = false) => {
    if (!hash) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: instantTop ? ('instant' as ScrollBehavior) : 'smooth',
      });
      return;
    }
    const cleanId = hash.replace(/^#/, '');
    window.setTimeout(() => {
      const target = document.getElementById(cleanId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      }
    }, 60);
  }, []);

  const navigate = useCallback(
    (path: RoutePath, options?: NavigateOptions) => {
      const routeChanged = path !== currentRoute;
      if (path !== '/hotstuff' && user) {
        void signOut();
      }
      const targetUrl = options?.hash ? `${path}#${options.hash.replace(/^#/, '')}` : path;
      if (window.location.pathname + window.location.hash !== targetUrl) {
        window.history.pushState({ route: path }, '', targetUrl);
      }
      setCurrentRoute(path);
      scrollToHash(options?.hash, routeChanged);
    },
    [currentRoute, scrollToHash, signOut, user]
  );

  // Automatically log out whenever the user is on any route other than /hotstuff
  useEffect(() => {
    if (currentRoute !== '/hotstuff' && user) {
      void signOut();
    }
  }, [currentRoute, user, signOut]);

  useEffect(() => {
    document.title = PAGE_TITLES[currentRoute];
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [currentRoute]);

  useEffect(() => {
    const handlePopState = () => {
      const nextRoute = normalizePath(window.location.pathname);
      setCurrentRoute(nextRoute);
      scrollToHash(window.location.hash || undefined);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [scrollToHash]);

  return (
    <div className="bg-[#0d0208] text-white selection:bg-[#d2459a] selection:text-white min-h-screen overflow-x-hidden relative flex flex-col">
      {/* Shared Ambient Glow Backdrops across all routes */}
      <div className="fixed top-[-150px] left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-[#d2459a]/20 via-[#e6007e]/10 to-transparent blur-[140px] pointer-events-none z-0" />
      <div className="fixed top-[45%] right-[-200px] w-[500px] h-[500px] bg-[#642246]/25 blur-[160px] pointer-events-none z-0" />

      <SiteHeader
        currentRoute={currentRoute}
        onNavigate={navigate}
        onOpenDownload={() => setDownloadOpen(true)}
      />

      <div className="flex-1 relative z-10">
        {currentRoute === '/' && (
          <HomePage onNavigate={navigate} onOpenDownload={() => setDownloadOpen(true)} />
        )}
        {currentRoute === '/intelligence' && <IntelligencePage onNavigate={navigate} />}
        {currentRoute === '/musica-room' && (
          <MusicaRoomPage onNavigate={navigate} onOpenDownload={() => setDownloadOpen(true)} />
        )}
        {currentRoute === '/community-guidelines' && (
          <CommunityGuidelinesPage onNavigate={navigate} />
        )}
        {currentRoute === '/privacy' && <PrivacyPolicyPage onNavigate={navigate} />}
        {currentRoute === '/terms' && <TermsOfUsePage onNavigate={navigate} />}
        {currentRoute === '/hotstuff' && <AdminPage onNavigate={navigate} />}
      </div>

      <SiteFooter currentRoute={currentRoute} onNavigate={navigate} />
      <DownloadModal
        isOpen={downloadOpen}
        onClose={() => setDownloadOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <AppContent />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
