import React, { useState } from "react";
import { Heart, Mail, MessageSquarePlus, Share2, Check, X } from "lucide-react";
import { useI18n } from "../i18n";

interface AboutModalProps {
  onClose: () => void;
}

const SHARE_URL = "https://izethagt.github.io/ruleta-pro/";
const ISSUES_URL = "https://github.com/izethagt/ruleta-pro/issues";
const CONTACT_EMAIL = "juenvigu@gmail.com";

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <Heart className="h-6 w-6 fill-rose-400/30" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">Ruleta Pro</h2>
              <p className="text-xs font-medium text-emerald-400">{t.aboutBadge}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-amber-300">{t.aboutTitle}</h3>
            <p className="text-sm leading-relaxed text-slate-300">{t.aboutBody}</p>
          </div>

          <blockquote className="rounded-xl border border-indigo-500/25 bg-indigo-950/30 px-4 py-3 text-sm italic leading-relaxed text-slate-200">
            {t.fullVerseText}
            <footer className="mt-1.5 text-xs font-semibold not-italic text-amber-300">
              {t.fullVerseRef}
            </footer>
          </blockquote>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs leading-relaxed text-slate-300">
            {t.aboutInvite}
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Ruleta Pro - Feedback")}`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-500"
            >
              <Mail className="h-4 w-4" />
              {CONTACT_EMAIL}
            </a>

            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-100 transition hover:bg-slate-700"
            >
              <MessageSquarePlus className="h-4 w-4" />
              GitHub Issues
            </a>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/15 px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-600/25"
          >
            {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            {copied ? t.linkCopied : t.copyShareLink}
          </button>
        </div>
      </div>
    </div>
  );
};
