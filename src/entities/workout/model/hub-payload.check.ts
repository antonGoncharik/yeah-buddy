import {
  parseCurrentMacroState,
  readCanBackfillYesterday,
  readCanUnskip,
  readQueueLastTemplateId,
} from "./hub-payload";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(readCanUnskip({ can_unskip: true }), true, "unskip is only true");
assertEqual(
  readCanUnskip({ can_unskip: 1 }),
  false,
  "a numeric flag is not unskip",
);
assertEqual(readCanUnskip(null), false, "no payload cannot unskip");
assertEqual(
  readCanBackfillYesterday({ can_backfill_yesterday: true }),
  true,
  "yesterday can be filled",
);
assertEqual(
  readCanBackfillYesterday({}),
  false,
  "a missing flag cannot fill yesterday",
);
assertEqual(
  readQueueLastTemplateId({ queue_last_template_id: "" }),
  null,
  "a blank queue id drops",
);
assertEqual(
  readQueueLastTemplateId({ queue_last_template_id: "tpl" }),
  "tpl",
  "a queue id stays",
);

assertEqual(
  parseCurrentMacroState({}),
  null,
  "a hub without a macro key drops",
);
const state = parseCurrentMacroState({
  macro: null,
  phase: { id: "p", phase_type: "" },
  phases: [
    { id: "ok", phase_type: "base", start_date: "2026-09-01" },
    { phase_type: "base" },
  ],
});
assertEqual(state?.macro, null, "a null cycle stays null");
assertEqual(state?.phase, null, "a blank phase drops");
assertEqual(state?.phases.length, 1, "a phase without an id drops");

console.log("hub payload ok");
