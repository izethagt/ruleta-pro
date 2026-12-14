import { useEffect, useState } from "react";
import { AppLanguage, AppState } from "./types";
import { ControlPanel } from "./components/ControlPanel";
import { ProjectorView } from "./components/ProjectorView";
import { LandingPage } from "./components/LandingPage";
import {
  invokeBackend,
  isProjectorWindow,
  isTauriRuntime,
  subscribeStateSynced,
} from "./utils/platform";
import {
  I18nProvider,
  detectInitialLanguage,
  persistLanguageLocally,
  useI18n,
} from "./i18n";
import {
  getTriviaSampleBank,
  getWordDropSampleBank,
  isBuiltInTriviaBank,
  isBuiltInWordDropBank,
} from "./data/i18nContent";
import "./App.css";

function initialWebAppOpen(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("app") === "1";
}

function LoadingScreen() {
  const { t } = useI18n();
  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-center text-slate-400">
      <div className="text-sm font-semibold text-slate-200">{t.loading}</div>
      <p className="max-w-md text-xs italic text-slate-400">{t.shortVerse}</p>
    </div>
  );
}

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const projector = isProjectorWindow();
  const inTauri = isTauriRuntime();
  const [webAppStarted, setWebAppStarted] = useState<boolean>(
    () => inTauri || projector || initialWebAppOpen(),
  );
  const [localLang, setLocalLang] = useState<AppLanguage>(() => detectInitialLanguage());

  useEffect(() => {
    if (!webAppStarted) return;
    let active = true;

    invokeBackend<AppState>("get_app_state")
      .then((initial) => {
        if (active) {
          setState(initial);
          if (initial.settings.language) {
            setLocalLang(initial.settings.language);
          }
        }
      })
      .catch((err) => console.error("Error loading app state:", err));

    const unsubscribe = subscribeStateSynced((nextState) => {
      if (active) {
        setState(nextState);
        if (nextState.settings.language) {
          setLocalLang(nextState.settings.language);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [webAppStarted]);

  const activeLang: AppLanguage = (state?.settings.language as AppLanguage) || localLang;

  const handleSetLang = (nextLang: AppLanguage) => {
    setLocalLang(nextLang);
    persistLanguageLocally(nextLang);
    if (state) {
      void invokeBackend("update_settings", {
        settings: { ...state.settings, language: nextLang },
      }).catch((err) => console.error("Error saving language:", err));

      // Keep built-in banks synced with selected UI language without wiping custom imports
      if (isBuiltInTriviaBank(state.trivia.questions)) {
        void invokeBackend("trivia_import_questions", {
          questions: getTriviaSampleBank(nextLang),
          replace: true,
        }).catch((err) => console.error("Error syncing trivia bank:", err));
      }
      if (isBuiltInWordDropBank(state.wordDrop.bank)) {
        void invokeBackend("word_drop_import_bank", {
          entries: getWordDropSampleBank(nextLang),
          replace: true,
        }).catch((err) => console.error("Error syncing word bank:", err));
      }
    }
  };

  const handleLaunchWebApp = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("app", "1");
    window.history.replaceState({}, "", url.toString());
    setWebAppStarted(true);
  };

  return (
    <I18nProvider lang={activeLang} setLang={handleSetLang}>
      {!webAppStarted && !inTauri && !projector ? (
        <LandingPage onLaunchWebApp={handleLaunchWebApp} />
      ) : !state ? (
        <LoadingScreen />
      ) : projector ? (
        <ProjectorView state={state} />
      ) : (
        <ControlPanel state={state} />
      )}
    </I18nProvider>
  );
}

export default App;
