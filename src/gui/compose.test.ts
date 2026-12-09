import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET } from "./preset.ts"
import { applyPreset, composeCss } from "./compose.ts"

test("an all-defaults preset emits nothing", () => {
  assert.equal(composeCss(DEFAULT_PRESET, { reduced: false }), "")
})

test("applyPreset merges one level deep and leaves the rest alone", () => {
  const next = applyPreset(DEFAULT_PRESET, {
    typography: { ...DEFAULT_PRESET.typography, scale: 1.2 },
  })
  assert.equal(next.typography.scale, 1.2)
  assert.equal(next.effects, DEFAULT_PRESET.effects)
})

test("applyPreset returns a new object and mutates nothing", () => {
  const snapshot = JSON.stringify(DEFAULT_PRESET)
  applyPreset(DEFAULT_PRESET, { effects: { ...DEFAULT_PRESET.effects, intensity: 10 } })
  assert.equal(JSON.stringify(DEFAULT_PRESET), snapshot)
})

test("a hostile font cannot escape into another rule", () => {
  const hostile = applyPreset(DEFAULT_PRESET, {
    typography: { ...DEFAULT_PRESET.typography, uiFont: "x; } body { display:none }" },
  })
  assert.equal(composeCss(hostile, { reduced: false }), composeCss(DEFAULT_PRESET, { reduced: false }))
})

test("a valid font override reaches the stylesheet", () => {
  const p = applyPreset(DEFAULT_PRESET, {
    typography: { ...DEFAULT_PRESET.typography, uiFont: '"Be Vietnam Pro", sans-serif' },
  })
  assert.match(composeCss(p, { reduced: false }), /--font-family-sans: "Be Vietnam Pro", sans-serif !important/)
})

test("order is typography, then effects", () => {
  const p = applyPreset(DEFAULT_PRESET, {
    typography: { ...DEFAULT_PRESET.typography, weight: 530 },
    effects: { ...DEFAULT_PRESET.effects, enabled: true, background: "aurora" },
  })
  const css = composeCss(p, { reduced: false })
  assert.ok(css.indexOf("--font-weight-regular") < css.indexOf("@keyframes"))
})

test("order is typography, then effects, then cursor", () => {
  const p = applyPreset(DEFAULT_PRESET, {
    typography: { ...DEFAULT_PRESET.typography, weight: 530 },
    effects: { ...DEFAULT_PRESET.effects, enabled: true, background: "aurora" },
    cursor: { ...DEFAULT_PRESET.cursor, light: true },
  })
  const css = composeCss(p, { reduced: false })
  assert.ok(css.indexOf("--font-weight-regular") < css.indexOf("@keyframes"))
  assert.ok(css.indexOf("@keyframes") < css.indexOf("--sonmai-pointer-x"))
})
