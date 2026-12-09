import { test } from "node:test"
import assert from "node:assert/strict"
import { CURATED, contrastRatio, themeKey } from "./theme.ts"

test("every theme is valid in the app's format", () => {
  for (const t of CURATED) {
    assert.ok(t.name.startsWith("Sơn Mài · "), t.id)
    assert.match(t.id, /^[a-z0-9-]+$/)
    for (const mode of ["light", "dark"] as const) {
      const v = t[mode]
      const hasPalette = "palette" in v && v.palette !== undefined
      const hasSeeds = "seeds" in v && v.seeds !== undefined
      assert.ok(hasPalette !== hasSeeds, `${t.id}/${mode} must use exactly one of palette or seeds`)
      if (hasPalette) {
        for (const k of ["neutral", "ink", "primary", "success", "warning", "error", "info"] as const) {
          assert.match(v.palette[k], /^#[0-9a-fA-F]{6}$/)
        }
      }
    }
  }
})

test("body text meets AA in both modes of every theme", () => {
  for (const t of CURATED) {
    for (const mode of ["light", "dark"] as const) {
      const v = t[mode]
      assert.ok("palette" in v && v.palette)
      assert.ok(contrastRatio(v.palette.neutral, v.palette.ink) >= 4.5, `${t.id}/${mode} below 4.5:1`)
    }
  }
})

test("contrastRatio is correct on known values", () => {
  assert.equal(contrastRatio("#000000", "#ffffff"), 21)
  assert.equal(contrastRatio("#ffffff", "#ffffff"), 1)
})

test("ids are unique and keys are namespaced", () => {
  assert.equal(new Set(CURATED.map((t) => t.id)).size, 5)
  assert.equal(themeKey("ink"), "sonmai:ink")
})
