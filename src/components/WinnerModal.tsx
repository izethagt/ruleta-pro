import React, { useEffect } from "react";
import confetti from "canvas-confetti";
import { Trophy, EyeOff, Trash2, Check } from "lucide-react";
import { useI18n } from "../i18n";

interface WinnerModalProps {
  winnerLabel: string;
  winnerColor?: string | null;
  round: number;
  prize?: string;
  ticketNumber?: number | null;
  confettiEnabled: boolean;
  isProjector: boolean;
  onDismiss?: (action: "keep" | "hide" | "remove") => void;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  winnerLabel,
  winnerColor,
  round,
  prize,
  ticketNumber,
  confettiEnabled,
  isProjector,
  onDismiss,
}) => {
  const { tr } = useI18n();
  useEffect(() => {
    if (!confettiEnabled || !isProjector) return;

    const burst = () => {
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.55 },
      });
    };

    burst();
    const t1 = setTimeout(() => {
      confetti({ particleCount: 55, angle: 60, spread: 60, origin: { x: 0.1, y: 0.6 } });
      confetti({ particleCount: 55, angle: 120, spread: 60, origin: { x: 0.9, y: 0.6 } });
    }, 320);

    return () => clearTimeout(t1);
  }, [confettiEnabled, isProjector, winnerLabel, round]);

  const accent = winnerColor || "#f59e0b";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm animate-fadeIn">
      <div
        className={`relative w-full overflow-hidden rounded-3xl border border-white/15 bg-slate-900 text-white shadow-2xl ${
          isProjector ? "max-w-2xl p-10 text-center" : "max-w-md p-6 text-center"
        }`}
      >
        <div
          className="absolute inset-x-0 top-0 h-2.5"
          style={{ backgroundColor: accent }}
        />

        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-400">
          <Trophy className={isProjector ? "h-10 w-10" : "h-8 w-8"} />
        </div>

        <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
          {tr("Ronda", "Round", "Rodada")} #{round}{" "}
          {ticketNumber ? `· ${tr("Boleto", "Ticket", "Bilhete")} #${String(ticketNumber).padStart(3, "0")}` : ""}{" "}
          · {tr("Ganador", "Winner", "Vencedor")}
        </p>

        {prize && (
          <p className="mt-1.5 inline-block rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
            {prize}
          </p>
        )}

        <h2
          className={`mt-2 font-extrabold tracking-tight break-words text-white ${
            isProjector ? "text-5xl sm:text-6xl" : "text-3xl"
          }`}
        >
          {winnerLabel}
        </h2>

        {!isProjector && onDismiss && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={() => onDismiss("keep")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <Check className="h-4 w-4" />
              {tr("Conservar", "Keep", "Manter")}
            </button>
            <button
              onClick={() => onDismiss("hide")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-500"
            >
              <EyeOff className="h-4 w-4" />
              {tr("Ocultar", "Hide", "Ocultar")}
            </button>
            <button
              onClick={() => onDismiss("remove")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500"
            >
              <Trash2 className="h-4 w-4" />
              {tr("Eliminar", "Remove", "Remover")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
