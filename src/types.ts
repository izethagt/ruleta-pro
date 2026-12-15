export interface Entry {
  id: string;
  label: string;
  color: string;
  weight: number;
  enabled: boolean;
  imageData?: string | null;
}

export type DrawMode =
  | "wheel"
  | "tombola"
  | "raffle"
  | "bingo"
  | "loteria"
  | "trivia"
  | "word_drop"
  | "bracket";
export type TombolaStyle = "drum" | "cards";

export type AppLanguage = "es" | "en" | "pt";

export interface WheelSettings {
  title: string;
  language?: AppLanguage;
  drawMode: DrawMode;
  tombolaStyle: TombolaStyle;
  prizeTitle: string;
  showTicketNumbers: boolean;
  spinDurationMs: number;
  manualStopMode: boolean;
  removeWinnerAfterSpin: boolean;
  hideWinnerAfterSpin: boolean;
  showWeightsProportionally: boolean;
  soundEnabled: boolean;
  spinSoundEnabled: boolean;
  spinVolume: number;
  spinSoundId: string;
  winnerSoundEnabled: boolean;
  winnerVolume: number;
  winnerSoundId: string;
  customWinnerSound?: string | null;
  soundInProjectorOnly: boolean;
  confettiEnabled: boolean;
  themeId: string;
  backgroundStyle: string;
  backgroundColor: string;
  backgroundImage?: string | null;
  centerLogo?: string | null;
  curtainTitle: string;
  curtainSubtitle: string;
}

export const SPIN_SOUND_OPTIONS = [
  { id: "classic-tick", name: "Tic clásico (Clavija)" },
  { id: "soft-pop", name: "Pop suave" },
  { id: "arcade-blip", name: "Blip Arcade Retro" },
  { id: "bell-ping", name: "Campanita ligera" },
  { id: "woodblock", name: "Bloque de madera" },
] as const;

export const WINNER_SOUND_OPTIONS = [
  { id: "fanfare", name: "Fanfarria clásica" },
  { id: "tada", name: "¡Ta-dá! Triunfal" },
  { id: "level-up", name: "Victoria Videojuego" },
  { id: "chime", name: "Campanas elegantes" },
  { id: "applause-synth", name: "Redoble festivo" },
  { id: "custom", name: "Audio personalizado (MP3/WAV)" },
] as const;

export interface WinnerRecord {
  id: string;
  entryId: string;
  label: string;
  color: string;
  round: number;
  timestampMs: number;
  prize?: string;
  ticketNumber?: number | null;
}

export interface SpinState {
  isSpinning: boolean;
  isCruising: boolean;
  startAngle: number;
  currentAngle: number;
  targetAngle: number;
  durationMs: number;
  winnerId?: string | null;
  winnerLabel?: string | null;
  winnerColor?: string | null;
  winnerTicketNumber?: number | null;
  showWinnerModal: boolean;
  spinId: number;
}

export interface BingoBoard {
  id: number;
  variant: "75" | "90";
  grid: number[];
}

export interface BingoState {
  variant: "75" | "90";
  pattern: string;
  calledNumbers: number[];
  currentBall?: number | null;
  voiceEnabled: boolean;
  generatedBoards?: BingoBoard[];
}

export interface LoteriaCard {
  id: string;
  number: number;
  name: string;
  verse: string;
  comicVerse?: string;
  chapinVerse1?: string;
  chapinVerse2?: string;
  color: string;
  imageData?: string | null;
}

export type LoteriaVerseStyle = "classic" | "comic" | "chapin1" | "chapin2" | "both";

export interface LoteriaBoard {
  id: number;
  cards: number[];
}

export interface LoteriaState {
  variant: "cards" | "numbers";
  deckTheme?: "traditional" | "biblical";
  deck: LoteriaCard[];
  drawnIndices: number[];
  currentCardIndex?: number | null;
  digitCount: number;
  minNum: number;
  maxNum: number;
  allowRepeats: boolean;
  drawnNumbers: number[];
  voiceEnabled: boolean;
  verseStyle?: LoteriaVerseStyle;
  generatedBoards?: LoteriaBoard[];
}

export interface SecretSantaParticipant {
  id: string;
  name: string;
  exclusions: string[];
}

export interface SecretSantaAssignment {
  giverId: string;
  giverName: string;
  receiverId: string;
  receiverName: string;
  revealed: boolean;
}

export interface SecretSantaState {
  participants: SecretSantaParticipant[];
  assignments: SecretSantaAssignment[];
  currentTurnIndex: number;
  isTurnRevealed: boolean;
  hideFromOrganizer: boolean;
  eventBudget: string;
  eventDate: string;
}

export interface RaffleWinnerRecord {
  id: string;
  number: number;
  attemptInRound: number;
  winningPosition: number;
  prize: string;
  round: number;
  timestampMs: number;
}

export interface RaffleState {
  minNumber: number;
  maxNumber: number;
  winningPosition: number;
  requeueDiscarded: boolean;
  excludePreviousWinners: boolean;
  animationDurationMs: number;
  currentAttempt: number;
  currentNumber?: number | null;
  currentIsWinner: boolean;
  isDrawing: boolean;
  drawId: number;
  roundCounter: number;
  discardedInRound: number[];
  eliminatedNumbers: number[];
  winners: RaffleWinnerRecord[];
}

export interface TriviaQuestion {
  id: string;
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  reference: string;
}

export interface TriviaTeam {
  id: string;
  name: string;
  color: string;
  score: number;
}

export interface TriviaState {
  questions: TriviaQuestion[];
  currentIndex: number;
  revealAnswer: boolean;
  selectedIndex?: number | null;
  timerSeconds: number;
  timerRunning: boolean;
  timerStartedMs: number;
  teams: TriviaTeam[];
}

export interface WordDropEntry {
  word: string;
  hint: string;
  category?: string;
}

export interface WordDropMedia {
  waiting?: string | null;
  water?: string | null;
  flour?: string | null;
  pie?: string | null;
  victory?: string | null;
}

export interface WordDropState {
  style: "water" | "flour" | "pie";
  word: string;
  hint: string;
  showHint?: boolean;
  maxErrors: number;
  guessedLetters: string[];
  bank: WordDropEntry[];
  media?: WordDropMedia;
}

export interface BracketTeam {
  id: string;
  name: string;
  color: string;
  members: string[];
}

export interface BracketMatch {
  id: string;
  roundIndex: number;
  matchIndex: number;
  teamA?: string | null;
  teamB?: string | null;
  winner?: string | null;
}

export interface BracketState {
  viewMode: "teams" | "tournament";
  teamCount: number;
  teams: BracketTeam[];
  matches: BracketMatch[];
  totalRounds: number;
  champion?: string | null;
}

export interface AppState {
  entries: Entry[];
  settings: WheelSettings;
  history: WinnerRecord[];
  curtainMode: boolean;
  projectorOpen: boolean;
  spin: SpinState;
  roundCounter: number;
  bingo: BingoState;
  loteria: LoteriaState;
  secretSanta: SecretSantaState;
  raffle: RaffleState;
  trivia: TriviaState;
  wordDrop: WordDropState;
  bracket: BracketState;
}

export interface MonitorInfo {
  index: number;
  name: string;
  width: number;
  height: number;
  x: number;
  y: number;
  scaleFactor: number;
  isPrimary: boolean;
}

export const THEME_PALETTES: Record<string, { name: string; colors: string[] }> = {
  vibrant: {
    name: "Vibrante",
    colors: ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"],
  },
  pastel: {
    name: "Pastel",
    colors: ["#fca5a5", "#93c5fd", "#6ee7b7", "#fcd34d", "#c4b5fd", "#f9a8d4"],
  },
  neon: {
    name: "Neón",
    colors: ["#ff007f", "#00f0ff", "#39ff14", "#ffe600", "#9d00ff", "#ff5e00"],
  },
  corporate: {
    name: "Corporativo",
    colors: ["#1e3a8a", "#0284c7", "#0f766e", "#334155", "#4338ca", "#0369a1"],
  },
  sunset: {
    name: "Atardecer",
    colors: ["#be123c", "#e11d48", "#f97316", "#f59e0b", "#7e22ce", "#db2777"],
  },
};
