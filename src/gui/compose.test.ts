import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET } from "./preset.ts"
import { composeCss, writePreset } from "./compose.ts"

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

test("an import replaces recommends rather than merging stale advice", () => {
  const d = draft()
  d.recommends = { theme: "opencode-sonmai:ink", uiFont: "Inter" }
  writePreset(d, { ...DEFAULT_PRESET, recommends: {} })
  assert.deepEqual(d.recommends, {}, "an imported preset with no advice must clear the old advice")
})

test("an import can clear a cursor image with null", () => {
  const d = draft()
  d.cursor.image = "data:image/png;base64,iVBORw0KGgo="
  writePreset(d, { cursor: { ...d.cursor, image: null } })
  assert.equal(d.cursor.image, null)
})

test("a round trip through writePreset produces the CSS a direct compose would", () => {
  const d = draft()
  const patch = {
    typography: { ...d.typography, weight: 530 },
    effects: { ...d.effects, enabled: true, background: "aurora" as const },
  }
  writePreset(d, patch)
  const direct = { ...DEFAULT_PRESET, ...patch }
  assert.equal(composeCss(d), composeCss(direct))
})

test("an empty preset emits nothing", () => {
  assert.equal(composeCss(DEFAULT_PRESET), "")
})

test("a hostile font cannot escape into another rule", () => {
  const hostile = { ...DEFAULT_PRESET, typography: { ...DEFAULT_PRESET.typography, uiFont: "x; } body { display:none }" } }
  assert.equal(composeCss(hostile), composeCss(DEFAULT_PRESET))
})

test("a valid font override reaches the stylesheet", () => {
  const p = { ...DEFAULT_PRESET, typography: { ...DEFAULT_PRESET.typography, uiFont: '"Be Vietnam Pro", sans-serif' } }
  assert.match(composeCss(p), /--font-family-sans: "Be Vietnam Pro", sans-serif !important/)
})

test("order is typography, then effects, then cursor", () => {
  const p = {
    ...DEFAULT_PRESET,
    typography: { ...DEFAULT_PRESET.typography, weight: 530 },
    effects: { ...DEFAULT_PRESET.effects, enabled: true, background: "aurora" as const },
    cursor: { ...DEFAULT_PRESET.cursor, light: true },
  }
  const css = composeCss(p)
  assert.ok(css.indexOf("--font-weight-regular") < css.indexOf("@keyframes"))
  assert.ok(css.indexOf("@keyframes") < css.indexOf("[data-sonmai-pointer]"))
})

test("the whole stylesheet is balanced", () => {
  const p = {
    ...DEFAULT_PRESET,
    typography: { ...DEFAULT_PRESET.typography, weight: 530, scale: 1.1 },
    effects: { ...DEFAULT_PRESET.effects, enabled: true, background: "grain" as const, entrance: true, hover: true, panel: true },
    cursor: { ...DEFAULT_PRESET.cursor, light: true, trail: true },
  }
  const css = composeCss(p)
  assert.equal((css.match(/{/g) ?? []).length, (css.match(/}/g) ?? []).length)
})

test("writePreset copies a language change", () => {
  const d = draft()
  writePreset(d, { language: "vi" })
  assert.equal(d.language, "vi")
  assert.equal(d.effects.intensity, DEFAULT_PRESET.effects.intensity, "a language-only patch must not touch other sections")
})

test("writePreset keeps the language of an imported preset", () => {
  const d = draft()
  writePreset(d, { ...DEFAULT_PRESET, language: "en" })
  assert.equal(d.language, "en")
})
