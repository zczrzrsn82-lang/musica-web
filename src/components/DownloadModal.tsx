import React, { useState } from 'react';
import { ASSETS } from '../constants/assets';

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.origin).catch(() => {});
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
          <span className="material-symbols-outlined text-[18px]">close</span>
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
              Download Musica for iOS
            </h3>
            <p className="text-xs text-white/65">
              iOS 17+ · Apple Music &amp; Last.fm ready
            </p>
          </div>
        </div>

        <p className="text-sm text-white/80 leading-relaxed mb-6">
          Get early App Store access for Musica in Cork, Ireland &amp; worldwide. Enter your email to receive your TestFlight &amp; App Store launch invite.
        </p>

        {submitted ? (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/30 p-4 mb-5">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm mb-1">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              <span>Invite queued for {email}</span>
            </div>
            <p className="text-xs text-white/75">
              Watch your inbox for your iOS download link. Need help? Reach out at support.musica@gmail.com.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 mb-5">
            <label htmlFor="download-email" className="block text-xs font-medium text-white/75">
              Email for App Store release link
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="download-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 px-4 py-2.5 rounded-full bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#d2459a]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
              >
                Send Link
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
          <span className="text-xs text-white/55">Share Musica with a friend</span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/12 border border-white/10 text-xs font-medium text-white/85 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? 'Link copied' : 'Copy link'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
