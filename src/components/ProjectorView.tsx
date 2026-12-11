import React, { useEffect, useRef, useState } from "react";
import { invokeBackend as invoke, isTauriRuntime } from "../utils/platform";
import { Maximize2, Minimize2, Sparkles, X } from "lucide-react";
import { AppState } from "../types";
import { RouletteWheel } from "./RouletteWheel";
import { TombolaStage } from "./TombolaStage";
import { BingoStage } from "./BingoStage";
import { LoteriaStage } from "./LoteriaStage";
import { RaffleStage } from "./RaffleStage";
import { TriviaStage } from "./TriviaStage";
import { WordDropStage } from "./WordDropStage";
import { BracketStage } from "./BracketStage";
import { WinnerModal } from "./WinnerModal";
import { playWinnerFanfare } from "../utils/audio";

interface ProjectorViewProps {
  state: AppState;
}

export const ProjectorView: React.FC<ProjectorViewProps> = ({ state }) => {
  const { settings, entries, spin, curtainMode, roundCounter } = state;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lastModalSpinIdRef = useRef<number>(0);

  useEffect(() => {
    if (
      spin.showWinnerModal &&
      spin.spinId !== lastModalSpinIdRef.current
    ) {
      lastModalSpinIdRef.current = spin.spinId;
      if (settings.soundEnabled && settings.winnerSoundEnabled) {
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
    settings.soundEnabled,
    settings.winnerSoundEnabled,
    settings.winnerSoundId,
    settings.winnerVolume,
    settings.customWinnerSound,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
        void invoke("toggle_projector_fullscreen", { fullscreen: false });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleToggleFullscreen = async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    await invoke("toggle_projector_fullscreen", { fullscreen: next });
  };

  const handleClose = async () => {
    await invoke("close_projector");
    if (!isTauriRuntime()) {
      window.close();
    }
  };

  const handleSpinComplete = (spinId: number) => {
    void invoke("finish_spin", { spinId });
  };

  const backgroundStyleObj: React.CSSProperties = (() => {
    if (settings.backgroundStyle === "custom-image" && settings.backgroundImage) {
      return {
        backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.45), rgba(15, 23, 42, 0.45)), url(${settings.backgroundImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      };
    }
    if (settings.backgroundStyle === "custom-color") {
      return { backgroundColor: settings.backgroundColor };
    }
    if (settings.backgroundStyle === "light-clean") {
      return {
        background: "radial-gradient(circle at center, #ffffff 0%, #e2e8f0 100%)",
      };
    }
    if (settings.backgroundStyle === "midnight") {
      return {
        background: "linear-gradient(135deg, #020617 0%, #1e1b4b 50%, #0f172a 100%)",
      };
    }
    return {
      background: "radial-gradient(circle at center, #1e293b 0%, #090d16 100%)",
    };
  })();

  const isLightBg = settings.backgroundStyle === "light-clean";

  return (
    <div
      style={backgroundStyleObj}
      className={`group relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden p-6 transition-colors duration-500 ${
        isLightBg ? "text-slate-900" : "text-white"
      }`}
    >
      {/* Hover-only window controls for convenience */}
      <div className="fixed top-4 right-4 z-40 flex items-center gap-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        <button
          onClick={handleToggleFullscreen}
          title={isFullscreen ? "Salir de pantalla completa (Esc)" : "Pantalla completa"}
          className="rounded-xl bg-slate-900/70 p-2.5 text-white backdrop-blur-md transition hover:bg-slate-800"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
        <button
          onClick={handleClose}
          title="Cerrar proyector"
          className="rounded-xl bg-rose-600/80 p-2.5 text-white backdrop-blur-md transition hover:bg-rose-500"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {curtainMode ? (
        <div className="flex max-w-3xl flex-col items-center text-center animate-fadeIn">
          {settings.centerLogo ? (
            <img
              src={settings.centerLogo}
              alt="Logo"
              className="mb-8 h-56 w-56 rounded-3xl border-4 border-white/15 bg-white/5 object-contain p-3 shadow-2xl sm:h-72 sm:w-72"
            />
          ) : (
            <div className="mb-8 flex h-28 w-28 items-center justify-center rounded-3xl bg-indigo-500/20 text-indigo-400 shadow-xl ring-1 ring-white/15">
              <Sparkles className="h-14 w-14" />
            </div>
          )}
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            {settings.curtainTitle || "Próximo sorteo en breve..."}
          </h1>
          <p
            className={`mt-4 text-xl font-medium ${
              isLightBg ? "text-slate-600" : "text-slate-300"
            }`}
          >
            {settings.curtainSubtitle || "Prepárate para participar"}
          </p>
        </div>
      ) : (
        <>
          {(settings.title || settings.prizeTitle) && (
            <div className="mb-4 text-center">
              {settings.title && (
                <h1 className="text-3xl font-extrabold tracking-tight drop-shadow sm:text-4xl">
                  {settings.title}
                </h1>
              )}
              {settings.prizeTitle && (
                <p className="mt-2 inline-block rounded-full bg-amber-400/20 px-4 py-1 text-sm font-bold text-amber-300 ring-1 ring-amber-400/30">
                  {settings.prizeTitle}
                </p>
              )}
            </div>
          )}

          <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
            {settings.drawMode === "raffle" ? (
              <RaffleStage
                raffle={state.raffle}
                prizeTitle={settings.prizeTitle}
                isProjector={true}
                shouldPlaySpinSound={settings.soundEnabled && settings.spinSoundEnabled}
                shouldPlayWinnerSound={settings.soundEnabled && settings.winnerSoundEnabled}
                spinSoundId={settings.spinSoundId}
                spinVolume={settings.spinVolume}
                winnerSoundId={settings.winnerSoundId}
                winnerVolume={settings.winnerVolume}
                customWinnerSound={settings.customWinnerSound}
                confettiEnabled={settings.confettiEnabled}
                onDrawComplete={(drawId) => void invoke("raffle_finish_draw", { drawId })}
              />
            ) : settings.drawMode === "bingo" ? (
              <BingoStage
                bingo={state.bingo}
                shouldPlayAudio={settings.soundEnabled && settings.spinSoundEnabled}
                volume={settings.spinVolume}
              />
            ) : settings.drawMode === "loteria" ? (
              <LoteriaStage
                loteria={state.loteria}
                shouldPlayAudio={settings.soundEnabled && settings.spinSoundEnabled}
                volume={settings.spinVolume}
              />
            ) : settings.drawMode === "trivia" ? (
              <TriviaStage trivia={state.trivia} />
            ) : settings.drawMode === "word_drop" ? (
              <WordDropStage
                wordDrop={state.wordDrop}
                isProjector={true}
                shouldPlayAudio={settings.soundEnabled && settings.spinSoundEnabled}
                confettiEnabled={settings.confettiEnabled}
              />
            ) : settings.drawMode === "bracket" ? (
              <BracketStage
                bracket={state.bracket}
                isProjector={true}
                confettiEnabled={settings.confettiEnabled}
              />
            ) : settings.drawMode === "tombola" ? (
              <TombolaStage
                entries={entries}
                spin={spin}
                style={settings.tombolaStyle}
                proportionalWeights={settings.showWeightsProportionally}
                showTicketNumbers={settings.showTicketNumbers}
                centerLogo={settings.centerLogo}
                shouldPlaySound={settings.soundEnabled && settings.spinSoundEnabled}
                spinSoundId={settings.spinSoundId}
                spinVolume={settings.spinVolume}
                onSpinComplete={handleSpinComplete}
              />
            ) : (
              <RouletteWheel
                entries={entries}
                spin={spin}
                proportionalWeights={settings.showWeightsProportionally}
                centerLogo={settings.centerLogo}
                shouldPlaySound={settings.soundEnabled && settings.spinSoundEnabled}
                spinSoundId={settings.spinSoundId}
                spinVolume={settings.spinVolume}
                onSpinComplete={handleSpinComplete}
              />
            )}
          </div>
        </>
      )}

      {spin.showWinnerModal && spin.winnerLabel && (
        <WinnerModal
          winnerLabel={spin.winnerLabel}
          winnerColor={spin.winnerColor}
          round={roundCounter}
          prize={settings.prizeTitle}
          ticketNumber={spin.winnerTicketNumber}
          confettiEnabled={settings.confettiEnabled}
          isProjector={true}
        />
      )}
    </div>
  );
};
