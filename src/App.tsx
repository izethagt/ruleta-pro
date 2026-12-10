import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { AppState } from "./types";
import { ControlPanel } from "./components/ControlPanel";
import { ProjectorView } from "./components/ProjectorView";
import "./App.css";

function isProjectorWindow(): boolean {
  const params = new URLSearchParams(window.location.search);
  if (params.get("view") === "projector") return true;
  try {
    return getCurrentWebviewWindow().label === "projector";
  } catch {
    return false;
  }
}

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const projector = isProjectorWindow();

  useEffect(() => {
    let active = true;

    invoke<AppState>("get_app_state")
      .then((initial) => {
        if (active) setState(initial);
      })
      .catch((err) => console.error("Error loading app state:", err));

    const unlistenPromise = listen<AppState>("state-synced", (event) => {
      if (active) setState(event.payload);
    });

    return () => {
      active = false;
      void unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  if (!state) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-sm text-slate-400">
        Cargando Ruleta Pro...
      </div>
    );
  }

  return projector ? <ProjectorView state={state} /> : <ControlPanel state={state} />;
}

export default App;
