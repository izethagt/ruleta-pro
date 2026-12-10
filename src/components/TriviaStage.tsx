import React, { useEffect, useState } from "react";
import { HelpCircle, Clock, CheckCircle2, BookOpen } from "lucide-react";
import { TriviaState } from "../types";

interface TriviaStageProps {
  trivia: TriviaState;
  isPreview?: boolean;
}

export const TriviaStage: React.FC<TriviaStageProps> = ({ trivia, isPreview = false }) => {
  const [remaining, setRemaining] = useState<number>(trivia.timerSeconds);
  const currentQ = trivia.questions[trivia.currentIndex];

  useEffect(() => {
    if (!trivia.timerRunning || !trivia.timerStartedMs) {
      setRemaining(trivia.timerSeconds);
      return;
    }

    const update = () => {
      const elapsedSec = Math.floor((Date.now() - trivia.timerStartedMs) / 1000);
      setRemaining(Math.max(0, trivia.timerSeconds - elapsedSec));
    };

    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [trivia.timerRunning, trivia.timerStartedMs, trivia.timerSeconds]);

  if (!currentQ) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">
        No hay preguntas en el banco.
      </div>
    );
  }

  const letters = ["A", "B", "C", "D"];

  return (
    <div className="flex h-full w-full flex-col justify-between gap-3 overflow-hidden p-3">
      {/* Header: Category, Question #, Timer */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-bold text-indigo-300">
            <HelpCircle className="h-3.5 w-3.5" />
            Pregunta {trivia.currentIndex + 1} / {trivia.questions.length}
          </span>
          <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
            {currentQ.category}
          </span>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${
            trivia.timerRunning && remaining <= 5
              ? "animate-pulse bg-rose-600 text-white"
              : trivia.timerRunning
              ? "bg-amber-500 text-slate-950"
              : "bg-slate-800 text-slate-300"
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          {remaining} s
        </div>
      </div>

      {/* Question Card */}
      <div
        className={`flex flex-1 flex-col justify-center rounded-3xl border border-white/10 bg-slate-900/80 shadow-xl ${
          isPreview ? "p-4" : "p-8"
        }`}
      >
        <h2
          className={`text-center font-extrabold leading-snug text-white ${
            isPreview ? "text-base" : "text-3xl sm:text-4xl"
          }`}
        >
          {currentQ.question}
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {currentQ.options.map((opt, idx) => {
            const isCorrect = idx === currentQ.correctIndex;
            const highlighted = trivia.revealAnswer && isCorrect;
            const dimmed = trivia.revealAnswer && !isCorrect;

            return (
              <div
                key={idx}
                className={`flex items-center gap-3 rounded-2xl border px-4 transition-all ${
                  isPreview ? "py-2 text-xs" : "py-4 text-lg"
                } ${
                  highlighted
                    ? "border-emerald-400 bg-emerald-600/30 text-white ring-2 ring-emerald-400/50"
                    : dimmed
                    ? "border-slate-800 bg-slate-950/40 text-slate-500 opacity-55"
                    : "border-slate-700 bg-slate-800/75 text-slate-100"
                }`}
              >
                <span
                  className={`flex shrink-0 items-center justify-center rounded-xl font-black ${
                    isPreview ? "h-6 w-6 text-xs" : "h-9 w-9 text-base"
                  } ${
                    highlighted
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-indigo-600/40 text-indigo-200"
                  }`}
                >
                  {letters[idx]}
                </span>
                <span className="flex-1 font-semibold">{opt}</span>
                {highlighted && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
              </div>
            );
          })}
        </div>

        {trivia.revealAnswer && currentQ.reference && (
          <div className="mt-4 flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
              <BookOpen className="h-3.5 w-3.5" />
              Cita: {currentQ.reference}
            </span>
          </div>
        )}
      </div>

      {/* Team Scoreboard */}
      {trivia.teams.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {trivia.teams.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/90 px-3 py-1.5 text-xs"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: t.color }}
              />
              <span className="font-semibold text-slate-200">{t.name}:</span>
              <span className="font-black text-amber-300">{t.score}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
