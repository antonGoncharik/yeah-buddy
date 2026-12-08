import { readFileSync } from "node:fs";

function fail(message) {
  console.error(message);
  process.exit(1);
}

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
const ci = readFileSync(".github/workflows/ci.yml", "utf8");

if (!pkg.scripts?.verify?.includes("npm test")) {
  fail("npm run verify must run npm test");
}
if (!pkg.scripts?.test?.includes("scripts/run-checks.ts")) {
  fail("npm test must run scripts/run-checks.ts");
}
if (!String(vercel.buildCommand).includes("npm run verify")) {
  fail("Vercel buildCommand must run npm run verify before the build");
}
if (vercel.ignoreCommand !== "exit 1") {
  fail("Vercel ignoreCommand must be exit 1 so a deploy cannot skip verify");
}
if (!ci.includes("npm run verify")) {
  fail("GitHub CI must run npm run verify");
}
if (ci.includes("continue-on-error: true")) {
  fail("GitHub CI must not continue after a failed check");
}
if (!ci.includes("node scripts/assert-verify-wired.mjs")) {
  fail("GitHub CI must keep the verify wiring check");
}
