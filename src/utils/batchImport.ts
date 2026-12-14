import * as XLSX from "xlsx";
import type { AppLanguage, TriviaQuestion, WordDropEntry } from "../types";

export const TRIVIA_AI_PROMPT = `Genera 15 preguntas bíblicas de opción múltiple en español.
Devuelve SOLO las líneas en este formato exacto (sin encabezados, sin numeración y sin texto extra):
Categoría | Pregunta | Opción A | Opción B | Opción C | Opción D | Correcta (A, B, C o D) | Referencia bíblica

Ejemplo:
Antiguo Testamento | ¿Quién construyó el arca? | Moisés | Noé | Abraham | David | B | Génesis 6:14`;

export const WORD_DROP_AI_PROMPT = `Genera 20 palabras o frases cortas bíblicas (máximo 3 palabras por frase) para un juego de adivinar letras.
Devuelve SOLO las líneas en este formato exacto (sin encabezados, sin numeración y sin texto extra):
PALABRA O FRASE | Pista breve o cita bíblica

Ejemplo:
ARCA DE NOE | Embarcación construida por fe (Génesis 6)
DAVID Y GOLIAT | La fe venció al gigante (1 Samuel 17)`;

export function getTriviaAiPrompt(lang: AppLanguage = "es"): string {
  if (lang === "en") {
    return `Generate 15 multiple-choice Bible trivia questions in English.
Return ONLY the lines in this exact format (no headers, no numbering, no extra text):
Category | Question | Option A | Option B | Option C | Option D | Correct (A, B, C or D) | Bible Reference

Example:
Old Testament | Who built the ark? | Moses | Noah | Abraham | David | B | Genesis 6:14`;
  }
  if (lang === "pt") {
    return `Gere 15 perguntas bíblicas de múltipla escolha em português.
Devolva APENAS as linhas neste formato exato (sem cabeçalhos, sem numeração e sem texto extra):
Categoria | Pergunta | Opção A | Opção B | Opção C | Opção D | Correta (A, B, C ou D) | Referência bíblica

Exemplo:
Antigo Testamento | Quem construiu a arca? | Moisés | Noé | Abraão | Davi | B | Gênesis 6:14`;
  }
  return TRIVIA_AI_PROMPT;
}

export function getWordDropAiPrompt(lang: AppLanguage = "es"): string {
  if (lang === "en") {
    return `Generate 20 short Bible words or phrases (max 3 words each) for a letter-guessing game.
Return ONLY the lines in this exact format (no headers, no numbering, no extra text):
WORD OR PHRASE | Short hint or Bible verse

Example:
NOAHS ARK | Vessel built by faith (Genesis 6)
DAVID AND GOLIATH | Faith overcame the giant (1 Samuel 17)`;
  }
  if (lang === "pt") {
    return `Gere 20 palavras ou frases curtas bíblicas (máximo 3 palavras) para um jogo de adivinhar letras.
Devolva APENAS as linhas neste formato exato (sem cabeçalhos, sem numeração e sem texto extra):
PALAVRA OU FRASE | Dica curta ou referência bíblica

Exemplo:
ARCA DE NOE | Embarcação construída pela fé (Gênesis 6)
DAVI E GOLIAS | A fé venceu o gigante (1 Samuel 17)`;
  }
  return WORD_DROP_AI_PROMPT;
}

function detectSeparator(line: string): string {
  if (line.includes("|")) return "|";
  if (line.includes("\t")) return "\t";
  if (line.includes(";")) return ";";
  return ",";
}

function parseCorrectIndex(raw: string): number {
  const clean = raw.trim().toUpperCase();
  if (clean === "A" || clean === "1") return 0;
  if (clean === "B" || clean === "2") return 1;
  if (clean === "C" || clean === "3") return 2;
  if (clean === "D" || clean === "4") return 3;
  return -1;
}

export interface ParsedTriviaResult {
  valid: TriviaQuestion[];
  errors: string[];
}

export function parseTriviaText(text: string): ParsedTriviaResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const valid: TriviaQuestion[] = [];
  const errors: string[] = [];
  const stamp = Date.now();

  lines.forEach((line, idx) => {
    const sep = detectSeparator(line);
    const cols = line.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, "$1").trim());

    // Skip obvious header row
    if (
      idx === 0 &&
      cols.length >= 6 &&
      /categor[ií]a|pregunta/i.test(cols[0] + " " + cols[1])
    ) {
      return;
    }

    if (cols.length < 7) {
      errors.push(`Línea ${idx + 1}: faltan columnas (se esperan al menos 7).`);
      return;
    }

    const [category, question, optA, optB, optC, optD, correctRaw, reference = ""] = cols;
    if (!question || !optA || !optB || !optC || !optD) {
      errors.push(`Línea ${idx + 1}: pregunta u opciones vacías.`);
      return;
    }

    const correctIndex = parseCorrectIndex(correctRaw);
    if (correctIndex < 0) {
      errors.push(`Línea ${idx + 1}: respuesta correcta inválida ("${correctRaw}"). Usa A-D o 1-4.`);
      return;
    }

    valid.push({
      id: `batch-triv-${stamp}-${idx}`,
      category: category || "General",
      question,
      options: [optA, optB, optC, optD],
      correctIndex,
      reference,
    });
  });

  return { valid, errors };
}

export interface ParsedWordDropResult {
  valid: WordDropEntry[];
  skippedDuplicates: number;
}

export function parseWordDropText(text: string): ParsedWordDropResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const seen = new Set<string>();
  const valid: WordDropEntry[] = [];
  let skippedDuplicates = 0;

  lines.forEach((line, idx) => {
    const sep = line.includes("|")
      ? "|"
      : line.includes("\t")
      ? "\t"
      : line.includes(";")
      ? ";"
      : null;

    const cols = sep
      ? line.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, "$1").trim())
      : [line.trim()];

    if (
      idx === 0 &&
      /^(palabra|frase|palabra o frase)$/i.test(cols[0])
    ) {
      return;
    }

    const word = (cols[0] || "").trim().toUpperCase();
    const hint = (cols[1] || "").trim();
    if (!word) return;

    if (seen.has(word)) {
      skippedDuplicates += 1;
      return;
    }
    seen.add(word);
    valid.push({ word, hint });
  });

  return { valid, skippedDuplicates };
}

export async function readBatchFileAsText(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".xls") || lower.endsWith(".xlsx")) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) return "";
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
    });
    return rows
      .filter((row) => Array.isArray(row) && row.some((cell) => String(cell ?? "").trim() !== ""))
      .map((row) => (row as unknown[]).map((cell) => String(cell ?? "").trim()).join(" | "))
      .join("\n");
  }
  return file.text();
}

export function downloadTriviaTemplateXls(lang: AppLanguage = "es"): void {
  const rows =
    lang === "en"
      ? [
          ["Category", "Question", "Option A", "Option B", "Option C", "Option D", "Correct (A-D)", "Reference"],
          ["Old Testament", "Who built the ark in obedience to God?", "Moses", "Noah", "Abraham", "David", "B", "Genesis 6:14"],
          ["New Testament", "In what town was Jesus born?", "Nazareth", "Jerusalem", "Bethlehem", "Capernaum", "C", "Matthew 2:1"],
          ["Parables", "What did the wise man build his house upon?", "Sand", "Rock", "Wood", "A hill", "B", "Matthew 7:24"],
        ]
      : lang === "pt"
      ? [
          ["Categoria", "Pergunta", "Opção A", "Opção B", "Opção C", "Opção D", "Correta (A-D)", "Referência"],
          ["Antigo Testamento", "Quem construiu a arca por obediência a Deus?", "Moisés", "Noé", "Abraão", "Davi", "B", "Gênesis 6:14"],
          ["Novo Testamento", "Em que cidade nasceu Jesus?", "Nazaré", "Jerusalém", "Belém", "Cafarnaum", "C", "Mateus 2:1"],
          ["Parábolas", "Sobre o que o homem prudente edificou sua casa?", "Areia", "Rocha", "Madeira", "Monte", "B", "Mateus 7:24"],
        ]
      : [
          ["Categoría", "Pregunta", "Opción A", "Opción B", "Opción C", "Opción D", "Correcta (A-D)", "Referencia"],
          ["Antiguo Testamento", "¿Quién construyó el arca por obediencia a Dios?", "Moisés", "Noé", "Abraham", "David", "B", "Génesis 6:14"],
          ["Nuevo Testamento", "¿En qué ciudad nació Jesús?", "Nazaret", "Jerusalén", "Belén", "Capernaúm", "C", "Mateo 2:1"],
          ["Parábolas", "¿Sobre qué edificó su casa el hombre prudente?", "Sobre la arena", "Sobre la roca", "Sobre madera", "Sobre el monte", "B", "Mateo 7:24"],
        ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [
    { wch: 20 },
    { wch: 44 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Trivia");
  XLSX.writeFile(wb, `plantilla_trivia_${lang}.xls`, { bookType: "xls" });
}

export function exportTriviaXls(questions: TriviaQuestion[]): void {
  const letters = ["A", "B", "C", "D"];
  const rows = [
    ["Categoría", "Pregunta", "Opción A", "Opción B", "Opción C", "Opción D", "Correcta (A-D)", "Referencia"],
    ...questions.map((q) => [
      q.category,
      q.question,
      q.options[0],
      q.options[1],
      q.options[2],
      q.options[3],
      letters[q.correctIndex] || "A",
      q.reference,
    ]),
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "Trivia");
  XLSX.writeFile(wb, "respaldo_trivia.xls", { bookType: "xls" });
}

export function downloadWordDropTemplateXls(lang: AppLanguage = "es"): void {
  const rows =
    lang === "en"
      ? [
          ["Word or Phrase", "Hint (Optional)"],
          ["NOAHS ARK", "Vessel built by faith (Genesis 6)"],
          ["DAVID AND GOLIATH", "Faith overcame the giant (1 Samuel 17)"],
          ["STAR OF BETHLEHEM", "Guided the wise men from the east (Matthew 2)"],
          ["RED SEA", "God parted it for Israel to walk through"],
        ]
      : lang === "pt"
      ? [
          ["Palavra ou Frase", "Dica (Opcional)"],
          ["ARCA DE NOE", "Embarcação construída pela fé (Gênesis 6)"],
          ["DAVI E GOLIAS", "A fé venceu o gigante (1 Samuel 17)"],
          ["ESTRELA DE BELEM", "Guiou os sábios do oriente (Mateus 2)"],
          ["MAR VERMELHO", "Deus abriu caminho em seco para Israel"],
        ]
      : [
          ["Palabra o Frase", "Pista (Opcional)"],
          ["ARCA DE NOE", "Embarcación construida por fe (Génesis 6)"],
          ["DAVID Y GOLIAT", "La fe venció al gigante (1 Samuel 17)"],
          ["ESTRELLA DE BELEN", "Guió a los sabios de oriente (Mateo 2)"],
          ["MAR ROJO", "Dios abrió camino en seco para Israel"],
        ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 26 }, { wch: 46 }];
  XLSX.utils.book_append_sheet(wb, ws, "Pastelazo");
  XLSX.writeFile(wb, `plantilla_pastelazo_${lang}.xls`, { bookType: "xls" });
}

export function exportWordDropXls(entries: WordDropEntry[]): void {
  const rows = [
    ["Palabra o Frase", "Pista (Opcional)"],
    ...entries.map((e) => [e.word, e.hint]),
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "Pastelazo");
  XLSX.writeFile(wb, "respaldo_pastelazo.xls", { bookType: "xls" });
}
