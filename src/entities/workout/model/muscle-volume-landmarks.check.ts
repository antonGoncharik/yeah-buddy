import {
  muscleSize,
  muscleVolumeLandmarkLine,
  volumeBandFromLandmarks,
  volumeLandmarksForMuscle,
} from "./muscle-volume-landmarks";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const chest = volumeLandmarksForMuscle("chest");
assertEqual(chest, { mev: 8, mav: 16, mrv: 22 }, "chest landmarks");
assertEqual(muscleSize("chest"), "large", "chest is large");
assertEqual(muscleSize("biceps"), "small", "biceps is small");
assertEqual(muscleSize("abs"), "small", "core recovers with small muscles");
assertEqual(
  [0, 4, 8, 16, 23].map((sets) => volumeBandFromLandmarks(sets, chest)),
  [0, 1, 2, 3, 4],
  "bands follow the landmarks",
);
assertEqual(
  muscleVolumeLandmarkLine("chest"),
  "До 8 — мало, до 16 — можно больше, до 22 — хватает, дальше много.",
  "chest line",
);
