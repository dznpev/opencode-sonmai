# Task 3 implementation report

## Files changed

- `src/gui/effects-runtime.ts`
  - Added `createEffectsRuntime(options)` and the `EffectsRuntime`/options/state types.
  - Injects document/window, animation frame, timer, media-query, MutationObserver, host, selector, and query hooks for browser-independent tests; multi-result queries use the explicit `queryAll` hook when supplied.
  - Creates and reuses one owned `[data-sonmai-background-layer]` with `pointer-events: none`; removes it during disposal or when the synced preset no longer uses a background.
  - Observes only the configured host, seeds a WeakSet cache for existing conversation messages, marks newly added messages once with `[data-sonmai-entrance]`, and removes markers on matching animation completion or a bounded fallback timeout.
  - Adds temporary panel enter/exit markers only to current nodes matching the panel selector, keeps enter/exit markers mutually exclusive, replaces stale timers/listeners during rapid switching, and never reads or writes scroll position.
  - Exposes semantic `data-sonmai-state` transitions with idempotent duplicate updates.
  - Gates rAF on hidden/blur/reduced-motion/manual pause conditions, prevents duplicate frame scheduling, and cleans all observers, listeners, timers, frame handles, active markers, and runtime-owned DOM on dispose.
  - Safely degrades if the document, host, selectors, observer, or host hooks are unavailable.

- `src/gui/effects-runtime.test.ts`
  - Added fake DOM/window/observer/media/frame infrastructure.
  - Added regression coverage proving host re-sync cancels old-host marker timers, removes entrance/panel attributes, and unregisters animation listeners before the old host is abandoned.
  - Covers owned layer idempotence and disposal, one-time message entrance markers and cleanup, panel transition markers without `scrollTop` writes, semantic state idempotence, environmental rAF pause/resume, and disposal cleanup.

## Tests and verification

- `node --test src/gui/effects-runtime.test.ts` — passed: 10/10.
- `npm test` — passed: 184/184.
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
- The controller records layer ownership explicitly: a pre-existing matching layer is reused but never removed; only a layer created by this runtime is removed during host changes, preset changes, or disposal.
- Syncing to a different host disconnects the old observer, clears old marker state, removes only the old runtime-owned layer, and observes the new host.
- Panel tracking is derived from the current selector result rather than retained in an unbounded strong cache.
- Marker lifecycle cleanup is shared by host switching and disposal, so both paths cancel timers, remove attributes, and unregister animation listeners before clearing maps.
