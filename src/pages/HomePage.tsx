import React from 'react';
import { ASSETS, ASSET_DIMENSIONS } from '../constants/assets';
import { AdSenseBanner } from '../components/AdSenseBanner';
import { DeviceImageCard } from '../components/DeviceImageCard';
import { LiveAtmosphereSection } from '../components/LiveAtmosphereSection';
import { NavigateFn } from '../types/navigation';

interface HomePageProps {
  onNavigate: NavigateFn;
  onOpenDownload: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenDownload }) => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <main className="relative z-10">
        {/* HERO SECTION */}
        <section className="relative pt-20 pb-28 md:pt-28 md:pb-36 overflow-hidden" id="overview">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 text-center">
            <div className="max-w-3xl mx-auto mb-16">
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-none text-white mb-6 [text-wrap:balance]">
                Music brings
                <br />
                <span className="bg-gradient-to-r from-white via-white/95 to-[#ffafd6] bg-clip-text text-transparent">
                  us together.
                </span>
              </h1>
              <p className="text-base sm:text-xl text-white/80 font-normal leading-relaxed mb-8 max-w-2xl mx-auto">
                Connecting people musically and socially. Discover what your friends are listening to. Express your musical identity. Experience music together.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={onOpenDownload}
                  className="inline-flex items-center gap-2.5 bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold px-8 py-3.5 rounded-full hover:opacity-95 shadow-xl shadow-[#d2459a]/30 transition transform hover:-translate-y-0.5 active:scale-95 text-sm sm:text-base cursor-pointer"
                >
                  <svg
                    aria-hidden="true"
                    className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-current shrink-0 -mt-0.5"
                    viewBox="0 0 384 512"
                  >
                    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
                  </svg>
                  <span>Sign up for Musica Download</span>
                </button>
                <a
                  href="#dashboard"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('dashboard');
                  }}
                  className="px-7 py-3.5 rounded-full border border-white/15 bg-white/[0.04] text-white/90 font-medium hover:bg-white/[0.08] hover:text-white transition text-sm sm:text-base backdrop-blur-sm"
                >
                  Explore Musica →
                </a>
              </div>
            </div>

            {/* Triple-Device Showcase */}
            <div className="relative max-w-5xl mx-auto pt-6 pb-8 sm:pb-12">
              {/* Ambient Glow Behind Main Photo (pure radial gradient, zero GPU blur cost) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-20 -top-14 -bottom-28 z-0 bg-[radial-gradient(ellipse_at_50%_52%,rgba(210,69,154,0.28)_0%,rgba(230,0,126,0.14)_36%,rgba(157,78,221,0.05)_56%,transparent_72%)]"
              />

              <div className="relative z-10 flex items-center justify-center min-h-[380px] sm:min-h-[520px] md:min-h-[560px] w-full max-w-full overflow-visible pb-6 sm:pb-10">
                {/* Left Device: Friends Activity */}
                <div className="absolute left-0 sm:left-6 md:left-12 lg:left-20 top-10 sm:top-12 w-[140px] sm:w-[220px] md:w-[260px] -rotate-6 transition-transform duration-500 hover:-rotate-2 z-10 block opacity-75 sm:opacity-90 hover:opacity-100">
                  <div className="rounded-2xl sm:rounded-3xl overflow-hidden device-shadow bg-[#150310] p-1 sm:p-1.5 border border-white/10">
                    <DeviceImageCard
                      src={ASSETS.friends}
                      alt="Friends Activity Screen"
                      fallbackTitle="Friends Activity"
                      width={ASSET_DIMENSIONS.friends.width}
                      height={ASSET_DIMENSIONS.friends.height}
                      eager
                      imgClassName="w-full h-auto rounded-[16px] sm:rounded-[22px] block object-cover"
                    />
                  </div>
                </div>

                {/* Center Device: Musica Dashboard */}
                <div className="relative z-30 w-[200px] sm:w-[280px] md:w-[320px] transform hover:scale-[1.02] transition-transform duration-500">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-14 -top-10 -bottom-20 rounded-full bg-[radial-gradient(ellipse_at_50%_56%,rgba(210,69,154,0.38)_0%,rgba(230,0,126,0.16)_42%,transparent_72%)] -z-10"
                  />
                  <div className="rounded-2xl sm:rounded-3xl overflow-hidden device-hero-shadow bg-[#1b0314] p-1.5 sm:p-2 border border-white/20">
                    <DeviceImageCard
                      src={ASSETS.dashboard}
                      alt="Musica Dashboard Experience"
                      fallbackTitle="Musica Dashboard"
                      width={ASSET_DIMENSIONS.dashboard.width}
                      height={ASSET_DIMENSIONS.dashboard.height}
                      priority
                      imgClassName="w-full h-auto rounded-[16px] sm:rounded-[22px] block object-cover"
                    />
                  </div>
                </div>

                {/* Right Device: Sound Map */}
                <div className="absolute right-0 sm:right-6 md:right-12 lg:right-20 top-8 sm:top-10 w-[140px] sm:w-[220px] md:w-[260px] rotate-6 transition-transform duration-500 hover:rotate-2 z-10 block opacity-75 sm:opacity-90 hover:opacity-100">
                  <div className="rounded-2xl sm:rounded-3xl overflow-hidden device-shadow bg-[#150310] p-1 sm:p-1.5 border border-white/10">
                    <DeviceImageCard
                      src={ASSETS.soundMap}
                      alt="Musica Sound Map Overview"
                      fallbackTitle="Sound Map"
                      width={ASSET_DIMENSIONS.soundMap.width}
                      height={ASSET_DIMENSIONS.soundMap.height}
                      eager
                      imgClassName="w-full h-auto rounded-[16px] sm:rounded-[22px] block object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURE 1: PERSONALISED DASHBOARD */}
        <section className="py-24 border-t border-white/10 relative scroll-mt-20 overflow-x-clip cv-auto" id="dashboard">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              {/* Text */}
              <div className="lg:col-span-6 space-y-6">
                <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
                  Make music
                  <br />
                  yours.
                </h2>
                <p className="text-base sm:text-lg text-white/80 leading-relaxed font-normal">
                  Your music says something about you. Personalise your dashboard with your favourite songs, albums, photographs and listening activity, creating a space that feels uniquely yours.
                </p>
                <div className="pt-4 space-y-5">
                  <div className="flex items-start gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-1">
                        Default or CD Display
                      </h3>
                      <p className="text-sm sm:text-base text-white/60 leading-relaxed">
                        Choose between the default display or a CD version which spins when a song is playing.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-1">
                        Active Listening Moods
                      </h3>
                      <p className="text-sm sm:text-base text-white/60 leading-relaxed">
                        Sync your current obsession directly into your profile space without friction.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Side-by-side devices */}
              <div className="lg:col-span-6 flex items-center justify-center gap-3 sm:gap-6 relative scroll-mt-20 py-6 sm:py-10 lg:py-8 max-w-full overflow-visible">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-12 sm:-inset-20 z-0 bg-[radial-gradient(ellipse_at_55%_55%,rgba(210,69,154,0.28)_0%,rgba(230,0,126,0.12)_40%,transparent_70%)]"
                />
                <div className="relative z-10 w-[150px] sm:w-[200px] md:w-[240px] rounded-2xl sm:rounded-3xl overflow-hidden device-shadow bg-[#180312] p-1.5 border border-white/10 -rotate-2 hover:rotate-0 transition-transform duration-500 shrink-0">
                  <DeviceImageCard
                    src={ASSETS.shareCard}
                    alt="Radiohead Creep Album Artwork"
                    fallbackTitle="Radiohead — Creep"
                    width={ASSET_DIMENSIONS.shareCard.width}
                    height={ASSET_DIMENSIONS.shareCard.height}
                    imgClassName="w-full h-auto rounded-[16px] sm:rounded-[20px] block object-cover"
                  />
                </div>
                <div className="relative z-10 w-[160px] sm:w-[220px] md:w-[260px] rounded-2xl sm:rounded-3xl overflow-hidden device-hero-shadow bg-[#1c0316] p-1.5 border border-white/20 rotate-3 sm:mt-10 hover:rotate-0 transition-transform duration-500 shrink-0">
                  <DeviceImageCard
                    src={ASSETS.dashboard}
                    alt="Musica Dashboard FINNEAS"
                    fallbackTitle="Musica Dashboard"
                    width={ASSET_DIMENSIONS.dashboard.width}
                    height={ASSET_DIMENSIONS.dashboard.height}
                    imgClassName="w-full h-auto rounded-[16px] sm:rounded-[20px] block object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURE 2: FRIENDS & GROUPS */}
        <section className="py-24 border-t border-white/10 relative scroll-mt-20 bg-[#0e0209]/60 cv-auto" id="friends">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="max-w-3xl mb-16">
              <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight mb-4 [text-wrap:balance]">
                Good music is better
                <br />
                together.
              </h2>
              <p className="text-base sm:text-lg text-white/80 leading-relaxed font-normal">
                See what your friends are listening to, discover shared interests and bring your conversations and music together.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 scroll-mt-20" id="groups">
              {/* Card A: Friends */}
              <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 flex flex-col justify-between hover:border-white/20 transition group">
                <div className="mb-8">
                  <h3 className="text-2xl font-bold text-white mb-2">Friends</h3>
                  <p className="text-white/70 text-sm sm:text-base leading-relaxed">
                    Discover your friends’ listening activity and connect through music in real time as tracks play.
                  </p>
                </div>
                <div className="flex items-center justify-center pt-2">
                  <div className="w-[220px] sm:w-[260px] rounded-3xl overflow-hidden device-shadow bg-[#160210] p-1.5 border border-white/10 group-hover:scale-[1.02] transition-transform duration-500">
                    <DeviceImageCard
                      src={ASSETS.friends}
                      alt="Musica Friends Activity"
                      fallbackTitle="Friends Activity"
                      width={ASSET_DIMENSIONS.friends.width}
                      height={ASSET_DIMENSIONS.friends.height}
                      imgClassName="w-full h-auto rounded-[20px] block object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Card B: Groups */}
              <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 flex flex-col justify-between hover:border-white/20 transition group">
                <div className="mb-8">
                  <h3 className="text-2xl font-bold text-white mb-2">Groups</h3>
                  <p className="text-white/70 text-sm sm:text-base leading-relaxed">
                    Create dedicated spaces for group conversations, shared listening, community music queues and instant reactions. There is no private chat in Musica—every conversation happens together in shared groups.
                  </p>
                </div>
                <div className="flex items-center justify-center pt-2">
                  <div className="w-[220px] sm:w-[260px] rounded-3xl overflow-hidden device-shadow bg-[#160210] p-1.5 border border-white/10 group-hover:scale-[1.02] transition-transform duration-500">
                    <DeviceImageCard
                      src={ASSETS.groups}
                      alt="Musica Groups"
                      fallbackTitle="Musica Groups"
                      width={ASSET_DIMENSIONS.groups.width}
                      height={ASSET_DIMENSIONS.groups.height}
                      imgClassName="w-full h-auto rounded-[20px] block object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURE 3: SOUND MAP */}
        <section
          className="py-28 border-t border-white/10 relative scroll-mt-20 overflow-hidden text-center cv-auto"
          id="sound-map"
        >
          {/* Orbital rings */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="orbit-ring w-[320px] h-[320px]" />
            <div className="orbit-ring w-[520px] h-[520px] opacity-75" />
            <div className="orbit-ring w-[760px] h-[760px] opacity-50" />
            <div className="orbit-ring w-[1020px] h-[1020px] opacity-30" />
            <div className="w-[700px] h-[700px] rounded-full bg-[radial-gradient(circle,rgba(210,69,154,0.16)_0%,rgba(210,69,154,0.05)_42%,transparent_70%)]" />
          </div>

          <div className="max-w-7xl mx-auto px-6 lg:px-8 relative scroll-mt-20 z-10">
            <div className="max-w-3xl mx-auto mb-14">
              <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight mb-5 [text-wrap:balance]">
                Your music has its own
                <br />
                universe.
              </h2>
              <p className="text-base sm:text-lg text-white/80 leading-relaxed font-normal">
                Explore your musical identity through Sound Map, an interactive visual experience that brings your listening history, favourite genres and music discovery together into orbital harmony.
              </p>
            </div>

            {/* Center Visual Mockup */}
            <div className="max-w-[280px] sm:max-w-[320px] mx-auto mb-6">
              <div className="rounded-3xl overflow-hidden device-hero-shadow bg-[#160210] p-2 border border-white/20 hover:scale-[1.01] transition-transform duration-500">
                <DeviceImageCard
                  src={ASSETS.soundMap}
                  alt="Musica Sound Map Overview"
                  fallbackTitle="Sound Map"
                  width={ASSET_DIMENSIONS.soundMap.width}
                  height={ASSET_DIMENSIONS.soundMap.height}
                  imgClassName="w-full h-auto rounded-[20px] block object-cover"
                />
              </div>
            </div>

            <p className="text-xs sm:text-sm text-white/50 max-w-md mx-auto">
              Mapped continuously from your streaming taste — Pop, Alternative, Hip-Hop, R&amp;B and beyond.
            </p>
          </div>
        </section>

        {/* FEATURE 4: LIVE ATMOSPHERE & SHARE CARDS */}
        <LiveAtmosphereSection />

        {/* FEATURE 5: MUSICA INTELLIGENCE */}
        <section className="py-24 border-t border-white/10 relative scroll-mt-20 cv-auto" id="intelligence">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center mb-14">
              <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight mb-5 [text-wrap:balance]">
                Go beyond listening.
              </h2>
              <p className="text-base sm:text-lg text-white/80 leading-relaxed font-normal">
                Discover more about the music you love with Musica Intelligence, a language-model-powered experience designed to support music discovery and exploration.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.01] p-8 text-left space-y-4 hover:border-white/20 transition">
                <div className="w-10 h-10 rounded-2xl bg-[#d2459a]/20 text-[#ffafd6] flex items-center justify-center">
                  <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" x2="22" y1="12" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-white">Music Discovery</h3>
                <p className="text-sm text-white/70 leading-relaxed">
                  Context-aware musical recommendations, deep album lore, historical timelines and artist backstories tailored to your vibe.
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.01] p-8 text-left space-y-4 hover:border-white/20 transition">
                <div className="w-10 h-10 rounded-2xl bg-[#e6007e]/20 text-[#ffafd6] flex items-center justify-center">
                  <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-white">Community Safety</h3>
                <p className="text-sm text-white/70 leading-relaxed">
                  Musica Intelligence works behind the scenes to help keep Musica safe and welcoming. Rather than simply flagging individual words, it looks at the context of conversations to help distinguish between a genuine argument, friends joking around or someone quoting their favourite song lyrics. It’s designed to understand the difference, making moderation fairer while giving people the freedom to express themselves and enjoy music together.
                </p>
              </div>
            </div>

            <div className="pt-10 text-center">
              <a
                href="/intelligence"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/intelligence');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/15 bg-white/[0.04] text-white/90 font-medium hover:bg-white/[0.08] hover:text-white transition text-sm backdrop-blur-sm group"
              >
                <span>See more details</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </a>
            </div>
          </div>
        </section>

        {/* FEATURE 6: OUR STORY */}
        <section className="py-24 border-t border-white/10 relative scroll-mt-20 bg-[#0e0209]/40 cv-auto" id="story">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              {/* Text / Narrative */}
              <div className="lg:col-span-7 space-y-6">
                <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
                  Built in Cork.
                  <br />
                  Made for music.
                </h2>
                <div className="space-y-4 text-base sm:text-lg text-white/80 leading-relaxed font-normal">
                  <p>
                    Musica was founded and engineered by{' '}
                    <strong className="text-white font-semibold">Rhys Kavanagh</strong>, a
                    16-year-old self-taught developer from Cork, Ireland.
                  </p>
                  <p>
                    Musica was created from the love of music and the lack of socialisation. Rhys worked tirelessly on musica to make it enjoyable and accessible to those all around, while most work was done alone in the early stages, a friend of his Alannah, came in to help improve the visuals and make the overall experience of the app more appealing. they worked together which helped take stress and overall exhaust into two loads instead of one
                  </p>
                </div>
                {/* Quote card */}
                <div className="pt-4">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 flex items-center gap-4">
                    <img
                      alt="Musica Emblem"
                      width={44}
                      height={44}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover shrink-0"
                      src={ASSETS.logoSm}
                    />
                    <p className="text-sm font-medium text-white/90 italic">
                      “Connecting people through something they already love.”
                    </p>
                  </div>
                </div>
              </div>

              {/* Official Musica Launch Logo Visual */}
              <div className="lg:col-span-5 flex items-center justify-center">
                <div className="relative scroll-mt-20 w-56 h-56 sm:w-72 sm:h-72 flex items-center justify-center">
                  <div className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(210,69,154,0.28)_0%,rgba(210,69,154,0.08)_46%,transparent_72%)] pointer-events-none" />
                  <div className="relative scroll-mt-20 z-10 w-44 h-44 sm:w-56 sm:h-56 rounded-[36px] sm:rounded-[44px] overflow-hidden device-hero-shadow border border-white/20 transform hover:scale-105 transition-transform duration-500">
                    <img
                      alt="Musica Launch Logo"
                      width={ASSET_DIMENSIONS.logo.width}
                      height={ASSET_DIMENSIONS.logo.height}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover block"
                      src={ASSETS.logo}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <AdSenseBanner placement="home" />

        {/* FINAL CALL TO ACTION */}
        <section
          className="py-28 border-t border-white/10 relative scroll-mt-20 text-center overflow-hidden cv-auto"
          id="download"
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[520px] bg-[radial-gradient(ellipse_at_50%_50%,rgba(210,69,154,0.22)_0%,rgba(230,0,126,0.10)_40%,transparent_70%)] pointer-events-none" />
          <div className="max-w-4xl mx-auto px-6 lg:px-8 relative scroll-mt-20 z-10">
            <h2 className="text-5xl sm:text-7xl font-extrabold tracking-tight text-white leading-none mb-6 [text-wrap:balance]">
              Find your people.
              <br />
              Through music.
            </h2>
            <p className="text-lg sm:text-2xl text-white/80 font-medium mb-10 tracking-tight">
              Your music. Your identity. Your people.
            </p>
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={onOpenDownload}
                className="inline-flex items-center gap-3 px-8 py-4 rounded-full text-base font-semibold text-white bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] hover:opacity-95 shadow-2xl shadow-[#d2459a]/35 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701z" />
                </svg>
                <span>Sign up for Musica Download</span>
              </button>
            </div>
          </div>
        </section>
      </main>
  );
};
