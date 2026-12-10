import React, { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Ticket, Trophy, Droplets } from "lucide-react";
import { RaffleState } from "../types";
import { playTickSound, playWinnerFanfare } from "../utils/audio";

interface RaffleStageProps {
  raffle: RaffleState;
  prizeTitle?: string;
  isPreview?: boolean;
  isProjector?: boolean;
  shouldPlaySpinSound?: boolean;
  shouldPlayWinnerSound?: boolean;
  spinSoundId?: string;
  spinVolume?: number;
  winnerSoundId?: string;
  winnerVolume?: number;
  customWinnerSound?: string | null;
  confettiEnabled?: boolean;
  onDrawComplete?: (drawId: number) => void;
}

export const RaffleStage: React.FC<RaffleStageProps> = ({
  raffle,
  prizeTitle,
  isPreview = false,
  isProjector = false,
  shouldPlaySpinSound = false,
  shouldPlayWinnerSound = false,
  spinSoundId = "classic-tick",
  spinVolume = 0.75,
  winnerSoundId = "fanfare",
  winnerVolume = 0.8,
  customWinnerSound,
  confettiEnabled = true,
  onDrawComplete,
}) => {
  const [displayNum, setDisplayNum] = useState<number | null>(raffle.currentNumber ?? null);
  const completedDrawIdRef = useRef<number>(0);
  const celebratedDrawIdRef = useRef<number>(0);

  // Number cycling animation during draw
  useEffect(() => {
    if (!raffle.isDrawing) {
      setDisplayNum(raffle.currentNumber ?? null);
      return;
    }

    const duration = Math.max(500, raffle.animationDurationMs);
    const start = performance.now();
    let rafId = 0;
    let lastTickAt = 0;
    const minN = raffle.minNumber;
    const span = Math.max(1, raffle.maxNumber - minN + 1);

    const frame = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);

      if (progress >= 1) {
        setDisplayNum(raffle.currentNumber ?? null);
        if (completedDrawIdRef.current !== raffle.drawId) {
          completedDrawIdRef.current = raffle.drawId;
          onDrawComplete?.(raffle.drawId);
        }
        return;
      }

      // Slow down tick interval as we approach the end
      const interval = 40 + Math.pow(progress, 2.5) * 190;
      if (now - lastTickAt >= interval) {
        lastTickAt = now;
        const randomNum = minN + Math.floor(Math.random() * span);
        setDisplayNum(randomNum);
        if (shouldPlaySpinSound) {
          playTickSound(spinSoundId, spinVolume);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [
    raffle.isDrawing,
    raffle.drawId,
    raffle.currentNumber,
    raffle.animationDurationMs,
    raffle.minNumber,
    raffle.maxNumber,
    shouldPlaySpinSound,
    spinSoundId,
    spinVolume,
  ]);

  // Celebrate when a winning number finishes
  useEffect(() => {
    if (
      !raffle.isDrawing &&
      raffle.currentIsWinner &&
      raffle.currentNumber != null &&
      raffle.drawId !== celebratedDrawIdRef.current
    ) {
      celebratedDrawIdRef.current = raffle.drawId;
      if (shouldPlayWinnerSound) {
        playWinnerFanfare(winnerSoundId, winnerVolume, customWinnerSound);
      }
      if (isProjector && confettiEnabled) {
        confetti({ particleCount: 95, spread: 80, origin: { y: 0.55 } });
      }
    }
  }, [
    raffle.isDrawing,
    raffle.currentIsWinner,
    raffle.currentNumber,
    raffle.drawId,
    shouldPlayWinnerSound,
    winnerSoundId,
    winnerVolume,
    customWinnerSound,
    isProjector,
    confettiEnabled,
  ]);

  const targetPos = Math.max(1, raffle.winningPosition);
  const padLen = String(raffle.maxNumber).length;
  const formattedNum =
    displayNum != null ? `#${String(displayNum).padStart(Math.max(2, padLen), "0")}` : "---";

  const showResultBadge = !raffle.isDrawing && raffle.currentNumber != null;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-4 text-center">
      {/* Header info */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        <span className="rounded-full bg-slate-800/90 px-3 py-1 font-semibold text-slate-300">
          Rango: {raffle.minNumber} al {raffle.maxNumber}
        </span>
        <span className="rounded-full bg-indigo-500/20 px-3 py-1 font-semibold text-indigo-300">
          {targetPos === 1
            ? "Gana el 1.º en salir"
            : `Gana el ${targetPos}.º en salir (Intento ${raffle.currentAttempt} / ${targetPos})`}
        </span>
      </div>

      {prizeTitle && !isProjector && (
        <p className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-300">
          {prizeTitle}
        </p>
      )}

      {/* Main Number Display */}
      <div
        className={`relative flex flex-col items-center justify-center rounded-3xl border-4 shadow-2xl transition-all ${
          showResultBadge && raffle.currentIsWinner
            ? "border-amber-400 bg-gradient-to-br from-amber-500/25 via-slate-900 to-indigo-950 scale-105"
            : showResultBadge && !raffle.currentIsWinner
            ? "border-sky-500/60 bg-slate-900/90"
            : "border-white/15 bg-slate-900/85"
        } ${isPreview ? "min-w-[230px] px-8 py-6" : "min-w-[380px] px-14 py-12"}`}
      >
        {showResultBadge && raffle.currentIsWinner && (
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-slate-950 uppercase">
            <Trophy className="h-3.5 w-3.5" />
            ¡Número Ganador!
          </div>
        )}

        {showResultBadge && !raffle.currentIsWinner && (
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-bold text-sky-300">
            <Droplets className="h-3.5 w-3.5" />
            ¡Al agua! · Descartado ({raffle.requeueDiscarded ? "regresa al sorteo" : "eliminado"})
          </div>
        )}

        {!showResultBadge && !raffle.isDrawing && (
          <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <Ticket className="h-4 w-4 text-indigo-400" />
            Listo para sortear
          </div>
        )}

        <div
          className={`font-black tracking-tight tabular-nums ${
            showResultBadge && raffle.currentIsWinner
              ? "text-amber-300"
              : "text-white"
          } ${isPreview ? "text-5xl" : "text-8xl"}`}
        >
          {formattedNum}
        </div>
      </div>

      {/* Discarded in current round */}
      {raffle.discardedInRound.length > 0 && (
        <div className="flex max-w-xl flex-wrap items-center justify-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400">Descartados:</span>
          {raffle.discardedInRound.map((n, idx) => (
            <span
              key={`${n}-${idx}`}
              className="rounded-lg bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-300 line-through decoration-rose-400/70"
            >
              #{n}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
