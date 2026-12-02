import React, { useState } from 'react';
import { ArrowRight, ChevronDown, Music } from 'lucide-react';
import { AdSenseBanner } from '../components/AdSenseBanner';
import { ASSETS } from '../constants/assets';
import { NavigateFn } from '../types/navigation';

interface IntelligencePageProps {
  onNavigate: NavigateFn;
}

type ScenarioKey = 'joke' | 'lyric' | 'argument';

interface ChatMessage {
  sender: string;
  avatar: string;
  text: string;
  time: string;
  isMe?: boolean;
  isQuote?: boolean;
  isAlert?: boolean;
  isSystem?: boolean;
}

interface ScenarioData {
  tabLabel: string;
  channel: string;
  contextTag: string;
  trackTitle: string;
  trackArtist: string;
  trackContext: string;
  messages: ChatMessage[];
  statusLabel: string;
  statusTone: 'emerald' | 'pink' | 'amber';
  title: string;
  desc: string;
  catalogueMatch: string;
  relationship: string;
  toneSignal: string;
  resolution: string;
}

const SCENARIOS: Record<ScenarioKey, ScenarioData> = {
  joke: {
    tabLabel: 'A Joke',
    channel: 'Group · Late Night Indie',
    contextTag: 'Mutual friends for 3 years',
    trackTitle: 'Starburster',
    trackArtist: 'Fontaines D.C.',
    trackContext: 'Shared playback queue',
    messages: [
      {
        sender: 'Connor',
        avatar: 'CO',
        text: 'Playing that track on repeat again are we mate?',
        time: '21:14',
      },
      {
        sender: 'You',
        avatar: 'ME',
        text: "Mate if you change the queue one more time I swear I'll throw you in the river 😂",
        time: '21:15',
        isMe: true,
      },
      {
        sender: 'Connor',
        avatar: 'CO',
        text: 'Hahaha fair enough, letting it play out!',
        time: '21:15',
      },
    ],
    statusLabel: 'Permitted · Friendly Banter',
    statusTone: 'emerald',
    title: 'Playful sarcasm between close friends',
    desc: 'In an isolated keyword scan, "throw you in the river" triggers an immediate aggression flag. Musica Intelligence recognises three years of mutual friendship, shared playlists, and lighthearted tone, letting the conversation flow untouched.',
    catalogueMatch: 'No lyric flag required',
    relationship: 'Mutual connection (36 months)',
    toneSignal: 'Reciprocal humor & emoticon cues',
    resolution: 'Delivered without friction',
  },
  lyric: {
    tabLabel: 'A Lyric',
    channel: 'Room · #cork-alt-scene',
    contextTag: 'Live synced room',
    trackTitle: 'Exit Music (For a Film)',
    trackArtist: 'Radiohead',
    trackContext: 'Playing live in room',
    messages: [
      {
        sender: 'Sinead',
        avatar: 'SN',
        text: 'That transition into the strings is terrifyingly good...',
        time: '16:04',
      },
      {
        sender: 'Sinead',
        avatar: 'SN',
        text: '"We hope that you choke, that you choke"',
        time: '16:05',
        isQuote: true,
      },
      {
        sender: 'Liam',
        avatar: 'LM',
        text: 'Best climax on the entire record without question.',
        time: '16:05',
      },
    ],
    statusLabel: 'Permitted · Lyric Recognised',
    statusTone: 'pink',
    title: 'Direct quotation from verified song lyrics',
    desc: 'Quoting dramatic lines like "we hope that you choke" normally causes automatic mutes on traditional platforms. Musica Intelligence checks the live playback queue and matches the exact lyric from OK Computer.',
    catalogueMatch: 'Radiohead — Exit Music (For a Film)',
    relationship: 'Public listening room discussion',
    toneSignal: 'Verbatim quotation while track plays',
    resolution: 'Context verified · Left visible',
  },
  argument: {
    tabLabel: 'An Argument',
    channel: 'Public Room · #freshers-cork',
    contextTag: 'Repeated cold outreach',
    trackTitle: 'Shared Room Queue',
    trackArtist: 'Active Session',
    trackContext: 'Coercive pattern across 3 sessions',
    messages: [
      {
        sender: 'anon_09',
        avatar: 'AN',
        text: 'Nobody wants you in this listening room.',
        time: '02:11',
        isAlert: true,
      },
      {
        sender: 'anon_09',
        avatar: 'AN',
        text: "Leave right now or we'll make sure you regret ever showing up here.",
        time: '02:12',
        isAlert: true,
      },
      {
        sender: 'Musica Safety',
        avatar: 'MS',
        text: 'A protective hold has been placed on this interaction and sent for human review.',
        time: '02:12',
        isSystem: true,
      },
    ],
    statusLabel: 'Protected Hold · Escalated',
    statusTone: 'amber',
    title: 'Unilateral intimidation toward a listener',
    desc: 'Here, sustained hostility targets a single person with zero shared history or musical context. Musica Intelligence separates targeted intimidation from spirited music debate and routes it directly to our safety team.',
    catalogueMatch: 'No artistic or lyric match',
    relationship: 'No mutual friend history',
    toneSignal: 'Targeted threat & exclusion pattern',
    resolution: 'Held & queued for 24-hr human review',
  },
};

interface StepInfo {
  step: number;
  num: string;
  heading: string;
  body: string;
  detailHeading: string;
  detailBody: string;
}

const PIPELINE_STEPS: StepInfo[] = [
  {
    step: 1,
    num: '01',
    heading: 'Conversation enters transient memory',
    body: 'Messages in rooms or DMs are evaluated transiently in memory without building commercial profiles or ad dossiers.',
    detailHeading: 'Transient evaluation only',
    detailBody:
      'Once context scoring finishes, conversational payloads are discarded—never sold or stored for advertising.',
  },
  {
    step: 2,
    num: '02',
    heading: 'Music & relationship context checked',
    body: 'Musica checks whether a lyric matches the track currently playing and whether participants share genuine friend history.',
    detailHeading: 'Music-first disambiguation',
    detailBody:
      'Live Sound Map sessions, active queues, and verified track catalogues provide essential context missing from generic filters.',
  },
  {
    step: 3,
    num: '03',
    heading: 'Intent weighed over isolated words',
    body: 'Regional slang, enthusiastic hyperbole, and passionate debate are distinguished from deliberate harassment or coercion.',
    detailHeading: 'Calibrated nuance across dialects',
    detailBody:
      'Built to understand British and Irish colloquialisms alongside global music culture rather than penalising natural expression.',
  },
  {
    step: 4,
    num: '04',
    heading: 'Proportionate action & human review',
    body: 'Harmless banter passes without interruption. Genuine harm triggers protective holds and a 24-hour human appeal guarantee.',
    detailHeading: 'Human accountability on every decision',
    detailBody:
      'No automated system has the final word on ambiguous disputes—every flagged action can be appealed with one tap.',
  },
];

interface FaqItem {
  id: number;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 1,
    question: 'What is Musica Intelligence?',
    answer:
      'Musica Intelligence is Musica’s context-aware safety and music-discovery architecture. Instead of relying on rigid keyword blacklists that disrupt normal conversation, it weighs shared relationships, active songs, lyrics, and conversational tone.',
  },
  {
    id: 2,
    question: 'How does it tell the difference between banter and harm?',
    answer:
      'It looks at multiple signals together: whether two people are mutual friends, whether they share playlists or listening sessions, the tone of the surrounding messages, and whether an exact phrase comes from a song playing in the room.',
  },
  {
    id: 3,
    question: 'Can it recognise song lyrics quoted in chat?',
    answer:
      'Yes. Because Musica knows what is playing in your session and indexes verified music catalogues, dramatic or intense lyrics quoted by listeners are recognised as musical references rather than hostility.',
  },
  {
    id: 4,
    question: 'What happens if Musica Intelligence makes a mistake?',
    answer:
      'Automated models are never infallible. Every moderation notice includes an immediate one-tap appeal so an independent human safety specialist reviews the full context within 24 hours.',
  },
  {
    id: 5,
    question: 'How does it protect younger listeners on Musica Junior?',
    answer:
      'For listeners aged 13–15, Musica Junior enforces structural privacy by default: there is no private 1-to-1 chat anywhere on Musica, group access stays restricted to approved connections, live Sound Map location sharing is turned off, and verified guardian links keep discovery safe.',
  },
  {
    id: 6,
    question: 'Does Musica have private chat, and are group chats used to train ad models?',
    answer:
      'Musica has no private chat or 1-to-1 direct messages—all conversations happen in shared Groups. Safety evaluation runs in transient memory and is immediately purged once completed. Musica never sells conversations or builds advertising profiles from what you listen to or say.',
  },
];

const EVALUATION_EXAMPLES = [
  {
    quote: '"This track is absolute violence 🔥"',
    note: 'Recognised as high musical praise',
    outcome: 'Permitted',
    positive: true,
  },
  {
    quote: '"I will literally fight anyone who skips this bridge"',
    note: 'Recognised as playful listener hyperbole',
    outcome: 'Permitted',
    positive: true,
  },
  {
    quote: '"Sound for sending on that playlist lad, unreal tunes"',
    note: 'Recognised as Irish colloquial gratitude',
    outcome: 'Permitted',
    positive: true,
  },
  {
    quote: '4 unsolicited cold outreach messages after being muted',
    note: 'Pattern of repeated unwanted contact identified',
    outcome: 'Held for Review',
    positive: false,
  },
];

export const IntelligencePage: React.FC<IntelligencePageProps> = ({ onNavigate }) => {
  const [currentTab, setCurrentTab] = useState<ScenarioKey>('joke');
  const [showDetailedContext, setShowDetailedContext] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [openFaqs, setOpenFaqs] = useState<Record<number, boolean>>({ 1: true });

  const scenario = SCENARIOS[currentTab];
  const activeStepInfo =
    PIPELINE_STEPS.find((s) => s.step === currentStep) ?? PIPELINE_STEPS[0];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const toggleFaq = (id: number) => {
    setOpenFaqs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const statusToneClasses = {
    emerald: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
    pink: 'text-[#ffafd6] bg-[#d2459a]/15 border-[#d2459a]/40',
    amber: 'text-amber-200 bg-amber-500/10 border-amber-500/35',
  }[scenario.statusTone];

  return (
    <main className="relative z-10 w-full">
      {/* 1. HERO SPLIT SECTION */}
      <section className="relative pt-16 pb-24 md:pt-24 md:pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            {/* Left: Editorial Proposition */}
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold tracking-wider text-[#ffafd6]">
                Musica Intelligence
              </p>
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.04] text-white [text-wrap:balance]">
                Understanding
                <br />
                <span className="bg-gradient-to-r from-white via-white/95 to-[#ffafd6] bg-clip-text text-transparent">
                  more than words.
                </span>
              </h1>
              <p className="text-base sm:text-xl text-white/80 font-normal leading-relaxed max-w-xl">
                Music brings people together. Musica Intelligence keeps shared listening spaces welcoming by looking beyond isolated keywords to understand relationships, lyrics, and tone.
              </p>

              {/* Quiet unboxed metadata line */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-white/55 pt-1">
                <span>Contextual safety</span>
                <span aria-hidden="true">·</span>
                <span>Verified lyric matching</span>
                <span aria-hidden="true">·</span>
                <span>24-hour human appeals</span>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('context-experience')}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold px-7 py-3.5 rounded-full hover:opacity-95 shadow-xl shadow-[#d2459a]/30 transition transform hover:-translate-y-0.5 active:scale-95 text-sm sm:text-base cursor-pointer whitespace-nowrap"
                >
                  <span>Try the context simulator</span>
                </button>
                <a
                  href="#how-it-works"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('how-it-works');
                  }}
                  className="px-6 py-3.5 rounded-full border border-white/15 bg-white/[0.04] text-white/90 font-medium hover:bg-white/[0.08] hover:text-white transition text-sm sm:text-base backdrop-blur-sm whitespace-nowrap"
                >
                  How it works →
                </a>
              </div>
            </div>

            {/* Right: Live Room Evaluation Card (Single-elevation, zero clutter) */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-[#150310] border border-white/15 device-hero-shadow p-6 sm:p-7 space-y-5">
                {/* Room Header */}
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={ASSETS.logoSm}
                      alt="Musica Listening Room"
                      width={40}
                      height={40}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/15"
                    />
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-bold text-white truncate">
                        The Cork Listening Room
                      </p>
                      <p className="text-xs text-white/60 truncate">
                        Playing: Fontaines D.C. — Starburster
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-white/50 tabular-nums shrink-0">
                    24 listeners
                  </span>
                </div>

                {/* Clean Chat Stream */}
                <div className="space-y-4">
                  <div className="flex items-start gap-3 text-white/75">
                    <div className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-xs font-semibold shrink-0">
                      RK
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white/60">rhys</p>
                      <p className="text-sm text-white/85 mt-0.5">
                        Did anyone catch that encore set down at Cyprus Avenue?
                      </p>
                    </div>
                  </div>

                  {/* Highlighted Context Message */}
                  <div className="rounded-2xl bg-[#210519] border border-[#d2459a]/40 p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#d2459a] to-[#ff2d7a] flex items-center justify-center text-xs font-bold text-white shrink-0">
                        AL
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">
                            alexislenxx · Mutual friend (2y)
                          </span>
                          <span className="text-[11px] font-mono text-white/45 tabular-nums">
                            22:42
                          </span>
                        </div>
                        <p className="text-sm sm:text-base text-white font-medium mt-1">
                          &ldquo;that crowd went absolutely feral last night, completely killed me&rdquo;
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-white/75">
                        Context: Colloquial gig praise between friends
                      </span>
                      <span className="font-semibold text-emerald-300">
                        Permitted without friction
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 text-white/75">
                    <div className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-xs font-semibold shrink-0">
                      KP
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white/60">kian</p>
                      <p className="text-sm text-white/85 mt-0.5">
                        Unreal energy. Still ringing from the bass honestly.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE CONTEXT SIMULATOR */}
      <section
        className="py-24 border-t border-white/10 relative scroll-mt-20 bg-[#0e0209]/60"
        id="context-experience"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#ffafd6] mb-3">
                Interactive Simulator
              </p>
              <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight mb-4 [text-wrap:balance]">
                A joke. A lyric.
                <br />
                An argument.
              </h2>
              <p className="text-base sm:text-lg text-white/75 leading-relaxed">
                Words alone rarely reveal intent. Switch between scenarios below to see how Musica Intelligence evaluates the same high-intensity language differently depending on context.
              </p>
            </div>

            {/* Interactive Segmented Tabs + Detail Toggle */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div
                className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/10 gap-1"
                role="tablist"
                aria-label="Conversation scenarios"
              >
                {(['joke', 'lyric', 'argument'] as ScenarioKey[]).map((key) => {
                  const active = currentTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCurrentTab(key)}
                      className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white shadow-md shadow-[#d2459a]/30'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {SCENARIOS[key].tabLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowDetailedContext((v) => !v)}
                className="px-4 py-2 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {showDetailedContext ? 'Hide signal breakdown' : 'Show signal breakdown'}
              </button>
            </div>
          </div>

          {/* Balanced 12-Col Simulator Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left: Chat Thread */}
            <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-white/10">
                  <span className="text-sm font-semibold text-white">{scenario.channel}</span>
                  <span className="text-xs text-white/55">{scenario.contextTag}</span>
                </div>

                {/* Track Session Strip (unboxed divider style, no nested clutter) */}
                <div className="flex items-center justify-between gap-3 pb-5 mb-5 border-b border-white/10 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <Music className="w-[18px] h-[18px] text-[#ffafd6] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="font-semibold text-white">{scenario.trackArtist}</span>
                      <span className="text-white/40 mx-1.5">—</span>
                      <span className="text-white/80">{scenario.trackTitle}</span>
                    </div>
                  </div>
                  <span className="text-white/50 whitespace-nowrap shrink-0">
                    {scenario.trackContext}
                  </span>
                </div>

                {/* Messages */}
                <div className="space-y-4">
                  {scenario.messages.map((m, idx) => {
                    let bubbleClasses =
                      'max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed border ';
                    if (m.isSystem) {
                      bubbleClasses +=
                        'bg-[#210519] border-[#d2459a]/40 text-white/90 text-xs sm:text-sm';
                    } else if (m.isAlert) {
                      bubbleClasses += 'bg-amber-950/30 border-amber-500/35 text-amber-100';
                    } else if (m.isQuote) {
                      bubbleClasses += 'bg-white/[0.05] border-[#d2459a]/40 text-white italic';
                    } else if (m.isMe) {
                      bubbleClasses +=
                        'bg-gradient-to-r from-[#d2459a]/25 to-[#ff2d7a]/20 border-[#d2459a]/40 text-white';
                    } else {
                      bubbleClasses += 'bg-white/[0.03] border-white/10 text-white/85';
                    }

                    return (
                      <div
                        key={idx}
                        className={`flex gap-3 ${
                          m.isMe ? 'justify-end items-end' : 'justify-start items-start'
                        }`}
                      >
                        {!m.isMe && (
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                              m.isSystem
                                ? 'bg-gradient-to-br from-[#d2459a] to-[#ff2d7a] text-white'
                                : m.isAlert
                                  ? 'bg-amber-500/20 text-amber-200 border border-amber-500/30'
                                  : 'bg-white/[0.08] text-white/80 border border-white/10'
                            }`}
                          >
                            {m.avatar}
                          </div>
                        )}
                        <div className={bubbleClasses}>
                          <div className="flex items-center justify-between gap-4 mb-1 text-[11px] text-white/50">
                            <span className="font-semibold text-white/80">{m.sender}</span>
                            <span className="font-mono tabular-nums">{m.time}</span>
                          </div>
                          <p>{m.text}</p>
                        </div>
                        {m.isMe && (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#d2459a] to-[#ff2d7a] flex items-center justify-center text-[11px] font-bold text-white shrink-0">
                            {m.avatar}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 mt-6 border-t border-white/10 text-xs text-white/50">
                Evaluated transiently in memory with no commercial profiling.
              </div>
            </div>

            {/* Right: Context Evaluation Summary */}
            <div className="lg:col-span-5 rounded-3xl border border-white/15 bg-[#150310] p-6 sm:p-8 flex flex-col justify-between">
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold tracking-wider text-white/55">
                    Evaluation Outcome
                  </span>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${statusToneClasses}`}
                  >
                    {scenario.statusLabel}
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl font-bold text-white tracking-tight mb-3">
                    {scenario.title}
                  </h3>
                  <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                    {scenario.desc}
                  </p>
                </div>

                {showDetailedContext && (
                  <dl className="divide-y divide-white/10 border-t border-b border-white/10 text-xs sm:text-sm">
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-white/55">Catalogue match</dt>
                      <dd className="text-white font-medium text-right">{scenario.catalogueMatch}</dd>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-white/55">Social context</dt>
                      <dd className="text-white font-medium text-right">{scenario.relationship}</dd>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-white/55">Primary signal</dt>
                      <dd className="text-white font-medium text-right">{scenario.toneSignal}</dd>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-white/55">Action taken</dt>
                      <dd className="text-[#ffafd6] font-semibold text-right">
                        {scenario.resolution}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              <p className="pt-6 text-xs text-white/50 leading-relaxed">
                Ambiguous interactions are never permanently penalised without human review.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS: 4-STAGE PROCESS */}
      <section className="py-24 border-t border-white/10 relative scroll-mt-20" id="how-it-works">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#ffafd6] mb-3">
                How It Works
              </p>
              <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight mb-4 [text-wrap:balance]">
                From conversation to resolution.
              </h2>
              <p className="text-base sm:text-lg text-white/75 leading-relaxed">
                Instead of reacting to banned words in isolation, Musica Intelligence assesses each message across four calibrated stages.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCurrentStep((prev) => (prev >= 4 ? 1 : prev + 1))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs sm:text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <span>Step {currentStep} of 4 · Next stage</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PIPELINE_STEPS.map((s) => {
              const isActive = s.step === currentStep;
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setCurrentStep(s.step)}
                  className={`text-left flex flex-col justify-between p-6 rounded-3xl border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#1a0513] border-[#d2459a]/60 shadow-xl shadow-[#d2459a]/15'
                      : 'bg-white/[0.02] border-white/10 hover:border-white/20'
                  }`}
                >
                  <div>
                    <span
                      className={`inline-block font-mono text-sm font-bold tabular-nums mb-4 ${
                        isActive ? 'text-[#ffafd6]' : 'text-white/45'
                      }`}
                    >
                      {s.num}.
                    </span>
                    <h3 className="text-lg font-bold text-white mb-2 leading-snug">{s.heading}</h3>
                    <p className="text-sm text-white/70 leading-relaxed">{s.body}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/10 text-xs font-medium flex items-center justify-between">
                    <span className={isActive ? 'text-[#ffafd6]' : 'text-white/45'}>
                      {isActive ? 'Selected stage' : 'Inspect stage'}
                    </span>
                    <span className="text-white/45 font-mono tabular-nums">0{s.step}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Focused Stage Summary Strip */}
          <div className="mt-8 p-6 rounded-2xl border border-white/10 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-white">
                {activeStepInfo.num}. {activeStepInfo.detailHeading}
              </p>
              <p className="text-sm text-white/70">{activeStepInfo.detailBody}</p>
            </div>
            <span className="text-xs font-mono text-[#ffafd6] whitespace-nowrap shrink-0">
              Stage {activeStepInfo.step} of 4
            </span>
          </div>
        </div>
      </section>

      {/* 4. REAL-WORLD NUANCE & MUSICA JUNIOR */}
      <section className="py-24 border-t border-white/10 relative bg-[#0e0209]/60">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-24">
          {/* Sub-block A: Dialect & Pattern Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold tracking-wider text-[#ffafd6]">
                Precision Without Overreach
              </p>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
                Dialect, enthusiasm, and real boundaries.
              </h2>
              <p className="text-base text-white/75 leading-relaxed">
                Rigid filters punish passionate music fans, Irish and UK idioms, and everyday friend banter while missing sustained harassment. Musica Intelligence evaluates how people actually speak about music—and intervenes only when genuine patterns of harm appear.
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-white/10 bg-white/[0.02] divide-y divide-white/10 overflow-hidden">
                {EVALUATION_EXAMPLES.map((item) => (
                  <div
                    key={item.quote}
                    className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-sm sm:text-base font-semibold text-white">{item.quote}</p>
                      <p className="text-xs sm:text-sm text-white/60">{item.note}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                        item.positive ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {item.outcome}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sub-block B: Musica Junior Showcase */}
          <div className="rounded-3xl border border-white/10 bg-[#150310] p-8 sm:p-12 lg:p-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-7 space-y-6">
                <p className="text-xs font-semibold tracking-wider text-[#ffafd6]">
                  Musica Junior · Ages 13–15
                </p>
                <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
                  A safer space to discover who you are.
                </h2>
                <p className="text-base sm:text-lg text-white/80 leading-relaxed">
                  Swapping tracks with school friends should feel inspiring and safe—never stressful. Musica Junior applies stricter structural safeguards by default so younger listeners can explore music with peace of mind.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">No private chat</h3>
                    <p className="text-sm text-white/65 leading-relaxed">
                      Musica has no 1-to-1 private chat or direct messages—eliminating unsolicited stranger outreach by design.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">Private Sound Map</h3>
                    <p className="text-sm text-white/65 leading-relaxed">
                      Location signals stay hidden from anyone outside approved mutual connections.
                    </p>
                  </div>
                </div>
              </div>

              {/* Clean Musica Junior Settings Mockup matching HomePage device aesthetic */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-[320px] rounded-3xl bg-[#0d0208] p-6 border border-white/15 device-hero-shadow space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={ASSETS.logoSm}
                        alt="Musica Junior"
                        width={24}
                        height={24}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 rounded-md object-cover"
                      />
                      <span className="text-sm font-bold text-white">Musica Junior</span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-300">Active</span>
                  </div>

                  <div className="space-y-2 text-center py-2">
                    <p className="text-sm font-bold text-white">Closed-Circle Protection</p>
                    <p className="text-xs text-white/60 leading-relaxed">
                      Verified mutuals only. No private chat, and public Sound Map visibility is turned off.
                    </p>
                  </div>

                  <dl className="divide-y divide-white/10 border-t border-white/10 text-xs">
                    <div className="py-3 flex items-center justify-between">
                      <dt className="text-white/60">Guardian link</dt>
                      <dd className="font-semibold text-emerald-300">Connected</dd>
                    </div>
                    <div className="py-3 flex items-center justify-between">
                      <dt className="text-white/60">Sound Map visibility</dt>
                      <dd className="font-semibold text-white">Friends only</dd>
                    </div>
                    <div className="py-3 flex items-center justify-between">
                      <dt className="text-white/60">Private chat</dt>
                      <dd className="font-semibold text-white">None (Groups only)</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PRIVACY, HUMAN APPEALS, FAQ & CLOSING CTA */}
      <section className="py-24 border-t border-white/10 relative">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-20">
          {/* Trust & Legal Navigation */}
          <div>
            <div className="max-w-3xl mb-10">
              <p className="text-xs font-semibold tracking-wider text-[#ffafd6] mb-3">
                Privacy &amp; Accountability
              </p>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight mb-4 [text-wrap:balance]">
                Intelligence with clear boundaries.
              </h2>
              <p className="text-base sm:text-lg text-white/75 leading-relaxed">
                Your listening history and conversations belong to you. Safety evaluation runs without advertising surveillance, and every moderation notice can be appealed in one tap for human review within 24 hours.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
              {[
                {
                  path: '/privacy' as const,
                  title: 'Privacy Policy',
                  desc: 'Data minimisation, transient evaluation, and user privacy controls.',
                  cta: 'Read policy',
                },
                {
                  path: '/community-guidelines' as const,
                  title: 'Community Guidelines',
                  desc: 'Shared expectations across groups, live rooms, and Sound Map.',
                  cta: 'Explore standards',
                },
                {
                  path: '/terms' as const,
                  title: 'Terms of Use',
                  desc: 'Account eligibility, connected services, and listener rights.',
                  cta: 'View terms',
                },
                {
                  path: '/community-guidelines' as const,
                  title: '24-Hour Appeals',
                  desc: 'Independent human safety review for any contested moderation decision.',
                  cta: 'Safety hub',
                },
              ].map((card) => (
                <a
                  key={card.title}
                  href={card.path}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(card.path);
                  }}
                  className="p-6 rounded-3xl border border-white/10 bg-white/[0.02] hover:border-[#d2459a]/50 hover:bg-white/[0.04] transition-all flex flex-col justify-between group"
                >
                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-[#ffafd6] transition-colors mb-2">
                      {card.title}
                    </h3>
                    <p className="text-sm text-white/65 leading-relaxed">{card.desc}</p>
                  </div>
                  <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-[#ffafd6]">
                    <span>{card.cta}</span>
                    <ArrowRight
                      className="w-[15px] h-[15px] group-hover:translate-x-1 transition-transform shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Editorial FAQ Accordion */}
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold tracking-wider text-[#ffafd6] mb-3">
                Frequently Asked Questions
              </p>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                Understanding how it works.
              </h2>
            </div>

            <div className="divide-y divide-white/10 border-t border-b border-white/10">
              {FAQ_ITEMS.map((item) => {
                const isOpen = Boolean(openFaqs[item.id]);
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      onClick={() => toggleFaq(item.id)}
                      aria-expanded={isOpen}
                      className="w-full py-5 text-left flex items-center justify-between gap-4 group cursor-pointer"
                    >
                      <span className="text-base sm:text-lg font-semibold text-white group-hover:text-[#ffafd6] transition-colors">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-white/50 transition-transform duration-200 shrink-0 ${
                          isOpen ? 'rotate-180 text-[#ffafd6]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="pb-6 text-sm sm:text-base text-white/70 leading-relaxed max-w-3xl">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <AdSenseBanner placement="intelligence" className="!px-0 my-10" />

          {/* Closing Statement & Action */}
          <div className="pt-8 text-center max-w-3xl mx-auto space-y-6">
            <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
              More understanding.
              <br />
              Better connections.
            </h2>
            <p className="text-base sm:text-xl text-white/75 leading-relaxed">
              Technology should protect community spaces without stripping away what makes music conversations human.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="inline-flex items-center justify-center bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold px-8 py-3.5 rounded-full hover:opacity-95 shadow-xl shadow-[#d2459a]/30 transition text-sm sm:text-base whitespace-nowrap"
              >
                Explore Musica
              </a>
              <a
                href="/community-guidelines"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/community-guidelines');
                }}
                className="px-7 py-3.5 rounded-full border border-white/15 bg-white/[0.04] text-white/90 font-medium hover:bg-white/[0.08] hover:text-white transition text-sm sm:text-base whitespace-nowrap"
              >
                Visit Safety Centre
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
