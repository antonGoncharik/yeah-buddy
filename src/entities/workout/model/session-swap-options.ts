import type { SwapEquipmentKind } from "./session-swap";
import type { MuscleId } from "./types/muscles";

export type SessionSwapOption = {
  exerciseId: string;
  name: string;
  line: string | null;
  equipment: SwapEquipmentKind;
  fromCatalog: boolean;
};

const VALID_EQ = new Set<SwapEquipmentKind>([
  "dumbbell",
  "machine",
  "barbell",
  "bodyweight",
]);

export function readSessionSwapOptions(data: unknown): {
  muscle: string | null;
  muscleId: MuscleId | null;
  options: SessionSwapOption[];
} {
  if (typeof data !== "object" || data == null) {
    return { muscle: null, muscleId: null, options: [] };
  }
  const muscle =
    "muscle" in data && typeof data.muscle === "string" ? data.muscle : null;
  const muscleId =
    "muscleId" in data && typeof data.muscleId === "string"
      ? (data.muscleId as MuscleId)
      : null;
  const raw =
    "options" in data && Array.isArray(data.options) ? data.options : [];
  const options = raw.flatMap((item) => {
    if (typeof item !== "object" || item == null) {
      return [];
    }
    if (!("exerciseId" in item) || typeof item.exerciseId !== "string") {
      return [];
    }
    if (!("name" in item) || typeof item.name !== "string") {
      return [];
    }
    const line =
      "line" in item && typeof item.line === "string" ? item.line : null;
    const equipment =
      "equipment" in item &&
      typeof item.equipment === "string" &&
      VALID_EQ.has(item.equipment as SwapEquipmentKind)
        ? (item.equipment as SwapEquipmentKind)
        : "dumbbell";
    const fromCatalog = "fromCatalog" in item && item.fromCatalog === true;
    return [
      {
        exerciseId: item.exerciseId,
        name: item.name,
        line,
        equipment,
        fromCatalog,
      },
    ];
  });
  return { muscle, muscleId, options };
}
