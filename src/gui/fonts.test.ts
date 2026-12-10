import { test } from "node:test"
import assert from "node:assert/strict"
import {
  FONTS,
  defaultSample,
  downloadable,
  filterFonts,
  fontsForRole,
  webFontForStack,
  type FontEntry,
} from "./fonts.ts"

test("the catalog has the documented roles", () => {
  assert.equal(fontsForRole("ui").length, 11)
  assert.equal(fontsForRole("code").length, 9)
  assert.equal(fontsForRole("terminal").length, 2)
})

test("every downloadable entry carries what a download needs", () => {
  for (const entry of FONTS) {
    assert.ok(entry.note.en.length > 0, `${entry.id} needs an English note`)
    assert.ok(entry.note.vi.length > 0, `${entry.id} needs a Vietnamese note`)
    if (entry.origin === "system") continue
    assert.ok(downloadable(entry), `${entry.id} needs googleFamily, pageUrl and weights`)
    assert.ok(entry.googleFamily && entry.pageUrl)
    assert.ok(entry.weights && entry.weights.length > 0)
    for (const weight of entry.weights) assert.ok([400, 500, 700].includes(weight))
  }
})

test("only Fira Code claims no Vietnamese support", () => {
  const without = FONTS.filter((entry) => !entry.vietnamese).map((entry) => entry.id)
  assert.deepEqual(without, ["fira-code"])
})

test("filters combine status, language and query", () => {
  const available = new Set(["segoe-ui", "consolas"])
  const isAvailable = (entry: FontEntry) => available.has(entry.id)

  const installedUi = filterFonts(
    fontsForRole("ui"),
    { status: "available", language: "all", query: "" },
    isAvailable,
  )
  assert.deepEqual(
    installedUi.map((entry) => entry.id),
    ["segoe-ui"],
  )

  const missingMono = filterFonts(FONTS, { status: "missing", language: "vi", query: "mono" }, isAvailable)
  assert.ok(missingMono.length > 0)
  assert.ok(missingMono.every((entry) => entry.mono && entry.vietnamese))
})

test("a stack maps back to its web font", () => {
  assert.equal(webFontForStack('"Be Vietnam Pro", system-ui, sans-serif')?.id, "be-vietnam-pro")
  assert.equal(webFontForStack("Segoe UI, system-ui, sans-serif"), null)
  assert.equal(webFontForStack(null), null)
})

test("the default sample follows the language", () => {
  assert.ok(defaultSample("vi").includes("Đặng"))
  assert.ok(defaultSample("en").includes("quick brown"))
})
