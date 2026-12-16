import assert from "node:assert/strict";
import { mealCaptureFoldLabel } from "./meal-capture-label";

assert.equal(
  mealCaptureFoldLabel({
    plate: true,
    voice: true,
    barcode: true,
    label: false,
    text: false,
  }),
  "Фото, голос или штрихкод",
  "previous fold label without the package photo",
);
assert.equal(
  mealCaptureFoldLabel({
    plate: true,
    voice: true,
    barcode: true,
    label: true,
    text: true,
  }),
  "Фото, голос, штрихкод, этикетка или текст",
  "label sits with the barcode",
);
assert.equal(
  mealCaptureFoldLabel({
    plate: false,
    voice: false,
    barcode: true,
    label: true,
    text: false,
  }),
  "Штрихкод или этикетка",
  "barcode and label only",
);
assert.equal(
  mealCaptureFoldLabel({
    plate: false,
    voice: false,
    barcode: false,
    label: true,
    text: false,
  }),
  "Этикетка",
  "label alone",
);
