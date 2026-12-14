import type {
  AppState,
  BingoBoard,
  BingoState,
  BracketMatch,
  BracketState,
  BracketTeam,
  Entry,
  LoteriaBoard,
  LoteriaCard,
  LoteriaState,
  LoteriaVerseStyle,
  MonitorInfo,
  RaffleState,
  SecretSantaAssignment,
  SecretSantaParticipant,
  SecretSantaState,
  TriviaQuestion,
  TriviaState,
  TriviaTeam,
  WheelSettings,
  WordDropEntry,
  WordDropMedia,
  WordDropState,
} from "../types";
import {
  defaultBiblicalLoteriaDeck,
  defaultMexicanLoteriaDeck,
} from "../data/loteriaDecks";

const STORAGE_KEY = "ruleta_pro_web_state_v1";
const CHANNEL_NAME = "ruleta-pro-sync";

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function normalizeSpanishChar(ch: string): string {
  const upper = ch.toUpperCase();
  if ("ÁÀÄ".includes(upper)) return "A";
  if ("ÉÈË".includes(upper)) return "E";
  if ("ÍÌÏ".includes(upper)) return "I";
  if ("ÓÒÖ".includes(upper)) return "O";
  if ("ÚÙÜ".includes(upper)) return "U";
  return upper;
}

function isWordDropWon(wd: WordDropState): boolean {
  const guessed = new Set(wd.guessedLetters.map((l) => normalizeSpanishChar(l[0] || "")));
  const letters = [...wd.word]
    .map(normalizeSpanishChar)
    .filter((c) => /[A-ZÑ]/.test(c));
  return letters.length > 0 && letters.every((c) => guessed.has(c));
}

function isWordDropLost(wd: WordDropState): boolean {
  const wordChars = new Set([...wd.word].map(normalizeSpanishChar));
  let errors = 0;
  for (const l of wd.guessedLetters) {
    const c = normalizeSpanishChar(l[0] || "");
    if (/[A-ZÑ]/.test(c) && !wordChars.has(c)) {
      errors += 1;
    }
  }
  return errors >= Math.max(1, wd.maxErrors);
}

function defaultBiblicalTriviaQuestions(): TriviaQuestion[] {
  const items: Array<[string, string, [string, string, string, string], number, string]> = [
    ["Antiguo Testamento", "¿Cuántos días y noches llovió sobre la tierra durante el diluvio?", ["7 días", "40 días", "12 días", "100 días"], 1, "Génesis 7:12"],
    ["Antiguo Testamento", "¿Con qué arma derrotó David al gigante Goliat?", ["Una espada", "Una lanza", "Una honda y una piedra", "Un arco"], 2, "1 Samuel 17:49-50"],
    ["Antiguo Testamento", "¿Qué pidió el rey Salomón a Dios cuando Él le dijo que pidiera lo que quisiera?", ["Larga vida", "Riquezas", "Un corazón entendido (sabiduría)", "Victoria en la guerra"], 2, "1 Reyes 3:9"],
    ["Antiguo Testamento", "¿Cuántos días estuvo Jonás en el vientre del gran pez?", ["1 día", "3 días y 3 noches", "7 días", "40 días"], 1, "Jonás 1:17"],
    ["Antiguo Testamento", "¿En qué monte recibió Moisés las tablas de los Diez Mandamientos?", ["Monte Carmelo", "Monte Sinaí", "Monte de los Olivos", "Monte Ararat"], 1, "Éxodo 19:20; 31:18"],
    ["Antiguo Testamento", "¿Qué señal puso Dios en las nubes como pacto de no volver a destruir la tierra con diluvio?", ["Una estrella", "Un arcoíris", "Una columna de fuego", "Una paloma"], 1, "Génesis 9:13"],
    ["Antiguo Testamento", "¿Quién fue echado al foso de los leones por orar a Dios?", ["José", "Daniel", "Elías", "Jeremías"], 1, "Daniel 6:16"],
    ["Antiguo Testamento", "¿Qué reina intercedió con valentía ante el rey Asuero para salvar al pueblo judío?", ["Rut", "Ester", "Débora", "Sara"], 1, "Ester 7:3"],
    ["Nuevo Testamento", "¿En qué ciudad nació Jesús?", ["Nazaret", "Jerusalén", "Belén", "Capernaúm"], 2, "Mateo 2:1; Lucas 2:4-7"],
    ["Nuevo Testamento", "¿Cuál fue la primera señal (milagro) que hizo Jesús en Caná de Galilea?", ["Multiplicar panes", "Convertir el agua en vino", "Caminar sobre el mar", "Sanar a un ciego"], 1, "Juan 2:1-11"],
    ["Nuevo Testamento", "¿Con cuántos panes y peces alimentó Jesús a más de cinco mil personas?", ["2 panes y 5 peces", "5 panes y 2 peces", "7 panes y 3 peces", "12 panes y 2 peces"], 1, "Mateo 14:17-21"],
    ["Nuevo Testamento", "¿Quién subió a un árbol sicómoro para poder ver a Jesús?", ["Bartimeo", "Zaqueo", "Nicodemo", "Lázaro"], 1, "Lucas 19:4"],
    ["Nuevo Testamento", "¿A quién resucitó Jesús después de llevar cuatro días en el sepulcro?", ["Esteban", "Lázaro", "Jairo", "Pedro"], 1, "Juan 11:39-44"],
    ["Nuevo Testamento", "¿Qué discípulo caminó brevemente sobre el agua hacia Jesús?", ["Juan", "Andrés", "Pedro", "Tomás"], 2, "Mateo 14:29"],
    ["Nuevo Testamento", "¿En qué río fue bautizado Jesús por Juan el Bautista?", ["Río Éufrates", "Río Nilo", "Río Jordán", "Río Tigris"], 2, "Mateo 3:13"],
    ["Nuevo Testamento", "¿Qué apóstol escribió la carta a los Filipenses donde dice 'Todo lo puedo en Cristo que me fortalece'?", ["Pedro", "Pablo", "Santiago", "Juan"], 1, "Filipenses 4:13"],
    ["Parábolas", "En la parábola de la oveja perdida, ¿cuántas ovejas dejó el pastor en el desierto para buscar la perdida?", ["50", "99", "12", "70"], 1, "Lucas 15:4"],
    ["Parábolas", "¿Sobre qué edificó su casa el hombre prudente según la enseñanza de Jesús?", ["Sobre la arena", "Sobre la roca", "Sobre el monte", "Sobre madera"], 1, "Mateo 7:24"],
    ["Biblia General", "¿Cuál es el libro más largo de la Biblia en cantidad de capítulos (150)?", ["Génesis", "Isaías", "Salmos", "Proverbios"], 2, "Salmos 1-150"],
    ["Biblia General", "¿Cuál es el mandamiento más grande según Jesús?", ["No hurtarás", "Amarás al Señor tu Dios con todo tu corazón", "Honrarás a tu padre y a tu madre", "Guardarás el día de reposo"], 1, "Mateo 22:37-38"],
  ];
  return items.map(([category, question, options, correctIndex, reference], i) => ({
    id: `triv-${i + 1}`,
    category,
    question,
    options,
    correctIndex,
    reference,
  }));
}

function defaultWordDropBank(): WordDropEntry[] {
  return [
    { word: "ARCA DE NOE", hint: "Embarcación construida por fe (Génesis 6)" },
    { word: "ZARZA ARDIENTE", hint: "Donde Dios llamó a Moisés (Éxodo 3)" },
    { word: "BUEN SAMARITANO", hint: "Parábola sobre amar al prójimo (Lucas 10)" },
    { word: "ESTRELLA DE BELEN", hint: "Guió a los sabios de oriente (Mateo 2)" },
    { word: "HIJO PRODIGO", hint: "Regresó a los brazos de su padre (Lucas 15)" },
    { word: "REINA ESTER", hint: "Intercedió con valentía por su pueblo" },
    { word: "DAVID Y GOLIAT", hint: "La fe venció al gigante (1 Samuel 17)" },
    { word: "PANES Y PECES", hint: "Milagro con cinco panes y dos peces" },
    { word: "MONTE SINAI", hint: "Donde Moisés recibió la ley de Dios" },
    { word: "SEMILLA DE MOSTAZA", hint: "Pequeña semilla comparada con la fe" },
    { word: "OVEJA PERDIDA", hint: "El pastor la buscó con gozo (Lucas 15)" },
    { word: "CASA SOBRE LA ROCA", hint: "Cimiento firme ante la tormenta" },
    { word: "DANIEL EN EL FOSO", hint: "Dios cerró la boca de los leones" },
    { word: "CORONA DE GLORIA", hint: "Promesa para los que perseveran fieles" },
    { word: "ARPA DE DAVID", hint: "Instrumento de alabanza en Israel" },
    { word: "MAR ROJO", hint: "Dios abrió camino en seco para Israel" },
    { word: "PERLA PRECIOSA", hint: "Vale más que todo lo que tenemos" },
    { word: "AGUAS VIVAS", hint: "Lo que Jesús ofreció junto al pozo" },
    { word: "LAMPARA DE ACEITE", hint: "Vírgenes prudentes listas para el Señor" },
    { word: "GRAN COMISION", hint: "Id y haced discípulos a todas las naciones" },
  ];
}

function createDefaultState(): AppState {
  const palette = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];
  const defaultNames = [
    "Ana García",
    "Carlos López",
    "María Rodríguez",
    "Juan Pérez",
    "Sofía Martínez",
    "Diego Hernández",
    "Lucía Gómez",
    "Andrés Torres",
  ];
  const entries: Entry[] = defaultNames.map((label, i) => ({
    id: `entry-${i + 1}`,
    label,
    color: palette[i % palette.length],
    weight: 1.0,
    enabled: true,
    imageData: null,
  }));

  const settings: WheelSettings = {
    title: "Gran Sorteo",
    language: "es",
    drawMode: "wheel",
    tombolaStyle: "drum",
    prizeTitle: "",
    showTicketNumbers: false,
    spinDurationMs: 6000,
    manualStopMode: false,
    removeWinnerAfterSpin: false,
    hideWinnerAfterSpin: false,
    showWeightsProportionally: true,
    soundEnabled: true,
    spinSoundEnabled: true,
    spinVolume: 0.75,
    spinSoundId: "classic-tick",
    winnerSoundEnabled: true,
    winnerVolume: 0.8,
    winnerSoundId: "fanfare",
    customWinnerSound: null,
    soundInProjectorOnly: false,
    confettiEnabled: true,
    themeId: "vibrant",
    backgroundStyle: "dark-radial",
    backgroundColor: "#0f172a",
    backgroundImage: null,
    centerLogo: null,
    curtainTitle: "Próximo sorteo en breve...",
    curtainSubtitle: "Prepárate para participar",
  };

  const bingo: BingoState = {
    variant: "75",
    pattern: "Línea",
    calledNumbers: [],
    currentBall: null,
    voiceEnabled: true,
    generatedBoards: [],
  };

  const loteria: LoteriaState = {
    variant: "cards",
    deckTheme: "traditional",
    deck: defaultMexicanLoteriaDeck(),
    drawnIndices: [],
    currentCardIndex: null,
    digitCount: 5,
    minNum: 0,
    maxNum: 9,
    allowRepeats: true,
    drawnNumbers: [],
    voiceEnabled: true,
    verseStyle: "classic",
    generatedBoards: [],
  };

  const secretSanta: SecretSantaState = {
    participants: [],
    assignments: [],
    currentTurnIndex: 0,
    isTurnRevealed: false,
    hideFromOrganizer: false,
    eventBudget: "",
    eventDate: "",
  };

  const raffle: RaffleState = {
    minNumber: 1,
    maxNumber: 100,
    winningPosition: 1,
    requeueDiscarded: false,
    excludePreviousWinners: true,
    animationDurationMs: 2400,
    currentAttempt: 0,
    currentNumber: null,
    currentIsWinner: false,
    isDrawing: false,
    drawId: 0,
    roundCounter: 0,
    discardedInRound: [],
    eliminatedNumbers: [],
    winners: [],
  };

  const trivia: TriviaState = {
    questions: defaultBiblicalTriviaQuestions(),
    currentIndex: 0,
    revealAnswer: false,
    timerSeconds: 25,
    timerRunning: false,
    timerStartedMs: 0,
    teams: [
      { id: "t1", name: "Equipo Rojo", color: "#ef4444", score: 0 },
      { id: "t2", name: "Equipo Azul", color: "#3b82f6", score: 0 },
      { id: "t3", name: "Equipo Verde", color: "#10b981", score: 0 },
    ],
  };

  const wordDrop: WordDropState = {
    style: "water",
    word: "ARCA DE NOE",
    hint: "Embarcación construida por fe (Génesis 6)",
    showHint: true,
    maxErrors: 6,
    guessedLetters: [],
    bank: defaultWordDropBank(),
    media: {},
  };

  const bracket: BracketState = {
    viewMode: "teams",
    teamCount: 2,
    teams: [],
    matches: [],
    totalRounds: 0,
    champion: null,
  };

  return {
    entries,
    settings,
    history: [],
    curtainMode: false,
    projectorOpen: false,
    spin: {
      isSpinning: false,
      isCruising: false,
      startAngle: 0,
      currentAngle: 0,
      targetAngle: 0,
      durationMs: 6000,
      winnerId: null,
      winnerLabel: null,
      winnerColor: null,
      winnerTicketNumber: null,
      showWinnerModal: false,
      spinId: 0,
    },
    roundCounter: 0,
    bingo,
    loteria,
    secretSanta,
    raffle,
    trivia,
    wordDrop,
    bracket,
  };
}

function loadState(): AppState {
  const def = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...def,
      ...parsed,
      settings: { ...def.settings, ...(parsed.settings || {}) },
      bingo: { ...def.bingo, ...(parsed.bingo || {}) },
      loteria: { ...def.loteria, ...(parsed.loteria || {}) },
      secretSanta: { ...def.secretSanta, ...(parsed.secretSanta || {}) },
      raffle: { ...def.raffle, ...(parsed.raffle || {}) },
      trivia: { ...def.trivia, ...(parsed.trivia || {}) },
      wordDrop: { ...def.wordDrop, ...(parsed.wordDrop || {}) },
      bracket: { ...def.bracket, ...(parsed.bracket || {}) },
      spin: { ...def.spin, ...(parsed.spin || {}), isSpinning: false, isCruising: false },
      projectorOpen: Boolean(projectorPopup && !projectorPopup.closed),
    };
  } catch {
    return def;
  }
}

let memoryState: AppState | null = null;
let projectorPopup: Window | null = null;
let popupMonitorTimer: number | null = null;
const localListeners = new Set<(state: AppState) => void>();

let channel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => {
      if (event.data && typeof event.data === "object") {
        memoryState = event.data as AppState;
        for (const cb of localListeners) {
          cb(memoryState);
        }
      }
    };
  }
  return channel;
}

function getState(): AppState {
  if (!memoryState) {
    memoryState = loadState();
    getChannel();
  }
  return memoryState;
}

function saveAndBroadcast(next: AppState): AppState {
  memoryState = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors (e.g., large uploaded images/videos)
  }
  getChannel()?.postMessage(next);
  for (const cb of localListeners) {
    cb(next);
  }
  return next;
}

function pickWeightedWinnerIndex(entries: Entry[]): number | null {
  const active = entries
    .map((e, idx) => ({ idx, weight: Math.max(0.01, e.weight || 1), enabled: e.enabled }))
    .filter((e) => e.enabled);
  if (active.length === 0) return null;
  const total = active.reduce((acc, item) => acc + item.weight, 0);
  let r = Math.random() * total;
  for (const item of active) {
    if (r < item.weight) return item.idx;
    r -= item.weight;
  }
  return active[active.length - 1].idx;
}

function computeSliceBounds(entries: Entry[], proportional: boolean): Array<[number, number, number]> {
  const active = entries
    .map((e, idx) => ({ idx, weight: proportional ? Math.max(0.01, e.weight || 1) : 1, enabled: e.enabled }))
    .filter((e) => e.enabled);
  const total = active.reduce((acc, item) => acc + item.weight, 0);
  if (total <= 0) return [];
  const bounds: Array<[number, number, number]> = [];
  let cursor = 0;
  for (const item of active) {
    const span = (item.weight / total) * 2 * Math.PI;
    bounds.push([item.idx, cursor, cursor + span]);
    cursor += span;
  }
  return bounds;
}

function computeTargetAngleForWinner(
  currentAngle: number,
  sliceStart: number,
  sliceEnd: number,
  extraTurns: number,
): number {
  const pointerAngle = (3 * Math.PI) / 2;
  const span = sliceEnd - sliceStart;
  const margin = span * 0.15;
  const localPos =
    span > margin * 2
      ? sliceStart + margin + Math.random() * (span - margin * 2)
      : sliceStart + span * 0.5;
  const twoPi = 2 * Math.PI;
  const desiredMod = (((pointerAngle - localPos) % twoPi) + twoPi) % twoPi;
  const currentMod = ((currentAngle % twoPi) + twoPi) % twoPi;
  let delta = desiredMod - currentMod;
  if (delta <= 0) delta += twoPi;
  return currentAngle + delta + extraTurns * twoPi;
}

function solveSecretSanta(
  index: number,
  participants: SecretSantaParticipant[],
  used: boolean[],
  chosen: number[],
  candidates: number[][],
): boolean {
  if (index === participants.length) return true;
  const opts = shuffleArray(candidates[index]);
  for (const cand of opts) {
    if (!used[cand]) {
      used[cand] = true;
      chosen.push(cand);
      if (solveSecretSanta(index + 1, participants, used, chosen, candidates)) return true;
      chosen.pop();
      used[cand] = false;
    }
  }
  return false;
}

function propagateBracketWinner(
  bracket: BracketState,
  roundIndex: number,
  matchIndex: number,
  winner: string,
): void {
  if (roundIndex + 1 >= bracket.totalRounds) {
    bracket.champion = winner;
    return;
  }
  const nextRound = roundIndex + 1;
  const nextMatchIdx = Math.floor(matchIndex / 2);
  const isSlotA = matchIndex % 2 === 0;
  const nextM = bracket.matches.find(
    (m) => m.roundIndex === nextRound && m.matchIndex === nextMatchIdx,
  );
  if (nextM) {
    if (isSlotA) nextM.teamA = winner;
    else nextM.teamB = winner;
  }
}

export function subscribeWebState(callback: (state: AppState) => void): () => void {
  getChannel();
  localListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue) as AppState;
        memoryState = parsed;
        callback(parsed);
      } catch {
        // ignore
      }
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    localListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export async function toggleWebProjectorFullscreen(fullscreen: boolean): Promise<void> {
  if (typeof document === "undefined") return;
  if (fullscreen && !document.fullscreenElement) {
    await document.documentElement.requestFullscreen().catch(() => {});
  } else if (!fullscreen && document.fullscreenElement) {
    await document.exitFullscreen().catch(() => {});
  }
}

export async function handleWebCommand<T>(
  command: string,
  rawArgs: Record<string, unknown> = {},
): Promise<T> {
  const s = structuredClone(getState());
  const args = rawArgs || {};

  switch (command) {
    case "get_app_state":
      return s as T;

    case "update_entries":
      s.entries = (args.entries as Entry[]) || [];
      return saveAndBroadcast(s) as T;

    case "update_settings":
      s.settings = (args.settings as WheelSettings) || s.settings;
      return saveAndBroadcast(s) as T;

    case "set_curtain_mode":
      s.curtainMode = Boolean(args.enabled);
      return saveAndBroadcast(s) as T;

    case "clear_history":
      s.history = [];
      s.roundCounter = 0;
      return saveAndBroadcast(s) as T;

    case "start_spin": {
      if (s.spin.isSpinning) return s as T;
      const winnerIdx = pickWeightedWinnerIndex(s.entries);
      if (winnerIdx === null) {
        throw new Error("No hay participantes activos para girar la ruleta.");
      }
      const bounds = computeSliceBounds(s.entries, s.settings.showWeightsProportionally);
      const found = bounds.find(([idx]) => idx === winnerIdx);
      if (!found) throw new Error("No se pudo calcular el segmento ganador.");
      const [, sliceStart, sliceEnd] = found;
      const winner = s.entries[winnerIdx];
      const winnerTicket = s.settings.showTicketNumbers ? winnerIdx + 1 : null;
      const extraTurns = randomInt(5, 8);
      const startAngle = s.spin.currentAngle;
      const targetAngle = computeTargetAngleForWinner(startAngle, sliceStart, sliceEnd, extraTurns);
      s.spin = {
        isSpinning: true,
        isCruising: s.settings.manualStopMode,
        startAngle,
        currentAngle: startAngle,
        targetAngle,
        durationMs: Math.max(1500, s.settings.spinDurationMs),
        winnerId: winner.id,
        winnerLabel: winner.label,
        winnerColor: winner.color,
        winnerTicketNumber: winnerTicket,
        showWinnerModal: false,
        spinId: s.spin.spinId + 1,
      };
      s.curtainMode = false;
      return saveAndBroadcast(s) as T;
    }

    case "brake_spin": {
      if (!s.spin.isSpinning || !s.spin.isCruising) return s as T;
      const currentAngle = Number(args.currentAngle || 0);
      const winnerIdx = s.entries.findIndex((e) => e.id === s.spin.winnerId);
      if (winnerIdx < 0) throw new Error("Participante ganador no encontrado.");
      const bounds = computeSliceBounds(s.entries, s.settings.showWeightsProportionally);
      const found = bounds.find(([idx]) => idx === winnerIdx);
      if (!found) throw new Error("Segmento no encontrado.");
      const [, sliceStart, sliceEnd] = found;
      s.spin.isCruising = false;
      s.spin.startAngle = currentAngle;
      s.spin.currentAngle = currentAngle;
      s.spin.targetAngle = computeTargetAngleForWinner(currentAngle, sliceStart, sliceEnd, 3);
      s.spin.durationMs = 3200;
      return saveAndBroadcast(s) as T;
    }

    case "finish_spin": {
      const spinId = Number(args.spinId);
      if (!s.spin.isSpinning || s.spin.spinId !== spinId) return s as T;
      s.spin.isSpinning = false;
      s.spin.isCruising = false;
      s.spin.currentAngle = s.spin.targetAngle;
      s.spin.showWinnerModal = true;
      if (s.spin.winnerId && s.spin.winnerLabel && s.spin.winnerColor) {
        s.roundCounter += 1;
        const now = Date.now();
        s.history.unshift({
          id: `win-${s.roundCounter}-${now}`,
          entryId: s.spin.winnerId,
          label: s.spin.winnerLabel,
          color: s.spin.winnerColor,
          round: s.roundCounter,
          timestampMs: now,
          prize: s.settings.prizeTitle,
          ticketNumber: s.spin.winnerTicketNumber ?? null,
        });
      }
      return saveAndBroadcast(s) as T;
    }

    case "dismiss_winner": {
      const action = String(args.action || "");
      s.spin.showWinnerModal = false;
      const winnerId = s.spin.winnerId;
      if (winnerId) {
        if (action === "remove" || (!action && s.settings.removeWinnerAfterSpin)) {
          s.entries = s.entries.filter((e) => e.id !== winnerId);
        } else if (action === "hide" || (!action && s.settings.hideWinnerAfterSpin)) {
          const entry = s.entries.find((e) => e.id === winnerId);
          if (entry) entry.enabled = false;
        }
      }
      return saveAndBroadcast(s) as T;
    }

    case "list_monitors": {
      const monitors: MonitorInfo[] = [
        {
          index: 0,
          name: "Ventana / Pestaña Proyector (Navegador)",
          width: window.screen?.width || 1920,
          height: window.screen?.height || 1080,
          x: 0,
          y: 0,
          scaleFactor: window.devicePixelRatio || 1,
          isPrimary: true,
        },
      ];
      return monitors as T;
    }

    case "open_projector": {
      const url = new URL(window.location.href);
      url.searchParams.set("view", "projector");
      if (!projectorPopup || projectorPopup.closed) {
        projectorPopup = window.open(
          url.toString(),
          "ruleta_pro_projector",
          "popup=yes,width=1280,height=720",
        );
      } else {
        projectorPopup.focus();
      }
      if (!projectorPopup) {
        throw new Error(
          "El navegador bloqueó la ventana emergente del proyector. Permite las ventanas emergentes para este sitio e intenta de nuevo.",
        );
      }
      s.projectorOpen = true;
      if (popupMonitorTimer !== null) {
        window.clearInterval(popupMonitorTimer);
      }
      popupMonitorTimer = window.setInterval(() => {
        if (!projectorPopup || projectorPopup.closed) {
          if (popupMonitorTimer !== null) {
            window.clearInterval(popupMonitorTimer);
            popupMonitorTimer = null;
          }
          projectorPopup = null;
          const latest = structuredClone(getState());
          if (latest.projectorOpen) {
            latest.projectorOpen = false;
            saveAndBroadcast(latest);
          }
        }
      }, 600);
      return saveAndBroadcast(s) as T;
    }

    case "close_projector": {
      if (projectorPopup && !projectorPopup.closed) {
        projectorPopup.close();
      }
      projectorPopup = null;
      s.projectorOpen = false;
      return saveAndBroadcast(s) as T;
    }

    case "toggle_projector_fullscreen":
      await toggleWebProjectorFullscreen(Boolean(args.fullscreen));
      return undefined as T;

    // ======================== BINGO ========================
    case "bingo_init":
      s.bingo.variant = args.variant === "90" ? "90" : "75";
      s.bingo.pattern = String(args.pattern || "Línea");
      s.bingo.calledNumbers = [];
      s.bingo.currentBall = null;
      return saveAndBroadcast(s) as T;

    case "bingo_set_options":
      s.bingo.pattern = String(args.pattern || "Línea");
      s.bingo.voiceEnabled = Boolean(args.voiceEnabled);
      return saveAndBroadcast(s) as T;

    case "bingo_draw_next": {
      const maxN = s.bingo.variant === "90" ? 90 : 75;
      const remaining: number[] = [];
      for (let n = 1; n <= maxN; n++) {
        if (!s.bingo.calledNumbers.includes(n)) remaining.push(n);
      }
      if (remaining.length === 0) {
        throw new Error("Ya salieron todas las bolas del Bingo.");
      }
      const picked = remaining[randomInt(0, remaining.length - 1)];
      s.bingo.calledNumbers.push(picked);
      s.bingo.currentBall = picked;
      s.curtainMode = false;
      return saveAndBroadcast(s) as T;
    }

    case "bingo_generate_boards": {
      const total = Math.max(1, Math.min(200, Number(args.count || 1)));
      const boards: BingoBoard[] = [];
      for (let id = 1; id <= total; id++) {
        if (s.bingo.variant === "90") {
          const grid = new Array<number>(27).fill(0);
          const cols: number[][] = [];
          for (let c = 0; c < 9; c++) {
            const min = c === 0 ? 1 : c * 10;
            const max = c === 8 ? 90 : c * 10 + 9;
            const pool: number[] = [];
            for (let v = min; v <= max; v++) pool.push(v);
            cols.push(shuffleArray(pool));
          }
          for (let r = 0; r < 3; r++) {
            const colIndices = shuffleArray([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5);
            for (const c of colIndices) {
              const num = cols[c].pop();
              if (num !== undefined) grid[r * 9 + c] = num;
            }
          }
          boards.push({ id, variant: "90", grid });
        } else {
          const cols: number[][] = [];
          for (let c = 0; c < 5; c++) {
            const min = c * 15 + 1;
            const pool: number[] = [];
            for (let v = min; v <= min + 14; v++) pool.push(v);
            cols.push(shuffleArray(pool).slice(0, 5));
          }
          const grid = new Array<number>(25).fill(0);
          for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 5; c++) {
              grid[r * 5 + c] = r === 2 && c === 2 ? 0 : cols[c][r];
            }
          }
          boards.push({ id, variant: "75", grid });
        }
      }
      s.bingo.generatedBoards = boards;
      return saveAndBroadcast(s) as T;
    }

    // ======================== LOTERIA ========================
    case "loteria_set_variant":
      s.loteria.variant = args.variant === "numbers" ? "numbers" : "cards";
      return saveAndBroadcast(s) as T;

    case "loteria_configure_numbers":
      s.loteria.digitCount = Math.max(1, Math.min(12, Number(args.digitCount || 5)));
      s.loteria.minNum = Number(args.minNum ?? 0);
      s.loteria.maxNum = Number(args.maxNum ?? 9);
      s.loteria.allowRepeats = Boolean(args.allowRepeats);
      s.loteria.voiceEnabled = Boolean(args.voiceEnabled);
      return saveAndBroadcast(s) as T;

    case "loteria_update_deck":
      s.loteria.deck = (args.deck as LoteriaCard[]) || s.loteria.deck;
      s.loteria.drawnIndices = [];
      s.loteria.currentCardIndex = null;
      s.loteria.drawnNumbers = [];
      return saveAndBroadcast(s) as T;

    case "loteria_draw_next": {
      if (s.loteria.variant === "numbers") {
        const maxC = Math.max(1, s.loteria.digitCount);
        if (s.loteria.drawnNumbers.length >= maxC) {
          throw new Error("Ya se sortearon todas las cifras configuradas.");
        }
        if (s.loteria.maxNum < s.loteria.minNum) {
          throw new Error("El número máximo debe ser mayor o igual al mínimo.");
        }
        if (s.loteria.allowRepeats) {
          s.loteria.drawnNumbers.push(randomInt(s.loteria.minNum, s.loteria.maxNum));
        } else {
          const pool: number[] = [];
          for (let n = s.loteria.minNum; n <= s.loteria.maxNum; n++) {
            if (!s.loteria.drawnNumbers.includes(n)) pool.push(n);
          }
          if (pool.length === 0) throw new Error("No quedan números disponibles en el rango.");
          s.loteria.drawnNumbers.push(pool[randomInt(0, pool.length - 1)]);
        }
      } else {
        const remaining: number[] = [];
        for (let i = 0; i < s.loteria.deck.length; i++) {
          if (!s.loteria.drawnIndices.includes(i)) remaining.push(i);
        }
        if (remaining.length === 0) throw new Error("Se terminó el mazo de cartas.");
        const picked = remaining[randomInt(0, remaining.length - 1)];
        s.loteria.drawnIndices.push(picked);
        s.loteria.currentCardIndex = picked;
      }
      s.curtainMode = false;
      return saveAndBroadcast(s) as T;
    }

    case "loteria_set_deck_theme":
      if (args.deckTheme === "biblical") {
        s.loteria.deckTheme = "biblical";
        s.loteria.deck = defaultBiblicalLoteriaDeck();
      } else {
        s.loteria.deckTheme = "traditional";
        s.loteria.deck = defaultMexicanLoteriaDeck();
      }
      s.loteria.drawnIndices = [];
      s.loteria.currentCardIndex = null;
      s.loteria.drawnNumbers = [];
      s.loteria.generatedBoards = [];
      return saveAndBroadcast(s) as T;

    case "loteria_set_verse_style": {
      const style = String(args.verseStyle || "classic");
      const allowed: LoteriaVerseStyle[] = ["classic", "comic", "chapin1", "chapin2", "both"];
      s.loteria.verseStyle = allowed.includes(style as LoteriaVerseStyle)
        ? (style as LoteriaVerseStyle)
        : "classic";
      return saveAndBroadcast(s) as T;
    }

    case "loteria_reset":
      s.loteria.drawnIndices = [];
      s.loteria.currentCardIndex = null;
      s.loteria.drawnNumbers = [];
      return saveAndBroadcast(s) as T;

    case "loteria_generate_boards": {
      const total = Math.max(1, Math.min(200, Number(args.count || 1)));
      const cardNums = s.loteria.deck.map((c) => c.number);
      const boards: LoteriaBoard[] = [];
      for (let id = 1; id <= total; id++) {
        boards.push({ id, cards: shuffleArray(cardNums).slice(0, 16) });
      }
      s.loteria.generatedBoards = boards;
      return saveAndBroadcast(s) as T;
    }

    // ======================== AMIGO SECRETO ========================
    case "santa_update_config":
      s.secretSanta.participants =
        (args.participants as SecretSantaParticipant[]) || [];
      s.secretSanta.eventBudget = String(args.eventBudget || "");
      s.secretSanta.eventDate = String(args.eventDate || "");
      s.secretSanta.hideFromOrganizer = Boolean(args.hideFromOrganizer);
      return saveAndBroadcast(s) as T;

    case "santa_generate_draw": {
      const p = s.secretSanta.participants;
      if (p.length < 2) {
        throw new Error("Se necesitan al menos 2 participantes para el Amigo Secreto.");
      }
      const candidates = p.map((giver, i) =>
        p
          .map((recv, j) => (i !== j && !giver.exclusions.includes(recv.id) ? j : -1))
          .filter((j) => j >= 0),
      );
      const used = new Array<boolean>(p.length).fill(false);
      const chosen: number[] = [];
      if (!solveSecretSanta(0, p, used, chosen, candidates)) {
        throw new Error(
          "No existe una combinación válida con las exclusiones actuales. Quita alguna restricción e intenta de nuevo.",
        );
      }
      const assignments: SecretSantaAssignment[] = p.map((giver, i) => ({
        giverId: giver.id,
        giverName: giver.name,
        receiverId: p[chosen[i]].id,
        receiverName: p[chosen[i]].name,
        revealed: false,
      }));
      s.secretSanta.assignments = assignments;
      s.secretSanta.currentTurnIndex = 0;
      s.secretSanta.isTurnRevealed = false;
      return saveAndBroadcast(s) as T;
    }

    case "santa_set_turn": {
      if (s.secretSanta.assignments.length > 0) {
        const safeIdx = Math.max(
          0,
          Math.min(Number(args.index || 0), s.secretSanta.assignments.length - 1),
        );
        s.secretSanta.currentTurnIndex = safeIdx;
        s.secretSanta.isTurnRevealed = Boolean(args.revealed);
        if (s.secretSanta.isTurnRevealed) {
          s.secretSanta.assignments[safeIdx].revealed = true;
        }
      }
      return saveAndBroadcast(s) as T;
    }

    case "santa_reset":
      s.secretSanta.assignments = [];
      s.secretSanta.currentTurnIndex = 0;
      s.secretSanta.isTurnRevealed = false;
      return saveAndBroadcast(s) as T;

    // ======================== RIFA ========================
    case "raffle_configure": {
      const minN = Number(args.minNumber ?? 1);
      const maxN = Math.max(minN, Number(args.maxNumber ?? 100));
      s.raffle.minNumber = minN;
      s.raffle.maxNumber = maxN;
      s.raffle.winningPosition = Math.max(1, Number(args.winningPosition ?? 1));
      s.raffle.requeueDiscarded = Boolean(args.requeueDiscarded);
      s.raffle.excludePreviousWinners = Boolean(args.excludePreviousWinners);
      s.raffle.animationDurationMs = Math.max(
        500,
        Math.min(10000, Number(args.animationDurationMs ?? 2400)),
      );
      return saveAndBroadcast(s) as T;
    }

    case "raffle_start_draw": {
      if (s.raffle.isDrawing) return s as T;
      if (s.raffle.maxNumber < s.raffle.minNumber) {
        throw new Error("El número máximo debe ser mayor o igual al mínimo.");
      }
      if (s.raffle.currentIsWinner) {
        s.raffle.currentAttempt = 0;
        s.raffle.discardedInRound = [];
        s.raffle.currentIsWinner = false;
      }
      const pool: number[] = [];
      for (let n = s.raffle.minNumber; n <= s.raffle.maxNumber; n++) {
        if (!s.raffle.eliminatedNumbers.includes(n)) pool.push(n);
      }
      if (pool.length === 0) {
        throw new Error(
          "No quedan números disponibles en la rifa. Reinicia la rifa para volver a empezar.",
        );
      }
      const picked = pool[randomInt(0, pool.length - 1)];
      s.raffle.currentAttempt += 1;
      const targetPos = Math.max(1, s.raffle.winningPosition);
      s.raffle.currentNumber = picked;
      s.raffle.currentIsWinner = s.raffle.currentAttempt >= targetPos;
      s.raffle.isDrawing = true;
      s.raffle.drawId += 1;
      s.curtainMode = false;
      return saveAndBroadcast(s) as T;
    }

    case "raffle_finish_draw": {
      const drawId = Number(args.drawId);
      if (!s.raffle.isDrawing || s.raffle.drawId !== drawId) return s as T;
      s.raffle.isDrawing = false;
      const num = s.raffle.currentNumber;
      if (num !== null && num !== undefined) {
        if (s.raffle.currentIsWinner) {
          s.raffle.roundCounter += 1;
          const now = Date.now();
          s.raffle.winners.unshift({
            id: `raf-${s.raffle.roundCounter}-${now}`,
            number: num,
            attemptInRound: s.raffle.currentAttempt,
            winningPosition: Math.max(1, s.raffle.winningPosition),
            prize: s.settings.prizeTitle,
            round: s.raffle.roundCounter,
            timestampMs: now,
          });
          if (s.raffle.excludePreviousWinners && !s.raffle.eliminatedNumbers.includes(num)) {
            s.raffle.eliminatedNumbers.push(num);
          }
        } else {
          s.raffle.discardedInRound.push(num);
          if (!s.raffle.requeueDiscarded && !s.raffle.eliminatedNumbers.includes(num)) {
            s.raffle.eliminatedNumbers.push(num);
          }
        }
      }
      return saveAndBroadcast(s) as T;
    }

    case "raffle_reset":
      s.raffle.currentAttempt = 0;
      s.raffle.currentNumber = null;
      s.raffle.currentIsWinner = false;
      s.raffle.isDrawing = false;
      s.raffle.roundCounter = 0;
      s.raffle.discardedInRound = [];
      s.raffle.eliminatedNumbers = [];
      s.raffle.winners = [];
      return saveAndBroadcast(s) as T;

    // ======================== TRIVIA ========================
    case "trivia_set_question":
      if (s.trivia.questions.length > 0) {
        s.trivia.currentIndex = Math.max(
          0,
          Math.min(Number(args.index || 0), s.trivia.questions.length - 1),
        );
      }
      s.trivia.revealAnswer = Boolean(args.revealAnswer);
      s.trivia.timerRunning = false;
      return saveAndBroadcast(s) as T;

    case "trivia_toggle_timer":
      s.trivia.timerSeconds = Math.max(5, Math.min(120, Number(args.timerSeconds || 25)));
      s.trivia.timerRunning = Boolean(args.running);
      s.trivia.timerStartedMs = s.trivia.timerRunning ? Date.now() : 0;
      return saveAndBroadcast(s) as T;

    case "trivia_update_teams":
      s.trivia.teams = (args.teams as TriviaTeam[]) || s.trivia.teams;
      return saveAndBroadcast(s) as T;

    case "trivia_add_question":
      if (args.question) {
        s.trivia.questions.push(args.question as TriviaQuestion);
        s.trivia.currentIndex = s.trivia.questions.length - 1;
        s.trivia.revealAnswer = false;
      }
      return saveAndBroadcast(s) as T;

    case "trivia_import_questions": {
      const incoming = (args.questions as TriviaQuestion[]) || [];
      if (incoming.length === 0) {
        throw new Error("No hay preguntas válidas para importar.");
      }
      if (Boolean(args.replace)) {
        s.trivia.questions = incoming;
        s.trivia.currentIndex = 0;
      } else {
        s.trivia.questions.push(...incoming);
      }
      s.trivia.revealAnswer = false;
      s.trivia.timerRunning = false;
      return saveAndBroadcast(s) as T;
    }

    // ======================== WORD DROP ========================
    case "word_drop_setup": {
      const style = String(args.style || "water");
      s.wordDrop.style = style === "flour" || style === "pie" ? style : "water";
      s.wordDrop.word = String(args.word || "").trim().toUpperCase();
      s.wordDrop.hint = String(args.hint || "").trim();
      s.wordDrop.maxErrors = Math.max(3, Math.min(10, Number(args.maxErrors || 6)));
      s.wordDrop.guessedLetters = [];
      return saveAndBroadcast(s) as T;
    }

    case "word_drop_random": {
      if (s.wordDrop.bank.length > 0) {
        const picked = s.wordDrop.bank[randomInt(0, s.wordDrop.bank.length - 1)];
        s.wordDrop.word = picked.word;
        s.wordDrop.hint = picked.hint;
        s.wordDrop.guessedLetters = [];
      }
      return saveAndBroadcast(s) as T;
    }

    case "word_drop_guess": {
      const upper = String(args.letter || "").trim().toUpperCase();
      if (
        upper &&
        !s.wordDrop.guessedLetters.includes(upper) &&
        !isWordDropWon(s.wordDrop) &&
        !isWordDropLost(s.wordDrop)
      ) {
        s.wordDrop.guessedLetters.push(upper);
      }
      return saveAndBroadcast(s) as T;
    }

    case "word_drop_set_media":
      s.wordDrop.media = (args.media as WordDropMedia) || {};
      return saveAndBroadcast(s) as T;

    case "word_drop_set_show_hint":
      s.wordDrop.showHint = Boolean(args.showHint);
      return saveAndBroadcast(s) as T;

    case "word_drop_import_bank": {
      const raw = (args.entries as WordDropEntry[]) || [];
      const cleaned = raw
        .map((e) => ({
          word: String(e.word || "").trim().toUpperCase(),
          hint: String(e.hint || "").trim(),
        }))
        .filter((e) => e.word.length > 0);
      if (cleaned.length === 0) {
        throw new Error("No hay palabras válidas para importar.");
      }
      if (Boolean(args.replace)) {
        s.wordDrop.bank = cleaned;
        s.wordDrop.word = cleaned[0].word;
        s.wordDrop.hint = cleaned[0].hint;
        s.wordDrop.guessedLetters = [];
      } else {
        for (const item of cleaned) {
          const exists = s.wordDrop.bank.some(
            (b) => b.word.toLowerCase() === item.word.toLowerCase(),
          );
          if (!exists) s.wordDrop.bank.push(item);
        }
      }
      return saveAndBroadcast(s) as T;
    }

    // ======================== BRACKET & TEAMS ========================
    case "bracket_generate_teams": {
      const names = s.entries.filter((e) => e.enabled).map((e) => e.label);
      if (names.length < 2) {
        throw new Error("Se necesitan al menos 2 participantes activos para armar equipos.");
      }
      const count = Math.max(2, Math.min(12, Number(args.teamCount || 2)));
      const palette = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"];
      const shuffled = shuffleArray(names);
      const teams: BracketTeam[] = Array.from({ length: count }, (_, i) => ({
        id: `team-${i + 1}`,
        name: `Equipo ${i + 1}`,
        color: palette[i % palette.length],
        members: [],
      }));
      shuffled.forEach((member, idx) => {
        teams[idx % count].members.push(member);
      });
      s.bracket.teamCount = count;
      s.bracket.teams = teams;
      s.bracket.viewMode = "teams";
      return saveAndBroadcast(s) as T;
    }

    case "bracket_generate_tournament": {
      const useTeams = Boolean(args.useTeams);
      const names =
        useTeams && s.bracket.teams.length > 0
          ? s.bracket.teams.map((t) => t.name)
          : s.entries.filter((e) => e.enabled).map((e) => e.label);
      if (names.length < 2) {
        throw new Error("Se necesitan al menos 2 participantes o equipos para generar el torneo.");
      }
      const pool = shuffleArray(names);
      let size = 2;
      while (size < pool.length && size < 32) size *= 2;
      const totalRounds = Math.log2(size);
      const matches: BracketMatch[] = [];
      const firstRoundMatches = size / 2;

      for (let m = 0; m < firstRoundMatches; m++) {
        const teamA = pool[m * 2] ?? null;
        const teamB = pool[m * 2 + 1] ?? null;
        const winner = teamA && !teamB ? teamA : !teamA && teamB ? teamB : null;
        matches.push({
          id: `r0-m${m}`,
          roundIndex: 0,
          matchIndex: m,
          teamA,
          teamB,
          winner,
        });
      }

      for (let r = 1; r < totalRounds; r++) {
        const count = size >> (r + 1);
        for (let m = 0; m < count; m++) {
          matches.push({
            id: `r${r}-m${m}`,
            roundIndex: r,
            matchIndex: m,
            teamA: null,
            teamB: null,
            winner: null,
          });
        }
      }

      s.bracket.matches = matches;
      s.bracket.totalRounds = totalRounds;
      s.bracket.champion = null;
      s.bracket.viewMode = "tournament";

      for (let m = 0; m < firstRoundMatches; m++) {
        const w = s.bracket.matches[m].winner;
        if (w) propagateBracketWinner(s.bracket, 0, m, w);
      }
      return saveAndBroadcast(s) as T;
    }

    case "bracket_advance_winner": {
      const rIdx = Number(args.roundIndex);
      const mIdx = Number(args.matchIndex);
      const winner = String(args.winner || "");
      const m = s.bracket.matches.find(
        (item) => item.roundIndex === rIdx && item.matchIndex === mIdx,
      );
      if (m) m.winner = winner;
      propagateBracketWinner(s.bracket, rIdx, mIdx, winner);
      return saveAndBroadcast(s) as T;
    }

    default:
      throw new Error(`Comando no soportado en modo web: ${command}`);
  }
}
