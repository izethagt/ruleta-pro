import React, { useEffect, useMemo, useRef, useState } from "react";
import { Entry, SpinState, TombolaStyle } from "../types";
import { getContrastTextColor } from "../utils/wheelMath";
import { playBallDropSound, playTickSound, playTombolaMixSound } from "../utils/audio";

interface TombolaStageProps {
  entries: Entry[];
  spin: SpinState;
  style: TombolaStyle;
  proportionalWeights: boolean;
  showTicketNumbers: boolean;
  centerLogo?: string | null;
  shouldPlaySound: boolean;
  spinSoundId?: string;
  spinVolume?: number;
  isPreview?: boolean;
  onSpinComplete?: (spinId: number) => void;
  onCenterClick?: () => void;
}

interface Ball {
  entryId: string;
  label: string;
  ticketLabel: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBounce(t: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) {
    return n1 * t * t;
  } else if (t < 2 / d1) {
    return n1 * (t -= 1.5 / d1) * t + 0.75;
  } else if (t < 2.5 / d1) {
    return n1 * (t -= 2.25 / d1) * t + 0.9375;
  } else {
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  }
}

function getInitials(label: string): string {
  const words = label
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return words
    .slice(0, 3)
    .map((w) => w[0].toUpperCase())
    .join("");
}

function easeOutQuartic(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

export const TombolaStage: React.FC<TombolaStageProps> = ({
  entries,
  spin,
  style,
  proportionalWeights,
  showTicketNumbers,
  centerLogo,
  shouldPlaySound,
  spinSoundId = "classic-tick",
  spinVolume = 0.75,
  isPreview = false,
  onSpinComplete,
  onCenterClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dims, setDims] = useState({ width: 480, height: 480 });

  const completedSpinIdRef = useRef<number>(0);
  const dropSoundSpinIdRef = useRef<number>(0);
  const lastMixSoundRef = useRef<number>(0);
  const lastCardIdxRef = useRef<number>(-1);
  const cageAngleRef = useRef<number>(0);
  const ballsRef = useRef<Ball[]>([]);

  const activeEntries = useMemo(
    () =>
      entries
        .map((e, originalIdx) => ({ entry: e, ticketNum: originalIdx + 1 }))
        .filter((item) => item.entry.enabled),
    [entries]
  );

  // Responsive container sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      setDims({
        width: Math.max(200, Math.floor(rect.width)),
        height: Math.max(200, Math.floor(rect.height)),
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Build physics balls when activeEntries or dimensions change
  useEffect(() => {
    const minDim = Math.min(dims.width, dims.height);
    const drumRadius = minDim * 0.36;

    if (activeEntries.length === 0) {
      ballsRef.current = [];
      return;
    }

    const rawCounts = activeEntries.map((item) =>
      proportionalWeights ? Math.max(1, Math.min(10, Math.round(item.entry.weight))) : 1
    );
    const totalRaw = rawCounts.reduce((a, b) => a + b, 0);
    const maxBalls = 68;
    const scale = totalRaw > maxBalls ? maxBalls / totalRaw : 1;

    const nextBalls: Ball[] = [];
    const ballRadius = Math.max(
      11,
      Math.min(26, drumRadius / Math.max(4.5, Math.sqrt(Math.min(totalRaw, maxBalls)) * 1.35))
    );

    activeEntries.forEach((item, idx) => {
      const count = Math.max(1, Math.round(rawCounts[idx] * scale));
      for (let c = 0; c < count; c++) {
        const angle = (nextBalls.length * 2.39996) % (Math.PI * 2);
        const dist = (drumRadius - ballRadius - 8) * (0.25 + 0.65 * ((nextBalls.length % 7) / 7));
        const ticketLabel = showTicketNumbers
          ? `#${String(item.ticketNum).padStart(3, "0")}`
          : getInitials(item.entry.label);

        nextBalls.push({
          entryId: item.entry.id,
          label: item.entry.label,
          ticketLabel,
          color: item.entry.color,
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          vx: (Math.random() - 0.5) * 80,
          vy: (Math.random() - 0.5) * 80,
          radius: ballRadius,
        });
      }
    });

    ballsRef.current = nextBalls;
  }, [activeEntries, dims.width, dims.height, proportionalWeights, showTicketNumbers]);

  // Draw Drum Style
  const drawDrum = (dropProgress: number, winningBall: Ball | null) => {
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

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const minDim = Math.min(width, height);
    const cx = width / 2;
    const cy = height * 0.45;
    const drumRadius = minDim * 0.36;

    // Stand legs & base shadow
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy + drumRadius * 1.2, drumRadius * 0.85, minDim * 0.03, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fill();

    const legGrad = ctx.createLinearGradient(cx - drumRadius, cy, cx + drumRadius, cy);
    legGrad.addColorStop(0, "#334155");
    legGrad.addColorStop(0.5, "#94a3b8");
    legGrad.addColorStop(1, "#334155");
    ctx.strokeStyle = legGrad;
    ctx.lineWidth = Math.max(5, minDim * 0.018);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - drumRadius * 0.86, cy + drumRadius * 0.42);
    ctx.lineTo(cx - drumRadius * 0.62, cy + drumRadius * 1.18);
    ctx.moveTo(cx + drumRadius * 0.86, cy + drumRadius * 0.42);
    ctx.lineTo(cx + drumRadius * 0.62, cy + drumRadius * 1.18);
    ctx.moveTo(cx - drumRadius * 0.78, cy + drumRadius * 1.18);
    ctx.lineTo(cx + drumRadius * 0.78, cy + drumRadius * 1.18);
    ctx.stroke();
    ctx.restore();

    // Drum interior glow
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, drumRadius, 0, Math.PI * 2);
    const bgGrad = ctx.createRadialGradient(
      cx - drumRadius * 0.28,
      cy - drumRadius * 0.28,
      drumRadius * 0.08,
      cx,
      cy,
      drumRadius
    );
    bgGrad.addColorStop(0, "rgba(226, 232, 240, 0.24)");
    bgGrad.addColorStop(0.65, "rgba(30, 41, 59, 0.55)");
    bgGrad.addColorStop(1, "rgba(2, 6, 23, 0.88)");
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.clip();

    // Rotating internal paddles (behind balls)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(cageAngleRef.current);
    ctx.strokeStyle = "rgba(248, 250, 252, 0.16)";
    ctx.lineWidth = Math.max(2, minDim * 0.008);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * drumRadius * 0.25, Math.sin(a) * drumRadius * 0.25);
      ctx.lineTo(Math.cos(a) * drumRadius * 0.96, Math.sin(a) * drumRadius * 0.96);
      ctx.stroke();
    }
    ctx.restore();

    // Draw balls inside drum with 3D shading
    for (const ball of ballsRef.current) {
      const bx = cx + ball.x;
      const by = cy + ball.y;

      ctx.save();
      ctx.beginPath();
      ctx.arc(bx + 1.5, by + 2.5, ball.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(bx, by, ball.radius, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(
        bx - ball.radius * 0.34,
        by - ball.radius * 0.34,
        ball.radius * 0.08,
        bx,
        by,
        ball.radius
      );
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.25, ball.color);
      grad.addColorStop(0.88, ball.color);
      grad.addColorStop(1, "#020617");
      ctx.fillStyle = grad;
      ctx.fill();

      // Inner white label badge on the ball like a real lottery ball
      ctx.beginPath();
      ctx.arc(bx, by, ball.radius * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      ctx.font = `800 ${Math.max(8, Math.floor(ball.radius * 0.52))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ball.ticketLabel, bx, by + 0.5);
      ctx.restore();
    }

    // Glass dome specular reflection
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(
      cx - drumRadius * 0.3,
      cy - drumRadius * 0.35,
      drumRadius * 0.45,
      drumRadius * 0.22,
      -Math.PI / 5,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = "rgba(255, 255, 255, 0.11)";
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end clip

    // Outer metallic chrome-gold rim with LED chasing lights
    const rimGrad = ctx.createLinearGradient(
      cx - drumRadius,
      cy - drumRadius,
      cx + drumRadius,
      cy + drumRadius
    );
    rimGrad.addColorStop(0, "#f8fafc");
    rimGrad.addColorStop(0.28, "#94a3b8");
    rimGrad.addColorStop(0.55, "#facc15");
    rimGrad.addColorStop(0.82, "#475569");
    rimGrad.addColorStop(1, "#e2e8f0");

    // Subtle secondary glass rim highlight (lower right)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, drumRadius - 6, 0.25, 1.35);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = Math.max(2, minDim * 0.008);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, drumRadius, 0, Math.PI * 2);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = Math.max(9, minDim * 0.03);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, drumRadius, 0, Math.PI * 2);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = Math.max(4, minDim * 0.015);
    ctx.stroke();

    const ledCount = 24;
    const ledPhase = Math.floor(performance.now() / (spin.isSpinning ? 65 : 220));
    for (let i = 0; i < ledCount; i++) {
      const a = (i * Math.PI * 2) / ledCount;
      const sx = cx + Math.cos(a) * drumRadius;
      const sy = cy + Math.sin(a) * drumRadius;
      const isLit = spin.isSpinning
        ? (i + ledPhase) % 3 === 0
        : (i + ledPhase) % 6 === 0;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2.2, minDim * (isLit ? 0.0095 : 0.0065)), 0, Math.PI * 2);
      if (isLit) {
        ctx.shadowColor = "#fde047";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#fef08a";
      } else {
        ctx.fillStyle = "rgba(250, 204, 21, 0.28)";
      }
      ctx.fill();
      ctx.restore();
    }

    // Bottom illuminated extraction chute
    const chuteW = Math.max(30, minDim * 0.11);
    const chuteH = Math.max(26, minDim * 0.085);
    const chuteGrad = ctx.createLinearGradient(cx - chuteW / 2, 0, cx + chuteW / 2, 0);
    chuteGrad.addColorStop(0, "#1e293b");
    chuteGrad.addColorStop(0.5, "#475569");
    chuteGrad.addColorStop(1, "#1e293b");
    ctx.fillStyle = chuteGrad;
    ctx.strokeStyle = dropProgress > 0 ? "#facc15" : "#94a3b8";
    ctx.lineWidth = dropProgress > 0 ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.roundRect(cx - chuteW / 2, cy + drumRadius - 5, chuteW, chuteH, 9);
    ctx.fill();
    ctx.stroke();

    // Inner glow inside chute when winning ball exits
    if (dropProgress > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx - chuteW / 2 + 4, cy + drumRadius, chuteW - 8, chuteH - 6, 6);
      ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
      ctx.fill();
      ctx.restore();
    }

    // Center hub / logo if provided
    if (centerLogo) {
      // Optional subtle watermark badge at top of drum
    }

    // Empty state
    if (ballsRef.current.length === 0) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = `600 ${Math.max(12, Math.floor(minDim * 0.04))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Sin participantes activos", cx, cy);
    }

    // Dropping winning ball animation with realistic bounce + full name reveal
    if (dropProgress > 0 && winningBall) {
      const eased = easeOutBounce(dropProgress);
      const scaleEase = easeOutCubic(dropProgress);
      const startY = cy + drumRadius + 6;
      const endY = cy + drumRadius + chuteH + minDim * 0.08;
      const bx = cx;
      const by = startY + (endY - startY) * eased;
      const r = winningBall.radius * (1 + scaleEase * 0.95);

      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.shadowColor = winningBall.color;
      ctx.shadowBlur = 24;
      const grad = ctx.createRadialGradient(
        bx - r * 0.32,
        by - r * 0.32,
        r * 0.1,
        bx,
        by,
        r
      );
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.28, winningBall.color);
      grad.addColorStop(1, "#020617");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#facc15";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx, by, r * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      ctx.font = `900 ${Math.max(10, Math.floor(r * 0.52))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(winningBall.ticketLabel, bx, by + 0.5);

      // Full name banner beneath the dropped ball
      if (dropProgress > 0.45) {
        const labelAlpha = Math.min(1, (dropProgress - 0.45) / 0.35);
        ctx.globalAlpha = labelAlpha;
        const fontSize = Math.max(13, Math.floor(minDim * 0.045));
        ctx.font = `800 ${fontSize}px Inter, sans-serif`;
        const textW = ctx.measureText(winningBall.label).width + 28;
        const pillY = by + r + 10;
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx - textW / 2, pillY, textW, fontSize + 14, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(winningBall.label, cx, pillY + (fontSize + 14) / 2);
      }
      ctx.restore();
    }

    // Subtle helper hint in preview mode
    if (isPreview && !spin.isSpinning && ballsRef.current.length > 0) {
      ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
      ctx.font = "600 11px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Clic para sortear en tómbola", cx, height - 14);
    }

    ctx.restore();
  };

  // Draw Cards / Tickets Reel Style (for large lists)
  const drawCardsReel = (scrollIndex: number, sequence: { entry: Entry; ticketNum: number }[]) => {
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

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const cardW = Math.min(width * 0.84, 480);
    const cardH = Math.max(48, Math.min(76, height * 0.15));
    const gap = 12;
    const step = cardH + gap;

    if (sequence.length === 0) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 15px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Sin participantes activos", cx, cy);
      ctx.restore();
      return;
    }

    // Outer reel frame
    const frameH = Math.min(height * 0.82, step * 4.2);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - cardW / 2 - 14, cy - frameH / 2, cardW + 28, frameH, 22);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.clip();

    // Render visible cards around scrollIndex
    const centerFloat = scrollIndex;
    const minI = Math.floor(centerFloat - 3);
    const maxI = Math.ceil(centerFloat + 3);

    for (let i = minI; i <= maxI; i++) {
      const item = sequence[((i % sequence.length) + sequence.length) % sequence.length];
      const offsetY = (i - centerFloat) * step;
      const y = cy + offsetY - cardH / 2;
      const distRatio = Math.min(1, Math.abs(i - centerFloat) / 2.5);
      const alpha = 1 - distRatio * 0.65;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.roundRect(cx - cardW / 2, y, cardW, cardH, 14);
      ctx.fillStyle = item.entry.color;
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const textColor = getContrastTextColor(item.entry.color);
      ctx.fillStyle = textColor;
      ctx.font = `700 ${Math.max(14, Math.floor(cardH * 0.34))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const display = showTicketNumbers
        ? `#${String(item.ticketNum).padStart(3, "0")} · ${item.entry.label}`
        : item.entry.label;
      ctx.fillText(display, cx, y + cardH / 2, cardW - 28);
      ctx.restore();
    }

    ctx.restore(); // end clip

    // Center selection highlight bar
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - cardW / 2 - 6, cy - cardH / 2 - 4, cardW + 12, cardH + 8, 16);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.shadowColor = "rgba(250, 204, 21, 0.45)";
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  // Animation loop
  useEffect(() => {
    let rafId = 0;
    const minDim = Math.min(dims.width, dims.height);
    const drumRadius = minDim * 0.36;

    // Build deterministic reel sequence for Cards mode
    const reelSequence: { entry: Entry; ticketNum: number }[] = [];
    if (style === "cards" && activeEntries.length > 0) {
      const totalSlots = 48;
      for (let i = 0; i < totalSlots - 1; i++) {
        reelSequence.push(activeEntries[i % activeEntries.length]);
      }
      const winnerItem =
        activeEntries.find((a) => a.entry.id === spin.winnerId) ?? activeEntries[0];
      reelSequence.push(winnerItem);
    }

    if (!spin.isSpinning) {
      if (style === "drum") {
        drawDrum(0, null);
      } else {
        drawCardsReel(0, activeEntries);
      }
      return;
    }

    const startTime = performance.now();
    let lastTime = startTime;

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      if (style === "cards") {
        if (spin.isCruising) {
          const idx = ((now - startTime) / 1000) * 18;
          const rounded = Math.floor(idx);
          if (rounded !== lastCardIdxRef.current) {
            lastCardIdxRef.current = rounded;
            if (shouldPlaySound) playTickSound(spinSoundId, spinVolume);
          }
          drawCardsReel(idx, reelSequence);
          rafId = requestAnimationFrame(tick);
          return;
        }

        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / Math.max(800, spin.durationMs));
        const eased = easeOutQuartic(progress);
        const targetIdx = reelSequence.length - 1;
        const currentIdx = eased * targetIdx;

        const rounded = Math.floor(currentIdx);
        if (rounded !== lastCardIdxRef.current) {
          lastCardIdxRef.current = rounded;
          if (shouldPlaySound) playTickSound(spinSoundId, spinVolume);
        }

        drawCardsReel(currentIdx, reelSequence);

        if (progress >= 1) {
          if (completedSpinIdRef.current !== spin.spinId) {
            completedSpinIdRef.current = spin.spinId;
            onSpinComplete?.(spin.spinId);
          }
          return;
        }
        rafId = requestAnimationFrame(tick);
        return;
      }

      // DRUM PHYSICS SIMULATION
      const elapsed = now - startTime;
      const totalDur = Math.max(1200, spin.durationMs);
      const progress = spin.isCruising ? 0.35 : Math.min(1, elapsed / totalDur);
      const isDropping = !spin.isCruising && progress > 0.78;
      const mixIntensity = spin.isCruising ? 1 : Math.max(0.15, 1 - progress * 0.9);

      cageAngleRef.current += dt * (spin.isCruising ? 6.5 : 7.5 * mixIntensity);

      const balls = ballsRef.current;
      const gravity = 420;
      const swirl = 780 * mixIntensity;

      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        // Swirling tangential + upward lift while mixing
        const dist = Math.hypot(b.x, b.y) || 1;
        const tx = -b.y / dist;
        const ty = b.x / dist;

        b.vx += tx * swirl * dt + (Math.random() - 0.5) * 320 * mixIntensity * dt;
        b.vy += ty * swirl * dt + gravity * dt - 260 * mixIntensity * dt;

        b.vx *= 0.985;
        b.vy *= 0.985;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Keep inside circular drum
        const maxR = drumRadius - b.radius - 3;
        const d = Math.hypot(b.x, b.y);
        if (d > maxR && maxR > 0) {
          const nx = b.x / d;
          const ny = b.y / d;
          b.x = nx * maxR;
          b.y = ny * maxR;
          const dot = b.vx * nx + b.vy * ny;
          b.vx = (b.vx - 1.75 * dot * nx) * 0.85;
          b.vy = (b.vy - 1.75 * dot * ny) * 0.85;
        }
      }

      // Lightweight pairwise collision separation
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const b = balls[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minD = a.radius + b.radius;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0 && distSq < minD * minD) {
            const dist = Math.sqrt(distSq);
            const overlap = (minD - dist) * 0.5;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
          }
        }
      }

      // Mixing sound
      if (!isDropping && shouldPlaySound && now - lastMixSoundRef.current > 85) {
        lastMixSoundRef.current = now;
        playTombolaMixSound(spinVolume);
      }

      let dropProgress = 0;
      let winningBall: Ball | null = null;
      if (isDropping) {
        dropProgress = Math.min(1, (progress - 0.78) / 0.22);
        winningBall =
          balls.find((b) => b.entryId === spin.winnerId) ?? balls[0] ?? null;

        if (dropSoundSpinIdRef.current !== spin.spinId) {
          dropSoundSpinIdRef.current = spin.spinId;
          if (shouldPlaySound) {
            playBallDropSound(spinVolume);
          }
        }
      }

      drawDrum(dropProgress, winningBall);

      if (!spin.isCruising && progress >= 1) {
        if (completedSpinIdRef.current !== spin.spinId) {
          completedSpinIdRef.current = spin.spinId;
          onSpinComplete?.(spin.spinId);
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    spin.isSpinning,
    spin.isCruising,
    spin.spinId,
    spin.durationMs,
    spin.winnerId,
    style,
    dims,
    activeEntries,
    shouldPlaySound,
    spinSoundId,
    spinVolume,
  ]);

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center select-none"
    >
      <canvas
        ref={canvasRef}
        onClick={onCenterClick}
        style={{ width: dims.width, height: dims.height }}
        className={onCenterClick ? "cursor-pointer" : undefined}
      />
    </div>
  );
};
