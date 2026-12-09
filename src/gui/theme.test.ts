import { test } from "node:test"
import assert from "node:assert/strict"
import { CURATED, contrastRatio, readSelectedTheme, themeKey } from "./theme.ts"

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
  assert.equal(themeKey("ink"), "opencode-sonmai:ink")
})

function fakeDoc(attrs: Record<string, string> = {}, throwOnRead = false) {
  return {
    documentElement: {
      getAttribute(name: string) {
        if (throwOnRead) throw new Error("boom")
        return attrs[name] ?? null
      },
    },
  } as unknown as Document
}

function fakeStorage(values: Record<string, string>, throwOnRead = false) {
  const writes: string[] = []
  return {
    writes,
    storage: {
      getItem(key: string) {
        if (throwOnRead) throw new Error("boom")
        return values[key] ?? null
      },
      setItem(key: string) {
        writes.push(key)
      },
    } as unknown as Storage,
  }
}

test("the app's own key wins when readable", () => {
  const s = fakeStorage({ "opencode-theme-id": "opencode-sonmai:ink" })
  assert.equal(readSelectedTheme(fakeDoc(), s.storage), "opencode-sonmai:ink")
  assert.deepEqual(s.writes, [])
})

test("a theme that is not ours reads as null", () => {
  const s = fakeStorage({ "opencode-theme-id": "tokyonight" })
  assert.equal(readSelectedTheme(fakeDoc(), s.storage), null)
})

test("storage that throws falls through to the DOM", () => {
  const s = fakeStorage({}, true)
  assert.equal(readSelectedTheme(fakeDoc({ "data-theme": "opencode-sonmai:jade" }), s.storage), "opencode-sonmai:jade")
})

test("nothing readable at all is null, never a throw", () => {
  assert.equal(readSelectedTheme(fakeDoc(), null), null)
})

test("a DOM read failure still returns null", () => {
  const s = fakeStorage({})
  assert.equal(readSelectedTheme(fakeDoc({}, true), s.storage), null)
})
