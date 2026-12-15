import React, { useEffect, useMemo, useRef, useState } from "react";
import { Entry, SpinState } from "../types";
import { computeSlices, getContrastTextColor, getSliceIndexAtRotation } from "../utils/wheelMath";
import { playTickSound } from "../utils/audio";

interface RouletteWheelProps {
  entries: Entry[];
  spin: SpinState;
  proportionalWeights: boolean;
  centerLogo?: string | null;
  shouldPlaySound: boolean;
  spinSoundId?: string;
  spinVolume?: number;
  isPreview?: boolean;
  onSpinComplete?: (spinId: number) => void;
  angleRefOut?: React.MutableRefObject<number>;
  onCenterClick?: () => void;
}

function easeOutQuartic(t: number): number {
  return 1 - Math.pow(1 - t, 4.2);
}

export const RouletteWheel: React.FC<RouletteWheelProps> = ({
  entries,
  spin,
  proportionalWeights,
  centerLogo,
  shouldPlaySound,
  spinSoundId = "classic-tick",
  spinVolume = 0.75,
  isPreview = false,
  onSpinComplete,
  angleRefOut,
  onCenterClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState(480);

  const slices = useMemo(
    () => computeSlices(entries, proportionalWeights),
    [entries, proportionalWeights]
  );

  const currentAngleRef = useRef<number>(spin.currentAngle);
  const lastSliceIdxRef = useRef<number>(-1);
  const pointerTiltRef = useRef<number>(0);
  const completedSpinIdRef = useRef<number>(0);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [imagesVersion, setImagesVersion] = useState(0);

  // Keep external ref synced for manual brake_spin
  useEffect(() => {
    if (angleRefOut) {
      angleRefOut.current = currentAngleRef.current;
    }
  });

  // Preload centerLogo and any slice images
  useEffect(() => {
    const urls: string[] = [];
    if (centerLogo) urls.push(centerLogo);
    for (const e of entries) {
      if (e.imageData) urls.push(e.imageData);
    }

    for (const url of urls) {
      if (!imageCacheRef.current.has(url)) {
        const img = new Image();
        img.onload = () => setImagesVersion((v) => v + 1);
        img.src = url;
        imageCacheRef.current.set(url, img);
      }
    }
  }, [centerLogo, entries]);

  // Responsive container sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const next = Math.max(180, Math.floor(Math.min(rect.width, rect.height)));
      setSize(next);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Draw function
  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const targetPx = Math.floor(size * dpr);
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const outerRadius = size * 0.46;
    const wheelRadius = outerRadius - Math.max(6, size * 0.018);

    // Outer ambient shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = size * 0.04;
    ctx.fillStyle = "#1e293b";
    ctx.fill();
    ctx.restore();

    if (slices.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
      ctx.fillStyle = "#334155";
      ctx.fill();
      ctx.fillStyle = "#94a3b8";
      ctx.font = `600 ${Math.max(12, Math.floor(size * 0.04))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Sin participantes activos", cx, cy);
      ctx.restore();
      return;
    }

    // Rotate wheel
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    for (const slice of slices) {
      const { entry, startAngle, endAngle } = slice;
      const midAngle = (startAngle + endAngle) / 2;
      const span = endAngle - startAngle;

      // Slice fill
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, wheelRadius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = entry.color;
      ctx.fill();

      // Optional slice image clipped inside slice
      if (entry.imageData) {
        const img = imageCacheRef.current.get(entry.imageData);
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, wheelRadius, startAngle, endAngle);
          ctx.closePath();
          ctx.clip();

          const imgDist = wheelRadius * 0.62;
          const imgSize = Math.min(wheelRadius * 0.34, span * imgDist * 0.72);
          ctx.rotate(midAngle);
          ctx.drawImage(img, imgDist - imgSize / 2, -imgSize / 2, imgSize, imgSize);
          ctx.restore();
        }
      }

      // Slice separator
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(startAngle) * wheelRadius, Math.sin(startAngle) * wheelRadius);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = Math.max(1, size * 0.004);
      ctx.stroke();

      // Label
      const maxFontSize = Math.max(10, Math.min(24, size * 0.044));
      const dynamicFont = Math.min(maxFontSize, Math.max(9, span * wheelRadius * 0.36));
      if (span > 0.045) {
        ctx.save();
        ctx.rotate(midAngle);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = getContrastTextColor(entry.color);
        ctx.font = `700 ${dynamicFont.toFixed(1)}px Inter, sans-serif`;

        const textRadius = wheelRadius * (entry.imageData ? 0.44 : 0.88);
        const maxWidth = wheelRadius * (entry.imageData ? 0.32 : 0.62);
        let text = entry.label;
        while (ctx.measureText(text).width > maxWidth && text.length > 2) {
          text = text.slice(0, -1);
        }
        if (text !== entry.label) {
          text = text.slice(0, Math.max(1, text.length - 1)) + "…";
        }
        ctx.fillText(text, textRadius, 0);
        ctx.restore();
      }
    }

    // Peg studs on rim
    const pegRadius = Math.max(2, size * 0.009);
    for (const slice of slices) {
      const px = Math.cos(slice.startAngle) * (wheelRadius + (outerRadius - wheelRadius) * 0.45);
      const py = Math.sin(slice.startAngle) * (wheelRadius + (outerRadius - wheelRadius) * 0.45);
      ctx.beginPath();
      ctx.arc(px, py, pegRadius, 0, Math.PI * 2);
      ctx.fillStyle = "#f8fafc";
      ctx.fill();
      ctx.strokeStyle = "rgba(15, 23, 42, 0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore(); // end wheel rotation

    // Subtle radial gloss overlay on wheel face for stage depth
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
    const glossGrad = ctx.createRadialGradient(
      cx - wheelRadius * 0.28,
      cy - wheelRadius * 0.28,
      wheelRadius * 0.05,
      cx,
      cy,
      wheelRadius
    );
    glossGrad.addColorStop(0, "rgba(255, 255, 255, 0.16)");
    glossGrad.addColorStop(0.55, "rgba(255, 255, 255, 0.02)");
    glossGrad.addColorStop(1, "rgba(2, 6, 23, 0.28)");
    ctx.fillStyle = glossGrad;
    ctx.fill();
    ctx.restore();

    // Metallic rim ring with subtle gold-chrome sheen
    const rimGrad = ctx.createLinearGradient(
      cx - outerRadius,
      cy - outerRadius,
      cx + outerRadius,
      cy + outerRadius
    );
    rimGrad.addColorStop(0, "#1e293b");
    rimGrad.addColorStop(0.5, "#0f172a");
    rimGrad.addColorStop(1, "#334155");

    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2, true);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
    ctx.lineWidth = Math.max(1.5, size * 0.005);
    ctx.stroke();

    // Chasing LED bulbs around outer bezel
    const bulbCount = 24;
    const bulbRadius = (wheelRadius + outerRadius) / 2;
    const bulbPhase = Math.floor(angle * 4);
    for (let i = 0; i < bulbCount; i++) {
      const ba = (i * Math.PI * 2) / bulbCount;
      const bx = cx + Math.cos(ba) * bulbRadius;
      const by = cy + Math.sin(ba) * bulbRadius;
      const lit = (i + bulbPhase) % 2 === 0;
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1.8, size * (lit ? 0.007 : 0.005)), 0, Math.PI * 2);
      if (lit) {
        ctx.shadowColor = "#fde047";
        ctx.shadowBlur = 7;
        ctx.fillStyle = "#fef08a";
      } else {
        ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
      }
      ctx.fill();
      ctx.restore();
    }

    // Center hub / logo
    const hubRadius = Math.max(18, size * 0.085);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, hubRadius, 0, Math.PI * 2);
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = Math.max(2, size * 0.008);
    ctx.strokeStyle = "#0f172a";
    ctx.stroke();

    if (centerLogo) {
      const img = imageCacheRef.current.get(centerLogo);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, hubRadius - 3, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(
          img,
          cx - (hubRadius - 3),
          cy - (hubRadius - 3),
          (hubRadius - 3) * 2,
          (hubRadius - 3) * 2
        );
      }
    } else {
      ctx.fillStyle = "#0f172a";
      ctx.font = `800 ${Math.max(9, Math.floor(hubRadius * 0.38))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isPreview ? "LIVE" : "GIRAR", cx, cy);
    }
    ctx.restore();

    // Top pointer (12 o'clock) with subtle peg bounce
    const pointerTipY = cy - wheelRadius + Math.max(6, size * 0.015);
    const pointerTopY = cy - outerRadius - Math.max(8, size * 0.025);
    const pointerHalfW = Math.max(8, size * 0.028);

    ctx.save();
    ctx.translate(cx, pointerTopY);
    ctx.rotate(pointerTiltRef.current);
    ctx.beginPath();
    ctx.moveTo(-pointerHalfW, 0);
    ctx.lineTo(pointerHalfW, 0);
    ctx.lineTo(0, pointerTipY - pointerTopY);
    ctx.closePath();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#facc15";
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, size * 0.005);
    ctx.strokeStyle = "#0f172a";
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  // Animation loop
  useEffect(() => {
    let rafId = 0;

    if (!spin.isSpinning) {
      currentAngleRef.current = spin.currentAngle;
      if (angleRefOut) angleRefOut.current = spin.currentAngle;
      pointerTiltRef.current = 0;
      drawWheel(spin.currentAngle);
      return;
    }

    const startTime = performance.now();
    let lastFrameTime = startTime;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
      lastFrameTime = now;

      let angle = currentAngleRef.current;

      if (spin.isCruising) {
        // Steady high-speed spin while waiting for operator to hit "Frenar"
        angle += dt * 11.5;
      } else {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / Math.max(500, spin.durationMs));
        const eased = easeOutQuartic(progress);
        angle = spin.startAngle + (spin.targetAngle - spin.startAngle) * eased;

        if (progress >= 1) {
          currentAngleRef.current = spin.targetAngle;
          if (angleRefOut) angleRefOut.current = spin.targetAngle;
          pointerTiltRef.current = 0;
          drawWheel(spin.targetAngle);

          if (completedSpinIdRef.current !== spin.spinId) {
            completedSpinIdRef.current = spin.spinId;
            onSpinComplete?.(spin.spinId);
          }
          return;
        }
      }

      currentAngleRef.current = angle;
      if (angleRefOut) angleRefOut.current = angle;

      // Detect slice boundary crossing for peg bounce + tick sound
      const sliceIdx = getSliceIndexAtRotation(slices, angle);
      if (sliceIdx !== -1 && sliceIdx !== lastSliceIdxRef.current) {
        lastSliceIdxRef.current = sliceIdx;
        pointerTiltRef.current = -0.26;
        if (shouldPlaySound) {
          playTickSound(spinSoundId, spinVolume);
        }
      } else {
        pointerTiltRef.current *= 0.82;
      }

      drawWheel(angle);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    spin.isSpinning,
    spin.isCruising,
    spin.spinId,
    spin.startAngle,
    spin.targetAngle,
    spin.durationMs,
    spin.currentAngle,
    slices,
    size,
    shouldPlaySound,
    spinSoundId,
    spinVolume,
    imagesVersion,
  ]);

  // Redraw when static props change
  useEffect(() => {
    if (!spin.isSpinning) {
      drawWheel(currentAngleRef.current);
    }
  }, [size, slices, centerLogo, imagesVersion]);

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center select-none"
    >
      <canvas
        ref={canvasRef}
        onClick={onCenterClick}
        style={{ width: size, height: size }}
        className={onCenterClick ? "cursor-pointer" : undefined}
      />
    </div>
  );
};
