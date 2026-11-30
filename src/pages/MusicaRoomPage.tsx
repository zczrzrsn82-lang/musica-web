import React, { useMemo, useState } from 'react';
import { ASSETS } from '../constants/assets';
import { NavigateFn } from '../types/navigation';

interface MusicaRoomPageProps {
  onNavigate: NavigateFn;
  onOpenDownload: () => void;
}

type UpdateCategory = 'all' | 'features' | 'design' | 'safety';

interface ReleaseUpdate {
  id: string;
  version: string;
  date: string;
  category: Exclude<UpdateCategory, 'all'>;
  categoryLabel: string;
  title: string;
  summary: string;
  highlights: string[];
  targetPath: '/' | '/intelligence';
  targetHash?: string;
  targetLabel: string;
}

const UPDATE_FILTERS: Array<{ key: UpdateCategory; label: string }> = [
  { key: 'all', label: 'All Updates' },
  { key: 'features', label: 'Features' },
  { key: 'design', label: 'Design & Visuals' },
  { key: 'safety', label: 'Safety & Intelligence' },
];

const RELEASE_UPDATES: ReleaseUpdate[] = [];

export const MusicaRoomPage: React.FC<MusicaRoomPageProps> = ({
  onNavigate,
  onOpenDownload,
}) => {
  const [activeFilter, setActiveFilter] = useState<UpdateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const latestUpdate = RELEASE_UPDATES[0];

  const filteredUpdates = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return RELEASE_UPDATES.filter((item) => {
      const matchesCategory = activeFilter === 'all' || item.category === activeFilter;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.summary.toLowerCase().includes(normalizedQuery) ||
        item.version.toLowerCase().includes(normalizedQuery) ||
        item.categoryLabel.toLowerCase().includes(normalizedQuery) ||
        item.highlights.some((h) => h.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [activeFilter, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <main className="relative z-10 w-full">
      <div className="max-w-5xl mx-auto px-6 lg:px-8 pt-12 pb-24">
        {/* Breadcrumb */}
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
              Information
            </a>
            <span className="text-white/30">/</span>
            <span className="text-white font-semibold">Musica Room</span>
          </div>

          <a
            href="/#story"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', { hash: 'story' });
            }}
            className="text-xs text-white/70 hover:text-[#ffafd6] transition-colors whitespace-nowrap"
          >
            About Musica →
          </a>
        </div>

        {/* Hero Header */}
        <section className="mb-12">
          <p className="text-xs font-medium tracking-wider text-[#ffafd6] mb-3">
            Official Updates &amp; Release Notes
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                Musica Room
              </h1>
              <p className="text-base sm:text-lg text-white/75 leading-relaxed">
                Every new Musica update, visual refinement, and safety improvement published in one
                place — straight from our Cork studio.
              </p>
            </div>
          </div>
        </section>

        {/* Empty State when no live updates exist */}
        {RELEASE_UPDATES.length === 0 ? (
          <section className="py-12 sm:py-16">
            <div className="relative text-center flex flex-col items-center space-y-5">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(210,69,154,0.28)_0%,transparent_70%)] blur-xl"
                />
                <img
                  src={ASSETS.mascot}
                  alt="Musica Character"
                  referrerPolicy="no-referrer"
                  className="relative z-10 w-full h-full object-contain block"
                />
              </div>

              <div className="space-y-2.5 max-w-md">
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                  Your all caught up!
                </h2>
                <p className="text-sm sm:text-base text-white/65 leading-relaxed">
                  There are no new updates in the Musica Room at the moment. Check back soon for
                  upcoming announcements and releases.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/');
                  }}
                  className="px-6 py-2.5 rounded-full border border-white/15 bg-white/[0.04] text-sm font-medium text-white/90 hover:bg-white/[0.08] hover:text-white transition-colors whitespace-nowrap"
                >
                  Explore Overview →
                </a>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Featured Latest Update */}
            {latestUpdate && (
              <section className="mb-14">
                <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#2a071a]/75 via-[#15040e]/85 to-[#0d0208] p-7 sm:p-10">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-8 space-y-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-white/60">
                        <span className="font-semibold text-[#ffafd6]">Latest Update</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{latestUpdate.version}</span>
                        <span aria-hidden="true">·</span>
                        <span>{latestUpdate.date}</span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                        {latestUpdate.title}
                      </h2>
                      <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                        {latestUpdate.summary}
                      </p>
                      <ul className="space-y-2 pt-1 text-sm text-white/70">
                        {latestUpdate.highlights.map((point) => (
                          <li key={point} className="flex items-start gap-2.5">
                            <span className="text-[#ffafd6] mt-0.5 shrink-0" aria-hidden="true">
                              —
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="lg:col-span-4 flex flex-col items-center lg:items-end justify-center gap-4">
                      <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden device-hero-shadow border border-white/15">
                        <img
                          src={ASSETS.logo}
                          alt="Musica Official Update Emblem"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover block"
                        />
                      </div>
                      <a
                        href={
                          latestUpdate.targetHash
                            ? `${latestUpdate.targetPath}#${latestUpdate.targetHash}`
                            : latestUpdate.targetPath
                        }
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(
                            latestUpdate.targetPath,
                            latestUpdate.targetHash ? { hash: latestUpdate.targetHash } : undefined
                          );
                        }}
                        className="text-sm font-semibold text-[#ffafd6] hover:text-white transition-colors whitespace-nowrap"
                      >
                        {latestUpdate.targetLabel} →
                      </a>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Filter & Search Bar */}
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Filter Musica Room updates"
                >
                  {UPDATE_FILTERS.map((tab) => {
                    const isActive = activeFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveFilter(tab.key)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[#d2459a] text-white'
                            : 'bg-white/[0.04] border border-white/10 text-white/75 hover:text-white hover:bg-white/[0.08]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-64">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search updates..."
                    aria-label="Search Musica Room updates"
                    className="w-full rounded-lg bg-white/[0.04] border border-white/10 px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#d2459a]/60 transition-colors"
                  />
                </div>
              </div>

              {filteredUpdates.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-10 text-center space-y-3">
                  <p className="text-base font-semibold text-white">No matching updates found</p>
                  <p className="text-sm text-white/60">
                    Try clearing your search or switching back to all update categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter('all');
                      setSearchQuery('');
                    }}
                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-white/[0.06] border border-white/10 text-xs font-semibold text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredUpdates.map((item) => {
                    const isExpanded = Boolean(expandedIds[item.id]);
                    return (
                      <article
                        key={item.id}
                        className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 sm:p-7 hover:border-white/20 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
                              <span className="font-mono font-semibold text-[#ffafd6] tabular-nums">
                                {item.version}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{item.date}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-white/75">{item.categoryLabel}</span>
                            </div>
                            <h3 className="text-xl font-bold text-white tracking-tight">
                              {item.title}
                            </h3>
                            <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-3xl">
                              {item.summary}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleExpand(item.id)}
                            aria-expanded={isExpanded}
                            className="px-4 py-2 rounded-lg border border-white/10 bg-white/[0.04] text-xs font-semibold text-white/85 hover:text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
                          >
                            {isExpanded ? 'Hide notes' : 'View notes'}
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="mt-5 pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                            <ul className="space-y-2 text-sm text-white/75">
                              {item.highlights.map((highlight) => (
                                <li key={highlight} className="flex items-start gap-2.5">
                                  <span
                                    className="text-[#ffafd6] mt-0.5 shrink-0"
                                    aria-hidden="true"
                                  >
                                    —
                                  </span>
                                  <span>{highlight}</span>
                                </li>
                              ))}
                            </ul>

                            <a
                              href={
                                item.targetHash
                                  ? `${item.targetPath}#${item.targetHash}`
                                  : item.targetPath
                              }
                              onClick={(e) => {
                                e.preventDefault();
                                onNavigate(
                                  item.targetPath,
                                  item.targetHash ? { hash: item.targetHash } : undefined
                                );
                              }}
                              className="text-xs sm:text-sm font-semibold text-[#ffafd6] hover:text-white transition-colors whitespace-nowrap shrink-0"
                            >
                              {item.targetLabel} →
                            </a>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* Bottom Footer Callout */}
        <div className="mt-16 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/55">
          <p>
            Looking for help or want to suggest an update? Reach us at{' '}
            <a href="mailto:support.musica@gmail.com" className="text-[#ffafd6] hover:underline">
              support.musica@gmail.com
            </a>
            .
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="text-[#ffafd6] hover:underline cursor-pointer shrink-0"
          >
            Back to top
          </button>
        </div>
      </div>
    </main>
  );
};
