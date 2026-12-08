import {
  timezoneCaption,
  timezoneChoiceLabel,
  timezoneChoicesFor,
  timezoneZoneName,
} from "./timezone-label";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(timezoneChoiceLabel("Europe/Minsk"), "Минск", "Minsk is named");
assertEqual(timezoneChoiceLabel("Europe/Moscow"), "Москва", "Moscow is named");
assertEqual(
  timezoneZoneName("America/New_York"),
  "America/New York",
  "underscores become spaces",
);
assertEqual(
  timezoneChoicesFor("America/New_York")[0]?.id,
  "America/New_York",
  "an unlisted zone is offered first",
);
assertEqual(
  timezoneChoicesFor("Europe/Minsk").some(
    (choice) => choice.id === "America/New_York",
  ),
  false,
  "a listed zone does not invent an extra row",
);

const caption = timezoneCaption(
  "Europe/Minsk",
  new Date("2026-09-11T21:30:00Z"),
);
assertEqual(
  caption.startsWith("Минск · сейчас "),
  true,
  "the caption names Minsk",
);
assertEqual(caption.includes("00:30"), true, "21:30 UTC is 00:30 in Minsk");

console.log("timezone label ok");
