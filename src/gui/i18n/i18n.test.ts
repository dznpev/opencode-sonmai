import { test } from "node:test"
import assert from "node:assert/strict"
import { en } from "./en.ts"
import { vi } from "./vi.ts"

test("both locales have the same keys", () => {
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(en).sort())
})

test("no locale value is empty", () => {
  for (const v of [...Object.values(en), ...Object.values(vi)]) assert.ok(v.trim().length > 0)
})

test("no locale value is the English one by accident", () => {
  const suspicious = Object.keys(en).filter((k) => vi[k] === en[k] && en[k]!.length > 25)
  assert.deepEqual(suspicious, [], "these Vietnamese strings are identical to English")
})
