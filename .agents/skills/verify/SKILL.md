---

name: verify
description: >-
Run Yeah Buddy's npm run verify and read its failures.
Use before committing a TypeScript change, when Biome, Steiger, a
*.check.ts file, or tsc fails, and when the Vercel build fails.
---

# Verify

## When to use

Run `npm run verify` before committing `.ts`, `.tsx`, SQL those files assume, or a config Biome or `tsc` reads. Do not commit while it is red. Markdown-only edits do not need it.

## What it runs

`npm run verify` is:

```text
npm run lint && npm run lint:fsd && npm test && next typegen && tsc --noEmit --incremental false
```

| Step   | Command                                                | Failure means                                                                                                                                                            |
| ------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lint   | `biome check`                                          | Format or a recommended Biome / Next / React rule. `npm run format` rewrites formatting; then re-run lint.                                                               |
| FSD    | `steiger ./src`                                        | Import direction or public API. Fix the import; see `.agents/skills/fsd-layers/SKILL.md`. Do not turn off a new rule in `steiger.config.ts`.                             |
| Checks | `tsx scripts/run-checks.ts`                            | A `src/**/*.check.ts` file threw. The runner sorts paths, imports each module, and awaits `default` when it is a Promise. Zero check files throws `no *.check.ts files`. |
| Types  | `next typegen` then `tsc --noEmit --incremental false` | A type error, including generated route types. `tsconfig.json` paths are `@/*` → `./src/*`. `incremental` is false here even though the tsconfig turns it on.            |

Vercel `buildCommand` in `vercel.json` is `npm run verify && npm run build`. A green verify is what the deploy runs before `next build`.

## Checks

Put asserts in a `*.check.ts` next to the module. There is no `describe` / `it`. Copy the local `assertEqual` in `src/features/telegram/model/reminders.check.ts`: compare `JSON.stringify` and throw `${label}: got ..., expected ...`. Top-level code runs on import.

`npm test` is only this runner. `npm run e2e` is Playwright and is not part of verify. `npm run e2e:smoke` runs `e2e/smoke.spec.ts` with `E2E_SMOKE=1`.

## After a UI change

Verify does not open the app. For a screen, layout, or client-state change, also exercise the flow in the browser (`npm run dev`). A typecheck does not prove the screen works.
