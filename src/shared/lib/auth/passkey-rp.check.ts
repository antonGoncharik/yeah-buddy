import { passkeyRelyingParty, passkeyRpNeedsHostname } from "./passkey-rp";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  passkeyRelyingParty({
    requestUrl: "https://yeah.example/today",
    configuredUrl: "https://yeah.example",
  }),
  { rpID: "yeah.example", origins: ["https://yeah.example"] },
  "configured host",
);
assertEqual(
  passkeyRelyingParty({
    requestUrl: "http://localhost:3000/api/auth/passkey",
  }),
  { rpID: "localhost", origins: ["http://localhost:3000"] },
  "localhost keeps the port",
);
assertEqual(
  passkeyRelyingParty({
    requestUrl: "http://internal/today",
    forwardedHost: "yeah.example",
    forwardedProto: "https",
  }),
  { rpID: "yeah.example", origins: ["https://yeah.example"] },
  "forwarded host",
);
assertEqual(passkeyRpNeedsHostname("localhost"), false, "localhost is a host");
assertEqual(passkeyRpNeedsHostname("yeah.example"), false, "domain is a host");
assertEqual(passkeyRpNeedsHostname("127.0.0.1"), true, "ip needs a hostname");

console.log("passkey-rp ok");
