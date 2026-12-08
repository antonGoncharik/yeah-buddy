---
name: fsd-layers
description: >-
  Place and import Yeah Buddy modules under Feature-Sliced Design.
  Use when adding or moving code under src, fixing a Steiger violation,
  wiring a screen to a route, or crossing slice boundaries with @x.
---

# FSD layers

## When to use

Any new or moved file under `src/` except a pure route file in `src/app`. Run this before inventing a folder.

## Layers, top to bottom

1. `src/_pages` — screens. A screen is a slice such as `src/_pages/today/today`, with `ui/` and `index.ts`.
2. `src/_app` — shell (nav, Telegram boot, outbox). Files sit directly in the folder.
3. `src/widgets`
4. `src/features`
5. `src/entities`
6. `src/shared` — `api`, `config`, `lib`, `ui`.

`src/app` is the App Router. Steiger ignores `src/app/**`. A page imports its screen and stays thin: `src/app/(app)/today/page.tsx` imports `TodayScreen` from `@/_pages/today/today`.

The `_` prefix on `_pages` and `_app` exists so Next.js does not treat those folders as the Pages Router.

## Public API

- `index.ts` — safe for client components.
- `index.server.ts` — Supabase, env, and other server-only exports. Route handlers import this entry.
- Do not import another slice's `model/` or `ui/`.

## Imports

A file may import its own slice, or a slice on a lower layer, through that slice's public entry (`@/entities/food`, `@/features/diary/index.server`).

Same-layer slices do not import each other. Add a public entry at `<slice>/@x/<consumer>/` and import `@/<layer>/<slice>/@x/<consumer>` (append `/index.server` when the export is server-only). Existing shape: `src/entities/day/@x/telegram`, used as `@/entities/day/@x/telegram`.

`src/app` is not imported from these layers. Handlers call feature and entity server APIs.

## Steiger

`steiger.config.ts` uses `@feature-sliced/steiger-plugin` recommended rules, then:

- ignores `src/app/**`
- turns off `fsd/typo-in-layer-name` for `src/_pages/**` and `src/_app/**`
- turns off `fsd/insignificant-slice` because the only importer of some slices is a route in `src/app`

Check with `npm run lint:fsd` (`steiger ./src`). Do not disable another rule to make a new violation pass.

## Steps

1. Put the module on the lowest layer that still describes it. A screen stays in `_pages`; a domain type or store stays in `entities`; an action that uses several entities stays in `features`.
2. Export it from `index.ts` or `index.server.ts`. Keep server code out of `index.ts`.
3. If the importer is the same layer, add `@x/<consumer>` instead of importing the slice root.
4. Run `npm run lint:fsd`.
