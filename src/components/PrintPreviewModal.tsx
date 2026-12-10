import React from "react";
import { Printer, X } from "lucide-react";
import { BingoBoard, LoteriaBoard, LoteriaCard } from "../types";
import { getLoteriaCardImage } from "./LoteriaStage";

interface PrintPreviewModalProps {
  title: string;
  eventTitle?: string;
  centerLogo?: string | null;
  bingoBoards?: BingoBoard[];
  loteriaBoards?: LoteriaBoard[];
  loteriaDeck?: LoteriaCard[];
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  title,
  eventTitle,
  centerLogo,
  bingoBoards,
  loteriaBoards,
  loteriaDeck = [],
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-sm">
      {/* Toolbar */}
      <div className="no-print flex items-center justify-between border-b border-slate-800 bg-slate-900 px-5 py-3 text-white">
        <div>
          <h2 className="text-sm font-bold">{title}</h2>
          <p className="text-xs text-slate-400">
            Usa "Imprimir / Guardar PDF" para enviar a tu impresora o guardar en PDF
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            <Printer className="h-4 w-4" />
            Imprimir / Guardar PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
            Cerrar
          </button>
        </div>
      </div>

      {/* Scrollable Preview */}
      <div className="min-h-0 flex-1 overflow-y-auto bg-slate-800/60 p-6">
        <div
          id="printable-boards-area"
          className="mx-auto grid max-w-4xl grid-cols-1 gap-4 rounded-2xl bg-white p-6 text-slate-900 shadow-2xl sm:grid-cols-2"
        >
          {bingoBoards?.map((b) => (
            <div
              key={b.id}
              className="relative break-inside-avoid overflow-hidden rounded-xl border-2 border-slate-900 p-3"
            >
              {centerLogo && (
                <img
                  src={centerLogo}
                  alt=""
                  className="pointer-events-none absolute inset-0 m-auto h-40 w-40 object-contain opacity-15"
                />
              )}
              <div className="relative z-10 mb-2 flex items-center justify-between gap-2 text-sm font-black">
                <div className="flex items-center gap-1.5">
                  {centerLogo && (
                    <img
                      src={centerLogo}
                      alt="Logo"
                      className="h-6 w-6 rounded object-contain"
                    />
                  )}
                  <span>{eventTitle ? `${eventTitle} · ` : ""}BINGO {b.variant}</span>
                </div>
                <span>Cartón #{b.id}</span>
              </div>
              {b.variant === "90" ? (
                <div className="relative z-10 grid grid-cols-9 border border-slate-700">
                  {b.grid.map((val, idx) => (
                    <div
                      key={idx}
                      className={`border border-slate-400 py-2 text-center text-xs font-bold ${
                        val === 0 ? "bg-slate-200/85" : "bg-white/80"
                      }`}
                    >
                      {val === 0 ? "" : val}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="relative z-10">
                  <div className="grid grid-cols-5 bg-slate-900 text-center text-xs font-black text-white">
                    {["B", "I", "N", "G", "O"].map((l) => (
                      <div key={l} className="py-1.5">
                        {l}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-5 border border-slate-700">
                    {b.grid.map((val, idx) => (
                      <div
                        key={idx}
                        className={`border border-slate-400 py-2.5 text-center text-sm font-bold ${
                          val === 0 ? "bg-amber-100/90 text-amber-800" : "bg-white/80"
                        }`}
                      >
                        {val === 0 ? "LIBRE" : val}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {loteriaBoards?.map((b) => (
            <div
              key={b.id}
              className="relative break-inside-avoid overflow-hidden rounded-xl border-2 border-slate-900 p-3"
            >
              {centerLogo && (
                <img
                  src={centerLogo}
                  alt=""
                  className="pointer-events-none absolute inset-0 m-auto h-48 w-48 object-contain opacity-15"
                />
              )}
              <div className="relative z-10 mb-2 flex items-center justify-between gap-2 text-sm font-black">
                <div className="flex items-center gap-1.5">
                  {centerLogo && (
                    <img
                      src={centerLogo}
                      alt="Logo"
                      className="h-6 w-6 rounded object-contain"
                    />
                  )}
                  <span>{eventTitle ? `${eventTitle} · ` : ""}LOTERÍA</span>
                </div>
                <span>Tabla #{b.id}</span>
              </div>
              <div className="relative z-10 grid grid-cols-4 gap-1 border border-slate-700 bg-slate-100/80 p-1">
                {b.cards.map((num, idx) => {
                  const card = loteriaDeck.find((c) => c.number === num);
                  const imgSrc = card ? getLoteriaCardImage(card) : null;
                  return (
                    <div
                      key={`${num}-${idx}`}
                      className="flex flex-col items-center justify-center border border-slate-300 bg-white/90 p-1 text-center"
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={card?.name ?? `#${num}`}
                          className="h-20 w-16 object-contain"
                        />
                      ) : (
                        <div className="py-4 text-xs font-bold">
                          #{num}
                          <div>{card?.name ?? ""}</div>
                        </div>
                      )}
                    </div>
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
