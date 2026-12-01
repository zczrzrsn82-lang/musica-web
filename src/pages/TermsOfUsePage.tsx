import React from 'react';
import { Mail } from 'lucide-react';
import { LegalPageLayout } from '../components/LegalPageLayout';
import { NavigateFn } from '../types/navigation';

interface TermsOfUsePageProps {
  onNavigate: NavigateFn;
}

export const TermsOfUsePage: React.FC<TermsOfUsePageProps> = ({ onNavigate }) => {
  return (
    <LegalPageLayout
      currentRoute="/terms"
      breadcrumbLabel="Terms of Use"
      eyebrow="Legal & Terms"
      title="Terms of Use"
      subtitle="The contractual terms governing your access to Musica’s social music experiences, connected services, and safety framework."
      documentId="MSC-TU-V1.0"
      onNavigate={onNavigate}
    >
      <section className="scroll-mt-24 space-y-4" id="section-1">
        <div className="flex items-baseline gap-3">
          <span className="text-xs font-mono font-bold text-[#ffafd6]">01.</span>
          <h2 className="text-xl sm:text-2xl font-bold text-white">Acceptance of Terms</h2>
        </div>
        <p>
          By creating an account or accessing Musica’s mobile application, web platform, Sound Map, Live Atmosphere, or Musica Intelligence features, you agree to be bound by these Terms of Use, our{' '}
          <a
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/privacy');
            }}
            className="text-[#ffafd6] hover:underline"
          >
            Privacy Policy
          </a>
          , and our{' '}
          <a
            href="/community-guidelines"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/community-guidelines');
            }}
            className="text-[#ffafd6] hover:underline"
          >
            Community Guidelines
          </a>
          .
        </p>
      </section>

      <section className="scroll-mt-24 space-y-4" id="section-2">
        <div className="flex items-baseline gap-3">
          <span className="text-xs font-mono font-bold text-[#ffafd6]">02.</span>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Eligibility and Musica Junior
          </h2>
        </div>
        <p>
          You must meet the applicable minimum age in your jurisdiction to use Musica. In Ireland, the digital age of consent is 16. Listeners aged 13–15 may access Musica Junior only with verified parental or guardian consent and subject to enhanced closed-circle safety safeguards.
        </p>
      </section>

      <section className="scroll-mt-24 space-y-4" id="section-3">
        <div className="flex items-baseline gap-3">
          <span className="text-xs font-mono font-bold text-[#ffafd6]">03.</span>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Connected Music Services &amp; Catalogue Integrity
          </h2>
        </div>
        <p>
          Musica integrates with authorised third-party music services such as Apple Music and Last.fm. You remain responsible for maintaining valid subscriptions and authorisations with those providers. You may not extract, scrape, redistribute, or circumvent playback protections for any music metadata or artwork surfaced inside Musica.
        </p>
      </section>

      <section className="scroll-mt-24 space-y-4" id="section-4">
        <div className="flex items-baseline gap-3">
          <span className="text-xs font-mono font-bold text-[#ffafd6]">04.</span>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            User Content, Moderation &amp; Appeals
          </h2>
        </div>
        <p>
          You retain ownership of the profiles, shared cards, and messages you create on Musica. To keep shared listening rooms welcoming, Musica Intelligence evaluates conversational context in transient memory. Any moderation restriction can be appealed within 14 days for independent human review within 24 hours.
        </p>
      </section>

      <section className="scroll-mt-24 space-y-4" id="section-5">
        <div className="flex items-baseline gap-3">
          <span className="text-xs font-mono font-bold text-[#ffafd6]">05.</span>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Governing Law &amp; Contact
          </h2>
        </div>
        <p>
          These Terms are governed by the laws of Ireland and applicable European Union regulations. Questions may be directed to{' '}
          <a href="mailto:support.musica@gmail.com" className="text-[#ffafd6] hover:underline">
            support.musica@gmail.com
          </a>
          .
        </p>

        {/* Unified High-Contrast Contact Card */}
        <div className="p-6 sm:p-8 rounded-2xl bg-white/[0.03] border border-white/10 shadow-xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#ffafd6] font-semibold">
                Legal &amp; Support Desk
              </span>
              <h3 className="text-xl font-bold text-white">Musica — Terms &amp; Legal Inquiries</h3>
              <div className="pt-1 text-xs sm:text-sm text-white/70 space-y-1">
                <p>
                  <span className="text-white/45">Operator:</span> Rhys Kavanagh (Musica team)
                </p>
                <p>
                  <span className="text-white/45">Headquarters:</span> Cork, Ireland
                </p>
                <p>
                  <span className="text-white/45">Jurisdiction:</span> Ireland &amp; European Union
                </p>
              </div>
            </div>
            <div>
              <a
                href="mailto:support.musica@gmail.com"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold text-xs sm:text-sm hover:opacity-90 transition-opacity shadow-md whitespace-nowrap"
              >
                <Mail className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <span>support.musica@gmail.com</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </LegalPageLayout>
  );
};
