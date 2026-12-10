import React from "react";
import { Gift, Lock, Eye } from "lucide-react";
import { SecretSantaState } from "../types";

interface SecretSantaStageProps {
  santa: SecretSantaState;
  isPreview?: boolean;
}

export const SecretSantaStage: React.FC<SecretSantaStageProps> = ({
  santa,
  isPreview = false,
}) => {
  const hasDraw = santa.assignments.length > 0;
  const current = hasDraw ? santa.assignments[santa.currentTurnIndex] : null;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-4 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
        {santa.eventDate && (
          <span className="rounded-full bg-slate-800/80 px-3 py-1 font-medium">
            Fecha: {santa.eventDate}
          </span>
        )}
        {santa.eventBudget && (
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-300">
            Presupuesto: {santa.eventBudget}
          </span>
        )}
      </div>

      {!hasDraw || !current ? (
        <div className="max-w-md rounded-3xl border border-white/10 bg-slate-900/75 p-8 shadow-xl">
          <Gift className="mx-auto mb-3 h-12 w-12 text-rose-400" />
          <h3 className={`font-bold text-white ${isPreview ? "text-base" : "text-2xl"}`}>
            Amigo Secreto
          </h3>
          <p className="mt-2 text-xs text-slate-400">
            Configura los participantes y exclusiones en el panel para generar el sorteo privado.
          </p>
        </div>
      ) : (
        <div
          className={`w-full max-w-lg rounded-3xl border border-white/15 bg-slate-900/85 shadow-2xl ${
            isPreview ? "p-5" : "p-10"
          }`}
        >
          <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
            Turno {santa.currentTurnIndex + 1} de {santa.assignments.length}
          </p>
          <h2 className={`mt-2 font-black text-white ${isPreview ? "text-xl" : "text-4xl"}`}>
            {current.giverName}
          </h2>

          {santa.isTurnRevealed ? (
            <div className="mt-6 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-5">
              <div className="mb-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-300 uppercase">
                <Eye className="h-4 w-4" />
                Tu Amigo Secreto es
              </div>
              <p className={`font-black text-emerald-200 ${isPreview ? "text-2xl" : "text-5xl"}`}>
                {current.receiverName}
              </p>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-950/80 p-6">
              <Lock className="mx-auto mb-2 h-8 w-8 text-amber-400" />
              <p className="text-sm font-semibold text-slate-200">
                Resultado oculto por privacidad
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Acércate a la pantalla y pide al organizador presionar "Revelar"
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
