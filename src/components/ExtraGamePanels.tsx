import React, { useEffect, useRef, useState } from "react";
import { invokeBackend as invoke } from "../utils/platform";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Play,
  Square,
  Plus,
  Shuffle,
  Trophy,
  Users,
  RotateCcw,
  Upload,
  Download,
  Copy,
  Check,
  X,
  FileSpreadsheet,
} from "lucide-react";
import { AppState, TriviaQuestion, WordDropMedia } from "../types";
import {
  getTriviaAiPrompt,
  getWordDropAiPrompt,
  downloadTriviaTemplateXls,
  downloadWordDropTemplateXls,
  exportTriviaXls,
  exportWordDropXls,
  parseTriviaText,
  parseWordDropText,
  readBatchFileAsText,
} from "../utils/batchImport";
import { getTriviaSampleBank, getWordDropSampleBank } from "../data/i18nContent";
import { useI18n } from "../i18n";

interface ExtraPanelProps {
  state: AppState;
  onError: (msg: string) => void;
}

// ==================== TRIVIA PANEL ====================

export const TriviaControlPanel: React.FC<ExtraPanelProps> = ({ state, onError }) => {
  const { trivia } = state;
  const { lang, t } = useI18n();
  const currentQ = trivia.questions[trivia.currentIndex];
  const autoRevealedForRef = useRef<number>(0);

  // Automatically reveal correct answer & lock choices when timer hits 0
  useEffect(() => {
    if (!trivia.timerRunning || !trivia.timerStartedMs) return;
    const timerId = window.setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - trivia.timerStartedMs) / 1000);
      if (elapsedSec >= trivia.timerSeconds && autoRevealedForRef.current !== trivia.timerStartedMs) {
        autoRevealedForRef.current = trivia.timerStartedMs;
        void invoke("trivia_set_question", {
          index: trivia.currentIndex,
          revealAnswer: true,
        });
      }
    }, 200);
    return () => window.clearInterval(timerId);
  }, [trivia.timerRunning, trivia.timerStartedMs, trivia.timerSeconds, trivia.currentIndex]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchText, setBatchText] = useState("");
  const [batchReplace, setBatchReplace] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("__ALL__");
  const [qText, setQText] = useState("");

  const categories = Array.from(
    new Set(trivia.questions.map((q) => q.category).filter(Boolean)),
  );
  const filteredIndices = trivia.questions
    .map((q, idx) => (selectedCategory === "__ALL__" || q.category === selectedCategory ? idx : -1))
    .filter((idx) => idx >= 0);

  const navigateFiltered = (delta: number) => {
    if (filteredIndices.length === 0) return;
    const pos = filteredIndices.indexOf(trivia.currentIndex);
    const nextPos =
      pos < 0
        ? 0
        : Math.max(0, Math.min(filteredIndices.length - 1, pos + delta));
    void invoke("trivia_set_question", {
      index: filteredIndices[nextPos],
      revealAnswer: false,
    });
  };

  const pickRandomFiltered = () => {
    if (filteredIndices.length === 0) return;
    const pool =
      filteredIndices.length > 1
        ? filteredIndices.filter((i) => i !== trivia.currentIndex)
        : filteredIndices;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    void invoke("trivia_set_question", { index: picked, revealAnswer: false });
  };
  const [qCat, setQCat] = useState("Biblia");
  const [qRef, setQRef] = useState("");
  const [opts, setOpts] = useState<[string, string, string, string]>(["", "", "", ""]);
  const [correctIdx, setCorrectIdx] = useState(0);

  const parsedTrivia = parseTriviaText(batchText);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(getTriviaAiPrompt(lang));
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      onError("No se pudo copiar el prompt al portapapeles.");
    }
  };

  const handleBatchFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await readBatchFileAsText(file);
      setBatchText(content);
    } catch {
      onError("No se pudo leer el archivo seleccionado.");
    }
    e.target.value = "";
  };

  const handleConfirmBatchImport = async () => {
    if (parsedTrivia.valid.length === 0) {
      onError("No hay preguntas válidas para importar.");
      return;
    }
    try {
      await invoke("trivia_import_questions", {
        questions: parsedTrivia.valid,
        replace: batchReplace,
      });
      setBatchText("");
      setShowBatchModal(false);
    } catch (err) {
      onError(String(err));
    }
  };

  const adjustScore = (teamId: string, delta: number) => {
    const next = trivia.teams.map((t) =>
      t.id === teamId ? { ...t, score: t.score + delta } : t
    );
    void invoke("trivia_update_teams", { teams: next });
  };

  const resetScores = () => {
    const next = trivia.teams.map((t) => ({ ...t, score: 0 }));
    void invoke("trivia_update_teams", { teams: next });
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim() || opts.some((o) => !o.trim())) return;
    const question: TriviaQuestion = {
      id: `custom-triv-${Date.now()}`,
      category: qCat.trim() || "General",
      question: qText.trim(),
      options: [opts[0].trim(), opts[1].trim(), opts[2].trim(), opts[3].trim()],
      correctIndex: correctIdx,
      reference: qRef.trim(),
    };
    setQText("");
    setQRef("");
    setOpts(["", "", "", ""]);
    setShowAddForm(false);
    void invoke("trivia_add_question", { question });
  };

  return (
    <div className="space-y-4">
      {/* Category / Theme Filter (or Mixed) */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2 text-xs">
        <span className="mr-1 font-semibold text-slate-400">
          {lang === "en" ? "Topic:" : lang === "pt" ? "Tema:" : "Tema:"}
        </span>
        <button
          type="button"
          onClick={() => setSelectedCategory("__ALL__")}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
            selectedCategory === "__ALL__"
              ? "bg-indigo-600 text-white"
              : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
          }`}
        >
          {lang === "en" ? "Mixed (All)" : lang === "pt" ? "Misto (Todos)" : "Mixto (Todas)"} ({trivia.questions.length})
        </button>
        {categories.map((cat) => {
          const count = trivia.questions.filter((q) => q.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                const firstIdx = trivia.questions.findIndex((q) => q.category === cat);
                if (firstIdx >= 0) {
                  void invoke("trivia_set_question", { index: firstIdx, revealAnswer: false });
                }
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                selectedCategory === cat
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Navigation & Reveal */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigateFiltered(-1)}
            disabled={filteredIndices.indexOf(trivia.currentIndex) <= 0}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            {t.prev}
          </button>

          <button
            onClick={() =>
              void invoke("trivia_set_question", {
                index: trivia.currentIndex,
                revealAnswer: !trivia.revealAnswer,
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              trivia.revealAnswer
                ? "bg-amber-500 text-slate-950"
                : "bg-emerald-600 text-white hover:bg-emerald-500"
            }`}
          >
            {trivia.revealAnswer ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {trivia.revealAnswer ? t.hideAnswer : t.revealAnswer}
          </button>

          <button
            onClick={() => navigateFiltered(1)}
            disabled={
              filteredIndices.length === 0 ||
              filteredIndices.indexOf(trivia.currentIndex) >= filteredIndices.length - 1
            }
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            {t.next}
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={pickRandomFiltered}
            disabled={filteredIndices.length === 0}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-slate-700 disabled:opacity-40"
          >
            <Shuffle className="h-3.5 w-3.5" />
            {lang === "en" ? "Random" : lang === "pt" ? "Aleatória" : "Aleatoria"}
          </button>
        </div>

        {/* Timer */}
        <div className="flex items-center gap-1.5">
          <select
            value={trivia.timerSeconds}
            onChange={(e) =>
              void invoke("trivia_toggle_timer", {
                running: false,
                timerSeconds: Number(e.target.value),
              })
            }
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
          >
            <option value={15}>15 s</option>
            <option value={25}>25 s</option>
            <option value={40}>40 s</option>
            <option value={60}>60 s</option>
          </select>
          <button
            onClick={() =>
              void invoke("trivia_toggle_timer", {
                running: !trivia.timerRunning,
                timerSeconds: trivia.timerSeconds,
              })
            }
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold ${
              trivia.timerRunning
                ? "bg-rose-600 text-white"
                : "bg-indigo-600 text-white hover:bg-indigo-500"
            }`}
          >
            {trivia.timerRunning ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {trivia.timerRunning ? "Detener Reloj" : "Iniciar Reloj"}
          </button>
        </div>
      </div>

      {/* Selectable Answer Options (A-D) for Presenter */}
      {currentQ && (
        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-semibold text-slate-300">
              <span>
                {lang === "en"
                  ? "Select contestant's answer:"
                  : lang === "pt"
                  ? "Selecione a resposta escolhida:"
                  : "Seleccionar respuesta del participante:"}
              </span>
              {trivia.revealAnswer && (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  {lang === "en" ? "Locked" : lang === "pt" ? "Bloqueada" : "Bloqueada"}
                </span>
              )}
            </span>
            {trivia.selectedIndex != null && !trivia.revealAnswer && (
              <button
                type="button"
                onClick={() => void invoke("trivia_select_answer", { selectedIndex: null })}
                className="text-[11px] font-semibold text-slate-400 hover:text-white hover:underline"
              >
                {lang === "en" ? "Clear" : lang === "pt" ? "Limpar" : "Limpiar"}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {currentQ.options.map((opt, idx) => {
              const letter = ["A", "B", "C", "D"][idx];
              const isSelected = trivia.selectedIndex === idx;
              const isCorrect = idx === currentQ.correctIndex;
              const showWrong = trivia.revealAnswer && isSelected && !isCorrect;
              const showRight = trivia.revealAnswer && isCorrect;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={trivia.revealAnswer}
                  onClick={() =>
                    void invoke("trivia_select_answer", {
                      selectedIndex: isSelected ? null : idx,
                    })
                  }
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition ${
                    showRight
                      ? "border-emerald-400 bg-emerald-600/25 text-white ring-1 ring-emerald-400/50"
                      : showWrong
                      ? "border-rose-500 bg-rose-600/25 text-rose-100 ring-1 ring-rose-500/50"
                      : isSelected
                      ? "border-amber-400 bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/60"
                      : trivia.revealAnswer
                      ? "cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-500 opacity-60"
                      : "border-slate-700 bg-slate-900/80 text-slate-200 hover:border-indigo-400 hover:bg-slate-800"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                      showRight
                        ? "bg-emerald-500 text-slate-950"
                        : showWrong
                        ? "bg-rose-500 text-white"
                        : isSelected
                        ? "bg-amber-400 text-slate-950"
                        : "bg-indigo-600/40 text-indigo-200"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="flex-1 truncate font-semibold">{opt}</span>
                  {showRight && <Check className="h-4 w-4 shrink-0 text-emerald-300" />}
                  {showWrong && <X className="h-4 w-4 shrink-0 text-rose-300" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Private Correct Answer Hint for Presenter */}
      {currentQ && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-emerald-300">{t.correctAnswerHint}</span>
          <span className="font-bold text-white">
            {["A", "B", "C", "D"][currentQ.correctIndex]} — {currentQ.options[currentQ.correctIndex]}
          </span>
          {currentQ.reference && (
            <span className="ml-2 text-amber-300">({currentQ.reference})</span>
          )}
        </div>
      )}

      {/* Team Score Controls */}
      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">Marcador de Equipos</span>
          <button
            onClick={resetScores}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-400 hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            Reiniciar puntos
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {trivia.teams.map((team) => (
            <div
              key={team.id}
              className="flex flex-col gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">{team.name}</span>
                <span className="font-black text-amber-300">{team.score}</span>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => adjustScore(team.id, 100)}
                  className="flex-1 rounded bg-emerald-600/30 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-600/50"
                >
                  +100
                </button>
                <button
                  onClick={() => adjustScore(team.id, 50)}
                  className="flex-1 rounded bg-sky-600/30 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-600/50"
                >
                  +50
                </button>
                <button
                  onClick={() => adjustScore(team.id, -50)}
                  className="flex-1 rounded bg-rose-600/30 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-600/50"
                >
                  -50
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Custom Question & Batch Import */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
          >
            <Plus className="h-4 w-4" />
            {showAddForm ? "Ocultar formulario" : "Agregar pregunta"}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-400">
              {t.bankLabel}: <strong className="text-slate-200">{trivia.questions.length}</strong> {t.questionsUnit}
            </span>
            <button
              type="button"
              onClick={() =>
                void invoke("trivia_import_questions", {
                  questions: getTriviaSampleBank(lang),
                  replace: true,
                }).catch((e) => onError(String(e)))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-600/15 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-300 hover:bg-indigo-600/25"
            >
              {t.loadSampleBank} ({lang.toUpperCase()})
            </button>
            <button
              type="button"
              onClick={() => setShowBatchModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-600/30"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.batchImport}
            </button>
            <button
              type="button"
              onClick={() => exportTriviaXls(trivia.questions)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
              title="Excel (.xls)"
            >
              <Download className="h-3.5 w-3.5" />
              {t.exportXls}
            </button>
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    lang === "en"
                      ? "Clear all Trivia questions?"
                      : lang === "pt"
                      ? "Limpar todas as perguntas da Trivia?"
                      : "¿Vaciar todas las preguntas de Trivia para agregar las tuyas?",
                  )
                ) {
                  void invoke("reset_game_data", { game: "trivia", clearEmpty: true }).catch((e) =>
                    onError(String(e)),
                  );
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-600/15 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-600/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {lang === "en" ? "Clear" : lang === "pt" ? "Limpar" : "Vaciar"}
            </button>
            <button
              type="button"
              onClick={() =>
                void invoke("reset_game_data", { game: "trivia", clearEmpty: false }).catch((e) =>
                  onError(String(e)),
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
            >
              {lang === "en" ? "Restore" : lang === "pt" ? "Restaurar" : "Restaurar"}
            </button>
          </div>
        </div>

        {showAddForm && (
          <form onSubmit={handleAddQuestion} className="mt-3 space-y-2">
            <input
              type="text"
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="Escribe la pregunta..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={qCat}
                onChange={(e) => setQCat(e.target.value)}
                placeholder="Categoría"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
              />
              <input
                type="text"
                value={qRef}
                onChange={(e) => setQRef(e.target.value)}
                placeholder="Cita bíblica (opcional)"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {opts.map((val, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={correctIdx === idx}
                    onChange={() => setCorrectIdx(idx)}
                    title="Marcar como correcta"
                  />
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => {
                      const next: [string, string, string, string] = [...opts] as [
                        string,
                        string,
                        string,
                        string,
                      ];
                      next[idx] = e.target.value;
                      setOpts(next);
                    }}
                    placeholder={`Opción ${["A", "B", "C", "D"][idx]}`}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              ))}
            </div>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Guardar Pregunta
            </button>
          </form>
        )}
      </div>

      {/* Trivia Batch Import Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col gap-3 overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">
                  Importar preguntas de Trivia por lotes
                </h3>
                <p className="text-xs text-slate-400">
                  Pega líneas separadas por <code>|</code> (o tabulación desde Excel) o sube un archivo <code>.xls</code>, <code>.xlsx</code>, <code>.csv</code> o <code>.txt</code>.
                </p>
              </div>
              <button
                onClick={() => setShowBatchModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadTriviaTemplateXls(lang)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-600/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/25"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {t.downloadTemplate}
              </button>

              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-600/15 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-600/25"
              >
                {copiedPrompt ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedPrompt ? "¡Prompt copiado!" : "Copiar prompt para IA"}
              </button>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700">
                <Upload className="h-4 w-4" />
                Subir archivo (.xls/.xlsx/.csv)
                <input
                  type="file"
                  accept=".xls,.xlsx,.csv,.tsv,.txt"
                  className="hidden"
                  onChange={(e) => void handleBatchFile(e)}
                />
              </label>
            </div>

            <textarea
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              rows={7}
              placeholder="Categoría | Pregunta | Opción A | Opción B | Opción C | Opción D | Correcta (A-D) | Referencia&#10;Antiguo Testamento | ¿Quién construyó el arca? | Moisés | Noé | Abraham | David | B | Génesis 6:14"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-emerald-400">
                  ✓ {parsedTrivia.valid.length} válidas
                </span>
                {parsedTrivia.errors.length > 0 && (
                  <span className="font-semibold text-rose-400">
                    ⚠ {parsedTrivia.errors.length} con error
                  </span>
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={batchReplace}
                  onChange={(e) => setBatchReplace(e.target.checked)}
                />
                Reemplazar banco actual (si no, se agregan)
              </label>
            </div>

            {parsedTrivia.errors.length > 0 && (
              <div className="max-h-24 overflow-y-auto rounded-lg border border-rose-500/30 bg-rose-950/30 p-2 text-[11px] text-rose-300">
                {parsedTrivia.errors.slice(0, 5).map((err, i) => (
                  <div key={i}>{err}</div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={parsedTrivia.valid.length === 0}
                onClick={() => void handleConfirmBatchImport()}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                {batchReplace
                  ? `Reemplazar con ${parsedTrivia.valid.length} preguntas`
                  : `Agregar ${parsedTrivia.valid.length} preguntas`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== ¡AGUAS! / PASTELAZO PANEL ====================

const ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");

function normChar(ch: string): string {
  const upper = ch.toUpperCase();
  if (upper === "Ñ") return "Ñ";
  return upper
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export const WordDropControlPanel: React.FC<ExtraPanelProps> = ({ state, onError }) => {
  const { wordDrop } = state;
  const { lang, t } = useI18n();
  const [customWord, setCustomWord] = useState(wordDrop.word);
  const [customHint, setCustomHint] = useState(wordDrop.hint);

  useEffect(() => {
    setCustomWord(wordDrop.word);
    setCustomHint(wordDrop.hint);
  }, [wordDrop.word, wordDrop.hint]);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchText, setBatchText] = useState("");
  const [batchReplace, setBatchReplace] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [selectedWordCategory, setSelectedWordCategory] = useState<string>("__ALL__");

  const showHint = wordDrop.showHint !== false;
  const parsedWords = parseWordDropText(batchText);
  const wordCategories = Array.from(
    new Set(wordDrop.bank.map((b) => b.category).filter((c): c is string => Boolean(c))),
  );
  const filteredWords =
    selectedWordCategory === "__ALL__"
      ? wordDrop.bank
      : wordDrop.bank.filter((b) => b.category === selectedWordCategory);

  const pickRandomWord = () => {
    if (selectedWordCategory === "__ALL__" || filteredWords.length === 0) {
      void invoke("word_drop_random");
      return;
    }
    const pool =
      filteredWords.length > 1
        ? filteredWords.filter((w) => w.word !== wordDrop.word)
        : filteredWords;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    applySetup(wordDrop.style, picked.word, picked.hint, wordDrop.maxErrors);
  };

  const guessedSet = new Set(wordDrop.guessedLetters.map((l) => normChar(l)));
  const wordChars = new Set(wordDrop.word.split("").map((c) => normChar(c)));

  const applySetup = (
    style = wordDrop.style,
    word = wordDrop.word,
    hint = wordDrop.hint,
    maxErrors = wordDrop.maxErrors
  ) => {
    void invoke("word_drop_setup", { style, word, hint, maxErrors });
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(getWordDropAiPrompt(lang));
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      onError("No se pudo copiar el prompt al portapapeles.");
    }
  };

  const handleBatchFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await readBatchFileAsText(file);
      setBatchText(content);
    } catch {
      onError("No se pudo leer el archivo seleccionado.");
    }
    e.target.value = "";
  };

  const handleConfirmBatchImport = async () => {
    if (parsedWords.valid.length === 0) {
      onError("No hay palabras válidas para importar.");
      return;
    }
    try {
      await invoke("word_drop_import_bank", {
        entries: parsedWords.valid,
        replace: batchReplace,
      });
      setBatchText("");
      setShowBatchModal(false);
    } catch (err) {
      onError(String(err));
    }
  };

  return (
    <div className="space-y-4">
      {/* Style & Random Word */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "water", label: t.waterBalloon },
              { id: "flour", label: t.flourBalloon },
              { id: "pie", label: t.pieSplash },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              onClick={() => applySetup(s.id, wordDrop.word, wordDrop.hint, wordDrop.maxErrors)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                wordDrop.style === s.id
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={wordDrop.maxErrors}
            onChange={(e) =>
              applySetup(wordDrop.style, wordDrop.word, wordDrop.hint, Number(e.target.value))
            }
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
          >
            <option value={5}>5 {t.ropesUnit}</option>
            <option value={6}>6 {t.ropesUnit}</option>
            <option value={7}>7 {t.ropesUnit}</option>
            <option value={8}>8 {t.ropesUnit}</option>
          </select>

          <button
            onClick={() => void invoke("word_drop_set_show_hint", { showHint: !showHint })}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              showHint
                ? "border border-indigo-500/40 bg-indigo-600/20 text-indigo-200 hover:bg-indigo-600/30"
                : "border border-slate-700 bg-slate-900 text-slate-400 hover:bg-slate-800"
            }`}
            title="Mostrar u ocultar la sugerencia/pista en el proyector"
          >
            {showHint ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {showHint ? t.hintVisible : t.hintHidden}
          </button>

          <button
            onClick={pickRandomWord}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            <Shuffle className="h-3.5 w-3.5" />
            {t.randomWord}
          </button>
        </div>
      </div>

      {/* Topic Filter for WordDrop */}
      {wordCategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2 text-xs">
          <span className="mr-1 font-semibold text-slate-400">
            {lang === "en" ? "Topic:" : "Tema:"}
          </span>
          <button
            type="button"
            onClick={() => setSelectedWordCategory("__ALL__")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              selectedWordCategory === "__ALL__"
                ? "bg-indigo-600 text-white"
                : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
            }`}
          >
            {lang === "en" ? "Mixed (All)" : lang === "pt" ? "Misto (Todos)" : "Mixto (Todas)"} ({wordDrop.bank.length})
          </button>
          {wordCategories.map((cat) => {
            const count = wordDrop.bank.filter((b) => b.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedWordCategory(cat)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedWordCategory === cat
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Custom Word & Hint */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!customWord.trim()) return;
          applySetup(wordDrop.style, customWord, customHint, wordDrop.maxErrors);
        }}
        className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3"
      >
        <input
          type="text"
          value={customWord}
          onChange={(e) => setCustomWord(e.target.value)}
          placeholder="Palabra o frase secreta..."
          className="min-w-[160px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold uppercase text-white"
        />
        <input
          type="text"
          value={customHint}
          onChange={(e) => setCustomHint(e.target.value)}
          placeholder="Pista opcional..."
          className="min-w-[140px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
        />
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
        >
          {t.useWord}
        </button>
      </form>

      {/* Batch Word Bank Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5">
        <span className="text-xs text-slate-400">
          {t.wordBankLabel}: <strong className="text-slate-100">{wordDrop.bank.length}</strong> {t.wordsUnit}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              void invoke("word_drop_import_bank", {
                entries: getWordDropSampleBank(lang),
                replace: true,
              }).catch((e) => onError(String(e)))
            }
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-600/15 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-300 hover:bg-indigo-600/25"
          >
            {t.loadSampleBank} ({lang.toUpperCase()})
          </button>
          <button
            type="button"
            onClick={() => setShowBatchModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-600/30"
          >
            <Upload className="h-3.5 w-3.5" />
            {t.batchBank}
          </button>
          <button
            type="button"
            onClick={() => exportWordDropXls(wordDrop.bank)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
            title="Excel (.xls)"
          >
            <Download className="h-3.5 w-3.5" />
            {t.exportXls}
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  lang === "en"
                    ? "Clear all words and phrases?"
                    : lang === "pt"
                    ? "Limpar todas as palavras e frases?"
                    : "¿Vaciar todo el banco de palabras y frases para agregar las tuyas?",
                )
              ) {
                void invoke("reset_game_data", { game: "word_drop", clearEmpty: true }).catch((e) =>
                  onError(String(e)),
                );
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-600/15 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-600/25"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {lang === "en" ? "Clear" : lang === "pt" ? "Limpar" : "Vaciar"}
          </button>
          <button
            type="button"
            onClick={() =>
              void invoke("reset_game_data", { game: "word_drop", clearEmpty: false }).catch((e) =>
                onError(String(e)),
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
          >
            {lang === "en" ? "Restore" : lang === "pt" ? "Restaurar" : "Restaurar"}
          </button>
        </div>
      </div>

      {/* Interactive Keyboard */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300">
            {t.keyboardTitle} ({wordDrop.word})
          </span>
          <button
            onClick={() => applySetup(wordDrop.style, wordDrop.word, wordDrop.hint, wordDrop.maxErrors)}
            className="text-[11px] font-semibold text-amber-300 hover:underline"
          >
            {t.resetSameWord}
          </button>
        </div>
        {(() => {
          const errorCount = wordDrop.guessedLetters.filter((l) => {
            const c = normChar(l);
            return /[A-ZÑ]/.test(c) && !wordChars.has(c);
          }).length;
          const roundLost = errorCount >= Math.max(1, wordDrop.maxErrors);
          const alphaChars = [...wordChars].filter((c) => /[A-ZÑ]/.test(c));
          const roundWon =
            alphaChars.length > 0 && alphaChars.every((c) => guessedSet.has(c));

          return (
            <>
              {(roundWon || roundLost) && (
                <div
                  className={`rounded-lg px-3 py-1.5 text-center text-xs font-bold ${
                    roundWon
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                      : "bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/40"
                  }`}
                >
                  {roundWon ? t.wordCompletedBanner : t.wordLostBanner}
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {ALPHABET.map((letter) => {
                  const used = guessedSet.has(letter);
                  const isHit = used && wordChars.has(letter);
                  const isMiss = used && !wordChars.has(letter);
                  const disabled = used || roundWon || roundLost;
                  return (
                    <button
                      key={letter}
                      type="button"
                      disabled={disabled}
                      onClick={() => void invoke("word_drop_guess", { letter })}
                      className={`h-9 w-9 rounded-lg text-xs font-black transition ${
                        isHit
                          ? "bg-emerald-600 text-white"
                          : isMiss
                          ? "bg-rose-600/35 text-rose-300 line-through"
                          : disabled
                          ? "border border-slate-800 bg-slate-900 text-slate-600 opacity-50"
                          : "border border-slate-700 bg-slate-800 text-slate-100 hover:bg-indigo-600"
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </>
          );
        })()}
      </div>

      {/* Custom Gemini / Veo Image or Video Upload per State */}
      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
        <div>
          <p className="text-xs font-semibold text-white">
            {t.customMediaTitle}
          </p>
          <p className="text-[11px] text-slate-400">
            {t.customMediaDesc}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(
            [
              { key: "waiting", label: t.mediaWaiting },
              { key: "water", label: t.waterBalloon },
              { key: "flour", label: t.flourBalloon },
              { key: "pie", label: t.pieSplash },
              { key: "victory", label: t.mediaVictory },
            ] as { key: keyof WordDropMedia; label: string }[]
          ).map((slot) => {
            const hasMedia = Boolean(wordDrop.media?.[slot.key]);
            return (
              <div
                key={slot.key}
                className="flex items-center justify-between gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-2 text-[11px]"
              >
                <label className="flex-1 cursor-pointer truncate font-semibold text-slate-200 hover:text-indigo-300">
                  {hasMedia ? `✓ ${slot.label}` : `+ ${slot.label}`}
                  <input
                    type="file"
                    accept="image/*,video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const nextMedia: WordDropMedia = {
                          ...(wordDrop.media ?? {}),
                          [slot.key]: String(reader.result),
                        };
                        void invoke("word_drop_set_media", { media: nextMedia });
                      };
                      reader.readAsDataURL(file);
                      e.target.value = "";
                    }}
                  />
                </label>
                {hasMedia && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextMedia: WordDropMedia = {
                        ...(wordDrop.media ?? {}),
                        [slot.key]: null,
                      };
                      void invoke("word_drop_set_media", { media: nextMedia });
                    }}
                    className="text-[10px] text-rose-400 hover:underline"
                  >
                    {t.removeBtn}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* WordDrop Batch Import Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col gap-3 overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">
                  Importar palabras a ¡Aguas! / Pastelazo por lotes
                </h3>
                <p className="text-xs text-slate-400">
                  Una palabra o frase por línea: <code>PALABRA | Pista opcional</code>, o sube un archivo <code>.xls</code>, <code>.xlsx</code>, <code>.csv</code> o <code>.txt</code>.
                </p>
              </div>
              <button
                onClick={() => setShowBatchModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadWordDropTemplateXls(lang)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-600/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/25"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {t.downloadTemplate}
              </button>

              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-600/15 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-600/25"
              >
                {copiedPrompt ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedPrompt ? "¡Prompt copiado!" : "Copiar prompt para IA"}
              </button>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700">
                <Upload className="h-4 w-4" />
                Subir archivo (.xls/.xlsx/.csv)
                <input
                  type="file"
                  accept=".xls,.xlsx,.csv,.tsv,.txt"
                  className="hidden"
                  onChange={(e) => void handleBatchFile(e)}
                />
              </label>
            </div>

            <textarea
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              rows={7}
              placeholder="ARCA DE NOE | Embarcación construida por fe (Génesis 6)&#10;DAVID Y GOLIAT | La fe venció al gigante (1 Samuel 17)&#10;SALMOS"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs uppercase text-slate-100 focus:border-indigo-500 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-emerald-400">
                  ✓ {parsedWords.valid.length} válidas
                </span>
                {parsedWords.skippedDuplicates > 0 && (
                  <span className="font-semibold text-amber-300">
                    ({parsedWords.skippedDuplicates} duplicadas omitidas)
                  </span>
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={batchReplace}
                  onChange={(e) => setBatchReplace(e.target.checked)}
                />
                Reemplazar banco actual (si no, se agregan)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={parsedWords.valid.length === 0}
                onClick={() => void handleConfirmBatchImport()}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                {batchReplace
                  ? `Reemplazar con ${parsedWords.valid.length} palabras`
                  : `Agregar ${parsedWords.valid.length} palabras`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== EQUIPOS Y TORNEO PANEL ====================

export const BracketControlPanel: React.FC<ExtraPanelProps> = ({ state, onError }) => {
  const { bracket } = state;
  const { tr } = useI18n();
  const [teamCount, setTeamCount] = useState(bracket.teamCount || 2);

  return (
    <div className="space-y-4">
      {/* Generate Teams or Tournament */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <p className="text-xs font-semibold text-white">1. Armar Equipos Aleatorios</p>
          <p className="text-[11px] text-slate-400">
            Usa los participantes activos de la pestaña Participantes
          </p>
          <div className="flex items-center gap-2 pt-1">
            <select
              value={teamCount}
              onChange={(e) => setTeamCount(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
            >
              {[2, 3, 4, 5, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n} equipos
                </option>
              ))}
            </select>
            <button
              onClick={() =>
                void invoke("bracket_generate_teams", { teamCount }).catch((e) =>
                  onError(String(e))
                )
              }
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500"
            >
              <Users className="h-3.5 w-3.5" />
              {tr("Armar Equipos", "Build Teams", "Montar Equipes")}
            </button>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <p className="text-xs font-semibold text-white">
            {tr("2. Generar Llave de Torneo", "2. Generate Tournament Bracket", "2. Gerar Chave do Torneio")}
          </p>
          <p className="text-[11px] text-slate-400">
            {tr(
              "Eliminación directa proyectada en pantalla grande",
              "Single-elimination bracket shown on the big screen",
              "Eliminação simples exibida na tela grande",
            )}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() =>
                void invoke("bracket_generate_tournament", { useTeams: false }).catch((e) =>
                  onError(String(e))
                )
              }
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <Trophy className="h-3.5 w-3.5" />
              {tr("Con Participantes", "With Participants", "Com Participantes")}
            </button>
            <button
              onClick={() =>
                void invoke("bracket_generate_tournament", { useTeams: true }).catch((e) =>
                  onError(String(e))
                )
              }
              disabled={bracket.teams.length < 2}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            >
              {tr("Con Equipos", "With Teams", "Com Equipes")}
            </button>
          </div>
        </div>
      </div>

      {/* Advance Match Winners */}
      {bracket.viewMode === "tournament" && bracket.matches.length > 0 && (
        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <p className="text-xs font-semibold text-slate-300">
            {tr(
              "Haz clic en el ganador de cada cruce para avanzarlo de ronda:",
              "Click the winner of each match to advance them:",
              "Clique no vencedor de cada confronto para avançar:",
            )}
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {bracket.matches
              .filter((m) => m.teamA && m.teamB)
              .map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-xs"
                >
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    {m.roundIndex === bracket.totalRounds - 1
                      ? "Final"
                      : `Ronda ${m.roundIndex + 1} · Cruce ${m.matchIndex + 1}`}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() =>
                        void invoke("bracket_advance_winner", {
                          roundIndex: m.roundIndex,
                          matchIndex: m.matchIndex,
                          winner: m.teamA!,
                        })
                      }
                      className={`flex-1 truncate rounded-lg px-2 py-1.5 font-semibold transition ${
                        m.winner === m.teamA
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-800 text-slate-200 hover:bg-indigo-600"
                      }`}
                    >
                      {m.teamA}
                    </button>
                    <button
                      onClick={() =>
                        void invoke("bracket_advance_winner", {
                          roundIndex: m.roundIndex,
                          matchIndex: m.matchIndex,
                          winner: m.teamB!,
                        })
                      }
                      className={`flex-1 truncate rounded-lg px-2 py-1.5 font-semibold transition ${
                        m.winner === m.teamB
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-800 text-slate-200 hover:bg-indigo-600"
                      }`}
                    >
                      {m.teamB}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
