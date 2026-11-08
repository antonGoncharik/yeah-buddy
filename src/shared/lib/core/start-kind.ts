export const FIRST_START_KINDS = [
  "program",
  "pack",
  "coach",
  "buddy",
  "barbell",
  "meal",
  "landing",
] as const;

export type FirstStartKind = (typeof FIRST_START_KINDS)[number];
