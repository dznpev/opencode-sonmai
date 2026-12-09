import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET } from "./preset.ts"
import { writePreset, composeCss } from "./compose.ts"

function draft(): typeof DEFAULT_PRESET {
  return JSON.parse(JSON.stringify(DEFAULT_PRESET))
}

test("writePreset mutates the draft in place", () => {
  const d = draft()
  const before = d
  writePreset(d, { effects: { ...d.effects, intensity: 70 } })
  assert.equal(d, before, "the draft object itself must be the one mutated")
  assert.equal(d.effects.intensity, 70)
})

test("writePreset keeps sections it was not given", () => {
  const d = draft()
  writePreset(d, { typography: { ...d.typography, weight: 530 } })
  assert.equal(d.typography.weight, 530)
  assert.equal(d.cursor.light, DEFAULT_PRESET.cursor.light)
  assert.equal(d.effects.intensity, DEFAULT_PRESET.effects.intensity)
})

test("writePreset replaces only the patched section's changed keys", () => {
  const d = draft()
  d.cursor.lightSize = 300
  writePreset(d, { cursor: { ...d.cursor, trail: true } })
  assert.equal(d.cursor.trail, true)
  assert.equal(d.cursor.lightSize, 300, "an untouched key in the patched section must survive")
})

test("writePreset replaces the whole value on a full preset patch", () => {
  const d = draft()
  const replacement = { ...DEFAULT_PRESET, name: "Imported", effects: { ...DEFAULT_PRESET.effects, enabled: true } }
  writePreset(d, replacement)
  assert.equal(d.name, "Imported")
  assert.equal(d.effects.enabled, true)
  assert.equal(d, d)
})

test("a round trip through writePreset produces the CSS a direct compose would", () => {
  const d = draft()
  const patch = {
    typography: { ...d.typography, weight: 530 },
    effects: { ...d.effects, enabled: true, background: "aurora" as const },
  }
  writePreset(d, patch)
  const direct = { ...DEFAULT_PRESET, ...patch }
  assert.equal(composeCss(d, { reduced: false }), composeCss(direct, { reduced: false }))
})

test("an empty preset emits nothing", () => {
  assert.equal(composeCss(DEFAULT_PRESET, { reduced: false }), "")
})

test("a hostile font cannot escape into another rule", () => {
  const hostile = { ...DEFAULT_PRESET, typography: { ...DEFAULT_PRESET.typography, uiFont: "x; } body { display:none }" } }
  assert.equal(composeCss(hostile, { reduced: false }), composeCss(DEFAULT_PRESET, { reduced: false }))
})

test("a valid font override reaches the stylesheet", () => {
  const p = { ...DEFAULT_PRESET, typography: { ...DEFAULT_PRESET.typography, uiFont: '"Be Vietnam Pro", sans-serif' } }
  assert.match(composeCss(p, { reduced: false }), /--font-family-sans: "Be Vietnam Pro", sans-serif !important/)
})

test("order is typography, then effects, then cursor", () => {
  const p = {
    ...DEFAULT_PRESET,
    typography: { ...DEFAULT_PRESET.typography, weight: 530 },
    effects: { ...DEFAULT_PRESET.effects, enabled: true, background: "aurora" as const },
    cursor: { ...DEFAULT_PRESET.cursor, light: true },
  }
  const css = composeCss(p, { reduced: false })
  assert.ok(css.indexOf("--font-weight-regular") < css.indexOf("@keyframes"))
  assert.ok(css.indexOf("@keyframes") < css.indexOf("--sonmai-pointer-x"))
})
