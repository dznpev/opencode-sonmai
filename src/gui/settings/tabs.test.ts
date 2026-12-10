import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import {
  ENTRY_SPECS,
  PAGE_ENTRY_ID,
  TAB_IDS,
  TAB_LABEL_KEYS,
  TAB_SECTIONS,
  TAB_STORAGE_KEY,
  initialTab,
  isTab,
  searchEntries,
  storeTab,
  tabForEntry,
} from "./tabs.ts"
import { en } from "../i18n/en.ts"
import { vi } from "../i18n/vi.ts"

test("every tab has a label key and at least one section", () => {
  for (const tab of TAB_IDS) {
    assert.ok(TAB_LABEL_KEYS[tab] in en, `missing en label for ${tab}`)
    assert.ok(TAB_LABEL_KEYS[tab] in vi, `missing vi label for ${tab}`)
    assert.ok(TAB_SECTIONS[tab].length > 0, `${tab} renders nothing`)
  }
})

test("every page section belongs to exactly one tab", () => {
  const all = TAB_IDS.flatMap((tab) => TAB_SECTIONS[tab])
  assert.deepEqual(
    [...all].sort(),
    ["cursor", "effects", "language", "preset", "theme", "typography"],
    "each section must appear once, and no section may be dropped",
  )
})

test("each entry maps to the tab that renders its row", () => {
  for (const spec of ENTRY_SPECS) {
    if (spec.id === PAGE_ENTRY_ID) {
      assert.equal(spec.tab, null, "the page entry describes the page, not a tab")
      continue
    }
    assert.ok(spec.tab, `${spec.id} must name a tab`)
    assert.equal(tabForEntry(spec.id), spec.tab)
  }
  assert.equal(tabForEntry("does-not-exist"), null)
})

test("every entry id exists as a SettingsRow in the section sources", () => {
  const dir = join(process.cwd(), "src/gui/settings")
  const sources = readdirSync(dir)
    .filter((name) => name.endsWith(".tsx"))
    .map((name) => readFileSync(join(dir, name), "utf8"))

  const rowIds = new Set<string>()
  for (const source of sources) {
    // A row id can be a literal or a module constant, as the theme picker's is.
    const constants = new Map<string, string>()
    for (const m of source.matchAll(/const\s+([A-Z][A-Z0-9_]*)\s*=\s*"([^"]+)"/g)) {
      const name = m[1]
      const value = m[2]
      if (name && value) constants.set(name, value)
    }
    for (const m of source.matchAll(/SettingsRow\s+id="([^"]+)"/g)) {
      if (m[1]) rowIds.add(m[1])
    }
    for (const m of source.matchAll(/SettingsRow\s+id=\{([A-Z][A-Z0-9_]*)\}/g)) {
      const value = m[1] ? constants.get(m[1]) : undefined
      if (value) rowIds.add(value)
    }
  }

  for (const spec of ENTRY_SPECS) {
    if (spec.id === PAGE_ENTRY_ID) continue
    assert.ok(rowIds.has(spec.id), `no SettingsRow id="${spec.id}" backs this search entry`)
  }
})

test("every entry and tab label exists in both dictionaries", () => {
  for (const spec of ENTRY_SPECS) {
    assert.ok(spec.titleKey in en, `missing en title for ${spec.id}`)
    assert.ok(spec.titleKey in vi, `missing vi title for ${spec.id}`)
  }
})

test("search entries use the chosen language", () => {
  const languageEntry = (language: "en" | "vi") => searchEntries(language).find((e) => e.id === "language")
  assert.equal(languageEntry("en")?.title, en["language.title"])
  assert.equal(languageEntry("vi")?.title, vi["language.title"])
})

test("a search target wins over the remembered tab", () => {
  let stored = "effects"
  const storage = {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value
    },
  }
  assert.equal(initialTab("cursor-trail", storage), "cursor")
  assert.equal(initialTab(undefined, storage), "effects")
})

test("a corrupt or missing stored tab falls back to theme", () => {
  assert.equal(initialTab(undefined, { getItem: () => "nope", setItem: () => {} }), "theme")
  assert.equal(initialTab(undefined, null), "theme")
  assert.equal(initialTab("cursor-trail", null), "cursor")
})

test("a blocked storage never throws", () => {
  const blocked = {
    getItem: () => {
      throw new Error("blocked")
    },
    setItem: () => {
      throw new Error("blocked")
    },
  }
  assert.equal(initialTab(undefined, blocked), "theme")
  assert.doesNotThrow(() => storeTab(blocked, "cursor"))
})

test("isTab accepts only known tab ids", () => {
  assert.equal(isTab("cursor"), true)
  assert.equal(isTab("preset"), false)
  assert.equal(isTab(TAB_STORAGE_KEY), false)
})
