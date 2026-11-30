import React from 'react';
import { NavigateFn, RoutePath } from '../types/navigation';

interface LegalPageLayoutProps {
  currentRoute: Extract<RoutePath, '/privacy' | '/terms' | '/community-guidelines'>;
  breadcrumbLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  version?: string;
  effectiveDate?: string;
  jurisdiction?: string;
  documentId: string;
  revisionLabel?: string;
  onNavigate: NavigateFn;
  children: React.ReactNode;
}

const LEGAL_TABS: Array<{
  path: Extract<RoutePath, '/privacy' | '/terms' | '/community-guidelines'>;
  label: string;
}> = [
  { path: '/privacy', label: 'Privacy Policy' },
  { path: '/terms', label: 'Terms of Use' },
  { path: '/community-guidelines', label: 'Community Guidelines' },
];

export const LegalPageLayout: React.FC<LegalPageLayoutProps> = ({
  currentRoute,
  breadcrumbLabel,
  eyebrow,
  title,
  subtitle,
  version = '1.0 (Official Release)',
  effectiveDate = '04 December 2026',
  jurisdiction = 'Ireland & European Union',
  documentId,
  revisionLabel = 'Last indexed revision: December 2026.',
  onNavigate,
  children,
}) => {
  const otherTabs = LEGAL_TABS.filter((tab) => tab.path !== currentRoute);

  return (
    <main className="relative z-10 w-full">
      <div className="max-w-5xl mx-auto px-6 lg:px-8 pt-12 pb-24">
        {/* Breadcrumb & Legal Document Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 mb-8 border-b border-white/10">
          <div className="flex items-center gap-2 text-xs text-white/60 tracking-wide">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="hover:text-[#ffafd6] transition-colors"
            >
              Musica Legal
            </a>
            <span className="text-white/30">/</span>
            <span className="text-white font-semibold">{breadcrumbLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {LEGAL_TABS.map((tab) => {
              const active = tab.path === currentRoute;
              return (
                <a
                  key={tab.path}
                  href={tab.path}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(tab.path);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#d2459a]/20 border border-[#d2459a]/40 text-[#ffafd6] font-semibold'
                      : 'bg-white/[0.04] border border-white/10 text-white/70 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  {tab.label}
                </a>
              );
            })}
          </div>
        </div>

        {/* Header & Metadata Hero Unit */}
        <div className="relative mb-12 sm:mb-16">
          <p className="text-xs font-medium tracking-wider text-[#ffafd6] mb-3">{eyebrow}</p>
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              {title}
            </h1>
            <p className="text-base sm:text-lg text-white/70 max-w-3xl leading-relaxed pt-1">
              {subtitle}
            </p>
          </div>

          {/* Unified 3-column Metadata Strip */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex flex-col space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-white/45">
                Document Version
              </span>
              <span className="text-sm font-semibold text-white font-mono">{version}</span>
            </div>
            <div className="flex flex-col space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-white/45">
                Effective Date
              </span>
              <span className="text-sm font-semibold text-[#ffafd6] font-mono">
                {effectiveDate}
              </span>
            </div>
            <div className="flex flex-col space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-white/45">
                Governing Jurisdiction
              </span>
              <span className="text-sm font-semibold text-white">{jurisdiction}</span>
            </div>
          </div>
        </div>

        {/* Main Document Stream */}
        <article className="space-y-12 text-white/75 leading-relaxed text-[15px] sm:text-[16px]">
          {children}
        </article>

        {/* Bottom Acknowledgement & Return Action */}
        <div className="mt-20 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <p>
            {revisionLabel} Document ID: {documentId}
          </p>
          <div className="flex items-center gap-4">
            {otherTabs.map((tab, idx) => (
              <React.Fragment key={tab.path}>
                {idx > 0 && <span>·</span>}
                <a
                  href={tab.path}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(tab.path);
                  }}
                  className="text-white/70 hover:text-[#ffafd6] transition-colors"
                >
                  {tab.label}
                </a>
              </React.Fragment>
            ))}
            <span>·</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-[#ffafd6] hover:underline cursor-pointer"
            >
              Back to top
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
