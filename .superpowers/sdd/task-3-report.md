# Task 3 implementation report

## Files changed

- `src/gui/effects-runtime.ts`
  - Added `createEffectsRuntime(options)` and the `EffectsRuntime`/options/state types.
  - Injects document/window, animation frame, timer, media-query, MutationObserver, host, selector, and query hooks for browser-independent tests.
  - Creates and reuses one owned `[data-sonmai-background-layer]` with `pointer-events: none`; removes it during disposal or when the synced preset no longer uses a background.
  - Observes only the configured host, seeds a WeakSet cache for existing conversation messages, marks newly added messages once with `[data-sonmai-entrance]`, and removes markers on matching animation completion or a bounded fallback timeout.
  - Adds temporary panel enter/exit markers on `data-state` transitions, replaces stale timers/listeners during rapid switching, and never reads or writes scroll position.
  - Exposes semantic `data-sonmai-state` transitions with idempotent duplicate updates.
  - Gates rAF on hidden/blur/reduced-motion/manual pause conditions, prevents duplicate frame scheduling, and cleans all observers, listeners, timers, frame handles, and owned DOM on dispose.
  - Safely degrades if the document, host, selectors, observer, or host hooks are unavailable.

- `src/gui/effects-runtime.test.ts`
  - Added fake DOM/window/observer/media/frame infrastructure.
  - Covers owned layer idempotence and disposal, one-time message entrance markers and cleanup, panel transition markers without `scrollTop` writes, semantic state idempotence, environmental rAF pause/resume, and disposal cleanup.

## Tests and verification

- `node --test src/gui/effects-runtime.test.ts` — passed: 4/4.
- `npm test` — passed: 178/178.
- `npx tsc --noEmit` — passed.
- `git diff --check` — passed.

## Decisions

- Runtime is deliberately not wired into `src/gui.tsx`, per task scope.
- Existing conversation nodes are seeded as seen before observation, so initial/old content is not reanimated; only later additions are eligible.
- The controller treats `data-motion=reduce` as authoritative and otherwise checks the injected media query. Explicit pause reasons remain active until their corresponding environment event clears them; `resume()` clears only the explicit/manual pause gate.
- Panel transition behavior is marker-only and intentionally avoids scroll management or layout reads.

## Concerns

- The runtime’s default selectors are conservative (`user-message`, `assistant-message`, and `message` component markers, plus `tabs-list`). Integrators with different host markup should pass selector/host hooks.
- The CSS task does not yet emit panel enter/exit keyframes; runtime markers are still provided for the eventual state-transition CSS integration.
- The controller owns only the layer it creates; an existing matching layer is reused and therefore not removed as plugin-owned during disposal.
