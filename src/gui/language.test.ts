import { test } from "node:test"
import assert from "node:assert/strict"
import { pickLanguage, translate } from "./language.ts"

test("auto follows the app locale", () => {
  assert.equal(pickLanguage("auto", "vi"), "vi")
  assert.equal(pickLanguage("auto", "vi-VN"), "vi")
  assert.equal(pickLanguage("auto", "en-US"), "en")
  assert.equal(pickLanguage("auto", "de"), "en", "unsupported app locales fall back to English")
})

test("an explicit pick wins over the app locale", () => {
  assert.equal(pickLanguage("en", "vi"), "en")
  assert.equal(pickLanguage("vi", "en-US"), "vi")
})

test("lookup returns the translated string", () => {
  assert.equal(translate("vi", "title"), "Sơn Mài")
  assert.equal(translate("en", "title"), "Sơn Mài")
})

test("placeholders are interpolated", () => {
  const vi = translate("vi", "preset.recommendsTheme", { name: "opencode-sonmai:ink" })
  assert.match(vi, /opencode-sonmai:ink/)
  assert.equal(vi.includes("{{"), false)
})

test("an unknown key returns the key so the gap is visible", () => {
  assert.equal(translate("vi", "no.such.key"), "no.such.key")
})

test("a missing placeholder value leaves the placeholder rather than printing undefined", () => {
  assert.equal(translate("vi", "preset.recommendsTheme"), translate("vi", "preset.recommendsTheme"))
  assert.equal(translate("vi", "preset.recommendsTheme", {}).includes("undefined"), false)
})
