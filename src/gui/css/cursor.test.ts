import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET, type Preset } from "../preset.ts"
import { TRAIL_MAX, cursorCss, generateCursorSvg, trailCount } from "./cursor.ts"

const withCursor = (c: Partial<Preset["cursor"]>): Preset => ({
  ...DEFAULT_PRESET,
  cursor: { ...DEFAULT_PRESET.cursor, ...c },
})

test("no cursor options emit nothing", () => {
  assert.equal(cursorCss(DEFAULT_PRESET), "")
})

test("a valid custom image becomes a cursor declaration", () => {
  const css = cursorCss(withCursor({ image: "data:image/png;base64,iVBORw0KGgo=" }))
  assert.match(css, /cursor:\s*url\("data:image\/png;base64,iVBORw0KGgo="\)\s*4 4,\s*auto/)
})

test("an invalid image emits no cursor declaration", () => {
  assert.equal(cursorCss(withCursor({ image: "javascript:alert(1)" })).includes("cursor:"), false)
})

test("the custom cursor beats the app's own descendant rules", () => {
  const css = cursorCss(withCursor({ image: "data:image/png;base64,iVBORw0KGgo=" }))
  assert.match(css, /!important/, "the app sets cursor on buttons and inputs; without !important it wins")
  assert.match(css, /\[data-sonmai\] \*/, "a :root-only declaration loses to descendant rules")
})

test("text fields keep a text cursor", () => {
  const css = cursorCss(withCursor({ image: "data:image/png;base64,iVBORw0KGgo=" }))
  assert.match(css, /:not\(input\)/)
  assert.match(css, /:not\(textarea\)/)
})

test("the pointer light styles a real element, not a pseudo-element", () => {
  const css = cursorCss(withCursor({ light: true }))
  assert.match(css, /\[data-sonmai-pointer\]/)
  assert.match(css, /position:\s*fixed/)
  assert.match(css, /pointer-events:\s*none/)
})

test("trail count is clamped", () => {
  assert.equal(trailCount(withCursor({ trail: false, trailCount: 8 })), 0)
  assert.equal(trailCount(withCursor({ trail: true, trailCount: 8 })), 8)
  assert.equal(trailCount(withCursor({ trail: true, trailCount: 99 })), TRAIL_MAX)
})

test("trail emits its opacity custom properties", () => {
  const css = cursorCss(withCursor({ trail: true, trailCount: 3 }))
  assert.match(css, /--sonmai-trail-0-opacity/)
  assert.match(css, /--sonmai-trail-2-opacity/)
  assert.equal(css.includes("--sonmai-trail-3-opacity"), false)
})

test("generated artwork is a base64 SVG data URI", () => {
  const uri = generateCursorSvg("dot", "#ff0000")
  assert.match(uri, /^data:image\/svg\+xml;base64,/)
  const decoded = atob(uri.split(",")[1]!)
  assert.match(decoded, /<svg/)
  assert.match(decoded, /#ff0000/)
})

test("each shape draws differently", () => {
  const dot = atob(generateCursorSvg("dot", "#000000").split(",")[1]!)
  const ring = atob(generateCursorSvg("ring", "#000000").split(",")[1]!)
  assert.notEqual(dot, ring)
})
