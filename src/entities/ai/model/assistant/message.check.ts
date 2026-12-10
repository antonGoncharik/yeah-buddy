import { parseAssistantMessage } from "./message";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  parseAssistantMessage("Белок **закрыт** сегодня."),
  [
    {
      kind: "p",
      inlines: [
        { strong: false, text: "Белок " },
        { strong: true, text: "закрыт" },
        { strong: false, text: " сегодня." },
      ],
    },
  ],
  "emphasis",
);

assertEqual(
  parseAssistantMessage("- овсянка\n- молоко\n\n1. взвесься"),
  [
    {
      kind: "ul",
      items: [
        [{ strong: false, text: "овсянка" }],
        [{ strong: false, text: "молоко" }],
      ],
    },
    {
      kind: "ol",
      items: [[{ strong: false, text: "взвесься" }]],
    },
  ],
  "lists",
);

assertEqual(
  parseAssistantMessage("см. <script>alert(1)</script>"),
  [
    {
      kind: "p",
      inlines: [{ strong: false, text: "см. <script>alert(1)</script>" }],
    },
  ],
  "html stays text",
);

console.log("assistant message ok");
