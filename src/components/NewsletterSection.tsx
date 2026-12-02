import React, { useCallback, useEffect, useRef, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  UserMinus,
} from 'lucide-react';
import { ASSETS } from '../constants/assets';
import {
  BLUEPRINT_MAX_EMAIL_LEN,
  db,
  DEFAULT_TESTFLIGHT_URL,
  emailToSubscriberDocId,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { NavigateFn } from '../types/navigation';
import { normalizeEmail, validateEmail } from '../utils/emailValidation';
import { dispatchWelcomeEmail } from '../utils/newsletterApi';
import { adjustPublicSubscriberStats } from '../utils/subscriberStats';
import { SubscriberCount } from './SubscriberCount';

interface NewsletterSectionProps {
  onNavigate: NavigateFn;
}

const STORAGE_KEY = 'musica_newsletter_email';

function getInitialSubscribedEmail(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export const NewsletterSection: React.FC<NewsletterSectionProps> = ({ onNavigate }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [mode, setMode] = useState<'subscribe' | 'unsubscribe'>('subscribe');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hasBlurred, setHasBlurred] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(getInitialSubscribedEmail);
  const [unsubscribedEmail, setUnsubscribedEmail] = useState<string | null>(null);
  const [welcomeEmailSent, setWelcomeEmailSent] = useState(false);
  const [testflightUrl, setTestflightUrl] = useState<string>(DEFAULT_TESTFLIGHT_URL);
  const [autoSendTestflight, setAutoSendTestflight] = useState<boolean>(true);
  const [copiedTf, setCopiedTf] = useState(false);

  // Subtle viewport entrance trigger (immediately visible for zero-latency accessibility, animates smoothly on scroll)
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Load live TestFlight link from public appSettings/public document if configured
  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      try {
        const snap = await getDoc(doc(db, 'appSettings', 'public'));
        if (!active) return;
        const data = snap.data();
        const url = data?.testflightUrl;
        if (typeof url === 'string' && url.trim().startsWith('https://')) {
          setTestflightUrl(url.trim());
        }
        if (typeof data?.autoSendTestflight === 'boolean') {
          setAutoSendTestflight(data.autoSendTestflight);
        }
      } catch {
        // Keep DEFAULT_TESTFLIGHT_URL fallback
      }
    };
    void loadSettings();
    return () => {
      active = false;
    };
  }, []);

  const performUnsubscribe = useCallback(async (rawEmail: string) => {
    const validationError = validateEmail(rawEmail);
    if (validationError) {
      setError(validationError);
      return;
    }

    const normalized = normalizeEmail(rawEmail).slice(0, BLUEPRINT_MAX_EMAIL_LEN);
    const docId = emailToSubscriberDocId(normalized);
    const docRef = doc(db, 'newsletterSubscribers', docId);
    const docPath = `newsletterSubscribers/${docId}`;

    setError(null);
    setSubmitting(true);

    try {
      let updatedExistingSubscriber = false;
      try {
        await updateDoc(docRef, {
          status: 'unsubscribed',
          updatedAt: serverTimestamp(),
        });
        updatedExistingSubscriber = true;
      } catch {
        // If no deterministic record existed yet, record an explicit unsubscribed entry
        await setDoc(docRef, {
          email: normalized,
          status: 'unsubscribed',
          source: 'newsletter-form',
          subscribedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          testflightSent: false,
        });
      }
      void adjustPublicSubscriberStats(
        updatedExistingSubscriber ? 'unsubscribe' : 'new-unsubscribe'
      );

      setMode('unsubscribe');
      setUnsubscribedEmail(normalized);
      setSubscribedEmail(null);
      setWelcomeEmailSent(false);
      setEmail('');
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage restrictions
      }
      window.dispatchEvent(
        new CustomEvent('musica:newsletter-unsubscribed', { detail: normalized })
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      } catch {
        setError('Could not process your unsubscribe request right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }, []);

  // Support one-click unsubscribe links from email footers (?unsubscribe=1&email=...)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const wantsUnsubscribe = params.get('unsubscribe');
      const queryEmail = params.get('email');
      const isUnsubscribePath =
        window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/unsubscribe';

      if (wantsUnsubscribe === '1' || wantsUnsubscribe === 'true' || isUnsubscribePath) {
        setMode('unsubscribe');
        window.setTimeout(() => {
          sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);

        if (queryEmail && !validateEmail(queryEmail)) {
          const cleanQueryEmail = queryEmail.trim().toLowerCase();
          setEmail(cleanQueryEmail);
          void performUnsubscribe(cleanQueryEmail);
        }
      }
    } catch {
      // Ignore URL parsing issues
    }
  }, [performUnsubscribe]);

  useEffect(() => {
    const onSubscribed = (event: Event) => {
      const custom = event as CustomEvent<string>;
      if (typeof custom.detail === 'string' && custom.detail) {
        setSubscribedEmail(custom.detail);
        setUnsubscribedEmail(null);
        setMode('subscribe');
      }
    };
    const onUnsubscribed = (event: Event) => {
      const custom = event as CustomEvent<string>;
      if (typeof custom.detail === 'string' && custom.detail) {
        setSubscribedEmail(null);
        setUnsubscribedEmail(custom.detail);
        setMode('unsubscribe');
      }
    };
    window.addEventListener('musica:newsletter-subscribed', onSubscribed);
    window.addEventListener('musica:newsletter-unsubscribed', onUnsubscribed);
    return () => {
      window.removeEventListener('musica:newsletter-subscribed', onSubscribed);
      window.removeEventListener('musica:newsletter-unsubscribed', onUnsubscribed);
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = e.target.value;
    setEmail(nextValue);

    if (error || hasBlurred) {
      setError(nextValue.trim() ? validateEmail(nextValue) : null);
    }
  };

  const handleBlur = () => {
    setHasBlurred(true);
    if (email.trim()) {
      setError(validateEmail(email));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (mode === 'unsubscribe') {
      await performUnsubscribe(email);
      return;
    }

    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      inputRef.current?.focus();
      return;
    }

    const normalized = normalizeEmail(email).slice(0, BLUEPRINT_MAX_EMAIL_LEN);
    setError(null);
    setSubmitting(true);

    const docId = emailToSubscriberDocId(normalized);
    const docRef = doc(db, 'newsletterSubscribers', docId);
    const docPath = `newsletterSubscribers/${docId}`;

    try {
      let createdNewSubscriber = false;
      const wasLocallyUnsubscribed = unsubscribedEmail === normalized;
      try {
        await setDoc(docRef, {
          email: normalized,
          status: 'active',
          source: 'newsletter-form',
          subscribedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          testflightSent: false,
        });
        createdNewSubscriber = true;
      } catch {
        // Reactivate existing subscriber document if already created previously
        await updateDoc(docRef, {
          status: 'active',
          updatedAt: serverTimestamp(),
        });
      }
      if (createdNewSubscriber) {
        void adjustPublicSubscriberStats('new-subscribe');
      } else if (wasLocallyUnsubscribed) {
        void adjustPublicSubscriberStats('resubscribe');
      }

      let autoEmailDispatched = false;
      if (autoSendTestflight) {
        const dispatch = await dispatchWelcomeEmail({
          email: normalized,
          testflightUrl,
          mode: 'auto',
        });
        autoEmailDispatched = dispatch.sent || dispatch.alreadySent;
        if (autoEmailDispatched) {
          try {
            await updateDoc(docRef, {
              testflightSent: true,
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Non-blocking: email already delivered or previously sent
          }
        }
      }

      setHasBlurred(false);
      setUnsubscribedEmail(null);
      setWelcomeEmailSent(autoEmailDispatched);
      setSubscribedEmail(normalized);
      setEmail('');

      try {
        window.localStorage.setItem(STORAGE_KEY, normalized);
      } catch {
        // Ignore storage errors in restricted contexts
      }
      window.dispatchEvent(
        new CustomEvent('musica:newsletter-subscribed', { detail: normalized })
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      } catch {
        setError('Could not save your subscription right now. Please try again shortly.');
        inputRef.current?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTestflight = () => {
    navigator.clipboard?.writeText(testflightUrl).catch(() => {});
    setCopiedTf(true);
    window.setTimeout(() => setCopiedTf(false), 2000);
  };

  const handleReset = () => {
    setSubscribedEmail(null);
    setUnsubscribedEmail(null);
    setError(null);
    setHasBlurred(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  const entranceClass = isVisible ? 'anim-newsletter-enter' : '';

  return (
    <section
      ref={sectionRef}
      className="py-24 border-t border-white/10 relative scroll-mt-20 overflow-hidden"
      id="newsletter"
      aria-labelledby="newsletter-heading"
    >
      {/* Ambient background refraction glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[340px] rounded-full bg-[#d2459a]/15 blur-[130px]"
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-8 relative z-10">
        {/* Single-Elevation Glassmorphic Surface using apple-glass-card */}
        <div
          className={`apple-glass-card subtle-sheen relative rounded-3xl overflow-hidden transition-transform duration-300 ${entranceClass}`}
        >
          {/* Specular top glass highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10 items-stretch">
            {/* Left Editorial Column */}
            <div
              className={`lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-between space-y-8 ${
                isVisible ? 'anim-newsletter-enter anim-newsletter-delay-1' : ''
              }`}
            >
              <div className="space-y-6">
                <div className="flex items-center gap-3.5">
                  <img
                    src={ASSETS.logo}
                    alt="Musica Emblem"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-2xl object-cover border border-white/15 shadow-md shadow-[#d2459a]/20"
                  />
                  <div className="text-xs text-white/65">
                    <p className="font-semibold text-[#ffafd6]">
                      Musica Dispatch · Cork, Ireland
                    </p>
                    <p>iOS 18+ TestFlight Access &amp; Release Notes</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h2
                    id="newsletter-heading"
                    className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.12] [text-wrap:balance]"
                  >
                    Get your TestFlight invite &amp; studio dispatches.
                  </h2>
                  <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                    Sign up once to receive your iOS 18+ Apple TestFlight link and follow along as
                    we ship new Sound Map layers, Live Atmosphere moods, and Musica Room updates.
                  </p>
                </div>
              </div>

              <SubscriberCount variant="newsletter" />

              {/* Clean unboxed editorial highlights */}
              <div
                className={`pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs ${
                  isVisible ? 'anim-newsletter-enter anim-newsletter-delay-2' : ''
                }`}
              >
                <div className="space-y-1">
                  <p className="font-semibold text-white">01. Instant TestFlight</p>
                  <p className="text-white/55 leading-relaxed">
                    Direct iOS 18+ beta link unlocked &amp; emailed on signup.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-white">02. Musica Room Drops</p>
                  <p className="text-white/55 leading-relaxed">
                    Major feature releases &amp; Cork studio notes only.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-white">03. One-Tap Opt-Out</p>
                  <p className="text-white/55 leading-relaxed">
                    Unsubscribe anytime right here or from any email footer.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Glassmorphic Form Column */}
            <div
              className={`lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center bg-white/[0.015] ${
                isVisible ? 'anim-newsletter-enter anim-newsletter-delay-3' : ''
              }`}
            >
              <div className="space-y-6">
                {/* Mode Switcher: Subscribe vs Unsubscribe */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/10">
                  <div
                    role="tablist"
                    aria-label="Newsletter membership action"
                    className="inline-flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-black/30"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'subscribe'}
                      onClick={() => {
                        setMode('subscribe');
                        setError(null);
                      }}
                      className={`min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        mode === 'subscribe'
                          ? 'bg-[#d2459a] text-white shadow-sm shadow-[#d2459a]/30'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      Join &amp; Get TestFlight
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'unsubscribe'}
                      onClick={() => {
                        setMode('unsubscribe');
                        setError(null);
                        if (subscribedEmail && !email) {
                          setEmail(subscribedEmail);
                        }
                      }}
                      className={`min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        mode === 'unsubscribe'
                          ? 'bg-white/15 text-white'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                      Unsubscribe
                    </button>
                  </div>

                  <span className="text-xs text-white/50 font-mono tabular-nums">
                    iOS 18.0+ · iPhone
                  </span>
                </div>

                {/* State A: Subscribed + Instant TestFlight Access */}
                {mode === 'subscribe' && subscribedEmail ? (
                  <div
                    key="state-subscribed"
                    role="status"
                    className="space-y-5 anim-newsletter-state"
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-white">
                          You’re on the list ({subscribedEmail})
                        </p>
                        <p className="text-xs text-white/70 leading-relaxed">
                          {welcomeEmailSent ? (
                            <>
                              We’ve emailed your TestFlight link, App Store launch notification
                              confirmation, and newsletter welcome to{' '}
                              <span className="text-[#ffafd6] font-medium">{subscribedEmail}</span>
                              —and you can open TestFlight directly below.
                            </>
                          ) : (
                            <>
                              Your TestFlight invite is ready below, and{' '}
                              <span className="text-[#ffafd6] font-medium">{subscribedEmail}</span>{' '}
                              is signed up for App Store launch alerts and Musica newsletters.
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Instant TestFlight Access Action Area separated by hairline */}
                    <div className="pt-4 border-t border-white/10 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#ffafd6]">
                          Apple TestFlight · iOS 18+ Beta
                        </span>
                        <span className="text-white/55 font-mono">Ready to install</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={testflightUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition duration-150 active:scale-[0.99] whitespace-nowrap shrink-0"
                        >
                          <span>Open in Apple TestFlight</span>
                          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={handleCopyTestflight}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-medium text-white hover:bg-white/12 transition duration-150 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {copiedTf ? (
                            <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{copiedTf ? 'Copied' : 'Copy link'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
                      <button
                        type="button"
                        onClick={handleReset}
                        className="text-white/60 hover:text-white underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Use a different email
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        aria-busy={submitting}
                        onClick={() => void performUnsubscribe(subscribedEmail)}
                        className="inline-flex items-center gap-1.5 text-rose-300/85 hover:text-rose-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        {submitting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{submitting ? 'Unsubscribing…' : 'Unsubscribe this email'}</span>
                      </button>
                    </div>
                  </div>
                ) : mode === 'unsubscribe' && unsubscribedEmail ? (
                  /* State B: Unsubscribed Confirmation */
                  <div
                    key="state-unsubscribed"
                    role="status"
                    className="space-y-4 anim-newsletter-state"
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        className="w-5 h-5 text-[#ffafd6] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-white">You’ve been unsubscribed</p>
                        <p className="text-xs text-white/70 leading-relaxed">
                          <span className="text-white font-medium">{unsubscribedEmail}</span> has
                          been marked as unsubscribed and will no longer receive Musica newsletter
                          emails.
                        </p>
                      </div>
                    </div>
                    <div className="pt-3 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setUnsubscribedEmail(null);
                          setMode('subscribe');
                        }}
                        className="text-xs font-medium text-[#ffafd6] hover:text-white underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        Changed your mind? Re-subscribe anytime →
                      </button>
                    </div>
                  </div>
                ) : (
                  /* State C: Active Glass Form (Subscribe or Unsubscribe) */
                  <form
                    key={`form-${mode}`}
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-4 anim-newsletter-state"
                  >
                    <div className="space-y-1.5">
                      <label
                        htmlFor="newsletter-email"
                        className="block text-xs font-semibold text-white/85"
                      >
                        {mode === 'subscribe'
                          ? 'Email address for TestFlight & Musica updates'
                          : 'Enter your email address to unsubscribe'}
                      </label>
                      <p className="text-xs text-white/55">
                        {mode === 'subscribe'
                          ? 'We’ll reveal the Apple TestFlight invite right away and email you a copy.'
                          : 'Your email will be immediately removed from active Musica newsletter dispatches.'}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                      <input
                        ref={inputRef}
                        id="newsletter-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        maxLength={BLUEPRINT_MAX_EMAIL_LEN}
                        value={email}
                        disabled={submitting}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="you@example.com"
                        aria-invalid={error ? 'true' : 'false'}
                        aria-describedby={error ? 'newsletter-error' : 'newsletter-note'}
                        className={`min-h-[48px] flex-1 rounded-full bg-black/40 border px-5 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 transition-all duration-150 disabled:opacity-60 ${
                          error
                            ? 'border-rose-400/80 focus:border-rose-400 focus:ring-rose-400/30'
                            : 'border-white/15 hover:border-white/25 focus:border-[#d2459a] focus:ring-[#d2459a]/30'
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        aria-busy={submitting}
                        className={`min-h-[48px] inline-flex items-center justify-center gap-2 font-semibold px-6 py-3 rounded-full transition-all duration-150 active:scale-[0.98] text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-75 disabled:cursor-wait ${
                          mode === 'subscribe'
                            ? 'bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white hover:opacity-95 shadow-lg shadow-[#d2459a]/25'
                            : 'border border-white/20 bg-white/10 text-white hover:bg-white/15'
                        }`}
                      >
                        {submitting && (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {submitting
                            ? mode === 'subscribe'
                              ? 'Signing up…'
                              : 'Unsubscribing…'
                            : mode === 'subscribe'
                            ? 'Get TestFlight & Subscribe'
                            : 'Unsubscribe Email'}
                        </span>
                      </button>
                    </div>

                    {error ? (
                      <div
                        id="newsletter-error"
                        role="alert"
                        aria-live="polite"
                        className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 anim-newsletter-state"
                      >
                        <AlertCircle
                          className="w-4 h-4 text-rose-300 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{error}</span>
                      </div>
                    ) : (
                      <div
                        id="newsletter-note"
                        className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs text-white/50"
                      >
                        <span>
                          {mode === 'subscribe' ? (
                            <>
                              Includes your iOS 18+ TestFlight link. Read our{' '}
                              <a
                                href="/privacy"
                                onClick={(e) => {
                                  e.preventDefault();
                                  onNavigate('/privacy');
                                }}
                                className="text-white/75 hover:text-[#ffafd6] underline underline-offset-2 transition-colors"
                              >
                                Privacy Policy
                              </a>
                              .
                            </>
                          ) : (
                            'One-click opt-out with zero password required.'
                          )}
                        </span>
                        {mode === 'subscribe' && (
                          <button
                            type="button"
                            onClick={() => {
                              setMode('unsubscribe');
                              setError(null);
                            }}
                            className="text-white/65 hover:text-white underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Unsubscribe instead
                          </button>
                        )}
                      </div>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

