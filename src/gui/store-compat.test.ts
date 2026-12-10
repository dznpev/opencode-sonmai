import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET, parsePreset } from "./preset.ts"

test("a preset stored before `language` existed is not lost on import", () => {
  const older: Record<string, unknown> = { ...DEFAULT_PRESET, effects: { ...DEFAULT_PRESET.effects, intensity: 77 } }
  delete older.language

  const r = parsePreset(older)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.language, "auto", "the new field takes its default")
  assert.equal(r.value.effects.intensity, 77, "every other stored value must survive")
})

test("the parser fills language from a preset that lacks it", () => {
  const r = parsePreset({ version: 1, effects: { intensity: 55 } })
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.language, "auto")
  assert.equal(r.value.effects.intensity, 55)
})

test("an invalid language falls back with a warning", () => {
  const r = parsePreset({ version: 1, language: "fr" })
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.language, "auto")
  assert.ok(r.warnings.some((w) => w.includes("language")))
})

test("an explicit language is kept", () => {
  const r = parsePreset({ version: 1, language: "vi" })
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.language, "vi")
})

test("DEFAULT_PRESET carries every field the store schema requires", () => {
  // The store decodes stored JSON against PresetSchema and fills anything missing from
  // this object. A field absent here would be unrecoverable.
  const required = [
    "version",
    "name",
    "author",
    "language",
    "recommends",
    "typography",
    "effects",
    "cursor",
  ] as const
  for (const key of required) assert.ok(key in DEFAULT_PRESET, `DEFAULT_PRESET.${key} is missing`)
  assert.equal(DEFAULT_PRESET.language, "auto")
})
