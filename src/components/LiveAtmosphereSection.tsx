import React, { useEffect, useRef, useState } from 'react';
import { ASSETS, ASSET_DIMENSIONS } from '../constants/assets';
import { DeviceImageCard } from './DeviceImageCard';

type WeatherKey =
  | 'sun'
  | 'cloudy'
  | 'rain'
  | 'lightning'
  | 'snow'
  | 'fog'
  | 'wind'
  | 'storm';

interface WeatherConfig {
  key: WeatherKey;
  label: string;
  tagline: string;
  title: string;
  desc: string;
  gradientClass: string;
  icon: React.ReactNode;
}

const WEATHER_CONFIGS: WeatherConfig[] = [
  {
    key: 'sun',
    label: 'Sun',
    tagline: 'Solar Radiance',
    title: 'Sunlit Resonance',
    desc: 'Warm solar illumination enhances acoustic intimacy, casting sunlit amber radiance across your player.',
    gradientClass: 'from-[#ff7a00]/35 via-[#d2459a]/25 to-[#1a0212]',
    icon: (
      <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
    ),
  },
  {
    key: 'cloudy',
    label: 'Cloudy',
    tagline: 'Overcast Bloom',
    title: 'Layered Drift',
    desc: 'Translucent cloud layers float across deep plum gradients, creating a subdued, thoughtful listening space.',
    gradientClass: 'from-[#404c5e]/45 via-[#271d33]/55 to-[#0e0714]',
    icon: (
      <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      </svg>
    ),
  },
  {
    key: 'rain',
    label: 'Rain',
    tagline: 'Precipitation Rhythm',
    title: 'Liquid Cadence',
    desc: 'Animated rainfall cascades and gentle puddle ripples pulse in sync with the tempo of your queue.',
    gradientClass: 'from-[#102d44]/55 via-[#181a38]/65 to-[#090b14]',
    icon: (
      <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
        <path d="M16 14v6" />
        <path d="M8 14v6" />
        <path d="M12 16v6" />
      </svg>
    ),
  },
  {
    key: 'lightning',
    label: 'Lightning',
    tagline: 'Electric Discharge',
    title: 'Surge & Strike',
    desc: 'Sudden high-voltage flashes illuminate the viewport, punctuating powerful synth drops and bass hits.',
    gradientClass: 'from-[#231545]/65 via-[#130722]/85 to-[#08020d]',
    icon: (
      <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
  {
    key: 'snow',
    label: 'Snow',
    tagline: 'Crystalline Calm',
    title: 'Glacial Quiet',
    desc: 'Soft drifting flakes float weightlessly down the interface, settling your playback in serene stillness.',
    gradientClass: 'from-[#3b5370]/40 via-[#231530]/45 to-[#0d0914]',
    icon: (
      <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
        <line x1="19.07" y1="4.93" x2="4.93" y2="19.07" />
      </svg>
    ),
  },
  {
    key: 'fog',
    label: 'Fog',
    tagline: 'Atmospheric Vapor',
    title: 'Ethereal Mist',
    desc: 'Velvety low-hanging mist wafts across your display, wrapping ambient and lo-fi tracks in moody warmth.',
    gradientClass: 'from-[#41424e]/45 via-[#26202e]/55 to-[#120a17]',
    icon: (
      <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
        <path d="M4 14h16" />
        <path d="M4 18h16" />
        <path d="M4 10h16" />
      </svg>
    ),
  },
  {
    key: 'wind',
    label: 'Wind',
    tagline: 'Velocity Flow',
    title: 'Kinetic Stream',
    desc: 'Horizontal aerodynamic velocity streaks sweep through your viewport, channeling rapid energy and motion.',
    gradientClass: 'from-[#184852]/40 via-[#251b3a]/50 to-[#0b0c16]',
    icon: (
      <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
        <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
        <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
        <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
      </svg>
    ),
  },
  {
    key: 'storm',
    label: 'Storm',
    tagline: 'Tempest Dynamic',
    title: 'Thunderous Depth',
    desc: 'Intense downpours combine with thundercloud swells and electric bursts for dramatic evening sessions.',
    gradientClass: 'from-[#2a133d]/75 via-[#150a24]/90 to-[#06020c]',
    icon: (
      <svg className="w-5 h-5 stroke-current fill-none stroke-2" viewBox="0 0 24 24">
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
        <polygon points="13 15 10 20 12 20 11 24 15 18 13 18 13 15" />
      </svg>
    ),
  },
];

export const LiveAtmosphereSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isInView, setIsInView] = useState(false);
  const [activeWeather, setActiveWeather] = useState<WeatherKey>('lightning');
  const [flashOpacity, setFlashOpacity] = useState(0);

  const currentConfig =
    WEATHER_CONFIGS.find((w) => w.key === activeWeather) ?? WEATHER_CONFIGS[3];

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isInView || (activeWeather !== 'lightning' && activeWeather !== 'storm')) {
      setFlashOpacity(0);
      return;
    }

    const triggerFlash = () => {
      setFlashOpacity(0.55);
      const t1 = window.setTimeout(() => setFlashOpacity(0), 70);
      const t2 = window.setTimeout(() => setFlashOpacity(0.75), 130);
      const t3 = window.setTimeout(() => setFlashOpacity(0), 220);
      return [t1, t2, t3];
    };

    let timers = triggerFlash();
    const interval = window.setInterval(() => {
      timers = triggerFlash();
    }, 4500);

    return () => {
      window.clearInterval(interval);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [activeWeather, isInView]);

  return (
    <section
      ref={sectionRef}
      className="py-24 border-t border-white/10 relative scroll-mt-20 cv-auto"
      id="live-atmosphere"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="max-w-3xl mb-16">
          <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight mb-4 [text-wrap:balance]">
            Feel every moment. Share
            <br />
            every song.
          </h2>
          <p className="text-base sm:text-lg text-white/80 leading-relaxed font-normal">
            Music is rooted in time and feeling. Discover two expressive features designed to bring your sensory world and personal taste into harmony.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left Subcard: Live Atmosphere (Interactive Viewport) */}
          <div className="lg:col-span-6 rounded-3xl border border-white/10 bg-white/[0.02] p-8 flex flex-col justify-between">
            <div className="space-y-4 mb-6">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-white">
                  Your surroundings. Your soundtrack.
                </h3>
              </div>
              <p className="text-white/70 text-sm sm:text-base leading-relaxed">
                Live Atmosphere responds in real time to the world around you, subtly altering your listening environment to evoke the mood outside your window.
              </p>

              {/* Weather condition selector buttons */}
              <div className="pt-2 flex flex-wrap gap-2" id="weather-pills-container">
                {WEATHER_CONFIGS.map((weather) => {
                  const isActive = weather.key === activeWeather;
                  return (
                    <button
                      key={weather.key}
                      type="button"
                      data-weather={weather.key}
                      onClick={() => setActiveWeather(weather.key)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#d2459a] text-white shadow-md shadow-[#d2459a]/40 scale-105'
                          : 'bg-white/[0.06] border border-white/10 text-white/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {weather.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Atmosphere illustrative preview box & interactive viewport */}
            <div
              className="relative rounded-2xl border border-white/15 overflow-hidden transition-all duration-700 p-6 min-h-[240px] flex flex-col justify-between"
              id="atmosphere-viewport"
              data-paused={!isInView ? 'true' : undefined}
            >
              {/* Ambient Dynamic Background Gradient */}
              <div
                className={`absolute inset-0 transition-all duration-700 bg-gradient-to-br ${currentConfig.gradientClass}`}
              />

              {/* Lightning Flash Overlay */}
              {(activeWeather === 'lightning' || activeWeather === 'storm') && (
                <div
                  className="absolute inset-0 bg-white pointer-events-none transition-opacity duration-100 z-20"
                  style={{ opacity: flashOpacity }}
                />
              )}

              {/* WEATHER GRAPHICS LAYER */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
                {activeWeather === 'sun' && (
                  <div className="w-full h-full relative">
                    <div className="absolute -top-14 -right-14 w-56 h-56 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.28)_0%,rgba(251,191,36,0.08)_45%,transparent_72%)]" />
                    <div className="absolute top-4 right-6 anim-sun">
                      <svg
                        className="w-20 h-20 text-amber-300 stroke-current"
                        fill="none"
                        strokeWidth="1.5"
                        viewBox="0 0 24 24"
                      >
                        <circle cx="12" cy="12" fill="#ffd043" fillOpacity="0.25" r="5" />
                        <line strokeLinecap="round" x1="12" x2="12" y1="1" y2="3" />
                        <line strokeLinecap="round" x1="12" x2="12" y1="21" y2="23" />
                        <line strokeLinecap="round" x1="4.22" x2="5.64" y1="4.22" y2="5.64" />
                        <line strokeLinecap="round" x1="18.36" x2="19.78" y1="18.36" y2="19.78" />
                        <line strokeLinecap="round" x1="1" x2="3" y1="12" y2="12" />
                        <line strokeLinecap="round" x1="21" x2="23" y1="12" y2="12" />
                        <line strokeLinecap="round" x1="4.22" x2="5.64" y1="19.78" y2="18.36" />
                        <line strokeLinecap="round" x1="18.36" x2="19.78" y1="5.64" y2="4.22" />
                      </svg>
                    </div>
                  </div>
                )}

                {activeWeather === 'cloudy' && (
                  <div className="w-full h-full relative">
                    <div className="anim-cloud-1 absolute top-3 left-10 text-white/30">
                      <svg
                        className="w-32 h-20 fill-white/20 filter drop-shadow-lg"
                        viewBox="0 0 24 24"
                      >
                        <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
                      </svg>
                    </div>
                    <div className="anim-cloud-2 absolute top-10 right-8 text-white/20">
                      <svg
                        className="w-40 h-24 fill-white/15 filter drop-shadow-md"
                        viewBox="0 0 24 24"
                      >
                        <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
                      </svg>
                    </div>
                  </div>
                )}

                {activeWeather === 'rain' && (
                  <div className="w-full h-full relative">
                    <div className="anim-raindrop absolute top-0 left-[18%] w-0.5 h-6 bg-cyan-300/60 rounded-full" />
                    <div
                      className="anim-raindrop absolute top-0 left-[32%] w-0.5 h-8 bg-cyan-200/70 rounded-full"
                      style={{ animationDelay: '0.25s' }}
                    />
                    <div
                      className="anim-raindrop absolute top-0 left-[48%] w-0.5 h-5 bg-cyan-300/50 rounded-full"
                      style={{ animationDelay: '0.5s' }}
                    />
                    <div
                      className="anim-raindrop absolute top-0 left-[64%] w-0.5 h-9 bg-cyan-200/80 rounded-full"
                      style={{ animationDelay: '0.15s' }}
                    />
                    <div
                      className="anim-raindrop absolute top-0 left-[78%] w-0.5 h-7 bg-cyan-300/60 rounded-full"
                      style={{ animationDelay: '0.4s' }}
                    />
                    <div
                      className="anim-raindrop absolute top-0 left-[90%] w-0.5 h-6 bg-cyan-400/50 rounded-full"
                      style={{ animationDelay: '0.65s' }}
                    />
                    <div className="absolute bottom-4 left-1/4 w-8 h-2 rounded-full border border-cyan-300/40 anim-ripple" />
                    <div
                      className="absolute bottom-6 right-1/3 w-10 h-2.5 rounded-full border border-cyan-300/30 anim-ripple"
                      style={{ animationDelay: '1.1s' }}
                    />
                  </div>
                )}

                {activeWeather === 'lightning' && (
                  <div className="w-full h-full relative">
                    <div className="absolute top-2 right-12 text-yellow-300 anim-lightning-flash">
                      <svg
                        className="w-16 h-28 filter drop-shadow-[0_0_20px_rgba(250,204,21,0.9)]"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                      </svg>
                    </div>
                    <div className="anim-cloud-1 absolute -top-4 right-4 text-purple-300/25">
                      <svg className="w-36 h-20 fill-current" viewBox="0 0 24 24">
                        <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
                      </svg>
                    </div>
                  </div>
                )}

                {activeWeather === 'snow' && (
                  <div className="w-full h-full relative">
                    <div className="anim-snowflake absolute top-0 left-[15%] text-white text-xs select-none">
                      ❄
                    </div>
                    <div
                      className="anim-snowflake absolute top-0 left-[30%] text-white/80 text-[10px] select-none"
                      style={{ animationDelay: '0.7s' }}
                    >
                      ✻
                    </div>
                    <div
                      className="anim-snowflake absolute top-0 left-[48%] text-white text-sm select-none"
                      style={{ animationDelay: '1.3s' }}
                    >
                      ❄
                    </div>
                    <div
                      className="anim-snowflake absolute top-0 left-[68%] text-white/90 text-xs select-none"
                      style={{ animationDelay: '0.4s' }}
                    >
                      •
                    </div>
                    <div
                      className="anim-snowflake absolute top-0 left-[82%] text-white/75 text-[11px] select-none"
                      style={{ animationDelay: '1.8s' }}
                    >
                      ✻
                    </div>
                    <div
                      className="anim-snowflake absolute top-0 left-[92%] text-white text-sm select-none"
                      style={{ animationDelay: '1.0s' }}
                    >
                      ❄
                    </div>
                  </div>
                )}

                {activeWeather === 'fog' && (
                  <div className="w-full h-full relative">
                    <div className="anim-fog-1 absolute top-4 -left-10 w-[140%] h-12 bg-gradient-to-r from-transparent via-white/20 to-transparent blur-md rounded-full" />
                    <div className="anim-fog-2 absolute top-14 -left-12 w-[130%] h-14 bg-gradient-to-r from-transparent via-white/25 to-transparent blur-lg rounded-full" />
                    <div
                      className="anim-fog-1 absolute top-24 -left-6 w-[120%] h-12 bg-gradient-to-r from-transparent via-purple-200/20 to-transparent blur-md rounded-full"
                      style={{ animationDelay: '-5s' }}
                    />
                  </div>
                )}

                {activeWeather === 'wind' && (
                  <div className="w-full h-full relative">
                    <div className="anim-wind-streak absolute top-8 left-0 w-36 h-[2px] bg-gradient-to-r from-transparent via-teal-200/80 to-transparent rounded-full" />
                    <div
                      className="anim-wind-streak absolute top-14 left-0 w-52 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-200/90 to-transparent rounded-full"
                      style={{ animationDelay: '0.6s' }}
                    />
                    <div
                      className="anim-wind-streak absolute top-20 left-0 w-44 h-[2px] bg-gradient-to-r from-transparent via-emerald-200/70 to-transparent rounded-full"
                      style={{ animationDelay: '1.1s' }}
                    />
                    <div
                      className="anim-wind-streak absolute top-28 left-0 w-40 h-[1.5px] bg-gradient-to-r from-transparent via-teal-300/80 to-transparent rounded-full"
                      style={{ animationDelay: '0.3s' }}
                    />
                  </div>
                )}

                {activeWeather === 'storm' && (
                  <div className="w-full h-full relative">
                    <div
                      className="anim-raindrop absolute top-0 left-[20%] w-0.5 h-8 bg-blue-300/70 rounded-full"
                      style={{ animationDelay: '0.1s' }}
                    />
                    <div
                      className="anim-raindrop absolute top-0 left-[42%] w-0.5 h-10 bg-indigo-200/80 rounded-full"
                      style={{ animationDelay: '0.35s' }}
                    />
                    <div
                      className="anim-raindrop absolute top-0 left-[68%] w-0.5 h-7 bg-blue-300/70 rounded-full"
                      style={{ animationDelay: '0.2s' }}
                    />
                    <div
                      className="anim-raindrop absolute top-0 left-[85%] w-0.5 h-9 bg-purple-200/80 rounded-full"
                      style={{ animationDelay: '0.5s' }}
                    />
                    <div className="anim-cloud-1 absolute top-1 left-4 text-purple-400/30">
                      <svg className="w-36 h-20 fill-current" viewBox="0 0 24 24">
                        <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
                      </svg>
                    </div>
                    <div className="absolute top-4 right-10 text-yellow-300 anim-lightning-flash">
                      <svg
                        className="w-14 h-24 filter drop-shadow-[0_0_25px_rgba(250,204,21,1)]"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                      </svg>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Right Subcard: Share Cards */}
          <div className="lg:col-span-6 rounded-3xl border border-white/10 bg-white/[0.02] p-8 flex flex-col justify-between">
            <div className="space-y-4 mb-6">
              <h3 className="text-2xl font-bold text-white">Share Cards</h3>
              <p className="text-white/70 text-sm sm:text-base leading-relaxed">
                Turn your favourite tracks and musical moments into personalised visuals that you can share beyond Musica.
              </p>
            </div>
            {/* Embedded Share Card Preview */}
            <div className="flex items-center justify-center pt-2">
              <div className="w-[200px] sm:w-[240px] rounded-3xl overflow-hidden device-shadow bg-[#160210] p-1.5 border border-white/15 hover:scale-[1.02] transition-transform duration-500">
                <DeviceImageCard
                  src={ASSETS.shareCard}
                  alt="Radiohead Creep Share Card"
                  fallbackTitle="Radiohead — Creep"
                  fallbackSubtitle="Share Card"
                  width={ASSET_DIMENSIONS.shareCard.width}
                  height={ASSET_DIMENSIONS.shareCard.height}
                  imgClassName="w-full h-auto rounded-[20px] block object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
