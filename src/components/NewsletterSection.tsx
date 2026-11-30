import React, { useState } from 'react';
import { NavigateFn } from '../types/navigation';

interface NewsletterSectionProps {
  onNavigate: NavigateFn;
}

const STORAGE_KEY = 'musica_newsletter_email';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getInitialSubscribedEmail(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export const NewsletterSection: React.FC<NewsletterSectionProps> = ({ onNavigate }) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(getInitialSubscribedEmail);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setError('Please enter your email address.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError(null);
    setSubscribedEmail(trimmed);
    setEmail('');

    try {
      window.localStorage.setItem(STORAGE_KEY, trimmed);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  const handleReset = () => {
    setSubscribedEmail(null);
    setError(null);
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
                      id="newsletter-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="you@example.com"
                      aria-invalid={error ? 'true' : 'false'}
                      aria-describedby={error ? 'newsletter-error' : 'newsletter-note'}
                      className={`min-h-[48px] flex-1 rounded-full bg-white/[0.04] border px-5 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 transition-colors ${
                        error
                          ? 'border-rose-400/70 focus:border-rose-400 focus:ring-rose-400/25'
                          : 'border-white/15 focus:border-[#d2459a] focus:ring-[#d2459a]/30'
                      }`}
                    />
                    <button
                      type="submit"
                      className="min-h-[48px] inline-flex items-center justify-center bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold px-7 py-3 rounded-full hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition active:scale-95 text-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Subscribe
                    </button>
                  </div>

                  {error ? (
                    <p
                      id="newsletter-error"
                      role="alert"
                      className="text-xs text-rose-300 pl-2"
                    >
                      {error}
                    </p>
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
