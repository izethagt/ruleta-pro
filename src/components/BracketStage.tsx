import React, { useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import { Trophy, Users } from "lucide-react";
import { BracketState } from "../types";
import { useI18n } from "../i18n";

interface BracketStageProps {
  bracket: BracketState;
  isPreview?: boolean;
  isProjector?: boolean;
  confettiEnabled?: boolean;
}

export const BracketStage: React.FC<BracketStageProps> = ({
  bracket,
  isPreview = false,
  isProjector = false,
  confettiEnabled = true,
}) => {
  const { tr } = useI18n();
  const prevChampRef = useRef<string | null>(bracket.champion ?? null);

  useEffect(() => {
    if (bracket.champion && bracket.champion !== prevChampRef.current) {
      if (isProjector && confettiEnabled) {
        confetti({ particleCount: 100, spread: 80, origin: { y: 0.55 } });
      }
    }
    prevChampRef.current = bracket.champion ?? null;
  }, [bracket.champion, isProjector, confettiEnabled]);

  if (bracket.viewMode === "teams") {
    if (bracket.teams.length === 0) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-center text-slate-400">
          <Users className="h-10 w-10 text-indigo-400" />
          <p className="text-sm font-semibold">
            {tr("Genera equipos aleatorios desde el panel izquierdo", "Generate random teams from the left panel", "Gere equipes aleatórias no painel à esquerda")}
          </p>
        </div>
      );
    }

    return (
      <div className="flex h-full w-full flex-col gap-3 overflow-y-auto p-3">
        <div className="text-center text-xs font-bold tracking-wider text-slate-400 uppercase">
          {tr("Equipos Formados", "Teams", "Equipes Formadas")} ({bracket.teams.length})
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {bracket.teams.map((team) => (
            <div
              key={team.id}
              className="rounded-2xl border border-white/10 bg-slate-900/80 p-3 shadow-lg"
            >
              <div className="mb-2 flex items-center gap-2 border-b border-slate-800 pb-1.5">
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ backgroundColor: team.color }}
                />
                <h3 className={`font-black text-white ${isPreview ? "text-sm" : "text-lg"}`}>
                  {team.name}
                </h3>
                <span className="ml-auto text-[11px] text-slate-400">
                  {team.members.length} int.
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {team.members.map((m, idx) => (
                  <span
                    key={`${m}-${idx}`}
                    className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Tournament bracket view
  if (bracket.matches.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-center text-slate-400">
        <Trophy className="h-10 w-10 text-amber-400" />
        <p className="text-sm font-semibold">
          {tr("Genera una llave de torneo desde el panel izquierdo", "Generate a tournament bracket from the left panel", "Gere a chave do torneio no painel à esquerda")}
        </p>
      </div>
    );
  }

  const rounds = Array.from({ length: bracket.totalRounds }, (_, r) =>
    bracket.matches
      .filter((m) => m.roundIndex === r)
      .sort((a, b) => a.matchIndex - b.matchIndex)
  );

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-auto p-3">
      {bracket.champion && (
        <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-4 py-1.5 text-sm font-black text-amber-300 ring-1 ring-amber-400/40">
          <Trophy className="h-4 w-4" />
          {tr("Campeón", "Champion", "Campeão")}: {bracket.champion}
        </div>
      )}

      <div className="flex min-h-0 flex-1 items-stretch justify-around gap-3">
        {rounds.map((roundMatches, rIdx) => (
          <div key={rIdx} className="flex min-w-[140px] flex-1 flex-col justify-around gap-2">
            <div className="text-center text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              {rIdx === bracket.totalRounds - 1 ? "Final" : `${tr("Ronda", "Round", "Rodada")} ${rIdx + 1}`}
            </div>
            {roundMatches.map((m) => (
              <div
                key={m.id}
                className="flex flex-col gap-1 rounded-xl border border-white/10 bg-slate-900/85 p-2 text-xs shadow"
              >
                <div
                  className={`truncate rounded-lg px-2 py-1 font-semibold ${
                    m.winner && m.winner === m.teamA
                      ? "bg-emerald-600/30 text-emerald-200 ring-1 ring-emerald-500/50"
                      : "bg-slate-800/80 text-slate-200"
                  }`}
                >
                  {m.teamA || "—"}
                </div>
                <div
                  className={`truncate rounded-lg px-2 py-1 font-semibold ${
                    m.winner && m.winner === m.teamB
                      ? "bg-emerald-600/30 text-emerald-200 ring-1 ring-emerald-500/50"
                      : "bg-slate-800/80 text-slate-200"
                  }`}
                >
                  {m.teamB || "—"}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
