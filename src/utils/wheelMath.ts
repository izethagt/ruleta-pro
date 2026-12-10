import { Entry } from "../types";

export interface SliceArc {
  entry: Entry;
  startAngle: number;
  endAngle: number;
}

const TWO_PI = Math.PI * 2;
const POINTER_ANGLE = Math.PI * 1.5; // 12 o'clock

export function computeSlices(entries: Entry[], proportional: boolean): SliceArc[] {
  const active = entries.filter((e) => e.enabled);
  if (active.length === 0) return [];

  const weights = active.map((e) => (proportional ? Math.max(0.01, e.weight) : 1));
  const total = weights.reduce((acc, w) => acc + w, 0);

  let cursor = 0;
  return active.map((entry, idx) => {
    const span = (weights[idx] / total) * TWO_PI;
    const arc: SliceArc = {
      entry,
      startAngle: cursor,
      endAngle: cursor + span,
    };
    cursor += span;
    return arc;
  });
}

export function normalizeAngle(rad: number): number {
  return ((rad % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * Returns the index of the slice currently under the 12 o'clock pointer.
 */
export function getSliceIndexAtRotation(slices: SliceArc[], wheelRotation: number): number {
  if (slices.length === 0) return -1;
  const localAngle = normalizeAngle(POINTER_ANGLE - wheelRotation);
  for (let i = 0; i < slices.length; i++) {
    if (localAngle >= slices[i].startAngle && localAngle < slices[i].endAngle) {
      return i;
    }
  }
  return slices.length - 1;
}

/**
 * Picks crisp black or white text color depending on background hex luminance.
 */
export function getContrastTextColor(hexColor: string): string {
  const clean = hexColor.replace("#", "");
  if (clean.length !== 6) return "#ffffff";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#0f172a" : "#ffffff";
}
