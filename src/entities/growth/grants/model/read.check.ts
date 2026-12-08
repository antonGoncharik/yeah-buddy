import { readGrantClaim, readGrantHome, readGrantIssue } from "./read";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const home = readGrantHome({
  outgoing: [
    {
      id: "g1",
      expires_at: "2026-10-27T00:00:00.000Z",
      claimed: true,
      person: "Оля",
    },
  ],
  athletes: [
    {
      id: "g2",
      expires_at: "2026-10-27T00:00:00.000Z",
      person: "Анна",
    },
  ],
});
assertEqual(home?.outgoing[0]?.person, "Оля", "claimed person");
assertEqual(home?.athletes[0]?.person, "Анна", "athlete name");
assertEqual(readGrantHome({ outgoing: [] }), null, "home needs both lists");
assertEqual(
  readGrantHome({
    outgoing: [],
    athletes: [{ id: "g2", expires_at: "2026-10-27", person: "  " }],
  }),
  null,
  "blank athlete name",
);
assertEqual(
  readGrantHome({
    outgoing: [{ id: "g1", expires_at: "", claimed: false, person: null }],
    athletes: [],
  }),
  null,
  "blank grant expiry",
);

assertEqual(
  readGrantIssue({ url: " https://yb.example/b ", grant: home?.outgoing[0] }),
  {
    url: "https://yb.example/b",
    text: "",
    grant: home?.outgoing[0],
  },
  "issue trims url and defaults text",
);
assertEqual(
  readGrantIssue({ url: " ", grant: home?.outgoing[0] }),
  null,
  "blank url",
);

assertEqual(readGrantClaim({ id: "g1" }), { id: "g1" }, "claim id");
assertEqual(readGrantClaim({ id: "" }), null, "blank claim id");
assertEqual(readGrantClaim({}), null, "claim without id");

console.log("grant read ok");
