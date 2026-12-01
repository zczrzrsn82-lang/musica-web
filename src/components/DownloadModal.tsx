import React, { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { ArrowUpRight, Check, CheckCircle2, Copy, Loader2, UserMinus, X } from 'lucide-react';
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

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: NavigateFn;
}

const NEWSLETTER_STORAGE_KEY = 'musica_newsletter_email';

export const DownloadModal: React.FC<DownloadModalProps> = ({ isOpen, onClose, onNavigate }) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [welcomeEmailSent, setWelcomeEmailSent] = useState(false);
  const [unsubscribed, setUnsubscribed] = useState(false);
  const [testflightUrl, setTestflightUrl] = useState<string>(DEFAULT_TESTFLIGHT_URL);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const loadSettings = async () => {
      try {
        const snap = await getDoc(doc(db, 'appSettings', 'public'));
        if (!active) return;
        const url = snap.data()?.testflightUrl;
        if (typeof url === 'string' && url.trim().startsWith('https://')) {
          setTestflightUrl(url.trim());
        }
      } catch {
        // Keep default fallback
      }
    };
    void loadSettings();
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }

    const normalized = normalizeEmail(email).slice(0, BLUEPRINT_MAX_EMAIL_LEN);
    setError(null);
    setSubmitting(true);
    setUnsubscribed(false);

    const docId = emailToSubscriberDocId(normalized);
    const docRef = doc(db, 'newsletterSubscribers', docId);
    const docPath = `newsletterSubscribers/${docId}`;

    try {
      try {
        await setDoc(docRef, {
          email: normalized,
          status: 'active',
          source: 'newsletter-form',
          subscribedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          testflightSent: false,
        });
      } catch {
        await updateDoc(docRef, {
          status: 'active',
          updatedAt: serverTimestamp(),
        });
      }
      let autoEmailDispatched = false;
      try {
        const welcomeRes = await fetch('/api/newsletter/welcome', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: normalized,
            testflightUrl,
          }),
        });
        if (welcomeRes.ok) {
          const welcomeData = (await welcomeRes.json()) as { sent?: boolean };
          autoEmailDispatched = welcomeData.sent === true;
        }
      } catch {
        // Fallback cleanly if running on static host
      }

      setWelcomeEmailSent(autoEmailDispatched);
      setSubmittedEmail(normalized);
      setEmail('');

      try {
        window.localStorage.setItem(NEWSLETTER_STORAGE_KEY, normalized);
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
        setError('Could not save your signup right now. Please try again shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickUnsubscribe = async () => {
    if (!submittedEmail) return;
    const docId = emailToSubscriberDocId(submittedEmail);
    const docRef = doc(db, 'newsletterSubscribers', docId);
    const docPath = `newsletterSubscribers/${docId}`;
    setSubmitting(true);
    try {
      await updateDoc(docRef, {
        status: 'unsubscribed',
        updatedAt: serverTimestamp(),
      });
      setUnsubscribed(true);
      try {
        window.localStorage.removeItem(NEWSLETTER_STORAGE_KEY);
      } catch {
        // Ignore
      }
      window.dispatchEvent(
        new CustomEvent('musica:newsletter-unsubscribed', { detail: submittedEmail })
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      } catch {
        setError('Could not unsubscribe right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(testflightUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl bg-[#160411] border border-white/15 p-6 sm:p-8 shadow-[0_30px_90px_rgba(210,69,154,0.35)] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close download dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3.5 mb-5">
          <img
            src={ASSETS.logo}
            alt="Musica App Icon"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-2xl object-cover shadow-lg shadow-[#d2459a]/30 border border-white/15"
          />
          <div>
            <h3 id="download-modal-title" className="text-xl font-bold tracking-tight text-white">
              Sign up for Musica Download
            </h3>
            <p className="text-xs text-white/65">
              iOS 18+ · Apple TestFlight &amp; App Store Beta
            </p>
          </div>
        </div>

        <p className="text-sm text-white/80 leading-relaxed mb-6">
          Get early App Store &amp; TestFlight access for Musica in Cork, Ireland &amp; worldwide.
          Enter your email to unlock your instant TestFlight link and receive launch updates.
        </p>

        {submittedEmail ? (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/30 p-4 mb-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
              <CheckCircle2 className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              <span>
                {unsubscribed
                  ? `Unsubscribed (${submittedEmail})`
                  : `TestFlight unlocked (${submittedEmail})`}
              </span>
            </div>
            <p className="text-xs text-white/75 leading-relaxed">
              {unsubscribed
                ? 'You have been unsubscribed from future newsletter emails. You can still open TestFlight below.'
                : welcomeEmailSent
                ? 'We just emailed your TestFlight link, App Store launch alert confirmation, and newsletter welcome. You can also open TestFlight right now below.'
                : 'Tap below to open Musica in Apple TestFlight on iOS 18+. You’ll also be notified when Musica launches on the App Store.'}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <a
                href={testflightUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white text-xs font-semibold hover:opacity-95 transition whitespace-nowrap"
              >
                <span>Open Apple TestFlight</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              {!unsubscribed && (
                <button
                  type="button"
                  disabled={submitting}
                  aria-busy={submitting}
                  onClick={() => void handleQuickUnsubscribe()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-white/15 bg-white/[0.06] text-[11px] font-medium text-white/75 hover:text-white transition cursor-pointer disabled:opacity-75 disabled:cursor-wait"
                >
                  {submitting ? (
                    <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <UserMinus className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>{submitting ? 'Unsubscribing…' : 'Unsubscribe'}</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-3 mb-5">
            <label htmlFor="download-email" className="block text-xs font-medium text-white/75">
              Email for TestFlight &amp; App Store release link
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="download-email"
                type="email"
                required
                maxLength={BLUEPRINT_MAX_EMAIL_LEN}
                value={email}
                disabled={submitting}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@example.com"
                className="flex-1 px-4 py-2.5 rounded-full bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#d2459a] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer disabled:opacity-75 disabled:cursor-wait"
              >
                {submitting && (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                )}
                <span>{submitting ? 'Signing up…' : 'Get TestFlight'}</span>
              </button>
            </div>
            {error && (
              <p role="alert" className="text-xs text-rose-300 pl-2">
                {error}
              </p>
            )}
            <p className="text-[11px] text-white/50 leading-relaxed pl-1">
              By signing up for the download, you’ll unlock your TestFlight invite and be subscribed
              to the Musica newsletter.{' '}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('/', { hash: 'newsletter' });
                }}
                className="text-white/70 hover:text-[#ffafd6] underline underline-offset-2 transition-colors cursor-pointer"
              >
                Unsubscribe anytime
              </button>{' '}
              ·{' '}
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onClose();
                  onNavigate('/privacy');
                }}
                className="text-white/70 hover:text-[#ffafd6] underline underline-offset-2 transition-colors"
              >
                Privacy Policy
              </a>
            </p>
          </form>
        )}

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
          <span className="text-xs text-white/55">Copy TestFlight link</span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/12 border border-white/10 text-xs font-medium text-white/85 transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Link copied' : 'Copy link'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
