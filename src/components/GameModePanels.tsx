import React, { useEffect, useState } from "react";
import { invokeBackend as invoke } from "../utils/platform";
import { useI18n } from "../i18n";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Printer,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Gift,
  Sparkles,
  Users,
  ChevronRight,
} from "lucide-react";
import {
  AppState,
  BingoBoard,
  LoteriaBoard,
  LoteriaCard,
  SecretSantaParticipant,
} from "../types";
import { formatBingoBall } from "./BingoStage";
import { PrintPreviewModal } from "./PrintPreviewModal";

interface GameModePanelProps {
  state: AppState;
  onError: (msg: string) => void;
}

// ==================== BINGO PANEL ====================

function verifyBingoBoardClient(board: BingoBoard, calledSet: Set<number>, pattern: string): boolean {
  const hit = (val: number) => val === 0 || calledSet.has(val);
  if (board.variant === "90" && board.grid.length === 27) {
    const rowComplete = (r: number) =>
      Array.from({ length: 9 }, (_, c) => hit(board.grid[r * 9 + c])).every(Boolean);
    if (pattern === "Cartón Llena") return [0, 1, 2].every(rowComplete);
    if (pattern === "4 Esquinas") {
      return hit(board.grid[0]) && hit(board.grid[8]) && hit(board.grid[18]) && hit(board.grid[26]);
    }
    return [0, 1, 2].some(rowComplete);
  }
  if (board.grid.length !== 25) return false;
  const cell = (r: number, c: number) => hit(board.grid[r * 5 + c]);
  if (pattern === "4 Esquinas") return cell(0, 0) && cell(0, 4) && cell(4, 0) && cell(4, 4);
  if (pattern === "Letra X") return [0, 1, 2, 3, 4].every((i) => cell(i, i) && cell(i, 4 - i));
  if (pattern === "Cartón Llena") return board.grid.every(hit);
  const anyRow = [0, 1, 2, 3, 4].some((r) => [0, 1, 2, 3, 4].every((c) => cell(r, c)));
  const anyCol = [0, 1, 2, 3, 4].some((c) => [0, 1, 2, 3, 4].every((r) => cell(r, c)));
  const d1 = [0, 1, 2, 3, 4].every((i) => cell(i, i));
  const d2 = [0, 1, 2, 3, 4].every((i) => cell(i, 4 - i));
  return anyRow || anyCol || d1 || d2;
}

function verifyLoteriaBoardClient(
  board: LoteriaBoard,
  drawnCardNumbers: Set<number>,
  pattern: string
): boolean {
  if (board.cards.length !== 16) return false;
  const hit = (r: number, c: number) => drawnCardNumbers.has(board.cards[r * 4 + c]);
  if (pattern === "4 Esquinas") return hit(0, 0) && hit(0, 3) && hit(3, 0) && hit(3, 3);
  if (pattern === "Cuadro Chico") return hit(1, 1) && hit(1, 2) && hit(2, 1) && hit(2, 2);
  if (pattern === "Línea") {
    const anyRow = [0, 1, 2, 3].some((r) => [0, 1, 2, 3].every((c) => hit(r, c)));
    const anyCol = [0, 1, 2, 3].some((c) => [0, 1, 2, 3].every((r) => hit(r, c)));
    const d1 = [0, 1, 2, 3].every((i) => hit(i, i));
    const d2 = [0, 1, 2, 3].every((i) => hit(i, 3 - i));
    return anyRow || anyCol || d1 || d2;
  }
  return board.cards.every((n) => drawnCardNumbers.has(n));
}

export const BingoControlPanel: React.FC<GameModePanelProps> = ({ state, onError }) => {
  const { bingo } = state;
  const { tr } = useI18n();
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoSeconds, setAutoSeconds] = useState(5);
  const [verifyInput, setVerifyInput] = useState("");
  const [boardCount, setBoardCount] = useState(12);
  const [boardIdInput, setBoardIdInput] = useState("");
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      invoke("bingo_draw_next").catch((err) => {
        setAutoPlay(false);
        onError(String(err));
      });
    }, autoSeconds * 1000);
    return () => clearInterval(timer);
  }, [autoPlay, autoSeconds, onError]);

  const calledSet = new Set(bingo.calledNumbers);
  const parsedCheck = verifyInput
    .split(/[\s,;]+/)
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => !Number.isNaN(n) && n > 0);

  const handleGenerateAndPrintBoards = async () => {
    setIsGenerating(true);
    try {
      await invoke<AppState>("bingo_generate_boards", { count: boardCount });
      setShowPrintModal(true);
    } catch (err) {
      onError(String(err));
    } finally {
      setIsGenerating(false);
    }
  };

  const bingoBoards = bingo.generatedBoards ?? [];
  const checkedBoardId = parseInt(boardIdInput, 10);
  const matchedBingoBoard = !Number.isNaN(checkedBoardId)
    ? bingoBoards.find((b) => b.id === checkedBoardId)
    : undefined;
  const isBingoWinner = matchedBingoBoard
    ? verifyBingoBoardClient(matchedBingoBoard, calledSet, bingo.pattern)
    : false;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void invoke("bingo_draw_next").catch((e) => onError(String(e)))}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            <Play className="h-4 w-4 fill-current" />
            {tr("Sacar Bola [Espacio]", "Draw Ball [Space]", "Tirar Bola [Espaço]")}
          </button>

          <button
            onClick={() => setAutoPlay((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
              autoPlay
                ? "bg-amber-500 text-slate-950"
                : "border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
          >
            {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoPlay ? tr("Pausar Auto", "Pause Auto", "Pausar Auto") : "Auto"}
          </button>

          <select
            value={autoSeconds}
            onChange={(e) => setAutoSeconds(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200"
          >
            <option value={3}>3 s</option>
            <option value={5}>5 s</option>
            <option value={8}>8 s</option>
            <option value={12}>12 s</option>
          </select>
        </div>

        <button
          onClick={() => {
            setAutoPlay(false);
            void invoke("bingo_init", { variant: bingo.variant, pattern: bingo.pattern });
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {tr("Reiniciar", "Reset", "Reiniciar")}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            {tr("Variante de Bingo", "Bingo Variant", "Variante de Bingo")}
          </label>
          <div className="flex gap-2">
            {(["75", "90"] as const).map((v) => (
              <button
                key={v}
                onClick={() => {
                  setAutoPlay(false);
                  void invoke("bingo_init", { variant: v, pattern: bingo.pattern });
                }}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                  bingo.variant === v
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {v} {tr("Bolas", "Balls", "Bolas")}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            {tr("Figura / Patrón a ganar", "Winning Pattern", "Padrão vencedor")}
          </label>
          <select
            value={bingo.pattern}
            onChange={(e) =>
              void invoke("bingo_set_options", {
                pattern: e.target.value,
                voiceEnabled: bingo.voiceEnabled,
              })
            }
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
          >
            <option value="Línea">{tr("Línea", "Line", "Linha")}</option>
            <option value="4 Esquinas">{tr("4 Esquinas", "4 Corners", "4 Cantos")}</option>
            <option value="Letra X">{tr("Letra X", "Letter X", "Letra X")}</option>
            <option value="Cartón Llena">{tr("Cartón Llena", "Full Card", "Cartela Cheia")}</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-200">
          <Volume2 className="h-4 w-4 text-indigo-400" />
          {tr("Cantar bolas por voz (TTS offline)", "Call balls aloud (TTS)", "Cantar bolas por voz (TTS)")}
          <input
            type="checkbox"
            checked={bingo.voiceEnabled}
            onChange={(e) =>
              void invoke("bingo_set_options", {
                pattern: bingo.pattern,
                voiceEnabled: e.target.checked,
              })
            }
            className="h-4 w-4 accent-indigo-500"
          />
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            min={1}
            max={200}
            value={boardCount}
            onChange={(e) => setBoardCount(Math.max(1, Math.min(200, Number(e.target.value) || 4)))}
            className="w-16 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-center text-xs text-white"
            title="Cantidad de cartones"
          />
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleGenerateAndPrintBoards()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
          >
            <Printer className="h-3.5 w-3.5" />
            {isGenerating ? "Generando..." : "Generar e Imprimir Cartones"}
          </button>
          {bingoBoards.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/20 px-2.5 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-600/30"
            >
              Ver ({bingoBoards.length})
            </button>
          )}
        </div>
      </div>

      {/* Verificador por Número de Cartón */}
      <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-white">
              Verificar Cartón Numerado (según figura: {bingo.pattern})
            </p>
            <p className="text-[11px] text-slate-400">
              {bingoBoards.length > 0
                ? `${bingoBoards.length} cartones generados (#1 al #${bingoBoards.length})`
                : "Primero genera los cartones numerados arriba para verificar por número"}
            </p>
          </div>
          <input
            type="number"
            min={1}
            value={boardIdInput}
            onChange={(e) => setBoardIdInput(e.target.value)}
            placeholder="Cartón #"
            className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-indigo-500"
          />
        </div>

        {matchedBingoBoard && (
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                isBingoWinner ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {isBingoWinner ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  ¡BINGO VÁLIDO! Cartón #{matchedBingoBoard.id} completó "{bingo.pattern}"
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" />
                  Cartón #{matchedBingoBoard.id} aún no completa "{bingo.pattern}"
                </>
              )}
            </span>

            <div
              className={`grid gap-1 ${
                matchedBingoBoard.variant === "90" ? "grid-cols-9" : "max-w-[240px] grid-cols-5"
              }`}
            >
              {matchedBingoBoard.grid.map((val, idx) => {
                const hit = val === 0 || calledSet.has(val);
                return (
                  <div
                    key={idx}
                    className={`rounded py-1 text-center text-[11px] font-bold ${
                      val === 0
                        ? "bg-amber-500/20 text-amber-300"
                        : hit
                        ? "bg-emerald-600/30 text-emerald-300 ring-1 ring-emerald-500/40"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {val === 0 ? (matchedBingoBoard.variant === "75" ? "★" : "·") : val}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Quick Manual Card Verifier */}
      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
        <label className="block text-xs font-semibold text-slate-300">
          Verificador manual por números (separados por coma o espacio)
        </label>
        <input
          type="text"
          value={verifyInput}
          onChange={(e) => setVerifyInput(e.target.value)}
          placeholder="Ej: 5, 18, 34, 52, 71"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
        />
        {parsedCheck.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {parsedCheck.map((n, i) => {
              const ok = calledSet.has(n);
              const info = formatBingoBall(n, bingo.variant);
              return (
                <span
                  key={`${n}-${i}`}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${
                    ok ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                  }`}
                >
                  {ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                  {info.text}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {showPrintModal && bingoBoards.length > 0 && (
        <PrintPreviewModal
          title={`Cartones de Bingo ${bingo.variant} (${bingoBoards.length} cartones)`}
          eventTitle={state.settings.title}
          centerLogo={state.settings.centerLogo}
          bingoBoards={bingoBoards}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </div>
  );
};

// ==================== LOTERIA PANEL ====================

export const LoteriaControlPanel: React.FC<GameModePanelProps> = ({ state, onError }) => {
  const { loteria } = state;
  const { tr } = useI18n();
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoSeconds, setAutoSeconds] = useState(4);
  const [newCardName, setNewCardName] = useState("");
  const [newCardVerse, setNewCardVerse] = useState("");
  const [boardCount, setBoardCount] = useState(12);
  const [boardIdInput, setBoardIdInput] = useState("");
  const [loteriaPattern, setLoteriaPattern] = useState("Tabla Llena");
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      invoke("loteria_draw_next").catch((err) => {
        setAutoPlay(false);
        onError(String(err));
      });
    }, autoSeconds * 1000);
    return () => clearInterval(timer);
  }, [autoPlay, autoSeconds, onError]);

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCardName.trim()) return;
    const nextCard: LoteriaCard = {
      id: `custom-${Date.now()}`,
      number: loteria.deck.length + 1,
      name: newCardName.trim(),
      verse: newCardVerse.trim(),
      comicVerse: newCardVerse.trim(),
      color: "#6366f1",
      imageData: null,
    };
    setNewCardName("");
    setNewCardVerse("");
    void invoke("loteria_update_deck", { deck: [...loteria.deck, nextCard] });
  };

  const handleGenerateAndPrintBoards = async () => {
    setIsGenerating(true);
    try {
      await invoke<AppState>("loteria_generate_boards", { count: boardCount });
      setShowPrintModal(true);
    } catch (err) {
      onError(String(err));
    } finally {
      setIsGenerating(false);
    }
  };

  const drawnCardNumbers = new Set(
    loteria.drawnIndices
      .map((idx) => loteria.deck[idx]?.number)
      .filter((n): n is number => typeof n === "number")
  );
  const loteriaBoards = loteria.generatedBoards ?? [];
  const checkedLoteriaId = parseInt(boardIdInput, 10);
  const matchedLoteriaBoard = !Number.isNaN(checkedLoteriaId)
    ? loteriaBoards.find((b) => b.id === checkedLoteriaId)
    : undefined;
  const isLoteriaWinner = matchedLoteriaBoard
    ? verifyLoteriaBoardClient(matchedLoteriaBoard, drawnCardNumbers, loteriaPattern)
    : false;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void invoke("loteria_draw_next").catch((e) => onError(String(e)))}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            <Play className="h-4 w-4 fill-current" />
            {loteria.variant === "cards"
              ? tr("Siguiente Carta [Espacio]", "Next Card [Space]", "Próxima Carta [Espaço]")
              : tr("Sortear Cifra [Espacio]", "Draw Digit [Space]", "Sortear Número [Espaço]")}
          </button>

          <button
            onClick={() => setAutoPlay((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
              autoPlay
                ? "bg-amber-500 text-slate-950"
                : "border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
          >
            {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoPlay ? tr("Pausar", "Pause", "Pausar") : "Auto"}
          </button>

          <select
            value={autoSeconds}
            onChange={(e) => setAutoSeconds(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200"
          >
            <option value={3}>3 s</option>
            <option value={4}>4 s</option>
            <option value={6}>6 s</option>
            <option value={10}>10 s</option>
          </select>
        </div>

        <button
          onClick={() => {
            setAutoPlay(false);
            void invoke("loteria_reset");
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {tr("Reiniciar", "Reset", "Reiniciar")}
        </button>
      </div>

      {/* Variant selector */}
      <div className="flex gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-2">
        <button
          onClick={() => void invoke("loteria_set_variant", { variant: "cards" })}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
            loteria.variant === "cards"
              ? "bg-indigo-600 text-white"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          {tr("Lotería de Cartas (54 cartas)", "Card Loteria (54 cards)", "Loteria de Cartas (54 cartas)")}
        </button>
        <button
          onClick={() => void invoke("loteria_set_variant", { variant: "numbers" })}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
            loteria.variant === "numbers"
              ? "bg-indigo-600 text-white"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          {tr("Lotería Numérica / Cifras", "Number Loteria / Digits", "Loteria Numérica")}
        </button>
      </div>

      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-xs font-medium text-slate-200">
        <span className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-indigo-400" />
          {tr("Cantar cartas / números por voz (TTS)", "Call cards / numbers aloud (TTS)", "Cantar cartas / números por voz (TTS)")}
        </span>
        <input
          type="checkbox"
          checked={loteria.voiceEnabled}
          onChange={(e) =>
            void invoke("loteria_configure_numbers", {
              digitCount: loteria.digitCount,
              minNum: loteria.minNum,
              maxNum: loteria.maxNum,
              allowRepeats: loteria.allowRepeats,
              voiceEnabled: e.target.checked,
            })
          }
          className="h-4 w-4 accent-indigo-500"
        />
      </label>

      {loteria.variant === "numbers" ? (
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Cifras</label>
            <input
              type="number"
              min={1}
              max={12}
              value={loteria.digitCount}
              onChange={(e) =>
                void invoke("loteria_configure_numbers", {
                  digitCount: Number(e.target.value) || 6,
                  minNum: loteria.minNum,
                  maxNum: loteria.maxNum,
                  allowRepeats: loteria.allowRepeats,
                  voiceEnabled: loteria.voiceEnabled,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Mínimo</label>
            <input
              type="number"
              value={loteria.minNum}
              onChange={(e) =>
                void invoke("loteria_configure_numbers", {
                  digitCount: loteria.digitCount,
                  minNum: Number(e.target.value) || 0,
                  maxNum: loteria.maxNum,
                  allowRepeats: loteria.allowRepeats,
                  voiceEnabled: loteria.voiceEnabled,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Máximo</label>
            <input
              type="number"
              value={loteria.maxNum}
              onChange={(e) =>
                void invoke("loteria_configure_numbers", {
                  digitCount: loteria.digitCount,
                  minNum: loteria.minNum,
                  maxNum: Number(e.target.value) || 56,
                  allowRepeats: loteria.allowRepeats,
                  voiceEnabled: loteria.voiceEnabled,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 pt-4 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={loteria.allowRepeats}
              onChange={(e) =>
                void invoke("loteria_configure_numbers", {
                  digitCount: loteria.digitCount,
                  minNum: loteria.minNum,
                  maxNum: loteria.maxNum,
                  allowRepeats: e.target.checked,
                  voiceEnabled: loteria.voiceEnabled,
                })
              }
              className="h-4 w-4 accent-indigo-500"
            />
            Repetir dígitos
          </label>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Selector de Mazo: Tradicional vs Bíblica */}
          <div className="flex gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-2">
            <button
              type="button"
              onClick={() => void invoke("loteria_set_deck_theme", { deckTheme: "traditional" })}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                loteria.deckTheme !== "biblical"
                  ? "bg-amber-500 text-slate-950 shadow"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              Mazo Tradicional (54)
            </button>
            <button
              type="button"
              onClick={() => void invoke("loteria_set_deck_theme", { deckTheme: "biblical" })}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                loteria.deckTheme === "biblical"
                  ? "bg-emerald-600 text-white shadow"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              Lotería Bíblica (54)
            </button>
          </div>

          {/* Selector de frase */}
          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <div>
              <p className="text-xs font-semibold text-white">Frase para cantar</p>
              <p className="text-[11px] text-slate-400">
                {loteria.deckTheme === "biblical"
                  ? "Elige entre la cita corta o la explicación bíblica amplia"
                  : "Elige el estilo de frase para mostrar y cantar cada carta"}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(loteria.deckTheme === "biblical"
                ? ([
                    { id: "classic", label: "Cita corta" },
                    { id: "comic", label: "Explicación bíblica amplia" },
                    { id: "both", label: "Ambas" },
                  ] as const)
                : ([
                    { id: "classic", label: "Clásica" },
                    { id: "comic", label: "Cómica" },
                    { id: "chapin1", label: "Chapina Pícara" },
                    { id: "chapin2", label: "Chapina de Feria" },
                    { id: "both", label: "Clásica + Chapina" },
                  ] as const)
              ).map((opt) => {
                const active = (loteria.verseStyle ?? "classic") === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void invoke("loteria_set_verse_style", { verseStyle: opt.id })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-indigo-600 text-white shadow"
                        : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleAddCard}
            className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3"
          >
            <input
              type="text"
              value={newCardName}
              onChange={(e) => setNewCardName(e.target.value)}
              placeholder="Agregar carta personalizada (ej: El Premio Mayor)..."
              className="min-w-[180px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
            />
            <input
              type="text"
              value={newCardVerse}
              onChange={(e) => setNewCardVerse(e.target.value)}
              placeholder="Verso opcional..."
              className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Añadir
            </button>
          </form>

          {/* Imprimir y Verificar Tablas Numeradas de Lotería */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-white">
                  Tablas Numeradas de Lotería (4×4)
                </p>
                <p className="text-[11px] text-slate-400">
                  {loteriaBoards.length > 0
                    ? `${loteriaBoards.length} tablas generadas (#1 al #${loteriaBoards.length})`
                    : "Genera e imprime tablas numeradas para verificar ganadores"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={boardCount}
                  onChange={(e) =>
                    setBoardCount(Math.max(1, Math.min(200, Number(e.target.value) || 4)))
                  }
                  className="w-16 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-center text-xs text-white"
                  title="Cantidad de tablas"
                />
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => void handleGenerateAndPrintBoards()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {isGenerating ? "Generando..." : "Generar e Imprimir Tablas"}
                </button>
                {loteriaBoards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowPrintModal(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/20 px-2.5 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-600/30"
                  >
                    Ver ({loteriaBoards.length})
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-300">Figura:</span>
                <select
                  value={loteriaPattern}
                  onChange={(e) => setLoteriaPattern(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="Tabla Llena">Tabla Llena (16)</option>
                  <option value="Línea">Línea (H / V / Diagonal)</option>
                  <option value="4 Esquinas">4 Esquinas</option>
                  <option value="Cuadro Chico">Cuadro Chico (Centro)</option>
                </select>
              </div>

              <input
                type="number"
                min={1}
                value={boardIdInput}
                onChange={(e) => setBoardIdInput(e.target.value)}
                placeholder="Tabla #"
                className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-indigo-500"
              />
            </div>

            {matchedLoteriaBoard && (
              <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                    isLoteriaWinner ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {isLoteriaWinner ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      ¡LOTERÍA VÁLIDA! Tabla #{matchedLoteriaBoard.id} completó "{loteriaPattern}"
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" />
                      Tabla #{matchedLoteriaBoard.id} aún no completa "{loteriaPattern}"
                    </>
                  )}
                </span>

                <div className="grid grid-cols-4 gap-1.5">
                  {matchedLoteriaBoard.cards.map((num, idx) => {
                    const card = loteria.deck.find((c) => c.number === num);
                    const hit = drawnCardNumbers.has(num);
                    return (
                      <div
                        key={`${num}-${idx}`}
                        className={`rounded-lg p-1.5 text-center text-[10px] font-semibold ${
                          hit
                            ? "bg-emerald-600/30 text-emerald-200 ring-1 ring-emerald-500/50"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        <div className="font-black">#{num}</div>
                        <div className="truncate">{card?.name ?? ""}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showPrintModal && loteriaBoards.length > 0 && (
        <PrintPreviewModal
          title={`Tablas de Lotería (${loteriaBoards.length} tablas)`}
          eventTitle={state.settings.title}
          centerLogo={state.settings.centerLogo}
          loteriaBoards={loteriaBoards}
          loteriaDeck={loteria.deck}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </div>
  );
};

// ==================== SECRET SANTA PANEL ====================

export const SecretSantaControlPanel: React.FC<GameModePanelProps> = ({ state, onError }) => {
  const { secretSanta, entries } = state;
  const [newName, setNewName] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const pushConfig = (
    participants: SecretSantaParticipant[],
    budget = secretSanta.eventBudget,
    date = secretSanta.eventDate,
    hide = secretSanta.hideFromOrganizer
  ) => {
    void invoke("santa_update_config", {
      participants,
      eventBudget: budget,
      eventDate: date,
      hideFromOrganizer: hide,
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const next: SecretSantaParticipant = {
      id: `santa-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name,
      exclusions: [],
    };
    setNewName("");
    pushConfig([...secretSanta.participants, next]);
  };

  const handleImportFromWheel = () => {
    const imported: SecretSantaParticipant[] = entries
      .filter((e) => e.enabled)
      .map((e, idx) => ({
        id: `santa-imp-${idx}-${Date.now()}`,
        name: e.label,
        exclusions: [],
      }));
    if (imported.length >= 2) {
      pushConfig(imported);
    }
  };

  const toggleExclusion = (giverId: string, targetId: string) => {
    const next = secretSanta.participants.map((p) => {
      if (p.id !== giverId) return p;
      const exists = p.exclusions.includes(targetId);
      return {
        ...p,
        exclusions: exists
          ? p.exclusions.filter((id) => id !== targetId)
          : [...p.exclusions, targetId],
      };
    });
    pushConfig(next);
  };

  const handleCopyInvite = async (giverName: string, receiverName: string, id: string) => {
    const msg = `¡Hola ${giverName}! 🎁 Tu Amigo Secreto es: *${receiverName}*.\nFecha: ${
      secretSanta.eventDate || "Por definir"
    } | Presupuesto: ${secretSanta.eventBudget || "Libre"}`;
    await navigator.clipboard.writeText(msg);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const hasDraw = secretSanta.assignments.length > 0;
  const currentAssignment = hasDraw
    ? secretSanta.assignments[secretSanta.currentTurnIndex]
    : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Fecha del Intercambio</label>
          <input
            type="text"
            value={secretSanta.eventDate}
            onChange={(e) =>
              pushConfig(
                secretSanta.participants,
                secretSanta.eventBudget,
                e.target.value,
                secretSanta.hideFromOrganizer
              )
            }
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Presupuesto</label>
          <input
            type="text"
            value={secretSanta.eventBudget}
            onChange={(e) =>
              pushConfig(
                secretSanta.participants,
                e.target.value,
                secretSanta.eventDate,
                secretSanta.hideFromOrganizer
              )
            }
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 pt-4 text-xs font-medium text-slate-200">
          <input
            type="checkbox"
            checked={secretSanta.hideFromOrganizer}
            onChange={(e) =>
              pushConfig(
                secretSanta.participants,
                secretSanta.eventBudget,
                secretSanta.eventDate,
                e.target.checked
              )
            }
            className="h-4 w-4 accent-indigo-500"
          />
          Ocultar al organizador
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void invoke("santa_generate_draw").catch((e) => onError(String(e)))}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
          >
            <Sparkles className="h-4 w-4" />
            {hasDraw ? "Re-sortear Parejas" : "Generar Sorteo Privado"}
          </button>

          {hasDraw && currentAssignment && (
            <>
              <button
                onClick={() =>
                  void invoke("santa_set_turn", {
                    index: secretSanta.currentTurnIndex,
                    revealed: !secretSanta.isTurnRevealed,
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                  secretSanta.isTurnRevealed
                    ? "bg-amber-500 text-slate-950"
                    : "bg-emerald-600 text-white hover:bg-emerald-500"
                }`}
              >
                {secretSanta.isTurnRevealed ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Ocultar
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Revelar a {currentAssignment.giverName}
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  const nextIdx =
                    (secretSanta.currentTurnIndex + 1) % secretSanta.assignments.length;
                  void invoke("santa_set_turn", { index: nextIdx, revealed: false });
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                Siguiente
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>

        {hasDraw && (
          <button
            onClick={() => void invoke("santa_reset")}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpiar Sorteo
          </button>
        )}
      </div>

      {hasDraw && (
        <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
          <p className="text-xs font-semibold text-slate-300">
            Invitaciones individuales (para enviar por WhatsApp / correo):
          </p>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {secretSanta.assignments.map((a, idx) => (
              <div
                key={a.giverId}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <button
                    onClick={() =>
                      void invoke("santa_set_turn", { index: idx, revealed: false })
                    }
                    className="font-semibold text-white hover:underline"
                  >
                    {a.giverName}
                  </button>
                  {!secretSanta.hideFromOrganizer && (
                    <span className="ml-2 text-emerald-400">→ {a.receiverName}</span>
                  )}
                </div>
                <button
                  onClick={() => void handleCopyInvite(a.giverName, a.receiverName, a.giverId)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-indigo-300 hover:bg-slate-700"
                >
                  <Copy className="h-3 w-3" />
                  {copiedId === a.giverId ? "¡Copiado!" : "Copiar"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <form onSubmit={handleAdd} className="flex flex-1 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Agregar participante..."
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar
            </button>
          </form>

          <button
            onClick={handleImportFromWheel}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
          >
            <Users className="h-3.5 w-3.5" />
            Traer de Ruleta
          </button>
        </div>

        <div className="space-y-2 pt-1">
          {secretSanta.participants.map((p) => (
            <div key={p.id} className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Gift className="h-3.5 w-3.5 text-rose-400" />
                  {p.name}
                </span>
                <button
                  onClick={() =>
                    pushConfig(secretSanta.participants.filter((item) => item.id !== p.id))
                  }
                  className="text-slate-400 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <span className="text-[10px] text-slate-400">No regalar a:</span>
                {secretSanta.participants
                  .filter((other) => other.id !== p.id)
                  .map((other) => {
                    const excluded = p.exclusions.includes(other.id);
                    return (
                      <button
                        key={other.id}
                        type="button"
                        onClick={() => toggleExclusion(p.id, other.id)}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                          excluded
                            ? "bg-rose-500/25 text-rose-300 ring-1 ring-rose-500/40"
                            : "bg-slate-800 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {other.name}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ==================== RIFA POR NUMEROS PANEL ====================

export const RaffleControlPanel: React.FC<GameModePanelProps> = ({ state, onError }) => {
  const { raffle } = state;
  const { tr } = useI18n();

  const totalRange =
    raffle.maxNumber >= raffle.minNumber ? raffle.maxNumber - raffle.minNumber + 1 : 0;
  const availableCount = Math.max(0, totalRange - raffle.eliminatedNumbers.length);

  const pushConfig = (patch: Partial<typeof raffle>) => {
    const merged = { ...raffle, ...patch };
    void invoke("raffle_configure", {
      minNumber: merged.minNumber,
      maxNumber: merged.maxNumber,
      winningPosition: merged.winningPosition,
      requeueDiscarded: merged.requeueDiscarded,
      excludePreviousWinners: merged.excludePreviousWinners,
      animationDurationMs: merged.animationDurationMs,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void invoke("raffle_start_draw").catch((e) => onError(String(e)))}
            disabled={raffle.isDrawing || availableCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            {raffle.isDrawing
              ? tr("Sorteando...", "Drawing...", "Sorteando...")
              : tr("Sortear Número [Espacio]", "Draw Number [Space]", "Sortear Número [Espaço]")}
          </button>

          <span className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-300">
            {tr("Disponibles", "Available", "Disponíveis")}: {availableCount} / {totalRange}
          </span>
        </div>

        <button
          onClick={() => void invoke("raffle_reset")}
          disabled={raffle.isDrawing}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-slate-700 disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {tr("Reiniciar Rifa", "Reset Raffle", "Reiniciar Rifa")}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            {tr("Número inicial (Mínimo)", "Start number (Min)", "Número inicial (Mínimo)")}
          </label>
          <input
            type="number"
            min={0}
            value={raffle.minNumber}
            onChange={(e) => pushConfig({ minNumber: Math.max(0, Number(e.target.value) || 0) })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            {tr("Cantidad máxima de números", "Maximum number", "Número máximo")}
          </label>
          <input
            type="number"
            min={1}
            value={raffle.maxNumber}
            onChange={(e) =>
              pushConfig({ maxNumber: Math.max(raffle.minNumber, Number(e.target.value) || 1) })
            }
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-white">
              {tr("¿Qué número gana en cada ronda?", "Which draw position wins each round?", "Qual posição ganha em cada rodada?")}
            </p>
            <p className="text-[11px] text-slate-400">
              {tr(
                "Por ejemplo: si eliges 3.º, los primeros 2 salen descartados (\"al agua\") y el 3.º gana",
                "For example: if you choose #3, the first 2 are discarded and the 3rd number wins",
                "Por exemplo: se escolher 3º, os 2 primeiros são descartados e o 3º ganha",
              )}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 5].map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => pushConfig({ winningPosition: pos })}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  raffle.winningPosition === pos
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {pos}.º
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={100}
              value={raffle.winningPosition}
              onChange={(e) =>
                pushConfig({ winningPosition: Math.max(1, Number(e.target.value) || 1) })
              }
              className="w-14 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-center text-xs font-bold text-indigo-300"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-white">
              {tr("Números descartados (\"al agua\")", "Discarded numbers", "Números descartados")}
            </p>
            <p className="text-[11px] text-slate-400">
              {tr(
                "Decide si los números que salen antes del ganador regresan al sorteo o se eliminan",
                "Choose whether numbers drawn before the winner return to the pool or are removed",
                "Escolha se os números sorteados antes do vencedor voltam ao sorteio ou são removidos",
              )}
            </p>
          </div>
          <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => pushConfig({ requeueDiscarded: false })}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                !raffle.requeueDiscarded
                  ? "bg-rose-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tr("Eliminar del sorteo", "Remove from draw", "Remover do sorteio")}
            </button>
            <button
              type="button"
              onClick={() => pushConfig({ requeueDiscarded: true })}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                raffle.requeueDiscarded
                  ? "bg-sky-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tr("Reingresar al sorteo", "Re-enter in draw", "Voltar ao sorteio")}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between border-t border-slate-800/80 pt-2.5">
          <div>
            <p className="text-xs font-medium text-slate-200">
              {tr(
                "Excluir números que ya ganaron en rondas anteriores",
                "Exclude numbers that won in previous rounds",
                "Excluir números que já ganharam em rodadas anteriores",
              )}
            </p>
            <p className="text-[11px] text-slate-400">
              {tr(
                "Evita que un mismo número vuelva a ganar un segundo premio",
                "Prevents the same number from winning twice",
                "Evita que o mesmo número ganhe duas vezes",
              )}
            </p>
          </div>
          <input
            type="checkbox"
            checked={raffle.excludePreviousWinners}
            onChange={(e) => pushConfig({ excludePreviousWinners: e.target.checked })}
            className="h-4 w-4 accent-indigo-500"
          />
        </label>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300">
            {tr("Duración del suspenso al sortear", "Draw suspense duration", "Duração do suspense ao sortear")}
          </span>
          <span className="font-bold text-indigo-400">
            {(raffle.animationDurationMs / 1000).toFixed(1)} s
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={6000}
          step={250}
          value={raffle.animationDurationMs}
          onChange={(e) => pushConfig({ animationDurationMs: Number(e.target.value) })}
          className="w-full accent-indigo-500"
        />
      </div>
    </div>
  );
};
