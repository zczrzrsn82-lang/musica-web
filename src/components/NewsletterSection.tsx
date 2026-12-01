import React, { useEffect, useRef, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  BLUEPRINT_MAX_EMAIL_LEN,
  db,
  generateSafeDocId,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { NavigateFn } from '../types/navigation';
import { normalizeEmail, validateEmail } from '../utils/emailValidation';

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
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hasBlurred, setHasBlurred] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(getInitialSubscribedEmail);

  useEffect(() => {
    const onSubscribed = (event: Event) => {
      const custom = event as CustomEvent<string>;
      if (typeof custom.detail === 'string' && custom.detail) {
        setSubscribedEmail(custom.detail);
      }
    };
    window.addEventListener('musica:newsletter-subscribed', onSubscribed);
    return () => window.removeEventListener('musica:newsletter-subscribed', onSubscribed);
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
    const validationError = validateEmail(email);

    if (validationError) {
      setError(validationError);
      inputRef.current?.focus();
      return;
    }

    const normalized = normalizeEmail(email).slice(0, BLUEPRINT_MAX_EMAIL_LEN);
    setError(null);
    setSubmitting(true);

    const docId = generateSafeDocId();
    const docPath = `newsletterSubscribers/${docId}`;

    try {
      await setDoc(doc(db, 'newsletterSubscribers', docId), {
        email: normalized,
        status: 'active',
        source: 'newsletter-form',
        subscribedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setHasBlurred(false);
      setSubscribedEmail(normalized);
      setEmail('');

      try {
        window.localStorage.setItem(STORAGE_KEY, normalized);
      } catch {
        // Ignore storage errors in restricted contexts
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      } catch {
        setError('Could not save your subscription right now. Please try again shortly.');
        inputRef.current?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubscribedEmail(null);
    setError(null);
    setHasBlurred(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  return (
    <section
      className="py-20 border-t border-white/10 relative scroll-mt-20"
      id="newsletter"
      aria-labelledby="newsletter-heading"
    >
      <div className="max-w-5xl mx-auto px-6 lg:px-8">
        <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-8 sm:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Copy */}
            <div className="lg:col-span-6 space-y-2.5">
              <p className="text-xs font-semibold tracking-wide text-[#ffafd6]">
                Musica Newsletter
              </p>
              <h2
                id="newsletter-heading"
                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]"
              >
                Stay in the loop with Musica.
              </h2>
              <p className="text-sm sm:text-base text-white/70 leading-relaxed">
                Get occasional updates on new releases, Sound Map drops, and Musica Room
                announcements — no spam.
              </p>
            </div>

            {/* Form or Confirmation */}
            <div className="lg:col-span-6">
              {subscribedEmail ? (
                <div
                  role="status"
                  className="rounded-2xl border border-[#d2459a]/35 bg-[#d2459a]/10 p-5 space-y-2"
                >
                  <p className="text-sm font-semibold text-white">You’re subscribed</p>
                  <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                    We’ve added <span className="text-[#ffafd6] font-medium">{subscribedEmail}</span>{' '}
                    to the Musica mailing list. We’ll only write when something worth sharing drops.
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="pt-1 text-xs font-medium text-white/65 hover:text-white underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    Use another email
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-3">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <label htmlFor="newsletter-email" className="sr-only">
                      Email address
                    </label>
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
                      className={`min-h-[48px] flex-1 rounded-full bg-white/[0.04] border px-5 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 transition-colors disabled:opacity-60 ${
                        error
                          ? 'border-rose-400/80 focus:border-rose-400 focus:ring-rose-400/30'
                          : 'border-white/15 focus:border-[#d2459a] focus:ring-[#d2459a]/30'
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="min-h-[48px] inline-flex items-center justify-center bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold px-7 py-3 rounded-full hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition active:scale-95 text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {submitting ? 'Subscribing…' : 'Subscribe'}
                    </button>
                  </div>

                  {error ? (
                    <div
                      id="newsletter-error"
                      role="alert"
                      aria-live="polite"
                      className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                    >
                      <svg
                        aria-hidden="true"
                        className="w-4 h-4 text-rose-300 shrink-0 mt-0.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      <span>{error}</span>
                    </div>
                  ) : (
                    <p id="newsletter-note" className="text-xs text-white/50 pl-2">
                      Unsubscribe anytime. Read our{' '}
                      <a
                        href="/privacy"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate('/privacy');
                        }}
                        className="text-white/70 hover:text-[#ffafd6] underline underline-offset-2 transition-colors"
                      >
                        Privacy Policy
                      </a>
                      .
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
