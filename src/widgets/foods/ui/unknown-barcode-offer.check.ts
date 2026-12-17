import assert from "node:assert/strict";
import {
  showUnknownBarcodeLump,
  unknownBarcodeLead,
} from "./unknown-barcode-offer";

assert.equal(
  showUnknownBarcodeLump({
    hasLump: true,
    labelApplied: false,
    saving: false,
  }),
  true,
  "unknown barcode can still skip the product card",
);
assert.equal(
  showUnknownBarcodeLump({
    hasLump: true,
    labelApplied: true,
    saving: false,
  }),
  false,
  "a read label is not an either/or with a one-off portion",
);
assert.equal(
  showUnknownBarcodeLump({
    hasLump: true,
    labelApplied: false,
    saving: true,
  }),
  false,
  "saving the pack does not also open a lump",
);
assert.equal(
  showUnknownBarcodeLump({
    hasLump: false,
    labelApplied: false,
    saving: false,
  }),
  false,
  "no lump destination",
);
assert.match(
  unknownBarcodeLead(false),
  /запомнить пачку или записать только/,
  "before a label, both ways stay",
);
assert.match(
  unknownBarcodeLead(true),
  /запомни пачку/,
  "after a label, the next step is the product card",
);
assert.doesNotMatch(
  unknownBarcodeLead(true),
  /или/,
  "after a label, the lump is not offered in the same sentence",
);
