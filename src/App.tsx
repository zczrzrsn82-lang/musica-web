/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { AdConsentBanner } from './components/AdConsentBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { HomePage } from './pages/HomePage';
import { NavigateOptions, RoutePath, ROUTE_SEO } from './types/navigation';
import { loadAdSenseConfigFromFirestore } from './utils/adSense';
import { normalizeEmail, validateEmail } from './utils/emailValidation';

const AdminRoute = lazy(() => import('./pages/AdminRoute'));
const CommunityGuidelinesPage = lazy(() =>
  import('./pages/CommunityGuidelinesPage').then((m) => ({ default: m.CommunityGuidelinesPage }))
);
const IntelligencePage = lazy(() =>
  import('./pages/IntelligencePage').then((m) => ({ default: m.IntelligencePage }))
);
const MusicaRoomPage = lazy(() =>
  import('./pages/MusicaRoomPage').then((m) => ({ default: m.MusicaRoomPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsOfUsePage = lazy(() =>
  import('./pages/TermsOfUsePage').then((m) => ({ default: m.TermsOfUsePage }))
);
const DownloadModal = lazy(() =>
  import('./components/DownloadModal').then((m) => ({ default: m.DownloadModal }))
);

const ADMIN_SESSION_FLAG = 'musica_admin_active';

function normalizePath(pathname: string): RoutePath {
  const clean = (pathname.replace(/\/+$/, '') || '/').toLowerCase();
  if (clean === '/intelligence') return '/intelligence';
  if (clean === '/musica-room') return '/musica-room';
  if (clean === '/privacy') return '/privacy';
  if (clean === '/community-guidelines') return '/community-guidelines';
  if (clean === '/terms') return '/terms';
  if (clean === '/hotstuff' || clean === '/admin') return '/hotstuff';
  return '/';
}

const RouteFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center px-6" aria-busy="true">
    <div className="w-8 h-8 rounded-full border-2 border-[#d2459a]/30 border-t-[#ffafd6] animate-spin" />
  </div>
);

function AppContent() {
  const [currentRoute, setCurrentRoute] = useState<RoutePath>(() =>
    normalizePath(window.location.pathname)
  );
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloadModalMode, setDownloadModalMode] = useState<'subscribe' | 'unsubscribe'>('subscribe');
  const [unsubToastEmail, setUnsubToastEmail] = useState<string | null>(null);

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
      const targetUrl = options?.hash ? `${path}#${options.hash.replace(/^#/, '')}` : path;
      if (window.location.pathname + window.location.hash !== targetUrl) {
        window.history.pushState({ route: path }, '', targetUrl);
      }
      setCurrentRoute(path);
      scrollToHash(options?.hash, routeChanged);
    },
    [currentRoute, scrollToHash]
  );

  // If a prior /hotstuff admin session reloaded directly onto a public route, sign out lazily
  useEffect(() => {
    if (currentRoute === '/hotstuff') return;
    let hasAdminSession = false;
    try {
      hasAdminSession = window.sessionStorage.getItem(ADMIN_SESSION_FLAG) === '1';
    } catch {
      return;
    }
    if (!hasAdminSession) return;

    void (async () => {
      try {
        const [{ signOut }, { auth }] = await Promise.all([
          import('firebase/auth'),
          import('./firebase'),
        ]);
        await signOut(auth);
      } catch {
        // Ignore sign-out errors
      } finally {
        try {
          window.sessionStorage.removeItem(ADMIN_SESSION_FLAG);
        } catch {
          // Ignore storage restrictions
        }
      }
    })();
  }, [currentRoute]);

  useEffect(() => {
    const seo = ROUTE_SEO[currentRoute];
    document.title = seo.title;

    // Update meta description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', seo.description);

    // Update keywords
    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement('meta');
      metaKeywords.setAttribute('name', 'keywords');
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.setAttribute('content', seo.keywords);

    // Update canonical link
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', seo.canonical);

    // Update OpenGraph tags
    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (!ogTitle) {
      ogTitle = document.createElement('meta');
      ogTitle.setAttribute('property', 'og:title');
      document.head.appendChild(ogTitle);
    }
    ogTitle.setAttribute('content', seo.title);

    let ogDesc = document.querySelector('meta[property="og:description"]');
    if (!ogDesc) {
      ogDesc = document.createElement('meta');
      ogDesc.setAttribute('property', 'og:description');
      document.head.appendChild(ogDesc);
    }
    ogDesc.setAttribute('content', seo.description);

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', seo.canonical);

    let ogType = document.querySelector('meta[property="og:type"]');
    if (!ogType) {
      ogType = document.createElement('meta');
      ogType.setAttribute('property', 'og:type');
      document.head.appendChild(ogType);
    }
    ogType.setAttribute('content', seo.ogType);

    // Update Twitter card tags
    let twTitle = document.querySelector('meta[name="twitter:title"]');
    if (!twTitle) {
      twTitle = document.createElement('meta');
      twTitle.setAttribute('name', 'twitter:title');
      document.head.appendChild(twTitle);
    }
    twTitle.setAttribute('content', seo.title);

    let twDesc = document.querySelector('meta[name="twitter:description"]');
    if (!twDesc) {
      twDesc = document.createElement('meta');
      twDesc.setAttribute('name', 'twitter:description');
      document.head.appendChild(twDesc);
    }
    twDesc.setAttribute('content', seo.description);

    // Update or inject Schema.org JSON-LD structured data
    let jsonLdScript = document.getElementById('musica-schema-ld');
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script');
      jsonLdScript.setAttribute('id', 'musica-schema-ld');
      jsonLdScript.setAttribute('type', 'application/ld+json');
      document.head.appendChild(jsonLdScript);
    }

    const structuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': 'https://musica.irish/#organization',
          name: 'Musica',
          url: 'https://musica.irish/',
          logo: 'https://musica.irish/assets/aistudio/MusicaLaunchLogo_e17a13c3.png',
          founder: {
            '@type': 'Person',
            name: 'Rhys Kavanagh',
          },
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Cork',
            addressCountry: 'Ireland',
          },
          sameAs: ['https://musica.irish'],
        },
        {
          '@type': 'WebSite',
          '@id': 'https://musica.irish/#website',
          url: 'https://musica.irish/',
          name: 'Musica',
          description: 'Connecting people musically and socially.',
          publisher: {
            '@id': 'https://musica.irish/#organization',
          },
        },
        {
          '@type': 'SoftwareApplication',
          '@id': 'https://musica.irish/#software',
          name: 'Musica App',
          operatingSystem: 'iOS, Web',
          applicationCategory: 'SocialNetworkingApplication',
          description:
            'Connecting people musically and socially. Discover what your friends are listening to and experience music together.',
          url: 'https://musica.irish/',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'EUR',
          },
        },
      ],
    };
    jsonLdScript.textContent = JSON.stringify(structuredData, null, 2);

    if (window.location.hash) {
      scrollToHash(window.location.hash);
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [currentRoute, scrollToHash]);

  useEffect(() => {
    const onUnsubscribed = (event: Event) => {
      const custom = event as CustomEvent<string>;
      if (typeof custom.detail === 'string' && custom.detail) {
        setUnsubToastEmail(custom.detail);
      }
    };
    window.addEventListener('musica:newsletter-unsubscribed', onUnsubscribed);
    return () => window.removeEventListener('musica:newsletter-unsubscribed', onUnsubscribed);
  }, []);

  // Defer AdSense REST config check until the browser is idle so it never blocks initial paint
  useEffect(() => {
    const idleApi = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof idleApi.requestIdleCallback === 'function') {
      const id = idleApi.requestIdleCallback(
        () => {
          void loadAdSenseConfigFromFirestore();
        },
        { timeout: 2500 }
      );
      return () => idleApi.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(() => {
      void loadAdSenseConfigFromFirestore();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Preserve one-click email footer unsubscribe links (?unsubscribe=1&email=... or /unsubscribe)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const wantsUnsubscribe = params.get('unsubscribe');
      const queryEmail = params.get('email');
      const isUnsubscribePath =
        window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/unsubscribe';

      if (wantsUnsubscribe !== '1' && wantsUnsubscribe !== 'true' && !isUnsubscribePath) {
        return;
      }

      if (queryEmail && !validateEmail(queryEmail)) {
        void (async () => {
          const [
            { doc, serverTimestamp, setDoc, updateDoc },
            { BLUEPRINT_MAX_EMAIL_LEN, db, emailToSubscriberDocId },
            { adjustPublicSubscriberStats },
          ] = await Promise.all([
            import('firebase/firestore'),
            import('./firebase'),
            import('./utils/subscriberStats'),
          ]);

          const normalized = normalizeEmail(queryEmail).slice(0, BLUEPRINT_MAX_EMAIL_LEN);
          const docId = emailToSubscriberDocId(normalized);
          const docRef = doc(db, 'newsletterSubscribers', docId);

          let updatedExisting = false;
          try {
            await updateDoc(docRef, {
              status: 'unsubscribed',
              updatedAt: serverTimestamp(),
            });
            updatedExisting = true;
          } catch {
            try {
              await setDoc(docRef, {
                email: normalized,
                status: 'unsubscribed',
                source: 'newsletter-form',
                subscribedAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                testflightSent: false,
              });
            } catch {
              return;
            }
          }
          void adjustPublicSubscriberStats(updatedExisting ? 'unsubscribe' : 'new-unsubscribe');
          try {
            window.localStorage.removeItem('musica_newsletter_email');
          } catch {
            // Ignore storage restrictions
          }
          setUnsubToastEmail(normalized);
        })();
      } else {
        setDownloadModalMode('unsubscribe');
        setDownloadOpen(true);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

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
      {/* Shared Ambient Glow Backdrops across all routes (pure radial gradients, zero GPU blur cost) */}
      <div
        aria-hidden="true"
        className="fixed top-[-240px] left-1/2 -translate-x-1/2 w-[1100px] h-[680px] bg-[radial-gradient(ellipse_at_50%_40%,rgba(210,69,154,0.18)_0%,rgba(230,0,126,0.08)_38%,transparent_70%)] pointer-events-none z-0"
      />
      <div
        aria-hidden="true"
        className="fixed top-[35%] right-[-280px] w-[720px] h-[720px] bg-[radial-gradient(circle_at_50%_50%,rgba(100,34,70,0.22)_0%,rgba(100,34,70,0.08)_42%,transparent_70%)] pointer-events-none z-0"
      />

      <SiteHeader
        currentRoute={currentRoute}
        onNavigate={navigate}
        onOpenDownload={() => {
          setDownloadModalMode('subscribe');
          setDownloadOpen(true);
        }}
      />

      {unsubToastEmail && (
        <div
          role="status"
          className="relative z-40 border-b border-white/10 bg-[#220618]/95 backdrop-blur-md"
        >
          <div className="max-w-6xl mx-auto px-6 lg:px-8 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5 text-white/90">
              <CheckCircle2 className="w-4 h-4 text-[#ffafd6] shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-white">{unsubToastEmail}</strong> has been unsubscribed from
                the Musica newsletter.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setUnsubToastEmail(null)}
              aria-label="Dismiss unsubscribe confirmation"
              className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 relative z-10">
        {currentRoute === '/' && (
          <HomePage
            onNavigate={navigate}
            onOpenDownload={() => {
              setDownloadModalMode('subscribe');
              setDownloadOpen(true);
            }}
          />
        )}
        {currentRoute !== '/' && (
          <Suspense fallback={<RouteFallback />}>
            {currentRoute === '/intelligence' && <IntelligencePage onNavigate={navigate} />}
            {currentRoute === '/musica-room' && (
              <MusicaRoomPage
                onNavigate={navigate}
                onOpenDownload={() => {
                  setDownloadModalMode('subscribe');
                  setDownloadOpen(true);
                }}
              />
            )}
            {currentRoute === '/community-guidelines' && (
              <CommunityGuidelinesPage onNavigate={navigate} />
            )}
            {currentRoute === '/privacy' && <PrivacyPolicyPage onNavigate={navigate} />}
            {currentRoute === '/terms' && <TermsOfUsePage onNavigate={navigate} />}
            {currentRoute === '/hotstuff' && <AdminRoute onNavigate={navigate} />}
          </Suspense>
        )}
      </div>

      <SiteFooter currentRoute={currentRoute} onNavigate={navigate} />

      {downloadOpen && (
        <Suspense fallback={null}>
          <DownloadModal
            isOpen={downloadOpen}
            initialMode={downloadModalMode}
            onClose={() => setDownloadOpen(false)}
            onNavigate={navigate}
          />
        </Suspense>
      )}
      <AdConsentBanner currentRoute={currentRoute} onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
