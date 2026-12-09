import {
  createPasskeyChallengeToken,
  readPasskeyChallengeToken,
} from "./passkey-challenge-token";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

export default (async () => {
  const secret = new TextEncoder().encode("x".repeat(32));
  const challenge = "abcdefghijklmnopqrstuvwxyz012345";
  const token = await createPasskeyChallengeToken(
    { purpose: "login", challenge },
    secret,
  );

  assertEqual(
    await readPasskeyChallengeToken(token, secret),
    { purpose: "login", challenge },
    "round trip",
  );
  assertEqual(
    await readPasskeyChallengeToken(
      token,
      new TextEncoder().encode("y".repeat(32)),
    ),
    null,
    "wrong secret",
  );
  assertEqual(await readPasskeyChallengeToken("nope", secret), null, "garbage");

  const shortToken = await createPasskeyChallengeToken(
    { purpose: "login", challenge: "short" },
    secret,
  );
  assertEqual(
    await readPasskeyChallengeToken(shortToken, secret),
    null,
    "short challenge rejected",
  );
  const spaced = await createPasskeyChallengeToken(
    { purpose: "login", challenge: "abcdefghijklmnop qrstuvwxyz" },
    secret,
  );
  assertEqual(
    await readPasskeyChallengeToken(spaced, secret),
    null,
    "challenge charset rejected",
  );

  const registerToken = await createPasskeyChallengeToken(
    { purpose: "register", challenge },
    secret,
  );
  const registerClaims = await readPasskeyChallengeToken(registerToken, secret);
  assertEqual(registerClaims?.purpose, "register", "register purpose");

  console.log("passkey-challenge-token ok");
})();
