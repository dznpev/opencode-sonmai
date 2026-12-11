import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET, PRESET_MAX_BYTES, isValidCursorImage, parsePresetJson } from "./preset.ts"

test("a minimal document takes defaults for everything omitted", () => {
  const r = parsePresetJson('{"version":1}')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.value, { ...DEFAULT_PRESET, version: 1 })
  assert.deepEqual(r.warnings, [])
})

test("unknown keys are ignored, not fatal", () => {
  const r = parsePresetJson('{"version":1,"nonsense":true}')
  assert.equal(r.ok, true)
})

test("a newer version is refused with a readable message", () => {
  const r = parsePresetJson('{"version":2}')
  assert.equal(r.ok, false)
  if (r.ok) return
  assert.match(r.error, /newer/i)
})

test("a non-object document is refused, never thrown", () => {
  const r = parsePresetJson("[]")
  assert.equal(r.ok, false)
})

test("invalid JSON is refused, never thrown", () => {
  const r = parsePresetJson("not json at all")
  assert.equal(r.ok, false)
  if (r.ok) return
  assert.ok(r.error.length > 0)
})

test("a bad enum falls back to its default and warns", () => {
  const r = parsePresetJson('{"version":1,"effects":{"background":"plasma"}}')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.effects.background, "off")
  assert.ok(r.warnings.some((w) => w.includes("effects.background")))
})

test("effects added after the original preset schema get compatible defaults", () => {
  const r = parsePresetJson('{"version":1,"effects":{"enabled":true}}')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.effects.speed, "normal")
  assert.equal(r.value.effects.motionTier, "standard")
  assert.equal(r.value.effects.backgroundOpacity, "low")
  assert.equal(r.value.effects.aura, false)
})

test("invalid new effect values fall back and warn", () => {
  const r = parsePresetJson(
    '{"version":1,"effects":{"speed":"instant","motionTier":"cinematic","backgroundOpacity":"opaque","aura":"yes"}}',
  )
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.effects.speed, "normal")
  assert.equal(r.value.effects.motionTier, "standard")
  assert.equal(r.value.effects.backgroundOpacity, "low")
  assert.equal(r.value.effects.aura, false)
  assert.ok(r.warnings.some((w) => w.includes("effects.speed")))
  assert.ok(r.warnings.some((w) => w.includes("effects.motionTier")))
  assert.ok(r.warnings.some((w) => w.includes("effects.backgroundOpacity")))
  assert.ok(r.warnings.some((w) => w.includes("effects.aura")))
})

test("valid new effect values are preserved", () => {
  const r = parsePresetJson(
    '{"version":1,"effects":{"speed":"fast","motionTier":"expressive","backgroundOpacity":"high","aura":true}}',
  )
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.effects.speed, "fast")
  assert.equal(r.value.effects.motionTier, "expressive")
  assert.equal(r.value.effects.backgroundOpacity, "high")
  assert.equal(r.value.effects.aura, true)
})

test("numbers are clamped, not trusted", () => {
  const hi = parsePresetJson('{"version":1,"effects":{"intensity":900}}')
  assert.equal(hi.ok, true)
  if (hi.ok) assert.equal(hi.value.effects.intensity, 100)
  const lo = parsePresetJson('{"version":1,"typography":{"scale":0}}')
  assert.equal(lo.ok, true)
  if (lo.ok) assert.equal(lo.value.typography.scale, 0.5)
})

test("a missing version is treated as 1", () => {
  const r = parsePresetJson("{}")
  assert.equal(r.ok, true)
})

test("input over the byte cap is refused without parsing", () => {
  const r = parsePresetJson("x".repeat(PRESET_MAX_BYTES + 1))
  assert.equal(r.ok, false)
  if (r.ok) return
  assert.match(r.error, /large/i)
})

test("cursor payloads must be small images", () => {
  assert.equal(isValidCursorImage(null), true)
  assert.equal(isValidCursorImage("data:image/png;base64,iVBORw0KGgo="), true)
  assert.equal(isValidCursorImage("data:image/svg+xml;base64,PHN2Zz4="), true)
  assert.equal(isValidCursorImage("https://example.com/c.png"), false)
  assert.equal(isValidCursorImage("javascript:alert(1)"), false)
  assert.equal(isValidCursorImage("data:text/html;base64,PHNjcmlwdD4="), false)
  assert.equal(isValidCursorImage("data:image/png;base64," + "A".repeat(40000)), false)
})

test("an invalid cursor image degrades to null with a warning", () => {
  const r = parsePresetJson('{"version":1,"cursor":{"image":"javascript:alert(1)"}}')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.cursor.image, null)
  assert.ok(r.warnings.some((w) => w.includes("cursor.image")))
})
