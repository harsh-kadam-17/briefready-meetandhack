import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  HelpCircle,
  OctagonAlert,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import heroBanner from '../assets/hero-banner.jpg';
import { PS_EXAMPLE_BACKEND_JSON } from '../lib/demoAnalyzer';

const DURATION_MS = 11000;
const REQUEST_TEXT = 'Build a modern website quickly.';

const SCENES = [
  { id: 1, label: '01 Hero', start: 0 },
  { id: 2, label: '02 Triage', start: 2500 },
  { id: 3, label: '03 Challenge', start: 5500 },
  { id: 4, label: '04 Export', start: 8500 },
];

function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutExpo(t: number): number {
  const x = clamp(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeInOutCubic(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function seg(ms: number, start: number, end: number): number {
  return clamp((ms - start) / (end - start));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface PromoPlayerProps {
  onBack: () => void;
}

export function PromoPlayer({ onBack }: PromoPlayerProps) {
  const [elapsed, setElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const lastFrameRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const data = PS_EXAMPLE_BACKEND_JSON;

  useEffect(() => {
    if (!isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = now - lastFrameRef.current;
      lastFrameRef.current = now;

      setElapsed((prev) => {
        const next = prev + delta;
        if (next >= DURATION_MS) {
          setIsPlaying(false);
          return DURATION_MS;
        }
        return next;
      });

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const handleTogglePlay = useCallback(() => {
    if (elapsed >= DURATION_MS) {
      setElapsed(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((v) => !v);
    }
  }, [elapsed]);

  const handleReplay = useCallback(() => {
    lastFrameRef.current = null;
    setElapsed(0);
    setIsPlaying(true);
  }, []);

  const handleJump = (startMs: number) => {
    lastFrameRef.current = null;
    setElapsed(startMs);
  };

  // Current scene index
  const activeScene = useMemo(() => {
    if (elapsed < 2500) return 1;
    if (elapsed < 5500) return 2;
    if (elapsed < 8500) return 3;
    return 4;
  }, [elapsed]);

  // ---------- Scene 1 (0 - 2.5s): Twilight Hero ----------
  const kenBurnsScale = lerp(1.03, 1.08, elapsed / DURATION_MS);
  const beamOpacity = lerp(0.35, 0.72, (Math.sin((elapsed / 1000) * 1.45) + 1) / 2);
  const mistShift = Math.sin((elapsed / 1000) * 0.55) * 42;
  const navT = easeOutExpo(seg(elapsed, 80, 750));
  const titleT = easeOutExpo(seg(elapsed, 280, 1250));
  const inputT = easeOutExpo(seg(elapsed, 850, 1650));

  // Transition from Scene 1 Hero -> Scene 2 Triage
  const toScene2T = easeInOutCubic(seg(elapsed, 3850, 4450));
  const scene1ExitOpacity = 1 - easeInOutCubic(seg(elapsed, 3850, 4350));

  // Typing animation inside Scene 2 (2.5 - 3.65s)
  const typeProgress = seg(elapsed, 2520, 3450);
  const typedCount = Math.round(typeProgress * REQUEST_TEXT.length);
  const typedText = elapsed < 2500 ? '' : REQUEST_TEXT.slice(0, typedCount);

  // Analyze button sheen + click pulse (3.55 - 3.9s)
  const analyzeClick = elapsed >= 3620 && elapsed <= 3860;
  const analyzeSheen = seg(elapsed, 3450, 3900);

  // Scene 2 Triage cards stagger (4.35 - 5.4s)
  const pinnedT = easeOutExpo(seg(elapsed, 4100, 4600));
  const card1T = easeOutExpo(seg(elapsed, 4280, 4800));
  const card2T = easeOutExpo(seg(elapsed, 4370, 4890));
  const card3T = easeOutExpo(seg(elapsed, 4460, 4980));
  const highlightT = seg(elapsed, 4550, 4950);

  // ---------- Scene 3 (5.5 - 8.5s): Challenge Loop ----------
  const toScene3T = easeInOutCubic(seg(elapsed, 5400, 6000));
  const barFillT = easeOutExpo(seg(elapsed, 5800, 6500));
  const challengeClicked = elapsed >= 7150;
  const challengeIconRot = easeOutExpo(seg(elapsed, 7120, 7520)) * 180;
  const challengedRowExit = easeInOutCubic(seg(elapsed, 7280, 7750));
  const highCount = challengeClicked ? 3 : 4;
  const medCount = 3;
  const missingCount = challengeClicked ? 8 : 7;
  const movedChipT = easeOutExpo(seg(elapsed, 7450, 8050));
  const pulseGlow = elapsed >= 7450 && elapsed <= 8350 ? Math.sin(((elapsed - 7450) / 900) * Math.PI) : 0;

  // ---------- Scene 4 (8.5 - 11.0s): Export & Outro ----------
  const toScene4T = easeInOutCubic(seg(elapsed, 8400, 8950));
  const briefCardT = easeOutExpo(seg(elapsed, 8550, 9150));
  const qsCardT = easeOutExpo(seg(elapsed, 8700, 9300));
  const copyClicked = elapsed >= 9480;
  const toastT = easeOutExpo(seg(elapsed, 9520, 9850));
  const outroT = easeInOutCubic(seg(elapsed, 9980, 10550));

  // ---------- Animated Cursor Coordinates (% of 16:9 stage) ----------
  const cursorState = useMemo(() => {
    if (elapsed < 2350 || elapsed > 9950) return { x: 80, y: 85, opacity: 0, clicking: false };

    // Move to textarea (2.35 -> 2.65)
    if (elapsed < 2650) {
      const t = easeInOutCubic(seg(elapsed, 2350, 2650));
      return { x: lerp(78, 38, t), y: lerp(88, 71, t), opacity: t, clicking: false };
    }
    // Rest while typing (2.65 -> 3.35)
    if (elapsed < 3350) {
      return { x: 38, y: 71, opacity: 1, clicking: false };
    }
    // Move to Analyze Request button (3.35 -> 3.62)
    if (elapsed < 3620) {
      const t = easeInOutCubic(seg(elapsed, 3350, 3620));
      return { x: lerp(38, 72.5, t), y: lerp(71, 82, t), opacity: 1, clicking: false };
    }
    // Click Analyze (3.62 -> 3.85)
    if (elapsed < 3950) {
      return { x: 72.5, y: 82, opacity: 1 - seg(elapsed, 3820, 3950), clicking: analyzeClick };
    }
    // Hide during triage reveal (3.95 -> 6.55)
    if (elapsed < 6550) {
      return { x: 82, y: 46, opacity: 0, clicking: false };
    }
    // Move to Challenge button on Row 1 (6.55 -> 7.12)
    if (elapsed < 7120) {
      const t = easeInOutCubic(seg(elapsed, 6550, 7120));
      return { x: lerp(64, 83.2, t), y: lerp(72, 43.5, t), opacity: t, clicking: false };
    }
    // Click Challenge (7.12 -> 7.45)
    if (elapsed < 7550) {
      return { x: 83.2, y: 43.5, opacity: 1 - seg(elapsed, 7380, 7550), clicking: elapsed <= 7320 };
    }
    // Hide during transition to Scene 4
    if (elapsed < 9050) {
      return { x: 46, y: 27, opacity: 0, clicking: false };
    }
    // Move to Copy Brief button (9.05 -> 9.48)
    if (elapsed < 9480) {
      const t = easeInOutCubic(seg(elapsed, 9050, 9480));
      return { x: lerp(62, 40.5, t), y: lerp(55, 29.5, t), opacity: t, clicking: false };
    }
    // Click Copy Brief (9.48 -> 9.95)
    return { x: 40.5, y: 29.5, opacity: 1 - seg(elapsed, 9750, 9950), clicking: elapsed <= 9660 };
  }, [elapsed, analyzeClick]);

  // Camera vertical pan offsets between Scene 2 (Triage), Scene 3 (Ledger), Scene 4 (Export)
  const workspaceVisible = toScene2T > 0.01 && outroT < 0.99;

  return (
    <div className="min-h-screen bg-[#080D1A] text-white flex flex-col items-center justify-center p-4 sm:p-6">
      {/* Top Bar */}
      <div className="w-full max-w-6xl flex items-center justify-between gap-3 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Interactive App
        </button>
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          BriefReady Product Promo · 16:9 · 11.0s
        </div>
      </div>

      {/* 16:9 Cinema Stage */}
      <div className="relative w-full max-w-6xl aspect-video rounded-3xl overflow-hidden border border-white/15 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] bg-[#0E1729] select-none">
        {/* Background Painterly Twilight Artwork (always alive) */}
        <img
          src={heroBanner}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-[center_58%] will-change-transform"
          style={{ transform: `scale(${kenBurnsScale})` }}
        />

        {/* Animated Lighthouse Beam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[19%] top-[58%] w-[38%] h-[18%]"
          style={{
            background:
              'linear-gradient(270deg, rgba(254, 232, 180, 0.58) 0%, rgba(253, 214, 146, 0.16) 50%, transparent 100%)',
            filter: 'blur(12px)',
            clipPath: 'polygon(100% 42%, 100% 58%, 0% 100%, 0% 0%)',
            opacity: beamOpacity,
            transform: `rotate(${lerp(-14, -9, beamOpacity)}deg)`,
            transformOrigin: 'right center',
          }}
        />

        {/* Drifting Horizon Mist */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-10%] bottom-[16%] h-[20%]"
          style={{
            background:
              'radial-gradient(ellipse 46% 65% at 45% 50%, rgba(253, 230, 196, 0.28), transparent 72%)',
            filter: 'blur(20px)',
            transform: `translate3d(${mistShift}px, 0, 0)`,
          }}
        />

        {/* Floating Warm Dust Motes */}
        {[
          { l: '18%', t: '36%', s: 4, p: 0 },
          { l: '34%', t: '24%', s: 3, p: 2.1 },
          { l: '52%', t: '40%', s: 3.5, p: 4.0 },
          { l: '68%', t: '27%', s: 3, p: 1.4 },
          { l: '82%', t: '34%', s: 2.5, p: 3.2 },
        ].map((m, i) => {
          const cycle = ((elapsed / 1000 + m.p) % 5.5) / 5.5;
          return (
            <span
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute rounded-full bg-[#FDE6C4]"
              style={{
                left: m.l,
                top: m.t,
                width: m.s,
                height: m.s,
                boxShadow: '0 0 10px 2px rgba(253, 230, 196, 0.6)',
                opacity: Math.sin(cycle * Math.PI) * 0.78,
                transform: `translate3d(${cycle * 24}px, ${-cycle * 38}px, 0)`,
              }}
            />
          );
        })}

        <div className="hero-art-scrim absolute inset-0 pointer-events-none" />

        {/* ---------- SCENE 1: HERO & INPUT ---------- */}
        {scene1ExitOpacity > 0.01 && (
          <div
            className="absolute inset-0 flex flex-col items-center px-[6%] pt-[4%]"
            style={{
              opacity: scene1ExitOpacity,
              transform: `translate3d(0, ${-toScene2T * 42}px, 0) scale(${1 - toScene2T * 0.04})`,
            }}
          >
            {/* Floating Pill Navbar */}
            <div
              className="w-full max-w-4xl flex items-center justify-between rounded-full bg-white/15 backdrop-blur-xl border border-white/25 px-5 py-2.5 shadow-lg"
              style={{
                opacity: navT,
                transform: `translate3d(0, ${(1 - navT) * -20}px, 0)`,
              }}
            >
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#13203A]/85 border border-white/25 flex items-center justify-center text-[#F8D9B0]">
                  <Compass className="w-3.5 h-3.5" />
                </span>
                <span className="font-display font-bold text-sm text-white">BriefReady</span>
                <span className="rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-[10px] font-semibold text-[#FDF6EC]">
                  No Silent Assumptions
                </span>
              </div>
              <span className="font-mono text-[10px] text-white/80">live analyzer</span>
            </div>

            {/* Oversized Title */}
            <div
              className="mt-[6.5%] text-center"
              style={{
                opacity: titleT,
                letterSpacing: `${lerp(0.06, -0.035, titleT)}em`,
                filter: `blur(${(1 - titleT) * 7}px)`,
                transform: `translate3d(0, ${(1 - titleT) * 24}px, 0)`,
              }}
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#FDE6C4] mb-2">
                Cut through vague requests
              </p>
              <h1 className="font-display font-extrabold text-white/95 hero-title-glow text-[clamp(2.6rem,6.5vw,5.4rem)] leading-none">
                BRIEFREADY
              </h1>
            </div>

            {/* Frosted Input Card */}
            <div
              className="mt-auto mb-[7%] w-full max-w-2xl rounded-3xl frosted-studio border border-white/85 p-4 text-[#13203A]"
              style={{
                opacity: inputT,
                transform: `translate3d(0, ${(1 - inputT) * 32}px, 0)`,
              }}
            >
              <div className="rounded-2xl bg-white/90 border border-[#13203A]/12 px-4 py-3 min-h-[62px] text-[15px] font-medium text-[#13203A] flex items-center">
                {typedText ? (
                  <span>
                    {typedText}
                    <span className="inline-block w-0.5 h-4 bg-[#0D7A5F] ml-0.5 align-middle animate-pulse" />
                  </span>
                ) : (
                  <span className="text-slate-400">Paste a client request here…</span>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="font-mono text-[10px] text-slate-500">
                  verbatim quote validator ready
                </span>
                <div
                  className="relative overflow-hidden inline-flex items-center gap-2 rounded-full bg-[#13203A] px-5 py-2 text-xs font-semibold text-[#FDF8F2] shadow-md transition-transform"
                  style={{
                    transform: analyzeClick ? 'scale(0.93)' : 'scale(1)',
                    backgroundColor: analyzeClick ? '#0D7A5F' : '#13203A',
                  }}
                >
                  <span>Analyze Request</span>
                  {/* Light sheen sweep */}
                  <span
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(110deg, transparent 20%, rgba(255,255,255,0.4) 50%, transparent 80%)',
                      transform: `translateX(${lerp(-120, 120, analyzeSheen)}%)`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------- SCENES 2, 3, 4: WARM IVORY WORKSPACE ---------- */}
        {workspaceVisible && (
          <div
            className="absolute inset-0 bg-[#F4F2EE] text-[#13203A] flex flex-col overflow-hidden"
            style={{
              opacity: toScene2T * (1 - outroT),
              transform: `scale(${lerp(0.97, 1, toScene2T)})`,
            }}
          >
            {/* Pinned Original Text Strip (stays locked across Scenes 2-4) */}
            <div
              className="shrink-0 bg-white/95 border-b border-[#13203A]/10 px-[5%] py-3 flex items-center justify-between gap-4 shadow-sm z-10"
              style={{
                opacity: pinnedT,
                transform: `translate3d(0, ${(1 - pinnedT) * -18}px, 0)`,
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#13203A]/55 shrink-0">
                  Pinned Request
                </span>
                <p className="text-sm font-medium text-[#13203A] truncate">
                  Build a{' '}
                  <mark
                    className="rounded px-1 py-0.5 font-semibold transition-colors"
                    style={{
                      backgroundColor: `rgba(253, 224, 150, ${highlightT})`,
                      color: '#78350F',
                    }}
                  >
                    modern
                  </mark>{' '}
                  website{' '}
                  <mark
                    className="rounded px-1 py-0.5 font-semibold transition-colors"
                    style={{
                      backgroundColor: `rgba(253, 224, 150, ${highlightT})`,
                      color: '#78350F',
                    }}
                  >
                    quickly
                  </mark>
                  .
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono text-[10px]">
                <span className="rounded-full bg-[#ECFDF5] text-[#0D7A5F] px-2.5 py-0.5 font-semibold">
                  0 Confirmed
                </span>
                <span className="rounded-full bg-[#FFF8EC] text-[#C26D1F] px-2.5 py-0.5 font-semibold">
                  2 Unclear
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 font-semibold transition-all"
                  style={{
                    backgroundColor: pulseGlow > 0.1 ? `rgba(194, 109, 31, ${0.15 + pulseGlow * 0.28})` : '#FEF2F2',
                    color: '#B83232',
                    boxShadow: pulseGlow > 0.1 ? `0 0 ${pulseGlow * 18}px rgba(194, 109, 31, 0.5)` : 'none',
                  }}
                >
                  {missingCount} Missing
                </span>
              </div>
            </div>

            {/* Inner Viewport with smooth camera switch between Scene 2 / 3 / 4 */}
            <div className="relative flex-1 overflow-hidden">
              {/* SCENE 2: 3-Column Triage */}
              {toScene3T < 0.99 && (
                <div
                  className="absolute inset-0 px-[5%] py-[3.5%] grid grid-cols-3 gap-4 items-stretch"
                  style={{
                    opacity: 1 - toScene3T,
                    transform: `translate3d(0, ${-toScene3T * 46}px, 0)`,
                  }}
                >
                  {/* Confirmed (0) */}
                  <div
                    className="rounded-3xl bg-[#FFFEFA] border border-[#0D7A5F]/20 shadow-md overflow-hidden flex flex-col"
                    style={{
                      opacity: card1T,
                      transform: `translate3d(0, ${(1 - card1T) * 28}px, 0)`,
                    }}
                  >
                    <div className="px-4 py-3 bg-[#0D7A5F] text-white flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed
                      </span>
                      <span className="font-mono text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full">
                        0
                      </span>
                    </div>
                    <div className="p-4 flex-1 flex items-center justify-center text-center text-xs text-slate-500">
                      No explicit quote-backed facts found.
                      <br />
                      Zero silent guesses added.
                    </div>
                  </div>

                  {/* Unclear (2) */}
                  <div
                    className="rounded-3xl bg-[#FFFEFA] border border-[#C26D1F]/25 shadow-md overflow-hidden flex flex-col"
                    style={{
                      opacity: card2T,
                      transform: `translate3d(0, ${(1 - card2T) * 28}px, 0)`,
                    }}
                  >
                    <div className="px-4 py-3 bg-[#C26D1F] text-white flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                        <HelpCircle className="w-3.5 h-3.5" /> Unclear
                      </span>
                      <span className="font-mono text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full">
                        2
                      </span>
                    </div>
                    <div className="p-3.5 space-y-2.5 flex-1">
                      {data.unclear.map((u) => (
                        <div key={u.id} className="rounded-2xl bg-[#FFF8EC] border border-[#F3D7AA] p-3">
                          <span className="font-mono text-[11px] font-bold text-[#9A5518]">
                            “{u.term}”
                          </span>
                          <p className="text-[11px] text-slate-700 mt-1 leading-snug line-clamp-2">
                            {u.reason}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Missing (7) */}
                  <div
                    className="rounded-3xl bg-[#FFFEFA] border border-[#B83232]/25 shadow-md overflow-hidden flex flex-col"
                    style={{
                      opacity: card3T,
                      transform: `translate3d(0, ${(1 - card3T) * 28}px, 0)`,
                    }}
                  >
                    <div className="px-4 py-3 bg-[#A62D2D] text-white flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                        <OctagonAlert className="w-3.5 h-3.5" /> Missing
                      </span>
                      <span className="font-mono text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full">
                        7
                      </span>
                    </div>
                    <div className="p-3 space-y-1.5 flex-1 overflow-hidden">
                      {data.missing.slice(0, 5).map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl bg-[#FEF2F2]/80 border border-[#F5D0D0] px-2.5 py-1.5 text-[11px] font-semibold text-[#13203A] truncate"
                        >
                          {m.label}
                        </div>
                      ))}
                      <div className="font-mono text-[10px] text-[#B83232] text-center pt-0.5">
                        + 2 more scope areas
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SCENE 3: Assumption Ledger & Live Challenge Loop */}
              {toScene3T > 0.01 && toScene4T < 0.99 && (
                <div
                  className="absolute inset-0 px-[5%] py-[3.5%] flex flex-col justify-center"
                  style={{
                    opacity: toScene3T * (1 - toScene4T),
                    transform: `translate3d(0, ${(1 - toScene3T) * 44 - toScene4T * 36}px, 0)`,
                  }}
                >
                  <div className="rounded-3xl bg-[#FFFEFA] border-2 border-[#E9BE82] shadow-xl overflow-hidden">
                    <div className="px-6 py-4 bg-gradient-to-r from-[#FBE9CE] via-[#FFF4E3] to-[#FCEEE5] border-b border-[#EBD1AA] flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl bg-[#C26D1F] text-white flex items-center justify-center">
                          <ShieldAlert className="w-4 h-4" />
                        </span>
                        <div>
                          <h2 className="font-display text-base font-bold text-[#13203A]">
                            Assumption Ledger
                          </h2>
                          <p className="text-[11px] text-[#9A5518] font-medium">
                            Excluded from brief until client confirms
                          </p>
                        </div>
                      </div>

                      {/* Risk bar */}
                      <div className="rounded-xl bg-white border border-[#E9BE82] px-4 py-2 min-w-[205px]">
                        <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                          <span className="text-[#B83232]">{highCount} High</span>
                          <span className="text-[#C26D1F]">{medCount} Medium</span>
                          <span className="font-mono text-[10px] text-slate-400">Blocked</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden flex">
                          <div
                            className="h-full bg-[#B83232] transition-all duration-300"
                            style={{
                              width: `${((highCount / 7) * 100) * barFillT}%`,
                            }}
                          />
                          <div
                            className="h-full bg-[#C26D1F] transition-all duration-300"
                            style={{
                              width: `${((medCount / 7) * 100) * barFillT}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Rows */}
                    <div className="divide-y divide-slate-100">
                      {data.assumption_ledger.slice(0, 4).map((item, idx) => {
                        const isTarget = idx === 0;
                        return (
                          <div
                            key={item.id}
                            className="px-6 py-3 flex items-center justify-between gap-4 overflow-hidden transition-all"
                            style={
                              isTarget
                                ? {
                                    opacity: 1 - challengedRowExit,
                                    maxHeight: `${(1 - challengedRowExit) * 68}px`,
                                    paddingTop: `${(1 - challengedRowExit) * 12}px`,
                                    paddingBottom: `${(1 - challengedRowExit) * 12}px`,
                                    transform: `translateX(${challengedRowExit * -60}px)`,
                                    backgroundColor:
                                      elapsed >= 7050 && elapsed <= 7280
                                        ? 'rgba(245, 158, 11, 0.14)'
                                        : 'transparent',
                                  }
                                : undefined
                            }
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-bold text-[#13203A] truncate">
                                {item.assumption}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {item.question}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                item.risk === 'High'
                                  ? 'bg-[#FEF2F2] text-[#B83232]'
                                  : 'bg-[#FFF8EC] text-[#C26D1F]'
                              }`}
                            >
                              {item.risk}
                            </span>
                            <div
                              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
                              style={{
                                backgroundColor:
                                  isTarget && elapsed >= 7120 && elapsed <= 7380
                                    ? '#B83232'
                                    : '#13203A',
                              }}
                            >
                              <Repeat
                                className="w-3.5 h-3.5"
                                style={{
                                  transform: isTarget
                                    ? `rotate(${challengeIconRot}deg)`
                                    : undefined,
                                }}
                              />
                              Challenge
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Animated Feedback Banner showing moved item */}
                  {movedChipT > 0.01 && (
                    <div
                      className="mt-3 self-center inline-flex items-center gap-2 rounded-full bg-[#13203A] text-white px-4 py-2 text-xs font-semibold shadow-lg border border-[#F8D9B0]/40"
                      style={{
                        opacity: movedChipT,
                        transform: `translate3d(0, ${(1 - movedChipT) * 18}px, 0)`,
                        boxShadow: `0 0 ${pulseGlow * 28}px rgba(245, 158, 11, 0.55)`,
                      }}
                    >
                      <Repeat className="w-3.5 h-3.5 text-[#F8D9B0]" />
                      Moved to <span className="text-[#FCA5A5]">Missing (8)</span> &amp; injected into Client Questions
                    </div>
                  )}
                </div>
              )}

              {/* SCENE 4: Editable Draft Brief + Copy Toast */}
              {toScene4T > 0.01 && (
                <div
                  className="absolute inset-0 px-[5%] py-[3.5%] grid grid-cols-12 gap-5 items-stretch"
                  style={{ opacity: toScene4T }}
                >
                  {/* Brief Card */}
                  <div
                    className="col-span-7 rounded-3xl bg-[#FFFEFA] border border-[#13203A]/10 shadow-lg overflow-hidden flex flex-col"
                    style={{
                      opacity: briefCardT,
                      transform: `translate3d(0, ${(1 - briefCardT) * 32}px, 0)`,
                    }}
                  >
                    <div className="px-5 py-3.5 bg-gradient-to-r from-[#13203A] to-[#233659] text-white flex items-center justify-between">
                      <span className="font-display text-sm font-bold">Editable Draft Brief</span>
                      <div
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all"
                        style={{
                          backgroundColor: copyClicked ? '#10B981' : '#0D7A5F',
                          transform:
                            elapsed >= 9480 && elapsed <= 9650 ? 'scale(0.93)' : 'scale(1)',
                        }}
                      >
                        {copyClicked ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copyClicked ? 'Copied!' : 'Copy Brief'}
                      </div>
                    </div>
                    <div className="p-4 space-y-2.5 flex-1">
                      {[
                        { label: 'Project Summary', value: data.draft_brief.project_summary },
                        { label: 'Deliverables', value: data.draft_brief.deliverables[0] },
                        { label: 'Constraints / Dates', value: data.draft_brief.constraints_and_dates[0] },
                        { label: 'Content Ownership', value: data.draft_brief.content_ownership },
                        { label: 'Definition of Done', value: data.draft_brief.definition_of_done },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between rounded-xl bg-[#FBF9F5] border border-[#13203A]/8 px-3.5 py-2"
                        >
                          <span className="text-xs font-semibold text-[#13203A]">{row.label}</span>
                          <span className="rounded-full bg-[#FFF8EC] border border-[#F3D7AA] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#9A5518]">
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Questions Card */}
                  <div
                    className="col-span-5 rounded-3xl bg-[#FFFEFA] border border-[#0D7A5F]/15 shadow-lg overflow-hidden flex flex-col"
                    style={{
                      opacity: qsCardT,
                      transform: `translate3d(0, ${(1 - qsCardT) * 32}px, 0)`,
                    }}
                  >
                    <div className="px-5 py-3.5 bg-gradient-to-r from-[#0D6257] to-[#0D7A5F] text-white flex items-center justify-between">
                      <span className="font-display text-sm font-bold">Client Questions</span>
                      <span className="font-mono text-[10px] bg-white/20 px-2 py-0.5 rounded-full">
                        High → Med
                      </span>
                    </div>
                    <div className="p-4 space-y-2 flex-1">
                      {data.client_questions.slice(0, 4).map((q, i) => (
                        <div
                          key={i}
                          className="rounded-xl bg-[#F5F9F7] border border-[#CBEBDA] px-3 py-2 text-[11px] font-medium text-[#13203A] leading-snug"
                        >
                          <span className="font-mono text-[10px] font-bold text-[#B83232] mr-1.5">
                            HIGH
                          </span>
                          {q}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Copied Toast */}
                  {toastT > 0.01 && (
                    <div
                      className="pointer-events-none absolute bottom-5 right-6 inline-flex items-center gap-2 rounded-xl bg-[#13203A] text-white px-4 py-2.5 text-xs font-bold shadow-2xl border border-emerald-400/50"
                      style={{
                        opacity: toastT,
                        transform: `translate3d(0, ${(1 - toastT) * 16}px, 0)`,
                      }}
                    >
                      <Check className="w-4 h-4 text-emerald-400" />
                      Copied! Ready to paste into Slack or email
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ---------- OUTRO HOLD (10.0 - 11.0s) ---------- */}
        {outroT > 0.01 && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 z-20"
            style={{ opacity: outroT }}
          >
            <div className="mb-3 w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-xl border border-white/25 flex items-center justify-center text-[#F8D9B0] shadow-lg">
              <Compass className="w-6 h-6" />
            </div>
            <h2 className="font-display font-extrabold text-white text-[clamp(2.5rem,6vw,4.8rem)] tracking-[-0.035em] hero-title-glow leading-none">
              BRIEFREADY
            </h2>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-4 py-1.5 text-sm font-semibold text-[#FDF6EC]">
              <span className="w-2 h-2 rounded-full bg-emerald-300" />
              No Silent Assumptions
            </p>
          </div>
        )}

        {/* ---------- Animated Cursor ---------- */}
        {cursorState.opacity > 0.01 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-30 will-change-transform"
            style={{
              left: `${cursorState.x}%`,
              top: `${cursorState.y}%`,
              opacity: cursorState.opacity,
              transform: `translate(-2px, -2px) scale(${cursorState.clicking ? 0.85 : 1})`,
            }}
          >
            {cursorState.clicking && (
              <span className="absolute -inset-2 rounded-full border-2 border-[#F8D9B0] animate-ping" />
            )}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]">
              <path
                d="M5 3L19 11L12.5 13L10 19.5L5 3Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Timeline Controls Bar */}
      <div className="w-full max-w-6xl mt-4 rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleTogglePlay}
          className="w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#08121E] flex items-center justify-center transition-colors shrink-0"
          aria-label={isPlaying ? 'Pause promo' : 'Play promo'}
        >
          {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
        </button>

        <button
          type="button"
          onClick={handleReplay}
          className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 text-white flex items-center justify-center transition-colors shrink-0"
          aria-label="Replay promo"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Scrubber */}
        <div className="flex-1 min-w-[160px] flex items-center gap-3">
          <span className="font-mono text-[11px] text-slate-300 w-10 text-right tabular-nums">
            {(elapsed / 1000).toFixed(1)}s
          </span>
          <input
            type="range"
            min={0}
            max={DURATION_MS}
            step={16}
            value={elapsed}
            onChange={(e) => {
              lastFrameRef.current = null;
              setElapsed(Number(e.target.value));
            }}
            className="flex-1 accent-emerald-400 cursor-pointer h-1.5"
            aria-label="Promo timeline scrubber"
          />
          <span className="font-mono text-[11px] text-slate-400 w-10 tabular-nums">11.0s</span>
        </div>

        {/* Scene Jump Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => handleJump(s.start)}
              className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-semibold transition-colors ${
                activeScene === s.id
                  ? 'bg-emerald-400 text-[#08121E]'
                  : 'bg-white/10 text-slate-300 hover:bg-white/15'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
