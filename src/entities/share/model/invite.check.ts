import { readInvitePayload } from "./invite";
import {
  readPreparedMessageId,
  readPreparedQuery,
  shareUnavailableMessage,
} from "./share-message";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(readInvitePayload({ url: "  " }), null, "a blank invite url drops");
assertEqual(readInvitePayload(null), null, "no invite");
assertEqual(
  readInvitePayload({ url: " https://t.me/yeah ", text: 1 }),
  { url: "https://t.me/yeah", text: "" },
  "the url is trimmed and a missing text is empty",
);

assertEqual(
  readPreparedMessageId({ id: "  " }),
  null,
  "a blank prepared id drops",
);
assertEqual(
  readPreparedMessageId({ id: " msg " }),
  "msg",
  "a prepared id is trimmed",
);
assertEqual(readPreparedQuery({ query: "  " }), null, "a blank query drops");
assertEqual(readPreparedQuery({ query: " жим " }), "жим", "a query is trimmed");
assertEqual(
  shareUnavailableMessage().length > 0,
  true,
  "share failure has a line",
);

console.log("share reads ok");
