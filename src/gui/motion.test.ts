import { test } from "node:test"
import assert from "node:assert/strict"
import { readMotion } from "./motion.ts"

const doc = (attrs: Record<string, string> = {}, throwOnRead = false) =>
  ({
    documentElement: {
      getAttribute(n: string) {
        if (throwOnRead) throw new Error("boom")
        return attrs[n] ?? null
      },
    },
  }) as unknown as Document

const mm = (matches: boolean) => () => ({ matches })

test("the app's explicit reduce wins", () => {
  assert.equal(readMotion(doc({ "data-motion": "reduce" }), mm(false)), true)
})

test("the app's explicit full wins over an OS that asks for reduce", () => {
  assert.equal(readMotion(doc({ "data-motion": "full" }), mm(true)), false)
})

test("with no attribute, the OS preference decides", () => {
  assert.equal(readMotion(doc(), mm(true)), true)
  assert.equal(readMotion(doc(), mm(false)), false)
})

test("a read failure is not reduced, and never throws", () => {
  assert.equal(readMotion(doc({}, true), mm(false)), false)
})

test("a matchMedia failure fails closed, and never throws", () => {
  const boom = () => {
    throw new Error("boom")
  }
  assert.equal(readMotion(doc(), boom), true, "an accessibility gate should fail safe")
})

test("an unrecognised attribute value falls through to the OS", () => {
  assert.equal(readMotion(doc({ "data-motion": "weird" }), mm(true)), true)
})
