import React, { useEffect, useRef } from "react";
import { BingoState } from "../types";
import { playBallDropSound, speakAnnouncement } from "../utils/audio";
import { useI18n } from "../i18n";

interface BingoStageProps {
  bingo: BingoState;
  isPreview?: boolean;
  shouldPlayAudio?: boolean;
  volume?: number;
}

export function formatBingoBall(num: number, variant: "75" | "90"): { letter: string; text: string; color: string } {
  if (variant === "90") {
    return { letter: "", text: String(num), color: "#6366f1" };
  }
  if (num <= 15) return { letter: "B", text: `B-${num}`, color: "#ef4444" };
  if (num <= 30) return { letter: "I", text: `I-${num}`, color: "#f59e0b" };
  if (num <= 45) return { letter: "N", text: `N-${num}`, color: "#10b981" };
  if (num <= 60) return { letter: "G", text: `G-${num}`, color: "#3b82f6" };
  return { letter: "O", text: `O-${num}`, color: "#8b5cf6" };
}

export const BingoStage: React.FC<BingoStageProps> = ({
  bingo,
  isPreview = false,
  shouldPlayAudio = false,
  volume = 0.8,
}) => {
  const { tr } = useI18n();
  const lastSpokenRef = useRef<number | null>(bingo.currentBall ?? null);
  const calledSet = new Set(bingo.calledNumbers);
  const maxNum = bingo.variant === "90" ? 90 : 75;

  useEffect(() => {
    if (
      bingo.currentBall != null &&
      bingo.currentBall !== lastSpokenRef.current
    ) {
      lastSpokenRef.current = bingo.currentBall;
      if (shouldPlayAudio) {
        playBallDropSound(volume);
        if (bingo.voiceEnabled) {
          const info = formatBingoBall(bingo.currentBall, bingo.variant);
          const spoken = info.letter ? `${info.letter}, ${bingo.currentBall}` : `${bingo.currentBall}`;
          speakAnnouncement(spoken);
        }
      }
    } else if (bingo.currentBall == null) {
      lastSpokenRef.current = null;
    }
  }, [bingo.currentBall, bingo.variant, bingo.voiceEnabled, shouldPlayAudio, volume]);

  const currentInfo =
    bingo.currentBall != null ? formatBingoBall(bingo.currentBall, bingo.variant) : null;

  const recentBalls = [...bingo.calledNumbers].reverse().slice(0, 6);

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-hidden p-2">
      {/* Top: Current Ball + Pattern + Recent */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/75 px-4 py-3">
        <div className="flex items-center gap-3">
          {currentInfo ? (
            <div
              className={`flex items-center justify-center rounded-full font-black text-white shadow-xl ring-4 ring-white/20 ${
                isPreview ? "h-14 w-14 text-lg" : "h-24 w-24 text-3xl"
              }`}
              style={{
                background: `radial-gradient(circle at 30% 30%, #ffffff55, ${currentInfo.color} 55%, #0f172a 100%)`,
              }}
            >
              {currentInfo.text}
            </div>
          ) : (
            <div
              className={`flex items-center justify-center rounded-full border-2 border-dashed border-slate-600 text-xs font-semibold text-slate-400 ${
                isPreview ? "h-14 w-14" : "h-24 w-24"
              }`}
            >
              --
            </div>
          )}

          <div>
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Bingo {bingo.variant} · {bingo.calledNumbers.length}/{maxNum}
            </p>
            <p className={`font-bold text-amber-300 ${isPreview ? "text-xs" : "text-lg"}`}>
              {tr("Figura", "Pattern", "Padrão")}: {bingo.pattern}
            </p>
          </div>
        </div>

        {/* Recent balls */}
        {recentBalls.length > 0 && (
          <div className="flex items-center gap-1.5">
            {recentBalls.map((n, idx) => {
              const info = formatBingoBall(n, bingo.variant);
              return (
                <span
                  key={n}
                  className={`inline-flex items-center justify-center rounded-full font-bold text-white ${
                    idx === 0 ? "ring-2 ring-amber-400" : "opacity-75"
                  } ${isPreview ? "h-7 w-7 text-[10px]" : "h-10 w-10 text-xs"}`}
                  style={{ backgroundColor: info.color }}
                >
                  {info.text}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Master Board */}
      {bingo.variant === "75" ? (
        <div className="grid min-h-0 flex-1 grid-rows-5 gap-1.5 rounded-2xl border border-white/10 bg-slate-900/65 p-3">
          {[
            { letter: "B", start: 1, color: "bg-rose-600" },
            { letter: "I", start: 16, color: "bg-amber-600" },
            { letter: "N", start: 31, color: "bg-emerald-600" },
            { letter: "G", start: 46, color: "bg-blue-600" },
            { letter: "O", start: 61, color: "bg-violet-600" },
          ].map((row) => (
            <div key={row.letter} className="grid grid-cols-16 items-center gap-1">
              <div
                className={`flex h-full items-center justify-center rounded-lg font-black text-white ${
                  row.color
                } ${isPreview ? "text-xs" : "text-lg"}`}
              >
                {row.letter}
              </div>
              {Array.from({ length: 15 }, (_, i) => row.start + i).map((num) => {
                const isCalled = calledSet.has(num);
                const isCurrent = bingo.currentBall === num;
                return (
                  <div
                    key={num}
                    className={`flex h-full items-center justify-center rounded-lg font-bold transition ${
                      isCurrent
                        ? "bg-amber-400 text-slate-950 ring-2 ring-white scale-105"
                        : isCalled
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-800/70 text-slate-500"
                    } ${isPreview ? "text-[10px]" : "text-sm"}`}
                  >
                    {num}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-10 gap-1.5 rounded-2xl border border-white/10 bg-slate-900/65 p-3">
          {Array.from({ length: 90 }, (_, i) => i + 1).map((num) => {
            const isCalled = calledSet.has(num);
            const isCurrent = bingo.currentBall === num;
            return (
              <div
                key={num}
                className={`flex items-center justify-center rounded-lg font-bold transition ${
                  isCurrent
                    ? "bg-amber-400 text-slate-950 ring-2 ring-white"
                    : isCalled
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-800/70 text-slate-500"
                } ${isPreview ? "text-[10px]" : "text-sm"}`}
              >
                {num}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
