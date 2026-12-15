import React, { createContext, useContext } from "react";
import { Globe } from "lucide-react";
import type { AppLanguage } from "../types";
import { es, type TranslationDict } from "./es";
import { en } from "./en";
import { pt } from "./pt";

const DICTS: Record<AppLanguage, TranslationDict> = { es, en, pt };
const LANG_STORAGE_KEY = "ruleta_pro_lang";

export function detectInitialLanguage(): AppLanguage {
  if (typeof window === "undefined") return "es";
  const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  if (saved === "es" || saved === "en" || saved === "pt") return saved;
  const nav = (window.navigator.language || "es").toLowerCase();
  if (nav.startsWith("en")) return "en";
  if (nav.startsWith("pt")) return "pt";
  return "es";
}

export function persistLanguageLocally(lang: AppLanguage): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
}

interface I18nContextValue {
  lang: AppLanguage;
  t: TranslationDict;
  setLang: (lang: AppLanguage) => void;
  tr: (esText: string, enText: string, ptText: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "es",
  t: es,
  setLang: () => {},
  tr: (esText) => esText,
});

export const I18nProvider: React.FC<{
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  children: React.ReactNode;
}> = ({ lang, setLang, children }) => {
  const safeLang: AppLanguage = DICTS[lang] ? lang : "es";
  const tr = (esText: string, enText: string, ptText: string) =>
    safeLang === "en" ? enText : safeLang === "pt" ? ptText : esText;
  return (
    <I18nContext.Provider value={{ lang: safeLang, t: DICTS[safeLang], setLang, tr }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export const LanguageSwitcher: React.FC<{
  compact?: boolean;
}> = ({ compact = false }) => {
  const { lang, setLang } = useI18n();
  const options: Array<{ code: AppLanguage; label: string }> = [
    { code: "es", label: "ES" },
    { code: "en", label: "EN" },
    { code: "pt", label: "PT" },
  ];

  return (
    <div
      className={`inline-flex items-center gap-0.5 rounded-xl border border-slate-700 bg-slate-900/90 ${
        compact ? "p-0.5" : "p-1"
      }`}
      role="group"
      aria-label="Language"
    >
      <Globe className={`ml-1.5 mr-0.5 text-slate-400 ${compact ? "h-3 w-3" : "h-3.5 w-3.5"}`} />
      {options.map((opt) => (
        <button
          key={opt.code}
          type="button"
          onClick={() => setLang(opt.code)}
          className={`rounded-lg font-bold transition ${
            compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-[11px]"
          } ${
            lang === opt.code
              ? "bg-indigo-600 text-white"
              : "text-slate-400 hover:text-white"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
};
