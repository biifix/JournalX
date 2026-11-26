// Emotions a trader can tag on a trade review. The list lives here, not in the database,
// so it can change without a migration; unknown values are dropped on save.

export const EMOTIONS = [
  { id: "confident", label: "Confident", tone: "good" },
  { id: "calm", label: "Calm", tone: "good" },
  { id: "focused", label: "Focused", tone: "good" },
  { id: "patient", label: "Patient", tone: "good" },
  { id: "disciplined", label: "Disciplined", tone: "good" },
  { id: "anxious", label: "Anxious", tone: "bad" },
  { id: "fearful", label: "Fearful", tone: "bad" },
  { id: "hesitant", label: "Hesitant", tone: "bad" },
  { id: "fomo", label: "FOMO", tone: "bad" },
  { id: "greedy", label: "Greedy", tone: "bad" },
  { id: "impatient", label: "Impatient", tone: "bad" },
  { id: "frustrated", label: "Frustrated", tone: "bad" },
  { id: "revenge", label: "Revenge", tone: "bad" },
  { id: "overconfident", label: "Overconfident", tone: "bad" },
  { id: "bored", label: "Bored", tone: "neutral" },
  { id: "tired", label: "Tired", tone: "neutral" },
] as const;

export type EmotionId = (typeof EMOTIONS)[number]["id"];

const IDS = new Set<string>(EMOTIONS.map((e) => e.id));

/** Keep only known emotions, once each, in list order. */
export function cleanEmotions(values: unknown[]): EmotionId[] {
  const picked = new Set(values.map(String).filter((v) => IDS.has(v)));
  return EMOTIONS.filter((e) => picked.has(e.id)).map((e) => e.id);
}
