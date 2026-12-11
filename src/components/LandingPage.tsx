import React, { useEffect, useState } from "react";
import {
  Download,
  Globe,
  Monitor,
  Sparkles,
  Tv,
  Users,
  BookOpen,
  Gamepad2,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

interface ReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface LatestRelease {
  tag_name: string;
  html_url: string;
  assets: ReleaseAsset[];
}

type DetectedOS = "windows" | "mac" | "linux" | "other";

function detectClientOS(): DetectedOS {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("win")) return "windows";
  if (ua.includes("mac")) return "mac";
  if (ua.includes("linux") && !ua.includes("android")) return "linux";
  return "other";
}

function formatMB(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface LandingPageProps {
  onLaunchWebApp: () => void;
}

const RELEASES_PAGE = "https://github.com/izethagt/ruleta-pro/releases/latest";

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunchWebApp }) => {
  const [release, setRelease] = useState<LatestRelease | null>(null);
  const clientOS = detectClientOS();

  useEffect(() => {
    let active = true;
    fetch("https://api.github.com/repos/izethagt/ruleta-pro/releases/latest")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LatestRelease | null) => {
        if (active && data && Array.isArray(data.assets)) {
          setRelease(data);
        }
      })
      .catch(() => {
        // Fallback to releases page link
      });
    return () => {
      active = false;
    };
  }, []);

  const assets = release?.assets || [];
  const winSetup = assets.find((a) => /setup\.exe$/i.test(a.name));
  const winMsi = assets.find((a) => /\.msi$/i.test(a.name));
  const macArm = assets.find((a) => /aarch64.*\.dmg$/i.test(a.name));
  const macIntel = assets.find((a) => /x64.*\.dmg$/i.test(a.name) || /x86_64.*\.dmg$/i.test(a.name));
  const linuxAppImage = assets.find((a) => /\.AppImage$/i.test(a.name));
  const linuxDeb = assets.find((a) => /\.deb$/i.test(a.name));

  const primaryDownload = (() => {
    if (clientOS === "windows" && (winSetup || winMsi)) {
      return {
        label: "Descargar para Windows (.exe)",
        url: (winSetup || winMsi)!.browser_download_url,
      };
    }
    if (clientOS === "mac" && (macArm || macIntel)) {
      return {
        label: "Descargar para macOS (.dmg)",
        url: (macArm || macIntel)!.browser_download_url,
      };
    }
    if (clientOS === "linux" && (linuxAppImage || linuxDeb)) {
      return {
        label: "Descargar para Linux",
        url: (linuxAppImage || linuxDeb)!.browser_download_url,
      };
    }
    return {
      label: "Descargar App de Escritorio",
      url: release?.html_url || RELEASES_PAGE,
    };
  })();

  const features = [
    {
      icon: <Tv className="h-5 w-5 text-sky-400" />,
      title: "Modo Presentador + Proyector",
      desc: "Controla el sorteo desde tu laptop mientras el proyector o TV muestra solo las animaciones y el Modo Cortina.",
    },
    {
      icon: <Sparkles className="h-5 w-5 text-amber-400" />,
      title: "Ruleta, Tómbola y Rifa",
      desc: "Sorteos visuales personalizables con tu logo, colores, sonidos configurables y rifa por turnos ganadores.",
    },
    {
      icon: <BookOpen className="h-5 w-5 text-emerald-400" />,
      title: "Lotería Bíblica y Tradicional",
      desc: "54 cartas ilustradas con citas bíblicas o versos tradicionales, voz automática (TTS), cartones imprimibles y verificador.",
    },
    {
      icon: <Gamepad2 className="h-5 w-5 text-pink-400" />,
      title: "¡Aguas! / Pastelazo",
      desc: "Alternativa sana al ahorcado con videos 3D animados (globo de agua, harina, pastelazo y victoria).",
    },
    {
      icon: <CheckCircle2 className="h-5 w-5 text-violet-400" />,
      title: "Bingo 75/90 y Trivia Bíblica",
      desc: "Cartones de Bingo imprimibles con verificador, más trivia cronometrada con marcador por equipos.",
    },
    {
      icon: <Users className="h-5 w-5 text-cyan-400" />,
      title: "Equipos y Torneos",
      desc: "Arma equipos aleatorios al instante y gestiona llaves eliminatorias proyectadas en vivo.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500/40">
      {/* Hero */}
      <header className="relative overflow-hidden border-b border-slate-800/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/60 via-slate-950 to-slate-950">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <div className="flex flex-col items-center text-center">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              100% Gratuito para Iglesias, Ministerios y Equipos •{" "}
              {release?.tag_name || "v0.1.1"}
            </span>

            <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              Ruleta Pro
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-slate-300 sm:text-xl">
              Suite interactiva de sorteos, Lotería Bíblica, Bingo, Trivia y ¡Aguas!/Pastelazo
              con pantalla de proyector en vivo.
            </p>

            <blockquote className="mt-6 max-w-xl rounded-xl border border-slate-800 bg-slate-900/60 px-5 py-3 text-sm italic text-slate-300">
              “El corazón alegre constituye buen remedio...” —{" "}
              <span className="font-semibold not-italic text-amber-300">
                Proverbios 17:22 (RVR1960)
              </span>
            </blockquote>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={onLaunchWebApp}
                className="inline-flex items-center gap-2.5 rounded-xl bg-emerald-600 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500 active:scale-[0.98]"
              >
                <Globe className="h-5 w-5" />
                Usar ahora en el Navegador (Sin instalar)
              </button>

              <a
                href={primaryDownload.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 rounded-xl border border-indigo-500/50 bg-indigo-600/20 px-6 py-3.5 text-base font-bold text-indigo-200 transition hover:bg-indigo-600/30"
              >
                <Download className="h-5 w-5" />
                {primaryDownload.label}
              </a>
            </div>

            <p className="mt-4 text-xs text-slate-400">
              ¿Usarás doble pantalla o proyector sin internet? Descarga la app de escritorio.
              ¿Quieres probarlo o jugar ya mismo? Ábrelo directo en el navegador.
            </p>
          </div>
        </div>
      </header>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">
          Todo lo que necesitas para tus reuniones y eventos
        </h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-slate-700"
            >
              <div className="mb-3 inline-flex rounded-xl bg-slate-800/80 p-2.5">
                {f.icon}
              </div>
              <h3 className="text-base font-bold text-white">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Downloads matrix */}
      <section className="border-t border-slate-800/80 bg-slate-900/30">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <div className="flex flex-col items-center text-center">
            <Monitor className="h-8 w-8 text-indigo-400" />
            <h2 className="mt-3 text-2xl font-bold text-white">
              Descargas Oficiales ({release?.tag_name || "Última Versión"})
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              Instaladores nativos para Windows, macOS (Apple Silicon e Intel) y Linux,
              compilados automáticamente desde el repositorio oficial.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {/* Windows */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="text-base font-bold text-white">Windows (64-bit)</h3>
              <p className="mt-1 text-xs text-slate-400">Windows 10 / 11</p>
              <div className="mt-4 flex flex-col gap-2">
                {winSetup ? (
                  <a
                    href={winSetup.browser_download_url}
                    className="flex items-center justify-between rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <span>Instalador .exe</span>
                    <span className="opacity-80">{formatMB(winSetup.size)}</span>
                  </a>
                ) : null}
                {winMsi ? (
                  <a
                    href={winMsi.browser_download_url}
                    className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    <span>Paquete .msi</span>
                    <span className="opacity-80">{formatMB(winMsi.size)}</span>
                  </a>
                ) : null}
                {!winSetup && !winMsi && (
                  <a
                    href={RELEASES_PAGE}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    Ver en GitHub Releases <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* macOS */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="text-base font-bold text-white">macOS</h3>
              <p className="mt-1 text-xs text-slate-400">Apple Silicon (M1–M4) e Intel</p>
              <div className="mt-4 flex flex-col gap-2">
                {macArm ? (
                  <a
                    href={macArm.browser_download_url}
                    className="flex items-center justify-between rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <span>Mac M1/M2/M3/M4 (.dmg)</span>
                    <span className="opacity-80">{formatMB(macArm.size)}</span>
                  </a>
                ) : null}
                {macIntel ? (
                  <a
                    href={macIntel.browser_download_url}
                    className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    <span>Mac Intel x64 (.dmg)</span>
                    <span className="opacity-80">{formatMB(macIntel.size)}</span>
                  </a>
                ) : null}
                {!macArm && !macIntel && (
                  <a
                    href={RELEASES_PAGE}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    Ver en GitHub Releases <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Linux */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="text-base font-bold text-white">Linux (64-bit)</h3>
              <p className="mt-1 text-xs text-slate-400">Ubuntu, Debian, Fedora y más</p>
              <div className="mt-4 flex flex-col gap-2">
                {linuxAppImage ? (
                  <a
                    href={linuxAppImage.browser_download_url}
                    className="flex items-center justify-between rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <span>Portable .AppImage</span>
                    <span className="opacity-80">{formatMB(linuxAppImage.size)}</span>
                  </a>
                ) : null}
                {linuxDeb ? (
                  <a
                    href={linuxDeb.browser_download_url}
                    className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    <span>Paquete .deb</span>
                    <span className="opacity-80">{formatMB(linuxDeb.size)}</span>
                  </a>
                ) : null}
                {!linuxAppImage && !linuxDeb && (
                  <a
                    href={RELEASES_PAGE}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    Ver en GitHub Releases <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-slate-500">
            “Y todo lo que hagáis, hacedlo de corazón, como para el Señor y no para los hombres.” — Colosenses 3:23
          </p>
        </div>
      </section>
    </div>
  );
};
