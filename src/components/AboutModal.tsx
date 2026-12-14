import React, { useState } from "react";
import { Heart, Mail, MessageSquarePlus, Share2, Check, X } from "lucide-react";

interface AboutModalProps {
  onClose: () => void;
}

const SHARE_URL = "https://izethagt.github.io/ruleta-pro/";
const ISSUES_URL = "https://github.com/izethagt/ruleta-pro/issues";
const CONTACT_EMAIL = "juenvigu@gmail.com";

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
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
              <p className="text-xs font-medium text-emerald-400">
                100% Gratuito • v0.1.1 • por JVillatoro
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-amber-300">
              Hecho para servir, gratuito para bendecir.
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              Esta herramienta ha sido creada y distribuida libremente para apoyar las
              actividades y convivencia de nuestras iglesias y congregaciones.
            </p>
          </div>

          <blockquote className="rounded-xl border border-indigo-500/25 bg-indigo-950/30 px-4 py-3 text-sm italic leading-relaxed text-slate-200">
            «¡Den tan gratuitamente como han recibido! Trabajen de buena gana en todo lo que
            hagan, como si fuera para el Señor y no para la gente.»
            <footer className="mt-1.5 text-xs font-semibold not-italic text-amber-300">
              — Mateo 10:8; Colosenses 3:23 (NTV)
            </footer>
          </blockquote>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs leading-relaxed text-slate-300">
            ¿Tienes comentarios, sugerencias de nuevos juegos o simplemente quieres contarnos
            cómo la están usando en tu iglesia o grupo? ¡Nos encantaría escucharte!
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Ruleta Pro - Comentarios / Sugerencias")}`}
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
            {copied ? "¡Enlace copiado para compartir!" : "Copiar enlace de Ruleta Pro para compartir"}
          </button>
        </div>
      </div>
    </div>
  );
};
