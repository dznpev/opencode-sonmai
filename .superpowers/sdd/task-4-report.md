# Task 4 report — wire effects runtime into GUI lifecycle

## Status

Implemented and committed the focused GUI integration.

## Changes

- Updated `src/gui.tsx` to import `createEffectsRuntime`.
- Constructed exactly one effects runtime during plugin setup immediately after setting the plugin-owned `document.documentElement[data-sonmai]` attribute.
- Passed the current `document` and `window` adapters to the runtime.
- Added a Solid reactive effect that reads the current preset and calls `runtime.sync(preset)`, so effect changes reach the runtime lifecycle without changing the existing CSS, pointer, or font restoration paths.
- Updated cleanup ordering so `runtime.dispose()` runs before pointer cleanup and before removing `data-sonmai`.
- No runtime semantic state signals were added: the available GUI/plugin API and verified DOM selectors do not provide a reliable request lifecycle signal from this integration point. The runtime therefore remains safe in its default `idle` state rather than claiming `complete` or `error` without evidence.
- Existing typography/font restore logic and cursor behavior were left unchanged.
- No focused GUI integration test was added because the repository has no GUI setup harness; the runtime lifecycle is covered by the existing focused runtime tests.

## Verification

All requested checks passed:

- Focused runtime tests: `npm test -- src/gui/effects-runtime.test.ts`
  - 184 tests passed (the npm script also includes the repository test glob).
- Full test suite: `npm test`
  - 184 tests passed, 0 failed.
- Typecheck: `npm run typecheck`
  - Passed with no diagnostics.
- Build and bundle verification: `npm run build`
  - Passed; `verify-bundle: ok 94246`.
- Diff check: `git diff --check`
  - Passed with no whitespace errors.

## Commit

- `feat: wire effects runtime into GUI lifecycle`

## Concerns / follow-up

- Runtime semantic states (`starting`, `running`, `complete`, `error`) remain available to a future integration when the host exposes a verified request/event contract or reliable DOM event. This task intentionally does not infer them from generic DOM mutations.
- The runtime uses its documented default host (`document.body`), matching the existing runtime API and keeping owned background-layer cleanup scoped to the runtime-created node.
