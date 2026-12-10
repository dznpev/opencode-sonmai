import { test } from "node:test"
import assert from "node:assert/strict"
import { wideRowCss } from "./wide-row.ts"

// The app renders `SettingsRow.id` as `data-action` and its control slot as
// `data-slot=settings-row-control`. These pin the selectors to that contract: if either
// name changes, the theme cards silently overflow again instead of failing to build.

test("the row is told to wrap its control onto its own line", () => {
  const css = wideRowCss("theme-picker")
  assert.match(css, /\[data-component="settings-row"\]\[data-action="theme-picker"\]\s*\{[^}]*flex-wrap:\s*wrap/)
})

test("the control is made full width and allowed to shrink", () => {
  const control = wideRowCss("theme-picker")
    .split("\n")
    .find((line) => line.includes('[data-slot="settings-row-control"]'))
  assert.ok(control, "no rule targets the control slot")
  assert.match(control, /width:\s*100%/)
  assert.match(control, /flex-shrink:\s*1/)
  assert.match(control, /min-width:\s*0/)
})
