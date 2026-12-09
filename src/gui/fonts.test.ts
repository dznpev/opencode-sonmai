import { test } from "node:test"
import assert from "node:assert/strict"
import { FONTS, VI_SAMPLE, CODE_SAMPLE, filterFonts, type FontFilter } from "./fonts.ts"
import { cssFontStack } from "./css/sanitize.ts"

const NONE: FontFilter = { vietnamese: false, mono: false, query: "" }

test("no filter returns everything in declaration order", () => {
  assert.deepEqual(filterFonts(FONTS, NONE), [...FONTS])
})

test("the Vietnamese chip keeps only covered fonts", () => {
  const got = filterFonts(FONTS, { ...NONE, vietnamese: true })
  assert.ok(got.length > 0)
  assert.ok(got.every((f) => f.vietnamese))
})

test("the mono chip keeps only monospace families", () => {
  assert.ok(filterFonts(FONTS, { ...NONE, mono: true }).every((f) => f.mono))
})

test("the query matches label and stack, case-insensitively", () => {
  const got = filterFonts(FONTS, { ...NONE, query: "MONO" })
  assert.ok(got.length > 0)
  assert.ok(got.every((f) => `${f.label} ${f.stack}`.toLowerCase().includes("mono")))
})

test("chips combine as AND", () => {
  assert.ok(filterFonts(FONTS, { ...NONE, vietnamese: true, mono: true }).every((f) => f.vietnamese && f.mono))
})

test("the catalog is well formed and CSS-safe", () => {
  assert.equal(new Set(FONTS.map((f) => f.id)).size, FONTS.length)
  for (const role of ["ui", "code", "terminal"] as const) assert.ok(FONTS.some((f) => f.role === role))
  for (const f of FONTS) assert.notEqual(cssFontStack(f.stack), null, `${f.id} stack is not CSS-safe`)
})

test("sample strings carry the Vietnamese diacritics the previews need", () => {
  assert.match(VI_SAMPLE, /Đặng Thuỳ Trâm/)
  assert.match(VI_SAMPLE, /ắằẳẵặ/)
  assert.match(VI_SAMPLE, /ụỷỹỵ/)
  assert.match(CODE_SAMPLE, /tổng/)
})
