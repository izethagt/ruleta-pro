import React, { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import { LoteriaCard, LoteriaState, LoteriaVerseStyle } from "../types";
import { playBallDropSound, speakAnnouncement } from "../utils/audio";
import { assetUrl } from "../utils/platform";

const DEFAULT_LOTERIA_IMAGES: Record<number, string> = {
  1: "/loteria/01_El_Gallo.png",
  2: "/loteria/02_El_Diablito.png",
  3: "/loteria/03_La_Dama.png",
  4: "/loteria/04_El_Catrin.png",
  5: "/loteria/05_El_Paraguas.png",
  6: "/loteria/06_La_Sirena.png",
  7: "/loteria/07_La_Escalera.png",
  8: "/loteria/08_La_Botella.png",
  9: "/loteria/09_El_Barril.png",
  10: "/loteria/10_El_Arbol.png",
  11: "/loteria/11_El_Melon.png",
  12: "/loteria/12_El_Valiente.png",
  13: "/loteria/13_El_Gorrito.png",
  14: "/loteria/14_La_Muerte.png",
  15: "/loteria/15_La_Pera.png",
  16: "/loteria/16_La_Bandera.png",
  17: "/loteria/17_El_Bandolon.png",
  18: "/loteria/18_El_Violoncello.png",
  19: "/loteria/19_La_Garza.png",
  20: "/loteria/20_El_Pajaro.png",
  21: "/loteria/21_La_Mano.png",
  22: "/loteria/22_La_Bota.png",
  23: "/loteria/23_La_Luna.png",
  24: "/loteria/24_El_Cotorro.png",
  25: "/loteria/25_El_Borracho.png",
  26: "/loteria/26_El_Negrito.png",
  27: "/loteria/27_El_Corazon.png",
  28: "/loteria/28_La_Sandia.png",
  29: "/loteria/29_El_Tambor.png",
  30: "/loteria/30_El_Camaron.png",
  31: "/loteria/31_Las_Jaras.png",
  32: "/loteria/32_El_Musico.png",
  33: "/loteria/33_La_Arana.png",
  34: "/loteria/34_El_Soldado.png",
  35: "/loteria/35_La_Estrella.png",
  36: "/loteria/36_El_Cazo.png",
  37: "/loteria/37_El_Mundo.png",
  38: "/loteria/38_El_Apache.png",
  39: "/loteria/39_El_Nopal.png",
  40: "/loteria/40_El_Alacran.png",
  41: "/loteria/41_La_Rosa.png",
  42: "/loteria/42_La_Calavera.png",
  43: "/loteria/43_La_Campana.png",
  44: "/loteria/44_El_Cantarito.png",
  45: "/loteria/45_El_Venado.png",
  46: "/loteria/46_El_Sol.png",
  47: "/loteria/47_La_Corona.png",
  48: "/loteria/48_La_Chalupa.png",
  49: "/loteria/49_El_Pino.png",
  50: "/loteria/50_El_Pescado.png",
  51: "/loteria/51_La_Palma.png",
  52: "/loteria/52_La_Maceta.png",
  53: "/loteria/53_El_Arpa.png",
  54: "/loteria/54_La_Rana.png",
};

const DEFAULT_BIBLICAL_IMAGES: Record<number, string> = {
  1: "/loteria_biblica/01_Adan_y_Eva.png",
  2: "/loteria_biblica/02_El_Arca_de_Noe.png",
  3: "/loteria_biblica/03_La_Paloma.png",
  4: "/loteria_biblica/04_El_Arcoiris.png",
  5: "/loteria_biblica/05_Abraham.png",
  6: "/loteria_biblica/06_Jose_el_Sonador.png",
  7: "/loteria_biblica/07_Moises.png",
  8: "/loteria_biblica/08_La_Zarza_Ardiente.png",
  9: "/loteria_biblica/09_Las_Tablas_de_la_Ley.png",
  10: "/loteria_biblica/10_Sanson.png",
  11: "/loteria_biblica/11_Rut.png",
  12: "/loteria_biblica/12_El_Rey_David.png",
  13: "/loteria_biblica/13_Goliat.png",
  14: "/loteria_biblica/14_El_Rey_Salomon.png",
  15: "/loteria_biblica/15_Jonas.png",
  16: "/loteria_biblica/16_La_Ballena.png",
  17: "/loteria_biblica/17_Daniel.png",
  18: "/loteria_biblica/18_La_Reina_Ester.png",
  19: "/loteria_biblica/19_El_Nino_Jesus.png",
  20: "/loteria_biblica/20_Maria_Madre_de_Jesus.png",
  21: "/loteria_biblica/21_Jose_de_Nazaret.png",
  22: "/loteria_biblica/22_El_Angel_Gabriel.png",
  23: "/loteria_biblica/23_La_Estrella_de_Belen.png",
  24: "/loteria_biblica/24_Los_Reyes_Magos.png",
  25: "/loteria_biblica/25_Los_Pastores.png",
  26: "/loteria_biblica/26_Juan_el_Bautista.png",
  27: "/loteria_biblica/27_Jesus_el_Buen_Pastor.png",
  28: "/loteria_biblica/28_El_Apostol_Pedro.png",
  29: "/loteria_biblica/29_El_Apostol_Pablo.png",
  30: "/loteria_biblica/30_Zaqueo.png",
  31: "/loteria_biblica/31_El_Buen_Samaritano.png",
  32: "/loteria_biblica/32_Marta_y_Maria.png",
  33: "/loteria_biblica/33_Lazaro.png",
  34: "/loteria_biblica/34_La_Samaritana.png",
  35: "/loteria_biblica/35_El_Hijo_Prodigo.png",
  36: "/loteria_biblica/36_Los_Ninos_con_Jesus.png",
  37: "/loteria_biblica/37_La_Oveja_Perdida.png",
  38: "/loteria_biblica/38_Los_Panes_y_los_Peces.png",
  39: "/loteria_biblica/39_La_Semilla_de_Mostaza.png",
  40: "/loteria_biblica/40_La_Vid_y_los_Sarmientos.png",
  41: "/loteria_biblica/41_El_Lirio_del_Campo.png",
  42: "/loteria_biblica/42_La_Lampara_de_Aceite.png",
  43: "/loteria_biblica/43_La_Perla_Preciosa.png",
  44: "/loteria_biblica/44_El_Tesoro_Escondido.png",
  45: "/loteria_biblica/45_La_Casa_sobre_la_Roca.png",
  46: "/loteria_biblica/46_El_Pozo_de_Agua.png",
  47: "/loteria_biblica/47_El_Pan_y_el_Vino.png",
  48: "/loteria_biblica/48_La_Cruz.png",
  49: "/loteria_biblica/49_La_Corona_de_Gloria.png",
  50: "/loteria_biblica/50_El_Arpa_de_David.png",
  51: "/loteria_biblica/51_La_Trompeta.png",
  52: "/loteria_biblica/52_La_Biblia.png",
  53: "/loteria_biblica/53_El_Corazon.png",
  54: "/loteria_biblica/54_La_Iglesia.png",
};

export function getLoteriaCardImage(card: LoteriaCard): string | null {
  if (card.imageData) return card.imageData;
  if (card.id.startsWith("bib-")) {
    const raw = DEFAULT_BIBLICAL_IMAGES[card.number];
    return raw ? assetUrl(raw) : null;
  }
  if (card.id.startsWith("lot-")) {
    const raw = DEFAULT_LOTERIA_IMAGES[card.number];
    return raw ? assetUrl(raw) : null;
  }
  return null;
}

interface LoteriaStageProps {
  loteria: LoteriaState;
  isPreview?: boolean;
  shouldPlayAudio?: boolean;
  volume?: number;
}

function getActiveVerse(
  card: LoteriaCard,
  verseStyle?: LoteriaVerseStyle
): string {
  if (verseStyle === "comic" && card.comicVerse) {
    return card.comicVerse;
  }
  if (verseStyle === "chapin1" && card.chapinVerse1) {
    return card.chapinVerse1;
  }
  if (verseStyle === "chapin2" && card.chapinVerse2) {
    return card.chapinVerse2;
  }
  if (verseStyle === "both") {
    const extra = card.chapinVerse1 || card.comicVerse;
    return extra ? `${card.verse} — ${extra}` : card.verse;
  }
  return card.verse;
}

export const LoteriaStage: React.FC<LoteriaStageProps> = ({
  loteria,
  isPreview = false,
  shouldPlayAudio = false,
  volume = 0.8,
}) => {
  const lastCountRef = useRef<number>(
    loteria.variant === "cards" ? loteria.drawnIndices.length : loteria.drawnNumbers.length
  );

  useEffect(() => {
    const count =
      loteria.variant === "cards" ? loteria.drawnIndices.length : loteria.drawnNumbers.length;

    if (count > lastCountRef.current) {
      lastCountRef.current = count;
      if (shouldPlayAudio) {
        playBallDropSound(volume);
        if (loteria.voiceEnabled) {
          if (loteria.variant === "cards" && loteria.currentCardIndex != null) {
            const card = loteria.deck[loteria.currentCardIndex];
            if (card) {
              const phrase = getActiveVerse(card, loteria.verseStyle);
              speakAnnouncement(phrase ? `${card.name}. ${phrase}` : card.name);
            }
          } else if (loteria.variant === "numbers" && loteria.drawnNumbers.length > 0) {
            const lastNum = loteria.drawnNumbers[loteria.drawnNumbers.length - 1];
            speakAnnouncement(String(lastNum));
          }
        }
      }
    } else if (count === 0) {
      lastCountRef.current = 0;
    }
  }, [
    loteria.variant,
    loteria.drawnIndices.length,
    loteria.drawnNumbers.length,
    loteria.currentCardIndex,
    loteria.voiceEnabled,
    loteria.deck,
    loteria.drawnNumbers,
    shouldPlayAudio,
    volume,
  ]);

  if (loteria.variant === "numbers") {
    const slots = Array.from({ length: loteria.digitCount }, (_, i) => loteria.drawnNumbers[i]);

    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-6 p-4 text-center">
        <div>
          <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
            Lotería Numérica ({loteria.minNum} al {loteria.maxNum})
          </p>
          <p className="mt-1 text-sm text-slate-300">
            {loteria.drawnNumbers.length} de {loteria.digitCount} cifras sorteadas
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {slots.map((val, idx) => (
            <div
              key={idx}
              className={`flex items-center justify-center rounded-2xl border-2 font-black shadow-xl transition-all ${
                val !== undefined
                  ? "border-amber-400 bg-gradient-to-br from-indigo-600 to-violet-700 text-white scale-105"
                  : "border-dashed border-slate-700 bg-slate-900/60 text-slate-600"
              } ${isPreview ? "h-16 w-14 text-2xl" : "h-28 w-24 text-5xl"}`}
            >
              {val !== undefined ? val : "?"}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Cards mode
  const currentCard =
    loteria.currentCardIndex != null ? loteria.deck[loteria.currentCardIndex] : null;
  const currentCardImg = currentCard ? getLoteriaCardImage(currentCard) : null;
  const currentVerse = currentCard
    ? getActiveVerse(currentCard, loteria.verseStyle)
    : "";

  return (
    <div className="flex h-full w-full flex-col items-center justify-center overflow-hidden p-2">
      {currentCard ? (
        currentCardImg ? (
          <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-2.5">
            <img
              src={currentCardImg}
              alt={currentCard.name}
              className="min-h-0 max-h-full max-w-full flex-1 rounded-2xl object-contain drop-shadow-2xl"
            />
            {currentVerse && (
              <p
                className={`max-w-xl shrink-0 rounded-2xl bg-slate-900/85 px-4 py-1.5 text-center italic text-amber-200/95 ring-1 ring-white/10 ${
                  isPreview ? "text-[11px]" : "text-base"
                }`}
              >
                “{currentVerse}”
              </p>
            )}
          </div>
        ) : (
          <div
            className={`relative flex flex-col items-center justify-between overflow-hidden rounded-3xl border-4 border-amber-300/80 bg-slate-900 text-center shadow-2xl ${
              isPreview ? "h-60 w-44 p-4" : "h-[28rem] w-72 p-6"
            }`}
            style={{
              background: `linear-gradient(160deg, ${currentCard.color}dd 0%, #0f172a 100%)`,
            }}
          >
            <div className="flex w-full items-center justify-between text-xs font-black text-white/90">
              <span className="rounded-lg bg-black/30 px-2 py-0.5">#{currentCard.number}</span>
              <Sparkles className="h-4 w-4 text-amber-300" />
            </div>

            <div
              className={`my-2 flex items-center justify-center rounded-2xl bg-white/15 font-black text-white shadow-inner ${
                isPreview ? "h-24 w-24 text-4xl" : "h-44 w-44 text-6xl"
              }`}
            >
              {currentCard.number}
            </div>

            <div>
              <h3 className={`font-black text-white ${isPreview ? "text-lg" : "text-3xl"}`}>
                {currentCard.name}
              </h3>
              {currentVerse && (
                <p className={`mt-1 italic text-white/85 ${isPreview ? "text-[10px]" : "text-sm"}`}>
                  “{currentVerse}”
                </p>
              )}
            </div>
          </div>
        )
      ) : (
        <div
          className={`flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-700 bg-slate-900/50 text-center text-slate-400 ${
            isPreview ? "h-52 w-40 p-4 text-xs" : "h-96 w-72 p-6 text-base"
          }`}
        >
          Presiona "Siguiente Carta" para comenzar
        </div>
      )}
    </div>
  );
};
