import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import { AdSenseBanner } from '../components/AdSenseBanner';
import { ASSETS, ASSET_DIMENSIONS } from '../constants/assets';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { NavigateFn } from '../types/navigation';

interface MusicaRoomPageProps {
  onNavigate: NavigateFn;
  onOpenDownload: () => void;
}

type UpdateCategory = 'all' | 'features' | 'design' | 'safety';
type PostCategory = Exclude<UpdateCategory, 'all'>;

interface ReleaseUpdate {
  id: string;
  version: string;
  date: string;
  createdAtMs: number;
  category: PostCategory;
  categoryLabel: string;
  title: string;
  summary: string;
  highlights: string[];
  targetPath: '/' | '/intelligence';
  targetHash?: string;
  targetLabel: string;
}

interface TikTokPost {
  id: string;
  title: string;
  caption: string;
  videoUrl: string;
  thumbnailUrl: string;
  publishedAt: string;
  views: string;
  likes: string;
}

const UPDATE_FILTERS: Array<{ key: UpdateCategory; label: string }> = [
  { key: 'all', label: 'All Updates' },
  { key: 'features', label: 'Features' },
  { key: 'design', label: 'Design & Visuals' },
  { key: 'safety', label: 'Safety & Intelligence' },
];

const CATEGORY_LABELS: Record<PostCategory, string> = {
  features: 'Features',
  design: 'Design & Visuals',
  safety: 'Safety & Intelligence',
};

function parseTimestamp(value: unknown): { dateLabel: string; ms: number } {
  let dateObj: Date | null = null;
  if (value instanceof Timestamp) {
    dateObj = value.toDate();
  } else if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    dateObj = (value as { toDate: () => Date }).toDate();
  } else if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      dateObj = parsed;
    }
  }

  const effectiveDate = dateObj ?? new Date();
  const dateLabel = new Intl.DateTimeFormat('en-IE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(effectiveDate);

  return { dateLabel, ms: effectiveDate.getTime() };
}

export const MusicaRoomPage: React.FC<MusicaRoomPageProps> = ({
  onNavigate,
}) => {
  const [updates, setUpdates] = useState<ReleaseUpdate[]>([]);
  const [tiktokPosts, setTiktokPosts] = useState<TikTokPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [activeFilter, setActiveFilter] = useState<UpdateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    let active = true;
    const fetchTikTokFeed = async () => {
      try {
        const res = await fetch('/api/tiktok/feed');
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data.posts) && data.posts.length > 0) {
            setTiktokPosts(data.posts);
          }
        }
      } catch {
        // Keep initial fallback feed cleanly
      }
    };
    void fetchTikTokFeed();
    const interval = setInterval(fetchTikTokFeed, 60000); // Periodically monitor TikTok feed every 60s
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    // Single-field where query avoids requiring a composite Firestore index; sort desc in memory
    const postsQuery = query(
      collection(db, 'musicaRoomPosts'),
      where('published', '==', true)
    );

    const unsubscribe = onSnapshot(
      postsQuery,
      (snapshot) => {
        const mapped: ReleaseUpdate[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const category: PostCategory =
            d.category === 'design' || d.category === 'safety' ? d.category : 'features';
          const { dateLabel, ms } = parseTimestamp(d.createdAt);
          const targetPath: '/' | '/intelligence' =
            d.targetPath === '/intelligence' ? '/intelligence' : '/';
          const targetHash =
            typeof d.targetHash === 'string' && d.targetHash.trim().length > 0
              ? d.targetHash.trim()
              : undefined;

          return {
            id: docSnap.id,
            version: typeof d.version === 'string' && d.version.trim() ? d.version.trim() : 'Update',
            date: dateLabel,
            createdAtMs: ms,
            category,
            categoryLabel: CATEGORY_LABELS[category],
            title: typeof d.title === 'string' ? d.title : '',
            summary: typeof d.summary === 'string' ? d.summary : '',
            highlights: Array.isArray(d.highlights)
              ? d.highlights.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
              : [],
            targetPath,
            targetHash,
            targetLabel:
              typeof d.targetLabel === 'string' && d.targetLabel.trim()
                ? d.targetLabel.trim()
                : 'Explore Overview',
          };
        });

        mapped.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setUpdates(mapped);
        setLoading(false);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'musicaRoomPosts');
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return () => unsubscribe();
  }, []);

  const latestUpdate = updates[0];

  const filteredUpdates = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return updates.filter((item) => {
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
  }, [updates, activeFilter, searchQuery]);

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

        <article
          id="96fm-opinion-line"
          aria-labelledby="96fm-opinion-line-title"
          className="mb-14 scroll-mt-28 rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8"
        >
          <p className="mb-3 text-xs font-semibold tracking-wide text-[#ffafd6]">
            Cork’s 96FM · <time dateTime="2026-11-13">13 November 2026</time>
          </p>
          <h2 id="96fm-opinion-line-title" className="text-xl font-bold text-white sm:text-2xl">
            Musica on The Opinion Line with P.J. Coogan
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
            On 13 November 2026, Rhys Kavanagh joined P.J. Coogan on Cork’s 96FM to talk about
            building Musica and how it helps people connect through what they listen to.
          </p>
          <p className="mb-2 mt-6 text-sm font-semibold text-white">Listen to the interview</p>
          <iframe
            title="Listen to Musica on The Opinion Line with P.J. Coogan"
            src="https://embed.acast.com/501246da-8667-4673-a4e1-d00bbc60bf36/6af6f91834f69b9edd42afc7?accentColor=ffafd6&bgColor=1b0c1a"
            className="block h-[200px] w-full rounded-xl border-0"
            loading="lazy"
          />
        </article>

        {/* Monitored TikTok Feed (@musica__app) */}
        {tiktokPosts.length > 0 && (
          <section className="mb-14 rounded-3xl border border-[#d2459a]/35 bg-gradient-to-br from-[#23061a]/85 via-[#150410]/90 to-[#0d020a]/95 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#ffafd6]">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                  TikTok Live Monitor · @musica__app
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  Latest Videos &amp; Soundbites
                </h2>
              </div>
              <a
                href="https://www.tiktok.com/@musica__app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] px-5 py-2 text-xs font-semibold text-white hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition whitespace-nowrap shrink-0"
              >
                Follow @musica__app →
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {tiktokPosts.map((post) => (
                <a
                  key={post.id}
                  href={post.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative rounded-2xl border border-white/12 bg-black/40 overflow-hidden flex flex-col justify-between hover:border-[#d2459a]/50 transition-all duration-300 hover:shadow-xl hover:shadow-[#d2459a]/15 cursor-pointer"
                >
                  <div className="relative aspect-[9/16] max-h-[280px] w-full overflow-hidden bg-black/60">
                    <img
                      src={post.thumbnailUrl}
                      alt={post.title}
                      width={400}
                      height={711}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0d020a] via-transparent to-black/30" />
                    <div className="absolute top-3 right-3 rounded-full bg-black/60 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[10px] font-semibold text-white tabular-nums">
                      ▶ {post.views}
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    <p className="text-[11px] font-semibold text-[#ffafd6]">{post.publishedAt}</p>
                    <h3 className="text-sm font-bold text-white group-hover:text-[#ffafd6] transition-colors line-clamp-1">
                      {post.title}
                    </h3>
                    <p className="text-xs text-white/70 line-clamp-2 leading-relaxed">
                      {post.caption}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Loading State */}
        {loading ? (
          <section className="space-y-6 animate-pulse" aria-busy="true">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 sm:p-10 space-y-4">
              <div className="h-4 w-44 rounded bg-white/10" />
              <div className="h-8 w-2/3 rounded bg-white/10" />
              <div className="h-4 w-full rounded bg-white/10" />
              <div className="h-4 w-5/6 rounded bg-white/10" />
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 space-y-3">
              <div className="h-4 w-32 rounded bg-white/10" />
              <div className="h-6 w-1/2 rounded bg-white/10" />
              <div className="h-4 w-3/4 rounded bg-white/10" />
            </div>
          </section>
        ) : updates.length === 0 ? (
          <section className="py-12 sm:py-16">
            <div className="relative text-center flex flex-col items-center space-y-5">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(210,69,154,0.28)_0%,transparent_70%)]"
                />
                <img
                  src={ASSETS.mascot}
                  alt="Musica Character"
                  width={ASSET_DIMENSIONS.mascot.width}
                  height={ASSET_DIMENSIONS.mascot.height}
                  loading="lazy"
                  decoding="async"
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
                      <p className="text-sm sm:text-base text-white/75 leading-relaxed whitespace-pre-line">
                        {latestUpdate.summary}
                      </p>
                      {latestUpdate.highlights.length > 0 && (
                        <ul className="space-y-2 pt-1 text-sm text-white/70">
                          {latestUpdate.highlights.map((point, index) => (
                            <li key={`${point}-${index}`} className="flex items-start gap-2.5">
                              <span className="text-[#ffafd6] mt-0.5 shrink-0" aria-hidden="true">
                                —
                              </span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="lg:col-span-4 flex flex-col items-center lg:items-end justify-center gap-4">
                      <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden device-hero-shadow border border-white/15">
                        <img
                          src={ASSETS.logo}
                          alt="Musica Official Update Emblem"
                          width={ASSET_DIMENSIONS.logo.width}
                          height={ASSET_DIMENSIONS.logo.height}
                          loading="lazy"
                          decoding="async"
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
                            <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-3xl whitespace-pre-line">
                              {item.summary}
                            </p>
                          </div>

                          {item.highlights.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => toggleExpand(item.id)}
                              aria-expanded={isExpanded}
                              className="px-4 py-2 rounded-lg border border-white/10 bg-white/[0.04] text-xs font-semibold text-white/85 hover:text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
                            >
                              {isExpanded ? 'Hide notes' : 'View notes'}
                            </button>
                          ) : (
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
                              className="text-xs sm:text-sm font-semibold text-[#ffafd6] hover:text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                            >
                              {item.targetLabel} →
                            </a>
                          )}
                        </div>

                        {item.highlights.length > 0 && isExpanded && (
                          <div className="mt-5 pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                            <ul className="space-y-2 text-sm text-white/75">
                              {item.highlights.map((highlight, idx) => (
                                <li key={`${highlight}-${idx}`} className="flex items-start gap-2.5">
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

        <AdSenseBanner placement="room" className="!px-0 mt-12" />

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
