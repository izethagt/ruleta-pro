import React, { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { WordDropState } from "../types";
import { playBallDropSound, playRopeSnipSound, playWinnerFanfare } from "../utils/audio";
import { assetUrl } from "../utils/platform";
import { useI18n } from "../i18n";

interface WordDropStageProps {
  wordDrop: WordDropState;
  isPreview?: boolean;
  isProjector?: boolean;
  shouldPlayAudio?: boolean;
  confettiEnabled?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
  gravity: number;
}

function normalizeChar(ch: string): string {
  const upper = ch.toUpperCase();
  if (upper === "Ñ") return "Ñ";
  return upper
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export const WordDropStage: React.FC<WordDropStageProps> = ({
  wordDrop,
  isPreview = false,
  isProjector = false,
  shouldPlayAudio = false,
  confettiEnabled = true,
}) => {
  const { t } = useI18n();
  const { style, word, hint, maxErrors, guessedLetters } = wordDrop;
  const guessedSet = new Set(guessedLetters.map((l) => normalizeChar(l)));
  const normalizedWordChars = word.split("").map((c) => normalizeChar(c));

  const wrongLetters = guessedLetters.filter((l) => {
    const nc = normalizeChar(l);
    return /^[A-ZÑ]$/.test(nc) && !normalizedWordChars.includes(nc);
  });

  const errors = wrongLetters.length;
  const remainingRopes = Math.max(0, maxErrors - errors);
  const isLost = errors >= maxErrors;

  const letterChars = normalizedWordChars.filter((c) => /[A-ZÑ]/.test(c));
  const isWon = letterChars.length > 0 && letterChars.every((c) => guessedSet.has(c));

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dims, setDims] = useState({ width: 420, height: 260 });

  const prevErrorsRef = useRef<number>(errors);
  const prevWonRef = useRef<boolean>(isWon);
  const snipTimeRef = useRef<number>(0);
  const dropProgressRef = useRef<number>(isLost ? 1 : 0);
  const particlesRef = useRef<Particle[]>([]);
  const swayVelRef = useRef<number>(0);
  const swayAngleRef = useRef<number>(0);

  // Resize observer for crisp HiDPI Canvas
  useEffect(() => {
    const el = canvasContainerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      setDims({
        width: Math.max(220, Math.floor(rect.width)),
        height: Math.max(160, Math.floor(rect.height)),
      });
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Trigger snip animation, audio, and particles on error
  useEffect(() => {
    if (errors > prevErrorsRef.current) {
      snipTimeRef.current = performance.now();
      swayVelRef.current += (errors % 2 === 0 ? 1 : -1) * 0.14;
      if (shouldPlayAudio) {
        playRopeSnipSound(0.88);
      }
      if (errors >= maxErrors) {
        dropProgressRef.current = 0;
        if (shouldPlayAudio) {
          setTimeout(() => playBallDropSound(0.95), 240);
        }
        if (confettiEnabled) {
          const splashColors =
            style === "water"
              ? ["#0ea5e9", "#38bdf8", "#bae6fd", "#ffffff"]
              : style === "flour"
              ? ["#f8fafc", "#e2e8f0", "#cbd5e1", "#ffffff"]
              : ["#ffffff", "#fef3c7", "#ef4444", "#fde68a"];
          confetti({
            particleCount: isProjector ? 90 : 40,
            spread: 95,
            origin: { y: 0.38 },
            colors: splashColors,
          });
        }
      }
    } else if (errors === 0) {
      dropProgressRef.current = 0;
      particlesRef.current = [];
      swayAngleRef.current = 0;
      swayVelRef.current = 0;
    }
    prevErrorsRef.current = errors;
  }, [errors, maxErrors, shouldPlayAudio]);

  // Victory confetti & fanfare
  useEffect(() => {
    if (isWon && !prevWonRef.current) {
      if (shouldPlayAudio) {
        playWinnerFanfare("tada", 0.85);
      }
      if (isProjector && confettiEnabled) {
        confetti({ particleCount: 95, spread: 80, origin: { y: 0.55 } });
      }
    }
    prevWonRef.current = isWon;
  }, [isWon, isProjector, shouldPlayAudio, confettiEnabled]);

  // 60 FPS Canvas physics & rendering loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let burstSpawned = false;

    const spawnBurst = (cx: number, cy: number) => {
      const palette =
        style === "water"
          ? ["#38bdf8", "#0ea5e9", "#bae6fd", "#ffffff"]
          : style === "flour"
          ? ["#ffffff", "#f1f5f9", "#e2e8f0"]
          : ["#fffbeb", "#fde68a", "#ffffff", "#ef4444"];

      const count = style === "flour" ? 55 : 45;
      const list: Particle[] = [];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 240;
        list.push({
          x: cx + (Math.random() - 0.5) * 20,
          y: cy + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 90,
          radius: style === "flour" ? 6 + Math.random() * 14 : 3 + Math.random() * 6,
          alpha: 0.95,
          color: palette[i % palette.length],
          gravity: style === "flour" ? 90 : 460,
        });
      }
      particlesRef.current = list;
    };

    const draw = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { width, height } = dims;
      const dpr = window.devicePixelRatio || 1;
      const pw = Math.floor(width * dpr);
      const ph = Math.floor(height * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      // Pendulum spring physics
      const stiffness = 14;
      const damping = 0.93;
      swayVelRef.current += -stiffness * swayAngleRef.current * dt;
      swayVelRef.current *= damping;
      swayAngleRef.current += swayVelRef.current;

      // Drop physics on loss
      if (isLost && dropProgressRef.current < 1) {
        dropProgressRef.current = Math.min(1, dropProgressRef.current + dt * 2.8);
        if (dropProgressRef.current >= 1 && !burstSpawned) {
          burstSpawned = true;
          spawnBurst(width / 2, height * 0.72);
        }
      }

      // Update particles
      for (const p of particlesRef.current) {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha = Math.max(0, p.alpha - dt * 0.65);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const scale = Math.min(width / 360, height / 240);
      const beamY = 18 * scale;
      const beamW = 220 * scale;

      // Overhead beam with metallic gradient
      const beamGrad = ctx.createLinearGradient(0, beamY - 6 * scale, 0, beamY + 8 * scale);
      beamGrad.addColorStop(0, "#64748b");
      beamGrad.addColorStop(1, "#1e293b");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.roundRect(cx - beamW / 2, beamY - 6 * scale, beamW, 14 * scale, 7 * scale);
      ctx.fill();

      // Anchor ring
      ctx.beginPath();
      ctx.arc(cx, beamY + 8 * scale, 6 * scale, 0, Math.PI * 2);
      ctx.fillStyle = "#facc15";
      ctx.fill();

      const dropEase = dropProgressRef.current * dropProgressRef.current;
      const basePayloadY = (68 + Math.min(22, errors * 3.5)) * scale;
      const payloadY = isLost
        ? basePayloadY + dropEase * (height * 0.72 - basePayloadY)
        : basePayloadY;
      const payloadX = cx + Math.sin(swayAngleRef.current) * 26 * scale;

      // Ropes
      const spread = 96 * scale;
      for (let i = 0; i < maxErrors; i++) {
        const rx = cx - spread / 2 + (i / Math.max(1, maxErrors - 1)) * spread;
        const isCut = i < errors;
        if (isCut) {
          // Snapped dangling rope end
          ctx.beginPath();
          ctx.moveTo(rx, beamY + 8 * scale);
          ctx.quadraticCurveTo(
            rx - 6 * scale,
            beamY + 20 * scale,
            rx + Math.sin(now * 0.005 + i) * 4 * scale,
            beamY + 30 * scale
          );
          ctx.strokeStyle = "#f87171";
          ctx.lineWidth = 2.5 * scale;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(rx, beamY + 8 * scale);
          ctx.lineTo(payloadX, payloadY - 18 * scale);
          ctx.strokeStyle = "#fcd34d";
          ctx.lineWidth = 2.6 * scale;
          ctx.stroke();
        }
      }

      // Animated scissor snip flash right after an error
      const sinceSnip = now - snipTimeRef.current;
      if (errors > 0 && sinceSnip < 450) {
        const cutIdx = errors - 1;
        const rx = cx - spread / 2 + (cutIdx / Math.max(1, maxErrors - 1)) * spread;
        const snipY = beamY + 24 * scale;
        ctx.save();
        ctx.translate(rx, snipY);
        ctx.globalAlpha = 1 - sinceSnip / 450;
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 3 * scale;
        ctx.beginPath();
        ctx.moveTo(-12 * scale, -8 * scale);
        ctx.lineTo(12 * scale, 8 * scale);
        ctx.moveTo(-12 * scale, 8 * scale);
        ctx.lineTo(12 * scale, -8 * scale);
        ctx.stroke();
        ctx.restore();
      }

      // Character standing at bottom
      const charY = height * 0.78;
      ctx.save();
      ctx.translate(cx, charY);
      ctx.scale(scale, scale);

      // Floor shadow
      ctx.beginPath();
      ctx.ellipse(0, 42, 34, 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.fill();

      // Shoulders / Shirt
      const shirtGrad = ctx.createLinearGradient(0, 12, 0, 42);
      shirtGrad.addColorStop(0, "#818cf8");
      shirtGrad.addColorStop(1, "#4338ca");
      ctx.fillStyle = shirtGrad;
      ctx.beginPath();
      ctx.roundRect(-22, 12, 44, 30, 12);
      ctx.fill();

      // Head with 3D shading
      const headGrad = ctx.createRadialGradient(-6, -8, 3, 0, 0, 22);
      headGrad.addColorStop(0, "#fef3c7");
      headGrad.addColorStop(1, "#f59e0b");
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(0, -4, 20, 0, Math.PI * 2);
      ctx.fill();

      // Hair tuft
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(-6, -21, 9, Math.PI, 0);
      ctx.arc(5, -21, 8, Math.PI, 0);
      ctx.fill();

      // Expressive Eyes & Mouth
      if (isLost && dropProgressRef.current >= 0.95) {
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-10, -10);
        ctx.lineTo(-4, -4);
        ctx.moveTo(-4, -10);
        ctx.lineTo(-10, -4);
        ctx.moveTo(4, -10);
        ctx.lineTo(10, -4);
        ctx.moveTo(10, -10);
        ctx.lineTo(4, -4);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 6, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#0f172a";
        ctx.fill();
      } else if (isWon) {
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(-7, -7, 2.8, 0, Math.PI * 2);
        ctx.arc(7, -7, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 2, 8, 0, Math.PI);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else {
        // Nervous eyes looking up
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-7, -7, 4.5, 0, Math.PI * 2);
        ctx.arc(7, -7, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(-7, -8.5, 2.2, 0, Math.PI * 2);
        ctx.arc(7, -8.5, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Sweat drop when errors > 0
        if (errors > 0) {
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(17, -10, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.moveTo(-6, 5);
        ctx.quadraticCurveTo(0, errors > 2 ? 2 : 7, 6, 5);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.restore();

      // Payload (unless already burst)
      if (!(isLost && dropProgressRef.current >= 1)) {
        ctx.save();
        ctx.translate(payloadX, payloadY);
        ctx.rotate(swayAngleRef.current * 0.6);
        ctx.scale(scale, scale);

        if (style === "pie") {
          // Whipped cream pie
          ctx.fillStyle = "#cbd5e1";
          ctx.strokeStyle = "#475569";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-30, 4);
          ctx.lineTo(30, 4);
          ctx.lineTo(22, 18);
          ctx.lineTo(-22, 18);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#fffbeb";
          ctx.beginPath();
          ctx.moveTo(-28, 4);
          ctx.quadraticCurveTo(-18, -22, 0, -14);
          ctx.quadraticCurveTo(18, -22, 28, 4);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.arc(0, -16, 5.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Water or Flour Balloon with glossy 3D gradient
          const bGrad = ctx.createRadialGradient(-9, -8, 3, 0, 0, 28);
          if (style === "flour") {
            bGrad.addColorStop(0, "#ffffff");
            bGrad.addColorStop(1, "#cbd5e1");
          } else {
            bGrad.addColorStop(0, "#bae6fd");
            bGrad.addColorStop(0.45, "#38bdf8");
            bGrad.addColorStop(1, "#0369a1");
          }
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.ellipse(0, 2, 24, 28, 0, 0, Math.PI * 2);
          ctx.fill();

          // Specular shine
          ctx.fillStyle = "rgba(255,255,255,0.48)";
          ctx.beginPath();
          ctx.ellipse(-9, -9, 5, 10, -0.35, 0, Math.PI * 2);
          ctx.fill();

          if (style === "flour") {
            ctx.fillStyle = "#334155";
            ctx.font = "900 9px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("HARINA", 0, 6);
          }
        }
        ctx.restore();
      }

      // Render splash / flour / cream particles
      for (const p of particlesRef.current) {
        if (p.alpha <= 0) continue;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [dims, style, errors, maxErrors, isLost, isWon]);

  const payloadLabel =
    style === "pie" ? "¡PASTELAZO!" : style === "flour" ? "¡HARINAZO!" : "¡EMPAPADO!";

  const DEFAULT_WORD_DROP_MEDIA = {
    waiting: assetUrl("/word_drop/waiting.mp4"),
    water: assetUrl("/word_drop/water.mp4"),
    flour: assetUrl("/word_drop/flour.mp4"),
    pie: assetUrl("/word_drop/pie.mp4"),
    victory: assetUrl("/word_drop/victory.mp4"),
  };

  const customMediaUrl = (() => {
    const m = wordDrop.media;
    if (isWon) return m?.victory || DEFAULT_WORD_DROP_MEDIA.victory;
    if (isLost) {
      if (style === "pie") return m?.pie || DEFAULT_WORD_DROP_MEDIA.pie;
      if (style === "flour") return m?.flour || DEFAULT_WORD_DROP_MEDIA.flour;
      return m?.water || DEFAULT_WORD_DROP_MEDIA.water;
    }
    return m?.waiting || DEFAULT_WORD_DROP_MEDIA.waiting;
  })();

  const isVideoMedia =
    customMediaUrl != null &&
    (customMediaUrl.startsWith("data:video/") ||
      /\.(mp4|webm|mov)(\?|$)/i.test(customMediaUrl));

  return (
    <div
      className={`flex h-full w-full flex-col items-center text-center ${
        isPreview
          ? "justify-start gap-1 overflow-y-auto px-1.5 py-1"
          : "justify-between gap-2 overflow-hidden p-2"
      }`}
    >
      {/* Top status */}
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 text-xs">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition ${
            !isWon && !isLost && remainingRopes <= 2
              ? "animate-pulse bg-rose-950/90 text-rose-200 ring-1 ring-rose-500/60"
              : "bg-slate-800 text-slate-300"
          }`}
        >
          <span>
            {t.ropesLeft}: <strong className="text-amber-300">{remainingRopes}</strong> / {maxErrors}
          </span>
        </span>
        {wordDrop.showHint !== false && hint && (
          <span className="rounded-full bg-indigo-500/20 px-3 py-1 font-semibold text-indigo-200">
            {t.hintPrefix}: {hint}
          </span>
        )}
      </div>

      {/* Realistic Braided Rope Rack (shown above 3D videos) */}
      {customMediaUrl && (
        <div
          className={`relative mx-auto flex shrink-0 flex-col items-center justify-start ${
            isPreview ? "w-52" : "w-80 sm:w-[420px]"
          }`}
        >
          {/* Wooden / brass support beam */}
          <div
            className={`w-full rounded-full border border-amber-500/60 bg-gradient-to-b from-amber-700 via-amber-800 to-amber-950 shadow-md ${
              isPreview ? "h-2" : "h-2.5"
            }`}
          />
          <svg
            viewBox={`0 0 ${maxErrors * 36} ${isPreview ? 24 : 52}`}
            className="block w-full overflow-visible"
            aria-label="Ropes"
          >
            {Array.from({ length: maxErrors }).map((_, i) => {
              const cx = i * 36 + 18;
              const h = isPreview ? 22 : 48;
              const isCut = i < errors;
              const isLastCut = i === errors - 1;
              return (
                <g key={i}>
                  {/* Top brass ring */}
                  <circle cx={cx} cy={2} r={3.2} fill="#facc15" stroke="#78350f" strokeWidth={1} />
                  {!isCut ? (
                    <>
                      {/* Intact braided hemp rope */}
                      <line
                        x1={cx}
                        y1={3}
                        x2={cx}
                        y2={h - 2}
                        stroke="#d6b370"
                        strokeWidth={5.2}
                        strokeLinecap="round"
                      />
                      <line
                        x1={cx}
                        y1={3}
                        x2={cx}
                        y2={h - 2}
                        stroke="#92622b"
                        strokeWidth={4.8}
                        strokeDasharray="4 4"
                        strokeLinecap="round"
                      />
                      {/* Bottom knot */}
                      <circle cx={cx} cy={h - 2} r={3} fill="#b45309" stroke="#fde68a" strokeWidth={0.7} />
                    </>
                  ) : (
                    <>
                      {/* Cut top stub */}
                      <line
                        x1={cx}
                        y1={3}
                        x2={cx - 1.5}
                        y2={h * 0.34}
                        stroke="#b89558"
                        strokeWidth={4.8}
                        strokeLinecap="round"
                      />
                      {/* Frayed fibers */}
                      <line x1={cx - 1.5} y1={h * 0.34} x2={cx - 5} y2={h * 0.43} stroke="#fde68a" strokeWidth={1} />
                      <line x1={cx - 1.5} y1={h * 0.34} x2={cx + 2.5} y2={h * 0.43} stroke="#d6b370" strokeWidth={1} />
                      {/* Dropped lower stub */}
                      <line
                        x1={cx + 2}
                        y1={h * 0.68}
                        x2={cx + 1}
                        y2={h}
                        stroke="#92622b"
                        strokeWidth={4.6}
                        strokeLinecap="round"
                        opacity={0.7}
                      />
                      {/* Scissors indicator on most recently cut rope */}
                      {isLastCut && (
                        <text
                          x={cx}
                          y={h * 0.56}
                          textAnchor="middle"
                          fontSize={isPreview ? 14 : 18}
                          fill="#fb7185"
                        >
                          ✂
                        </text>
                      )}
                    </>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* 60 FPS Animated Stage OR Custom Gemini Image/Video */}
      <div
        ref={canvasContainerRef}
        className={`relative flex w-full items-center justify-center overflow-hidden rounded-2xl transition ${
          isPreview ? "h-24 shrink-0" : "min-h-0 flex-1"
        } ${
          !isWon && !isLost && remainingRopes <= 2
            ? "ring-2 ring-rose-500/70 shadow-lg shadow-rose-500/25"
            : ""
        }`}
      >
        {customMediaUrl ? (
          isVideoMedia ? (
            <video
              key={customMediaUrl}
              src={customMediaUrl}
              autoPlay
              loop={!isLost && !isWon}
              muted={!isProjector}
              playsInline
              className="h-full max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
            />
          ) : (
            <img
              src={customMediaUrl}
              alt="Escena"
              className="h-full max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
            />
          )
        ) : (
          <canvas
            ref={canvasRef}
            style={{ width: dims.width, height: dims.height }}
            className="mx-auto block"
          />
        )}
      </div>

      {/* Word Tiles */}
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-2">
        {word.split(" ").map((segment, wIdx) => (
          <div key={wIdx} className="flex flex-wrap justify-center gap-1">
            {segment.split("").map((ch, cIdx) => {
              const norm = normalizeChar(ch);
              const isAlpha = /[A-ZÑ]/.test(norm);
              const revealed = !isAlpha || guessedSet.has(norm) || isLost;
              return (
                <span
                  key={`${wIdx}-${cIdx}`}
                  className={`inline-flex items-center justify-center rounded-lg border-b-2 font-black transition-all ${
                    isPreview ? "h-7 w-6 text-sm" : "h-12 w-10 text-2xl"
                  } ${
                    revealed
                      ? isLost && !guessedSet.has(norm)
                        ? "border-rose-400 bg-rose-500/20 text-rose-300"
                        : "border-emerald-400 bg-emerald-600/25 text-white"
                      : "border-slate-500 bg-slate-900/90 text-slate-500"
                  }`}
                >
                  {revealed ? ch : "_"}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {/* Win / Loss Banner */}
      {(isWon || isLost) && (
        <div
          className={`shrink-0 rounded-full px-4 py-1 text-xs font-black uppercase ${
            isWon ? "bg-emerald-500 text-slate-950" : "bg-rose-600 text-white"
          }`}
        >
          {isWon ? t.wordCompletedBanner : `¡${payloadLabel} ${t.wordLostBanner}`}
        </div>
      )}

      {/* Wrong letters */}
      {wrongLetters.length > 0 && (
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-1">
          <span className="text-[11px] text-slate-400">{t.missesLabel}:</span>
          {wrongLetters.map((l) => (
            <span
              key={l}
              className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-bold text-rose-300 line-through"
            >
              {l}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
