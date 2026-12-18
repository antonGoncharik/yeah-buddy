import {
  keyboardBlurAction,
  overlayBackCloses,
  overlayBackMissed,
  overlayIdFromState,
} from "./overlay-history";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

assertEqual(overlayIdFromState(null), null, "empty history");
assertEqual(overlayIdFromState({ ybOverlay: 4 }), 4, "overlay id");
assertEqual(overlayIdFromState({ ybOverlay: "4" }), null, "id is a number");
assertEqual(
  overlayBackMissed({ armedId: 4, historyId: 4 }),
  true,
  "back left the same overlay on top",
);
assertEqual(
  overlayBackMissed({ armedId: 4, historyId: null }),
  false,
  "back popped the overlay",
);
assertEqual(
  overlayBackCloses({ historyOverlay: true, keyboard: true }),
  "overlay",
  "open portion or camera wins",
);
assertEqual(
  overlayBackCloses({ historyOverlay: false, keyboard: true }),
  "keyboard",
  "keyboard closes before leaving",
);
assertEqual(
  overlayBackCloses({ historyOverlay: false, keyboard: false }),
  null,
  "nothing open navigates",
);
assertEqual(keyboardBlurAction(true), "drop", "save keeps the tap");
assertEqual(keyboardBlurAction(false), "back", "blur alone steps back");

console.log("overlay history ok");
