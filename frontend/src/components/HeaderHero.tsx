import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Loader2,
  Mail,
  MessageSquare,
  RotateCcw,
  Zap,
} from 'lucide-react';
import heroBanner from '../assets/hero-banner.jpg';
import { SAMPLE_PRESETS } from '../data/presets';
import { API_BASE_URL, IS_LIVE_API_CONFIGURED } from '../lib/api';
import type { SamplePreset } from '../types/brief';

interface HeaderHeroProps {
  inputText: string;
  onInputChange: (value: string) => void;
  onAnalyze: () => void;
  onClear: () => void;
  onSelectPreset: (preset: SamplePreset) => void;
  onRunDemoFallback?: () => void;
  onOpenPromo?: () => void;
  isLoading: boolean;
  error: string | null;
  canOfferDemoFallback: boolean;
  hasResult: boolean;
  activePresetId: string | null;
  analysisMode: 'live' | 'demo' | null;
}

const PRESET_ICONS: Record<string, React.ReactNode> = {
  'ps-example': <Zap className="w-3.5 h-3.5 text-[#C26D1F]" />,
  'whatsapp-chat': <MessageSquare className="w-3.5 h-3.5 text-[#0D7A5F]" />,
  'client-email': <Mail className="w-3.5 h-3.5 text-[#2E5496]" />,
};

const SKY_MOTES = [
  { left: '16%', top: '34%', size: 3, dur: '13s', delay: '0s' },
  { left: '29%', top: '24%', size: 2.5, dur: '16s', delay: '2s' },
  { left: '46%', top: '42%', size: 3, dur: '11s', delay: '4s' },
  { left: '62%', top: '28%', size: 2.5, dur: '15s', delay: '1s' },
  { left: '74%', top: '46%', size: 3, dur: '14s', delay: '3s' },
  { left: '84%', top: '22%', size: 2, dur: '12s', delay: '5s' },
];

export function HeaderHero({
  inputText,
  onInputChange,
  onAnalyze,
  onClear,
  onSelectPreset,
  onRunDemoFallback,
  onOpenPromo,
  isLoading,
  error,
  canOfferDemoFallback,
  hasResult,
  activePresetId,
  analysisMode,
}: HeaderHeroProps) {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        setScrollY(Math.min(window.scrollY, 500));
        rafId = 0;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isLoading) {
      e.preventDefault();
      onAnalyze();
    }
  };

  const titleParallax = scrollY * 0.22;
  const titleOpacity = Math.max(0, 1 - scrollY / 380);
  const bgParallax = scrollY * 0.14;

  return (
    <header className="relative w-full">
      {/* Full-bleed Origin-inspired painterly twilight illustration */}
      <div
        className={`relative w-full overflow-hidden ${
          hasResult ? 'min-h-[340px] pb-16' : 'min-h-[540px] sm:min-h-[610px] pb-24'
        }`}
      >
        {/* Scroll-parallax + slow breathing Ken Burns artwork */}
        <div
          className="absolute inset-0 will-change-transform"
          style={{ transform: `translate3d(0, ${bgParallax}px, 0)` }}
        >
          <img
            src={heroBanner}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover object-[center_58%] animate-ken-burns select-none"
          />
        </div>

        {/* Animated Lighthouse Golden Beam Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[18%] sm:right-[19.5%] top-[59%] w-[36vw] max-w-[460px] h-[90px] animate-lighthouse-beam"
          style={{
            background:
              'linear-gradient(270deg, rgba(254, 232, 180, 0.52) 0%, rgba(253, 214, 146, 0.16) 45%, transparent 100%)',
            filter: 'blur(12px)',
            clipPath: 'polygon(100% 42%, 100% 58%, 0% 100%, 0% 0%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[19.4%] top-[62.5%] w-3 h-3 rounded-full bg-[#FFF5D6] animate-beacon"
          style={{ boxShadow: '0 0 22px 8px rgba(253, 224, 150, 0.65)' }}
        />

        {/* Subtle drifting twilight mist bands across the water */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 right-0 bottom-16 h-24 animate-mist-a"
          style={{
            background:
              'radial-gradient(ellipse 45% 60% at 32% 55%, rgba(253, 230, 196, 0.24), transparent 70%)',
            filter: 'blur(18px)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 -right-20 bottom-10 h-28 animate-mist-b"
          style={{
            background:
              'radial-gradient(ellipse 50% 65% at 72% 50%, rgba(226, 232, 240, 0.22), transparent 70%)',
            filter: 'blur(20px)',
          }}
        />

        {/* Subtle atmospheric floating motes */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {SKY_MOTES.map((m, idx) => (
            <span
              key={idx}
              className="sky-mote absolute rounded-full bg-[#FDE6C4]"
              style={{
                left: m.left,
                top: m.top,
                width: m.size,
                height: m.size,
                boxShadow: '0 0 10px 2px rgba(253, 230, 196, 0.55)',
                ['--dur' as string]: m.dur,
                ['--delay' as string]: m.delay,
              }}
            />
          ))}
        </div>

        <div className="hero-art-scrim absolute inset-0 pointer-events-none" />

        {/* Subtle bottom mist transition */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#F4F2EE] via-[#F4F2EE]/35 to-transparent pointer-events-none"
        />

        {/* Floating Frosted Glass Navbar */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5 anim-nav">
          <nav className="flex items-center justify-between gap-3 rounded-full bg-white/[0.11] backdrop-blur-xl border border-white/25 px-4 sm:px-5 py-2.5 shadow-[0_8px_32px_rgba(10,16,32,0.18)]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#13203A]/85 border border-white/25 flex items-center justify-center text-[#F8D9B0] transition-transform duration-500 hover:rotate-45">
                <Compass className="w-4 h-4" />
              </div>
              <span className="font-display font-bold tracking-tight text-white text-[15px]">
                BriefReady
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-[11px] font-medium text-[#FDF6EC]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                No Silent Assumptions
              </span>
            </div>

            <div className="flex items-center gap-2">
              {onOpenPromo && (
                <button
                  type="button"
                  onClick={onOpenPromo}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 px-3 py-1 text-[11px] font-semibold text-white transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F8D9B0]" />
                  Watch 11s Promo
                </button>
              )}
              <span
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#13203A]/55 border border-white/20 px-3 py-1 font-mono text-[11px] text-white/90"
                title={
                  IS_LIVE_API_CONFIGURED
                    ? `Connected to ${API_BASE_URL}/analyze`
                    : 'Local deterministic engine active — set VITE_API_URL for FastAPI'
                }
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    analysisMode === 'live' || IS_LIVE_API_CONFIGURED
                      ? 'bg-emerald-300'
                      : 'bg-[#F8D9B0]'
                  }`}
                />
                {IS_LIVE_API_CONFIGURED
                  ? API_BASE_URL.replace(/^https?:\/\//, '')
                  : 'Demo Engine'}
              </span>
            </div>
          </nav>
        </div>

        {/* Oversized Atmospheric Display Typography with Scroll Parallax */}
        <div
          className={`relative z-10 max-w-6xl mx-auto px-4 sm:px-6 text-center will-change-transform ${
            hasResult ? 'pt-6 pb-4' : 'pt-12 sm:pt-16 pb-10'
          }`}
          style={{
            transform: `translate3d(0, ${titleParallax}px, 0)`,
            opacity: titleOpacity,
          }}
        >
          {!hasResult && (
            <p className="anim-hero-eyebrow inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#FDE6C4] mb-3 drop-shadow">
              Cut through vague requests
            </p>
          )}

          <h1
            className={`anim-hero-title font-display font-extrabold tracking-[-0.035em] text-white/95 hero-title-glow leading-[0.98] ${
              hasResult
                ? 'text-3xl sm:text-5xl'
                : 'text-5xl sm:text-7xl md:text-[5.5rem]'
            }`}
          >
            BRIEFREADY
          </h1>

          <p className="anim-hero-sub mt-4 mx-auto max-w-xl text-sm sm:text-base text-white/90 font-medium leading-relaxed drop-shadow-[0_2px_10px_rgba(12,20,40,0.5)]">
            Paste a client request below. Only quote-backed facts enter your brief—everything else is exposed.
          </p>
        </div>
      </div>

      {/* Floating Frosted Input Studio Card straddling the horizon into warm paper */}
      <div
        className={`relative z-20 max-w-5xl mx-auto px-4 sm:px-6 anim-studio-card ${
          hasResult ? '-mt-16' : '-mt-24'
        }`}
      >
        <div className="frosted-studio rounded-3xl border border-white/80 overflow-hidden">
          <div className="p-4 sm:p-6">
            <label htmlFor="client-request-input" className="sr-only">
              Client Request Text
            </label>
            <textarea
              id="client-request-input"
              value={inputText}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              rows={hasResult ? 3 : 4}
              placeholder='Paste a WhatsApp message, email, or 1-line client request (e.g. "Build a modern website quickly.")...'
              className="w-full block resize-y min-h-[96px] rounded-2xl bg-white/85 border border-[#13203A]/12 px-4 py-3.5 text-[15px] leading-relaxed text-[#13203A] placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none focus:ring-4 focus:ring-[#0D7A5F]/10 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
            />

            {/* Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-slate-600">
                <span className="font-mono text-[11px] bg-[#13203A]/[0.06] text-[#13203A] px-2.5 py-1 rounded-full">
                  {inputText.trim().length > 0
                    ? `${inputText.trim().split(/\s+/).length} words`
                    : 'Ctrl + Enter'}
                </span>
                <span className="hidden sm:inline text-slate-500">
                  Every quote verified verbatim
                </span>
              </div>

              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={onClear}
                  disabled={isLoading || (!inputText && !hasResult && !error)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#13203A]/15 bg-white/80 text-sm font-medium text-[#13203A] hover:bg-white hover:border-[#13203A]/30 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear
                </button>
                <button
                  type="button"
                  onClick={onAnalyze}
                  disabled={isLoading}
                  className="btn-sheen group inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#13203A] text-[#FDF8F2] text-sm font-semibold shadow-[0_8px_20px_-6px_rgba(19,32,58,0.5)] hover:bg-[#0D7A5F] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-65 disabled:cursor-not-allowed transition-all"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing…
                    </>
                  ) : (
                    <>
                      Analyze Request
                      <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Inline Error Banner */}
            {error && (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-red-200 bg-red-50/95 px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-fade-up"
              >
                <div className="flex items-start gap-2.5 text-sm text-red-900">
                  <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
                {canOfferDemoFallback && onRunDemoFallback && (
                  <button
                    type="button"
                    onClick={onRunDemoFallback}
                    disabled={isLoading}
                    className="px-3.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors shrink-0"
                  >
                    Try Local Demo
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Warm Sample Presets Strip */}
          <div className="bg-[#EFECE6]/70 border-t border-[#13203A]/[0.07] px-4 sm:px-6 py-3.5">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#13203A]/55 shrink-0">
                Samples
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
                {SAMPLE_PRESETS.map((preset) => {
                  const isSelected = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset)}
                      disabled={isLoading}
                      className={`flex items-center gap-2.5 text-left rounded-full border px-3.5 py-2 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                        isSelected
                          ? 'bg-[#13203A] border-[#13203A] text-white shadow-sm'
                          : 'bg-white/90 border-[#13203A]/10 text-[#13203A] hover:bg-white hover:border-[#13203A]/25 hover:shadow-md'
                      }`}
                    >
                      <span className="shrink-0">{PRESET_ICONS[preset.id]}</span>
                      <span className="text-xs font-semibold truncate">{preset.title}</span>
                      <span
                        className={`ml-auto font-mono text-[10px] shrink-0 ${
                          isSelected ? 'text-[#F8D9B0]' : 'text-slate-400'
                        }`}
                      >
                        {preset.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
