# Standards

## Project

Sound Arcade is an audio-first arcade collection: every game must be fully playable by blind and sighted players via keyboard and spatial audio/TTS alone. Visuals are supplementary and never load-bearing.

Two implementations live side by side: the C# desktop app (`Source/`) and the TypeScript web app (`Web/`). The Project and Design Principles sections apply to both; the language sections apply to their own codebase. A change to one does not have to be mirrored in the other unless the story says so.

- **Accessibility (non-negotiable)**: every state change emits an audio event or TTS announcement; no mechanic relies solely on visual information; menus navigate with arrow keys + Enter, announced via `ITts` on focus; spatial position must be communicable via audio alone.
- **Input**: navigation is arrow keys, Enter, Escape; all input flows through `IInput`, never polled directly from Raylib or the DOM in game code.
- **Audio**: all objects have a 3D world position; the engine handles panning/attenuation for positional audio; TTS covers menus, scores, and significant events.
- **Graphics**: limited to primitive 3D shapes (boxes, spheres, lines, points) with a simple orthographic camera; visuals are additive only — removing them must never break gameplay.
- **Collision**: computed in 3D world space (spheres, boxes); 2D games simply default z to 0.
- **Mini-games**: each is a self-contained module, registered with the Application host at wiring time and driven uniformly through a shared interface. Complex games get their own `Domain.{Game}` project (C#) or `games/{game}` folder (web); shared logic stays in `Domain`.
- **Deferred**: Android platform target implementation (MAUI vs MonoGame vs others) is undecided.

## Design Principles

- **Clean Architecture**: dependencies point inward only, toward Domain (`Application → Domain.{Game} → Domain`, `Application/Infrastructure → Abstractions`). Business logic, orchestration, and infrastructure stay clearly separated.
- **Platform Abstraction Layer (PAL)**: the contract between game logic and platform, defined in `Abstractions`. Game logic never calls Raylib or browser APIs directly, only `IRenderer`, `IAudio`, `IInput`, `ITts`, `IWindow` (`IFrameLoop` on the web). All PAL method signatures use platform primitive types only (`int`, `string`, `Vector3`, etc.) — no Domain models cross the boundary.
- **DDD encapsulation**: domain entities manage their own state through explicit methods, never public setters. Business rules and invariants live in the Domain layer; use cases live in the Application layer.

## C# Standards

- No `var` — always explicit types.
- Use `this.` for instance members; always use block bodies for methods.
- Stateful types expose private setters plus explicit state-transition methods (e.g. a `Player` with a private-set `Health` mutated only via `TakeDamage`/`Heal`, never by setting the field directly).
- Avoid single-use local variables — inline the expression instead.
- Define constants or enums for meaningful values instead of hardcoding them; never hardcode string values.
- Avoid redundant words in names (`GameLoop`, not `RiverRunGameLoop`, when context is already clear).
- Prefer `foreach` over `for`.
- Provide concise XML doc comments on all classes, methods, and properties.
- Unit test all Domain logic; Application and Infrastructure code may be untested or covered by integration tests only.

## TypeScript Standards

- `strict` TypeScript; no `any`, no non-null assertions (`!`), no `@ts-ignore`.
- Explicit accessibility modifiers on class members and explicit return types on functions and methods.
- Keep state private with read-only getters plus explicit state-transition methods; mark everything that never changes `readonly`.
- Avoid single-use local variables, define constants or enums for meaningful values, avoid redundant words in names, and prefer `for...of` over index loops, as in the C# code.
- Layer folders mirror the C# projects: `abstractions`, `domain`, `games/{game}`, `infrastructure`, `application`. ESLint enforces that dependencies point inward only.
- Files are kebab-case and named after their main export; types keep the names used in the C# code (e.g. `IAudio`) so the two codebases stay easy to compare.
- Provide concise JSDoc comments on exported types and public members, except where a member only implements a documented interface.
- The web app is a static site. Three.js (3D rendering) is the only runtime dependency; do not add others without prior agreement.
- `abstractions`, `domain` and `games` are type-checked without DOM types; anything that needs the browser or Three.js belongs in `infrastructure` or `application`.
- Unit test all `domain` and `games` logic with Vitest.

## Verifying Web Changes

- Playwright is a dev dependency and part of the development loop: while developing, run the affected flow in a real browser with Playwright, not only the unit tests.
- Every user-facing change needs a Playwright test in `Web/tests/e2e` that drives the app by keyboard alone and asserts what the player hears (speech and sounds), not only what is drawn.
- Run `npm run verify` in `Web/` (lint, unit tests, build, Playwright) before a change is considered done.
- Playwright cannot judge how audio sounds or how a real screen reader behaves. Changes to audio or speech also need a manual listen; say so when that has not been done.
