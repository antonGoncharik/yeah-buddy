import { readBuddyBoard } from "./parse";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const board = {
  id: "b1",
  athlete_name: "  Антон  ",
  expires_at: "2026-09-12T00:00:00Z",
  date: "2026-09-11",
  food_logged: true,
  protein_ok: false,
  gym: { state: "done", label: "Жим" },
};

assertEqual(
  readBuddyBoard({ board })?.athlete_name,
  "Антон",
  "the name is trimmed",
);
assertEqual(
  readBuddyBoard({ board })?.gym,
  { state: "done", label: "Жим" },
  "gym stays",
);
assertEqual(
  readBuddyBoard({ board: { ...board, date: "2026-02-31" } }),
  null,
  "31 February is not a board date",
);
assertEqual(
  readBuddyBoard({
    board: { ...board, gym: { state: "later", label: "Жим" } },
  }),
  null,
  "an unknown gym state drops",
);
assertEqual(readBuddyBoard({}), null, "no board");

console.log("buddy board ok");
