import React, { useEffect, useRef, useState } from "react";
import { invokeBackend as invoke } from "../utils/platform";
import {
  Monitor,
  Play,
  Square,
  Eye,
  EyeOff,
  RefreshCw,
  Upload,
  Download,
  Shuffle,
  Trash2,
  Plus,
  Image as ImageIcon,
  Volume2,
  VolumeX,
  Sparkles,
  History,
  Users,
  Palette,
  Sliders,
  Tv,
  X,
  Trophy,
  Disc,
  Dices,
  Grid3X3,
  Layers,
  Ticket,
  HelpCircle,
  Droplets,
  GitBranch,
  Heart,
  Maximize2,
  Minimize2,
} from "lucide-react";
import {
  AppState,
  DrawMode,
  Entry,
  MonitorInfo,
  SPIN_SOUND_OPTIONS,
  THEME_PALETTES,
  WINNER_SOUND_OPTIONS,
  WheelSettings,
} from "../types";
import { RouletteWheel } from "./RouletteWheel";
import { TombolaStage } from "./TombolaStage";
import { BingoStage } from "./BingoStage";
import { LoteriaStage } from "./LoteriaStage";
import { RaffleStage } from "./RaffleStage";
import { TriviaStage } from "./TriviaStage";
import { WordDropStage } from "./WordDropStage";
import { BracketStage } from "./BracketStage";
import {
  BingoControlPanel,
  LoteriaControlPanel,
  RaffleControlPanel,
} from "./GameModePanels";
import {
  TriviaControlPanel,
  WordDropControlPanel,
  BracketControlPanel,
} from "./ExtraGamePanels";
import { WinnerModal } from "./WinnerModal";
import { AboutModal } from "./AboutModal";
import { LanguageSwitcher, useI18n } from "../i18n";
import { playTickSound, playWinnerFanfare } from "../utils/audio";

interface ControlPanelProps {
  state: AppState;
}

type TabId = "participants" | "appearance" | "rules";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const ControlPanel: React.FC<ControlPanelProps> = ({ state }) => {
  const { entries, settings, history, curtainMode, projectorOpen, spin, roundCounter } = state;
  const { t, tr } = useI18n();

  const [activeTab, setActiveTab] = useState<TabId>("participants");
  const [monitors, setMonitors] = useState<MonitorInfo[]>([]);
  const [selectedMonitorIdx, setSelectedMonitorIdx] = useState<number>(0);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [newEntryName, setNewEntryName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAbout, setShowAbout] = useState(false);
  const [mobileSection, setMobileSection] = useState<"stage" | "control" | "history">("stage");
  const [mobileFullscreen, setMobileFullscreen] = useState(false);

  const angleRef = useRef<number>(spin.currentAngle);
  const lastModalSpinIdRef = useRef<number>(0);

  const activeCount = entries.filter((e) => e.enabled).length;
  const shouldPlayPreviewBase =
    settings.soundEnabled && (!projectorOpen || !settings.soundInProjectorOnly);
  const shouldPlayPreviewSpin = shouldPlayPreviewBase && settings.spinSoundEnabled;
  const shouldPlayPreviewWinner = shouldPlayPreviewBase && settings.winnerSoundEnabled;

  const refreshMonitors = async () => {
    try {
      const list = await invoke<MonitorInfo[]>("list_monitors");
      setMonitors(list);
      const secondary = list.find((m) => !m.isPrimary);
      if (secondary) {
        setSelectedMonitorIdx(secondary.index);
      } else if (list.length > 0) {
        setSelectedMonitorIdx(list[0].index);
      }
    } catch (err) {
      console.error("Failed to list monitors:", err);
    }
  };

  useEffect(() => {
    void refreshMonitors();
  }, []);

  useEffect(() => {
    if (
      spin.showWinnerModal &&
      spin.spinId !== lastModalSpinIdRef.current
    ) {
      lastModalSpinIdRef.current = spin.spinId;
      if (shouldPlayPreviewWinner) {
        playWinnerFanfare(
          settings.winnerSoundId,
          settings.winnerVolume,
          settings.customWinnerSound
        );
      }
    }
  }, [
    spin.showWinnerModal,
    spin.spinId,
    shouldPlayPreviewWinner,
    settings.winnerSoundId,
    settings.winnerVolume,
    settings.customWinnerSound,
  ]);

  // Keyboard shortcuts: Space to spin/brake, B for curtain mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (settings.drawMode === "raffle") {
          if (!state.raffle.isDrawing) {
            void invoke("raffle_start_draw").catch((err) => setErrorMsg(String(err)));
          }
        } else if (settings.drawMode === "bingo") {
          void invoke("bingo_draw_next").catch((err) => setErrorMsg(String(err)));
        } else if (settings.drawMode === "loteria") {
          void invoke("loteria_draw_next").catch((err) => setErrorMsg(String(err)));
        } else if (settings.drawMode === "wheel" || settings.drawMode === "tombola") {
          if (spin.isSpinning && spin.isCruising) {
            void handleBrake();
          } else if (!spin.isSpinning && !spin.showWinnerModal) {
            void handleSpin();
          }
        }
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        void handleToggleCurtain();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const pushEntries = async (next: Entry[]) => {
    setErrorMsg(null);
    await invoke("update_entries", { entries: next });
  };

  const pushSettings = async (patch: Partial<WheelSettings>) => {
    setErrorMsg(null);
    await invoke("update_settings", { settings: { ...settings, ...patch } });
  };

  const handleSpin = async () => {
    setErrorMsg(null);
    try {
      await invoke("start_spin");
    } catch (err) {
      setErrorMsg(String(err));
    }
  };

  const handleBrake = async () => {
    await invoke("brake_spin", { currentAngle: angleRef.current });
  };

  const handleSpinComplete = (spinId: number) => {
    void invoke("finish_spin", { spinId });
  };

  const handleDismissWinner = async (action: "keep" | "hide" | "remove") => {
    await invoke("dismiss_winner", { action });
  };

  const handleOpenProjector = async (fullscreen: boolean) => {
    setErrorMsg(null);
    try {
      await invoke("open_projector", {
        monitorIndex: selectedMonitorIdx,
        fullscreen,
      });
    } catch (err) {
      setErrorMsg(String(err));
    }
  };

  const handleCloseProjector = async () => {
    await invoke("close_projector");
  };

  const handleToggleCurtain = async () => {
    await invoke("set_curtain_mode", { enabled: !curtainMode });
  };

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newEntryName.trim();
    if (!label) return;
    const palette = THEME_PALETTES[settings.themeId]?.colors ?? THEME_PALETTES.vibrant.colors;
    const next: Entry = {
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      color: palette[entries.length % palette.length],
      weight: 1,
      enabled: true,
      imageData: null,
    };
    setNewEntryName("");
    await pushEntries([...entries, next]);
  };

  const handleOpenBulk = () => {
    setBulkText(
      entries
        .map((e) => (e.weight !== 1 ? `${e.label} | ${e.weight}` : e.label))
        .join("\n")
    );
    setBulkMode(true);
  };

  const handleApplyBulk = async () => {
    const palette = THEME_PALETTES[settings.themeId]?.colors ?? THEME_PALETTES.vibrant.colors;
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const next: Entry[] = lines.map((line, idx) => {
      const [rawLabel, rawWeight] = line.split("|").map((s) => s.trim());
      const parsedWeight = rawWeight ? parseFloat(rawWeight) : 1;
      const existing = entries.find((e) => e.label === rawLabel);
      return {
        id: existing?.id ?? `entry-${Date.now()}-${idx}`,
        label: rawLabel || `Opción ${idx + 1}`,
        color: existing?.color ?? palette[idx % palette.length],
        weight: Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 1,
        enabled: existing?.enabled ?? true,
        imageData: existing?.imageData ?? null,
      };
    });

    setBulkMode(false);
    await pushEntries(next);
  };

  const handleShuffle = async () => {
    const copy = [...entries];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    await pushEntries(copy);
  };

  const handleApplyThemeColors = async (themeId: string) => {
    const palette = THEME_PALETTES[themeId]?.colors ?? THEME_PALETTES.vibrant.colors;
    const recolored = entries.map((e, idx) => ({
      ...e,
      color: palette[idx % palette.length],
    }));
    await pushSettings({ themeId });
    await pushEntries(recolored);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const palette = THEME_PALETTES[settings.themeId]?.colors ?? THEME_PALETTES.vibrant.colors;
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed: Entry[] = lines.map((line, idx) => {
      const parts = line.split(/[,;\t|]/).map((s) => s.trim());
      const label = parts[0] || `Opción ${idx + 1}`;
      const weight = parts[1] ? parseFloat(parts[1]) : 1;
      return {
        id: `imp-${Date.now()}-${idx}`,
        label,
        color: palette[idx % palette.length],
        weight: Number.isFinite(weight) && weight > 0 ? weight : 1,
        enabled: true,
        imageData: null,
      };
    });

    e.target.value = "";
    if (parsed.length > 0) {
      await pushEntries(parsed);
    }
  };

  const handleExportEntriesCsv = () => {
    const rows = ["Nombre,Peso,Activo", ...entries.map((e) => `"${e.label.replace(/"/g, '""')}",${e.weight},${e.enabled}`)];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "participantes-ruleta.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportHistoryCsv = () => {
    const rows = [
      "Ronda,Boleto,Ganador,Premio,Fecha",
      ...history.map(
        (h) =>
          `${h.round},"${h.ticketNumber ? `#${String(h.ticketNumber).padStart(3, "0")}` : ""}","${h.label.replace(/"/g, '""')}","${(h.prize || "").replace(/"/g, '""')}","${new Date(h.timestampMs).toLocaleString()}"`
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "historial-ganadores.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-dvh w-screen flex-col bg-slate-950 pb-20 text-slate-100 lg:h-screen lg:overflow-hidden lg:pb-0">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3 py-2 lg:gap-3 lg:px-4 lg:py-3">
        <div className="flex items-center gap-2.5 lg:gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow lg:h-9 lg:w-9">
            <Sparkles className="h-4 w-4 lg:h-5 lg:w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight text-white lg:text-base">
              Ruleta Pro <span className="hidden sm:inline">· {t.presenterPanel}</span>
            </h1>
            <p className="text-[11px] text-slate-400 lg:text-xs">
              {activeCount} {t.activeOf} {entries.length} · {t.roundLabel} #{roundCounter}
            </p>
          </div>
        </div>

        {/* Projector & Quick Controls */}
        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
          {/* Draw Mode Switcher */}
          <div className="no-scrollbar flex max-w-full flex-nowrap items-center overflow-x-auto rounded-xl border border-slate-700 bg-slate-800/80 p-1 lg:flex-wrap lg:overflow-visible">
            {(
              [
                { id: "wheel", label: t.modeWheel, icon: Disc },
                { id: "tombola", label: t.modeTombola, icon: Dices },
                { id: "raffle", label: t.modeRaffle, icon: Ticket },
                { id: "bingo", label: t.modeBingo, icon: Grid3X3 },
                { id: "loteria", label: t.modeLoteria, icon: Layers },
                { id: "trivia", label: t.modeTrivia, icon: HelpCircle },
                { id: "word_drop", label: t.modeWordDrop, icon: Droplets },
                { id: "bracket", label: t.modeBracket, icon: GitBranch },
              ] as { id: DrawMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((mode) => {
              const Icon = mode.icon;
              const active = settings.drawMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => {
                    setActiveTab("participants");
                    void pushSettings({ drawMode: mode.id });
                  }}
                  disabled={spin.isSpinning}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition lg:px-2 lg:py-1 ${
                    active
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {mode.label}
                </button>
              );
            })}
          </div>

          <div className="hidden items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 lg:flex">
            <Monitor className="h-4 w-4 text-slate-400" />
            <select
              value={selectedMonitorIdx}
              onChange={(e) => setSelectedMonitorIdx(Number(e.target.value))}
              className="bg-transparent text-xs font-medium text-slate-200 outline-none"
            >
              {monitors.map((m) => (
                <option key={m.index} value={m.index} className="bg-slate-900 text-slate-100">
                  {m.name} ({m.width}x{m.height}) {m.isPrimary ? "• Principal" : "• Secundaria"}
                </option>
              ))}
            </select>
            <button
              onClick={refreshMonitors}
              title="Actualizar pantallas"
              className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          {!projectorOpen ? (
            <>
              <button
                onClick={() => handleOpenProjector(true)}
                className="hidden items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-500 lg:inline-flex"
              >
                <Tv className="h-4 w-4" />
                {t.projectFullscreen}
              </button>
              <button
                onClick={() => handleOpenProjector(false)}
                title="Ideal para probar en una sola pantalla durante desarrollo"
                className="hidden items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 lg:inline-flex"
              >
                {t.openWindow}
              </button>
            </>
          ) : (
            <button
              onClick={handleCloseProjector}
              className="hidden items-center gap-1.5 rounded-xl bg-rose-600/90 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 lg:inline-flex"
            >
              <X className="h-4 w-4" />
              {t.closeProjector}
            </button>
          )}

          {/* Quick Audio Mute Buttons */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 p-1">
            <button
              onClick={() =>
                void pushSettings({ spinSoundEnabled: !settings.spinSoundEnabled })
              }
              title={
                settings.spinSoundEnabled
                  ? "Silenciar sonido de la ruleta"
                  : "Activar sonido de la ruleta"
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                settings.soundEnabled && settings.spinSoundEnabled
                  ? "bg-slate-700 text-emerald-300 hover:bg-slate-600"
                  : "text-rose-400 hover:bg-slate-700"
              }`}
            >
              {settings.soundEnabled && settings.spinSoundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {t.audioWheel}
            </button>
            <button
              onClick={() =>
                void pushSettings({ winnerSoundEnabled: !settings.winnerSoundEnabled })
              }
              title={
                settings.winnerSoundEnabled
                  ? "Silenciar sonido de ganador"
                  : "Activar sonido de ganador"
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                settings.soundEnabled && settings.winnerSoundEnabled
                  ? "bg-slate-700 text-amber-300 hover:bg-slate-600"
                  : "text-rose-400 hover:bg-slate-700"
              }`}
            >
              {settings.soundEnabled && settings.winnerSoundEnabled ? (
                <Trophy className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {t.audioWinner}
            </button>
          </div>

          <button
            onClick={handleToggleCurtain}
            title="Atajo: tecla B"
            className={`hidden items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition lg:inline-flex ${
              curtainMode
                ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                : "border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
          >
            {curtainMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {curtainMode ? t.curtainOn : t.curtainOff}
          </button>

          <LanguageSwitcher compact />

          <button
            type="button"
            onClick={() => setShowAbout(true)}
            title={t.aboutBtn}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            <Heart className="h-3.5 w-3.5 text-rose-400" />
            {t.aboutBtn}
          </button>

          {(settings.drawMode === "wheel" || settings.drawMode === "tombola") &&
            (spin.isSpinning && spin.isCruising ? (
              <button
                onClick={handleBrake}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-rose-500"
              >
                <Square className="h-4 w-4 fill-current" />
                {t.brake}
              </button>
            ) : (
              <button
                onClick={handleSpin}
                disabled={spin.isSpinning || activeCount === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-4 w-4 fill-current" />
                {spin.isSpinning ? t.spinning : t.spin}
              </button>
            ))}

          {settings.drawMode === "raffle" && (
            <button
              onClick={() => void invoke("raffle_start_draw").catch((e) => setErrorMsg(String(e)))}
              disabled={state.raffle.isDrawing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="h-4 w-4 fill-current" />
              {state.raffle.isDrawing
                ? tr("Sorteando...", "Drawing...", "Sorteando...")
                : tr("SORTEAR NÚMERO [Espacio]", "DRAW NUMBER [Space]", "SORTEAR NÚMERO [Espaço]")}
            </button>
          )}

          {settings.drawMode === "bingo" && (
            <button
              onClick={() => void invoke("bingo_draw_next").catch((e) => setErrorMsg(String(e)))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-emerald-500"
            >
              <Play className="h-4 w-4 fill-current" />
              {tr("SACAR BOLA [Espacio]", "DRAW BALL [Space]", "TIRAR BOLA [Espaço]")}
            </button>
          )}

          {settings.drawMode === "loteria" && (
            <button
              onClick={() => void invoke("loteria_draw_next").catch((e) => setErrorMsg(String(e)))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-emerald-500"
            >
              <Play className="h-4 w-4 fill-current" />
              {state.loteria.variant === "cards"
                ? tr("SIGUIENTE CARTA [Espacio]", "NEXT CARD [Space]", "PRÓXIMA CARTA [Espaço]")
                : tr("SORTEAR CIFRA [Espacio]", "DRAW DIGIT [Space]", "SORTEAR NÚMERO [Espaço]")}
            </button>
          )}
        </div>
      </header>

      {errorMsg && (
        <div className="flex items-center justify-between bg-rose-950/90 px-4 py-2 text-xs text-rose-200 border-b border-rose-800">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="text-rose-300 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-12 lg:gap-4 lg:p-4">
        {/* Right: Live Preview + History */}
        <section
          className={`flex min-h-0 flex-col gap-3 lg:order-2 lg:col-span-5 lg:flex lg:gap-4 ${
            mobileSection === "control" ? "hidden" : "flex"
          }`}
        >
          <div
            className={`${
              mobileFullscreen
                ? "fixed inset-0 z-50 flex flex-col bg-slate-950 p-3"
                : "relative flex min-h-[380px] flex-1 flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-3 sm:min-h-[440px] lg:min-h-0 lg:p-4"
            } ${mobileSection === "stage" || mobileFullscreen ? "flex" : "hidden lg:flex"}`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                {t.projectorPreview}
              </span>
              <div className="flex items-center gap-1.5">
                <span
                  className={`hidden rounded-full px-2.5 py-0.5 text-[11px] font-bold sm:inline-flex ${
                    curtainMode
                      ? "bg-amber-500/20 text-amber-300"
                      : projectorOpen
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {curtainMode
                    ? t.curtainOn
                    : projectorOpen
                    ? t.projectorOpen
                    : t.projectorClosed}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFullscreen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 lg:hidden"
                  title={mobileFullscreen ? tr("Salir de pantalla completa", "Exit fullscreen", "Sair da tela cheia") : tr("Pantalla completa", "Fullscreen", "Tela cheia")}
                >
                  {mobileFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {mobileFullscreen
                      ? tr("Salir", "Exit", "Sair")
                      : tr("Pantalla", "Full", "Cheia")}
                  </span>
                </button>
              </div>
            </div>

            <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={settings.title}
                onChange={(e) => void pushSettings({ title: e.target.value })}
                placeholder={t.eventTitlePlaceholder}
                className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-white placeholder-slate-500 outline-none focus:border-indigo-500/60"
              />
              <input
                type="text"
                value={settings.prizeTitle}
                onChange={(e) => void pushSettings({ prizeTitle: e.target.value })}
                placeholder={t.prizePlaceholder}
                className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs text-amber-200 placeholder-slate-500 outline-none focus:border-amber-500/60"
              />
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center rounded-xl bg-slate-950/80 p-3">
              {settings.drawMode === "raffle" ? (
                <RaffleStage
                  raffle={state.raffle}
                  prizeTitle={settings.prizeTitle}
                  isPreview={true}
                  shouldPlaySpinSound={shouldPlayPreviewSpin}
                  shouldPlayWinnerSound={shouldPlayPreviewWinner}
                  spinSoundId={settings.spinSoundId}
                  spinVolume={settings.spinVolume}
                  winnerSoundId={settings.winnerSoundId}
                  winnerVolume={settings.winnerVolume}
                  customWinnerSound={settings.customWinnerSound}
                  onDrawComplete={(drawId) => void invoke("raffle_finish_draw", { drawId })}
                />
              ) : settings.drawMode === "bingo" ? (
                <BingoStage
                  bingo={state.bingo}
                  isPreview={true}
                  shouldPlayAudio={shouldPlayPreviewSpin}
                  volume={settings.spinVolume}
                />
              ) : settings.drawMode === "loteria" ? (
                <LoteriaStage
                  loteria={state.loteria}
                  isPreview={true}
                  shouldPlayAudio={shouldPlayPreviewSpin}
                  volume={settings.spinVolume}
                />
              ) : settings.drawMode === "trivia" ? (
                <TriviaStage trivia={state.trivia} isPreview={true} />
              ) : settings.drawMode === "word_drop" ? (
                <WordDropStage
                  wordDrop={state.wordDrop}
                  isPreview={true}
                  shouldPlayAudio={shouldPlayPreviewSpin}
                />
              ) : settings.drawMode === "bracket" ? (
                <BracketStage bracket={state.bracket} isPreview={true} />
              ) : settings.drawMode === "tombola" ? (
                <TombolaStage
                  entries={entries}
                  spin={spin}
                  style={settings.tombolaStyle}
                  proportionalWeights={settings.showWeightsProportionally}
                  showTicketNumbers={settings.showTicketNumbers}
                  centerLogo={settings.centerLogo}
                  shouldPlaySound={shouldPlayPreviewSpin}
                  spinSoundId={settings.spinSoundId}
                  spinVolume={settings.spinVolume}
                  isPreview={true}
                  onSpinComplete={handleSpinComplete}
                  onCenterClick={() => {
                    if (!spin.isSpinning && activeCount > 0) void handleSpin();
                  }}
                />
              ) : (
                <RouletteWheel
                  entries={entries}
                  spin={spin}
                  proportionalWeights={settings.showWeightsProportionally}
                  centerLogo={settings.centerLogo}
                  shouldPlaySound={shouldPlayPreviewSpin}
                  spinSoundId={settings.spinSoundId}
                  spinVolume={settings.spinVolume}
                  isPreview={true}
                  angleRefOut={angleRef}
                  onSpinComplete={handleSpinComplete}
                  onCenterClick={() => {
                    if (!spin.isSpinning && activeCount > 0) void handleSpin();
                  }}
                />
              )}
              {curtainMode && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-slate-950/80 p-4 text-center backdrop-blur-xs">
                  <EyeOff className="mb-2 h-7 w-7 text-amber-400" />
                  <p className="text-sm font-bold text-amber-300">
                    El público ve la pantalla de espera
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Puedes editar la lista sin que se vea en el proyector
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* History (adapts to active mode) */}
          <div
            className={`min-h-[360px] flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:flex lg:h-56 lg:min-h-0 ${
              mobileSection === "history" ? "flex flex-1" : "hidden lg:flex"
            }`}
          >
            {settings.drawMode === "raffle" ? (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-indigo-400" />
                    <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                      {tr("Ganadores de Rifa", "Raffle Winners", "Ganhadores da Rifa")} ({state.raffle.winners.length})
                    </h2>
                  </div>
                </div>
                <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
                  {state.raffle.winners.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      {tr("Aún no hay ganadores de rifa registrados.", "No raffle winners recorded yet.", "Ainda não há ganhadores da rifa.")}
                    </p>
                  ) : (
                    state.raffle.winners.map((w) => (
                      <div
                        key={w.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/60 px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="rounded-md bg-amber-400/20 px-2 py-0.5 font-black text-amber-300">
                            #{w.number}
                          </span>
                          {w.prize && (
                            <span className="truncate font-semibold text-white">{w.prize}</span>
                          )}
                          <span className="text-[10px] text-slate-400">
                            ({w.attemptInRound}.º de {w.winningPosition})
                          </span>
                        </div>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          Ronda #{w.round} · {new Date(w.timestampMs).toLocaleTimeString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : settings.drawMode === "loteria" ? (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-indigo-400" />
                    <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                      {state.loteria.variant === "cards"
                        ? `Cartas Cantadas (${state.loteria.drawnIndices.length} / ${state.loteria.deck.length})`
                        : `Cifras Sorteadas (${state.loteria.drawnNumbers.length} / ${state.loteria.digitCount})`}
                    </h2>
                  </div>
                </div>
                <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
                  {state.loteria.variant === "cards" ? (
                    state.loteria.drawnIndices.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">
                        Aún no se han cantado cartas.
                      </p>
                    ) : (
                      [...state.loteria.drawnIndices].reverse().map((deckIdx, revPos) => {
                        const card = state.loteria.deck[deckIdx];
                        if (!card) return null;
                        const orderNum = state.loteria.drawnIndices.length - revPos;
                        return (
                          <div
                            key={`${card.id}-${orderNum}`}
                            className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/60 px-3 py-1.5 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="h-3 w-3 shrink-0 rounded-full"
                                style={{ backgroundColor: card.color }}
                              />
                              <span className="font-semibold text-white">
                                #{card.number} · {card.name}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400">{tr("Turno", "Turn", "Vez")} #{orderNum}</span>
                          </div>
                        );
                      })
                    )
                  ) : state.loteria.drawnNumbers.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      {tr("Aún no se han sorteado cifras.", "No digits drawn yet.", "Nenhum número sorteado ainda.")}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {state.loteria.drawnNumbers.map((n, i) => (
                        <span
                          key={`${n}-${i}`}
                          className="rounded-lg bg-indigo-600/30 px-2.5 py-1 text-xs font-bold text-indigo-200"
                        >
                          {i + 1}. {n}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : settings.drawMode === "bingo" ? (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-indigo-400" />
                    <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                      {tr("Bolas Cantadas", "Called Balls", "Bolas Sorteadas")} ({state.bingo.calledNumbers.length} /{" "}
                      {state.bingo.variant === "90" ? 90 : 75})
                    </h2>
                  </div>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                  {state.bingo.calledNumbers.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      {tr("Aún no han salido bolas.", "No balls drawn yet.", "Nenhuma bola sorteada ainda.")}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {[...state.bingo.calledNumbers].reverse().map((n, idx) => (
                        <span
                          key={n}
                          className={`rounded-lg px-2 py-1 text-xs font-bold ${
                            idx === 0
                              ? "bg-amber-400 text-slate-950"
                              : "bg-slate-800 text-slate-200"
                          }`}
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-indigo-400" />
                    <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                      {t.winnersHistory} ({history.length})
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {history.length > 0 && (
                      <>
                        <button
                          onClick={handleExportHistoryCsv}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700"
                        >
                          <Download className="h-3 w-3" />
                          CSV
                        </button>
                        <button
                          onClick={() => invoke("clear_history")}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-medium text-rose-400 hover:bg-slate-700"
                        >
                          <Trash2 className="h-3 w-3" />
                          {tr("Limpiar", "Clear", "Limpar")}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
                  {history.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      {t.noWinnersYet}
                    </p>
                  ) : (
                    history.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/60 px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: h.color }}
                          />
                          <span className="truncate font-semibold text-white">
                            {h.ticketNumber ? `#${String(h.ticketNumber).padStart(3, "0")} · ` : ""}
                            {h.label}
                          </span>
                          {h.prize && (
                            <span className="truncate rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                              {h.prize}
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          Ronda #{h.round} · {new Date(h.timestampMs).toLocaleTimeString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </section>

        {/* Left: Tabs (Participants, Appearance, Rules & Audio) */}
        <section
          className={`min-h-0 flex-col rounded-2xl border border-slate-800 bg-slate-900/70 lg:order-1 lg:col-span-7 lg:flex ${
            mobileSection === "control" ? "flex flex-1" : "hidden lg:flex"
          }`}
        >
          <div className="no-scrollbar flex flex-nowrap overflow-x-auto border-b border-slate-800 px-3 pt-2 lg:px-4 lg:pt-3">
            <button
              onClick={() => setActiveTab("participants")}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition lg:px-4 ${
                activeTab === "participants"
                  ? "border-indigo-500 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Users className="h-4 w-4" />
              {settings.drawMode === "raffle"
                ? tr("Control Rifa", "Raffle Control", "Controle Rifa")
                : settings.drawMode === "bingo"
                ? tr("Control Bingo", "Bingo Control", "Controle Bingo")
                : settings.drawMode === "loteria"
                ? tr("Control Lotería", "Loteria Control", "Controle Loteria")
                : settings.drawMode === "trivia"
                ? t.controlTrivia
                : settings.drawMode === "word_drop"
                ? t.controlWordDrop
                : settings.drawMode === "bracket"
                ? t.controlBracket
                : `${t.tabParticipants} (${entries.length})`}
            </button>
            <button
              onClick={() => setActiveTab("appearance")}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition lg:px-4 ${
                activeTab === "appearance"
                  ? "border-indigo-500 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Palette className="h-4 w-4" />
              {t.tabCustomize}
            </button>
            <button
              onClick={() => setActiveTab("rules")}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition lg:px-4 ${
                activeTab === "rules"
                  ? "border-indigo-500 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Sliders className="h-4 w-4" />
              {t.tabRules}
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {activeTab === "participants" && settings.drawMode === "raffle" && (
              <RaffleControlPanel state={state} onError={setErrorMsg} />
            )}

            {activeTab === "participants" && settings.drawMode === "bingo" && (
              <BingoControlPanel state={state} onError={setErrorMsg} />
            )}

            {activeTab === "participants" && settings.drawMode === "loteria" && (
              <LoteriaControlPanel state={state} onError={setErrorMsg} />
            )}

            {activeTab === "participants" && settings.drawMode === "trivia" && (
              <TriviaControlPanel state={state} onError={setErrorMsg} />
            )}

            {activeTab === "participants" && settings.drawMode === "word_drop" && (
              <WordDropControlPanel state={state} onError={setErrorMsg} />
            )}

            {activeTab === "participants" && settings.drawMode === "bracket" && (
              <BracketControlPanel state={state} onError={setErrorMsg} />
            )}

            {activeTab === "participants" &&
              (settings.drawMode === "wheel" || settings.drawMode === "tombola") && (
              <div className="flex h-full flex-col gap-3">
                {/* Action toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <form onSubmit={handleAddEntry} className="flex flex-1 gap-2">
                    <input
                      type="text"
                      value={newEntryName}
                      onChange={(e) => setNewEntryName(e.target.value)}
                      placeholder="Agregar participante..."
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      <Plus className="h-4 w-4" />
                      Agregar
                    </button>
                  </form>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={bulkMode ? () => setBulkMode(false) : handleOpenBulk}
                      className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                    >
                      {bulkMode ? "Volver a Lista" : "Edición Rápida"}
                    </button>
                    <button
                      onClick={handleShuffle}
                      title="Mezclar orden"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                    </button>
                    <label
                      title="Importar TXT o CSV"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Importar
                      <input
                        type="file"
                        accept=".txt,.csv"
                        onChange={handleImportFile}
                        className="hidden"
                      />
                    </label>
                    <button
                      onClick={handleExportEntriesCsv}
                      title="Exportar CSV"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {bulkMode ? (
                  <div className="flex flex-1 flex-col gap-2">
                    <p className="text-xs text-slate-400">
                      Escribe un participante por línea. Opcionalmente agrega{" "}
                      <code className="rounded bg-slate-800 px-1 py-0.5 text-indigo-300">
                        | peso
                      </code>{" "}
                      (ejemplo: <code className="text-slate-300">Ana García | 3</code>).
                    </p>
                    <textarea
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      className="min-h-[260px] flex-1 rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-white outline-none focus:border-indigo-500"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setBulkMode(false)}
                        className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={handleApplyBulk}
                        className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                      >
                        Aplicar Lista
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {entries.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition ${
                          entry.enabled
                            ? "border-slate-800 bg-slate-950/60"
                            : "border-slate-800/50 bg-slate-950/20 opacity-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={entry.enabled}
                          onChange={(e) => {
                            const next = [...entries];
                            next[idx] = { ...entry, enabled: e.target.checked };
                            void pushEntries(next);
                          }}
                          className="h-4 w-4 accent-indigo-500"
                        />

                        <input
                          type="color"
                          value={entry.color}
                          onChange={(e) => {
                            const next = [...entries];
                            next[idx] = { ...entry, color: e.target.value };
                            void pushEntries(next);
                          }}
                          className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                        />

                        <input
                          type="text"
                          value={entry.label}
                          onChange={(e) => {
                            const next = [...entries];
                            next[idx] = { ...entry, label: e.target.value };
                            void pushEntries(next);
                          }}
                          className="min-w-0 flex-1 bg-transparent text-xs font-medium text-white outline-none focus:underline"
                        />

                        <div className="flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1">
                          <span className="text-[10px] text-slate-400">Peso</span>
                          <input
                            type="number"
                            min={0.1}
                            step={0.5}
                            value={entry.weight}
                            onChange={(e) => {
                              const val = Math.max(0.1, parseFloat(e.target.value) || 1);
                              const next = [...entries];
                              next[idx] = { ...entry, weight: val };
                              void pushEntries(next);
                            }}
                            className="w-12 bg-transparent text-right text-xs font-semibold text-indigo-300 outline-none"
                          />
                        </div>

                        <label
                          title="Imagen del segmento"
                          className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const dataUrl = await readFileAsDataUrl(file);
                              const next = [...entries];
                              next[idx] = { ...entry, imageData: dataUrl };
                              void pushEntries(next);
                            }}
                          />
                        </label>

                        {entry.imageData && (
                          <button
                            onClick={() => {
                              const next = [...entries];
                              next[idx] = { ...entry, imageData: null };
                              void pushEntries(next);
                            }}
                            title="Quitar imagen"
                            className="rounded-lg p-1 text-[10px] text-amber-400 hover:bg-slate-800"
                          >
                            Sin img
                          </button>
                        )}

                        <button
                          onClick={() => {
                            const next = entries.filter((item) => item.id !== entry.id);
                            void pushEntries(next);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-950/60 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "appearance" && (
              <div className="space-y-5">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Título del Sorteo (visible en el proyector)
                  </label>
                  <input
                    type="text"
                    value={settings.title}
                    onChange={(e) => void pushSettings({ title: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-300">
                    Paleta de Colores de la Ruleta
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {Object.entries(THEME_PALETTES).map(([id, theme]) => (
                      <button
                        key={id}
                        onClick={() => void handleApplyThemeColors(id)}
                        className={`flex flex-col gap-2 rounded-xl border p-3 text-left transition ${
                          settings.themeId === id
                            ? "border-indigo-500 bg-indigo-950/30"
                            : "border-slate-800 bg-slate-950/50 hover:border-slate-700"
                        }`}
                      >
                        <span className="text-xs font-semibold text-white">{theme.name}</span>
                        <div className="flex gap-1">
                          {theme.colors.map((c) => (
                            <span
                              key={c}
                              className="h-3.5 w-3.5 rounded-full"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Fondo del Proyector
                    </label>
                    <select
                      value={settings.backgroundStyle}
                      onChange={(e) => void pushSettings({ backgroundStyle: e.target.value })}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none"
                    >
                      <option value="dark-radial">Oscuro Radial (Clásico)</option>
                      <option value="midnight">Medianoche Índigo</option>
                      <option value="light-clean">Claro Minimalista</option>
                      <option value="custom-color">Color Sólido Personalizado</option>
                      <option value="custom-image">Imagen de Fondo</option>
                    </select>

                    {settings.backgroundStyle === "custom-color" && (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="color"
                          value={settings.backgroundColor}
                          onChange={(e) => void pushSettings({ backgroundColor: e.target.value })}
                          className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent"
                        />
                        <span className="text-xs text-slate-400">{settings.backgroundColor}</span>
                      </div>
                    )}

                    {settings.backgroundStyle === "custom-image" && (
                      <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-200 hover:bg-slate-700">
                        <Upload className="h-3.5 w-3.5" />
                        Subir imagen de fondo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await readFileAsDataUrl(file);
                            await pushSettings({ backgroundImage: dataUrl });
                          }}
                        />
                      </label>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Logo Central (Ruleta y Modo Cortina)
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-200 hover:bg-slate-700">
                        <ImageIcon className="h-3.5 w-3.5" />
                        {settings.centerLogo ? "Cambiar Logo" : "Subir Logo"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await readFileAsDataUrl(file);
                            await pushSettings({ centerLogo: dataUrl });
                          }}
                        />
                      </label>
                      {settings.centerLogo && (
                        <button
                          onClick={() => void pushSettings({ centerLogo: null })}
                          className="rounded-xl bg-rose-950/60 px-3 py-2 text-xs text-rose-300 hover:bg-rose-900/60"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Título en Modo Cortina
                    </label>
                    <input
                      type="text"
                      value={settings.curtainTitle}
                      onChange={(e) => void pushSettings({ curtainTitle: e.target.value })}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Subtítulo en Modo Cortina
                    </label>
                    <input
                      type="text"
                      value={settings.curtainSubtitle}
                      onChange={(e) => void pushSettings({ curtainSubtitle: e.target.value })}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "rules" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">
                      Duración del Giro
                    </span>
                    <span className="text-xs font-bold text-indigo-400">
                      {(settings.spinDurationMs / 1000).toFixed(1)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2000}
                    max={15000}
                    step={500}
                    value={settings.spinDurationMs}
                    onChange={(e) =>
                      void pushSettings({ spinDurationMs: Number(e.target.value) })
                    }
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div className="space-y-2.5">
                  {/* Configuración de Tómbola */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-white">Estilo de Tómbola</p>
                        <p className="text-[11px] text-slate-400">
                          Usa Esfera con bolitas para sorteos visuales o Boletos para listas grandes (100+)
                        </p>
                      </div>
                      <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5">
                        <button
                          type="button"
                          onClick={() => void pushSettings({ tombolaStyle: "drum" })}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                            settings.tombolaStyle !== "cards"
                              ? "bg-indigo-600 text-white"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          Esfera / Bolitas
                        </button>
                        <button
                          type="button"
                          onClick={() => void pushSettings({ tombolaStyle: "cards" })}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                            settings.tombolaStyle === "cards"
                              ? "bg-indigo-600 text-white"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          Boletos / Baraja
                        </button>
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center justify-between border-t border-slate-800/80 pt-2.5">
                      <div>
                        <p className="text-xs font-medium text-slate-200">
                          Numerar boletos automáticamente (#001, #002...)
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Muestra el número de boleto en las bolitas/tarjetas y en el historial
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.showTicketNumbers}
                        onChange={(e) =>
                          void pushSettings({ showTicketNumbers: e.target.checked })
                        }
                        className="h-4 w-4 accent-indigo-500"
                      />
                    </label>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-white">Modo Freno Manual</p>
                      <p className="text-[11px] text-slate-400">
                        La ruleta gira indefinidamente hasta que presiones "FRENAR"
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.manualStopMode}
                      onChange={(e) =>
                        void pushSettings({ manualStopMode: e.target.checked })
                      }
                      className="h-4 w-4 accent-indigo-500"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Mostrar pesos proporcionalmente
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Si lo desactivas, todos los segmentos se ven iguales pero mantienen su probabilidad
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.showWeightsProportionally}
                      onChange={(e) =>
                        void pushSettings({
                          showWeightsProportionally: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-indigo-500"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
                    <div className="flex items-center gap-2.5">
                      {settings.soundEnabled ? (
                        <Volume2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-slate-500" />
                      )}
                      <div>
                        <p className="text-xs font-semibold text-white">Audio Maestro</p>
                        <p className="text-[11px] text-slate-400">
                          Activa o silencia todos los sonidos de la aplicación
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.soundEnabled}
                      onChange={(e) =>
                        void pushSettings({ soundEnabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-indigo-500"
                    />
                  </label>

                  {/* Sonido de la Ruleta (Tics) */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-white">Sonido al Girar (Ruleta)</p>
                        <p className="text-[11px] text-slate-400">
                          Sonido cada vez que un segmento cruza el puntero
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          void pushSettings({ spinSoundEnabled: !settings.spinSoundEnabled })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          settings.spinSoundEnabled
                            ? "bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30"
                            : "bg-rose-600/20 text-rose-300 hover:bg-rose-600/30"
                        }`}
                      >
                        {settings.spinSoundEnabled ? (
                          <>
                            <Volume2 className="h-3.5 w-3.5" /> Activo
                          </>
                        ) : (
                          <>
                            <VolumeX className="h-3.5 w-3.5" /> Silenciado
                          </>
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
                          <span>Volumen Ruleta</span>
                          <span className="font-semibold text-indigo-300">
                            {Math.round(settings.spinVolume * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(settings.spinVolume * 100)}
                          onChange={(e) =>
                            void pushSettings({ spinVolume: Number(e.target.value) / 100 })
                          }
                          className="w-full accent-indigo-500"
                        />
                      </div>

                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <label className="mb-1 block text-[11px] text-slate-400">
                            Estilo de Sonido
                          </label>
                          <select
                            value={settings.spinSoundId}
                            onChange={(e) => void pushSettings({ spinSoundId: e.target.value })}
                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none"
                          >
                            {SPIN_SOUND_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() => playTickSound(settings.spinSoundId, settings.spinVolume)}
                          className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                        >
                          Probar
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Sonido del Ganador */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-white">Sonido de Ganador</p>
                        <p className="text-[11px] text-slate-400">
                          Fanfarria o audio personalizado al anunciar al ganador
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          void pushSettings({ winnerSoundEnabled: !settings.winnerSoundEnabled })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          settings.winnerSoundEnabled
                            ? "bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30"
                            : "bg-rose-600/20 text-rose-300 hover:bg-rose-600/30"
                        }`}
                      >
                        {settings.winnerSoundEnabled ? (
                          <>
                            <Volume2 className="h-3.5 w-3.5" /> Activo
                          </>
                        ) : (
                          <>
                            <VolumeX className="h-3.5 w-3.5" /> Silenciado
                          </>
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
                          <span>Volumen Ganador</span>
                          <span className="font-semibold text-amber-300">
                            {Math.round(settings.winnerVolume * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(settings.winnerVolume * 100)}
                          onChange={(e) =>
                            void pushSettings({ winnerVolume: Number(e.target.value) / 100 })
                          }
                          className="w-full accent-amber-500"
                        />
                      </div>

                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <label className="mb-1 block text-[11px] text-slate-400">
                            Efecto de Victoria
                          </label>
                          <select
                            value={settings.winnerSoundId}
                            onChange={(e) => void pushSettings({ winnerSoundId: e.target.value })}
                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none"
                          >
                            {WINNER_SOUND_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            playWinnerFanfare(
                              settings.winnerSoundId,
                              settings.winnerVolume,
                              settings.customWinnerSound
                            )
                          }
                          className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                        >
                          Probar
                        </button>
                      </div>
                    </div>

                    {settings.winnerSoundId === "custom" && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700">
                          <Upload className="h-3.5 w-3.5" />
                          {settings.customWinnerSound ? "Cambiar Audio (MP3/WAV)" : "Subir Audio (MP3/WAV)"}
                          <input
                            type="file"
                            accept="audio/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const dataUrl = await readFileAsDataUrl(file);
                              await pushSettings({ customWinnerSound: dataUrl });
                            }}
                          />
                        </label>
                        {settings.customWinnerSound && (
                          <span className="text-[11px] text-emerald-400">
                            Audio personalizado cargado
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Sonar solo en el Proyector cuando esté abierto
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Evita doble audio (eco) si ambas ventanas están en el mismo equipo
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.soundInProjectorOnly}
                      onChange={(e) =>
                        void pushSettings({ soundInProjectorOnly: e.target.checked })
                      }
                      className="h-4 w-4 accent-indigo-500"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-white">Confeti en el Proyector</p>
                      <p className="text-[11px] text-slate-400">
                        Lanza confeti animado al revelar al ganador
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.confettiEnabled}
                      onChange={(e) =>
                        void pushSettings({ confettiEnabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-indigo-500"
                    />
                  </label>
                </div>

                {/* Reset / Restore Controls */}
                <div className="space-y-3 rounded-xl border border-rose-500/25 bg-rose-950/15 p-3.5">
                  <div>
                    <p className="text-xs font-bold text-white">
                      {tr(
                        "Reiniciar o restaurar datos",
                        "Reset or restore data",
                        "Reiniciar ou restaurar dados",
                      )}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {tr(
                        "Deja la app vacía para cargar tus propios datos o restaura todos los bancos de fábrica (250 preguntas de Trivia y 299 palabras/frases).",
                        "Clear all data to start fresh with your own lists, or restore factory defaults.",
                        "Limpe todos os dados para começar do zero ou restaure os padrões de fábrica.",
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            tr(
                              "¿Vaciar TODA la app y dejar participantes, preguntas, palabras e historial en 0?",
                              "Clear ALL data across the app (participants, questions, words, history)?",
                              "Limpar TODOS os dados do app (participantes, perguntas, palavras, histórico)?",
                            ),
                          )
                        ) {
                          void invoke("reset_all_data", { clearEmpty: true }).catch((e) =>
                            setErrorMsg(String(e)),
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/90 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {tr("Vaciar toda la app (a 0)", "Clear all data (empty)", "Limpar tudo (zerar)")}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            tr(
                              "¿Restaurar toda la app a sus valores y bancos de fábrica?",
                              "Restore the entire app to factory defaults?",
                              "Restaurar todo o app para os padrões de fábrica?",
                            ),
                          )
                        ) {
                          void invoke("reset_all_data", { clearEmpty: false }).catch((e) =>
                            setErrorMsg(String(e)),
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-600/20 px-3.5 py-2 text-xs font-bold text-indigo-200 transition hover:bg-indigo-600/30"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {tr("Restaurar todo de fábrica", "Restore all defaults", "Restaurar tudo de fábrica")}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            tr(
                              "¿Vaciar lista de participantes de Ruleta/Tómbola/Equipos?",
                              "Clear participants list?",
                              "Limpar lista de participantes?",
                            ),
                          )
                        ) {
                          void invoke("reset_game_data", { game: "entries", clearEmpty: true }).catch(
                            (e) => setErrorMsg(String(e)),
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-slate-700"
                    >
                      {tr("Vaciar participantes", "Clear participants", "Limpar participantes")}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void invoke("reset_game_data", { game: "entries", clearEmpty: false }).catch(
                          (e) => setErrorMsg(String(e)),
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                    >
                      {tr("Restaurar participantes", "Restore participants", "Restaurar participantes")}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {spin.showWinnerModal && spin.winnerLabel && (
        <WinnerModal
          winnerLabel={spin.winnerLabel}
          winnerColor={spin.winnerColor}
          round={roundCounter}
          prize={settings.prizeTitle}
          ticketNumber={spin.winnerTicketNumber}
          confettiEnabled={false}
          isProjector={false}
          onDismiss={handleDismissWinner}
        />
      )}

      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}

      {/* Mobile Bottom Navigation */}
      <nav
        className="safe-pb fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-800 bg-slate-900/95 px-2 pt-2 backdrop-blur lg:hidden"
        aria-label="Mobile navigation"
      >
        <button
          type="button"
          onClick={() => setMobileSection("stage")}
          className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
            mobileSection === "stage" ? "bg-indigo-600/20 text-indigo-300" : "text-slate-400"
          }`}
        >
          <Tv className="h-5 w-5" />
          <span>{tr("Escenario", "Stage", "Palco")}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileSection("control")}
          className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
            mobileSection === "control" ? "bg-indigo-600/20 text-indigo-300" : "text-slate-400"
          }`}
        >
          <Sliders className="h-5 w-5" />
          <span>{tr("Control", "Controls", "Controle")}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileSection("history")}
          className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
            mobileSection === "history" ? "bg-indigo-600/20 text-indigo-300" : "text-slate-400"
          }`}
        >
          <History className="h-5 w-5" />
          <span>{tr("Historial", "History", "Histórico")}</span>
        </button>
      </nav>

      <footer className="hidden border-t border-slate-800/80 bg-slate-950/80 px-5 py-2 text-center text-[11px] text-slate-400 lg:block">
        {t.shortVerse}
        <span className="mx-2 text-slate-600">•</span>
        <button
          type="button"
          onClick={() => setShowAbout(true)}
          className="font-semibold text-rose-300 hover:underline"
        >
          {t.madeBy}
        </button>
      </footer>
    </div>
  );
};
