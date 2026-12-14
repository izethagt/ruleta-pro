import { useEffect, useState } from "react";
import { AppState } from "./types";
import { ControlPanel } from "./components/ControlPanel";
import { ProjectorView } from "./components/ProjectorView";
import { LandingPage } from "./components/LandingPage";
import {
  invokeBackend,
  isProjectorWindow,
  isTauriRuntime,
  subscribeStateSynced,
} from "./utils/platform";
import "./App.css";

function initialWebAppOpen(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("app") === "1";
}

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const projector = isProjectorWindow();
  const inTauri = isTauriRuntime();
  const [webAppStarted, setWebAppStarted] = useState<boolean>(
    () => inTauri || projector || initialWebAppOpen(),
  );

  useEffect(() => {
    if (!webAppStarted) return;
    let active = true;

    invokeBackend<AppState>("get_app_state")
      .then((initial) => {
        if (active) setState(initial);
      })
      .catch((err) => console.error("Error loading app state:", err));

    const unsubscribe = subscribeStateSynced((nextState) => {
      if (active) setState(nextState);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [webAppStarted]);

  const handleLaunchWebApp = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("app", "1");
    window.history.replaceState({}, "", url.toString());
    setWebAppStarted(true);
  };

  if (!webAppStarted && !inTauri && !projector) {
    return <LandingPage onLaunchWebApp={handleLaunchWebApp} />;
  }

  if (!state) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-center text-slate-400">
        <div className="text-sm font-semibold text-slate-200">Cargando Ruleta Pro...</div>
        <p className="max-w-md text-xs italic text-slate-400">
          «¡Den tan gratuitamente como han recibido! Trabajen de buena gana en todo lo que hagan, como si fuera para el Señor...» —{" "}
          <span className="font-semibold not-italic text-amber-300">Mt. 10:8 | Col. 3:23 (NTV)</span>
        </p>
      </div>
    );
  }

  return projector ? <ProjectorView state={state} /> : <ControlPanel state={state} />;
}

export default App;
