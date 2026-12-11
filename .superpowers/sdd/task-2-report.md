# Task 2 implementation report

## Files changed

- `src/gui/css/effects.ts`
  - Reworked `effectsCss(preset: Preset): string` around independent custom properties for intensity, speed duration, background opacity, and motion tier.
  - Added strict no-active-animation behavior for disabled, zero-intensity, and `motionTier: "off"` presets.
  - Moved background effects to the owned `[data-sonmai-background-layer]` selector with absolute positioning, `inset: 0`, `pointer-events: none`, containment, and no timeline-scroll animation.
  - Implemented gradient-based Aurora, static repeating texture Grain, and moving gradient-band Drift.
  - Changed entrance targeting to `[data-sonmai-entrance]` and added state-aware aura/panel selectors.
  - Updated hover to surface lift plus accent/background/border transitions rather than only the previous gray shadow.
  - Kept selectors anchored to the plugin root and generated a named reduced-motion neutralizer for every emitted rule.
- `src/gui/css/effects.test.ts`
  - Replaced legacy selector/animation assertions with coverage for the Task 2 controls, background layer isolation, each background mode, marker/state selectors, hover treatment, tier-off behavior, reduced-motion coverage, and balanced CSS output.

## Tests and verification

- `npm test` — passed: 174/174.
- `npm run typecheck` — passed.
- `git diff --check` — passed.
- Focused red test cycle was run before the CSS implementation; the new assertions initially failed against the old implementation, then passed after implementation.

## Decisions

- Used numeric custom properties (`--sonmai-speed-duration`, `--sonmai-background-opacity`, and `--sonmai-motion-tier`) so each control remains independently inspectable and composable in CSS.
- `motionTier: "off"` suppresses active animations while still allowing non-animation structural rules to be emitted when an effect is selected.
- Grain intentionally has no keyframes or transforms; its repeating radial gradient is a stable texture rather than a shaking layer.
- Reduced-motion selectors enumerate emitted plugin-owned targets instead of using `*`, preserving application-owned motion.
- Preserved `effectsCss(preset: Preset): string` and did not add runtime creation of the background layer or entrance marker, per the task scope.

## Concerns

- The CSS now targets `[data-sonmai-background-layer]` and `[data-sonmai-entrance]`; a later runtime/controller task must create/manage those attributes/elements for the visual effects to appear.
- The background layer assumes its containing context is suitable for an absolutely positioned paint layer; it intentionally does not alter layout or the existing timeline scroll element.
- `color-mix()` is used for accent-aware hover/aura treatment, relying on the modern browser CSS support expected by the desktop app.
