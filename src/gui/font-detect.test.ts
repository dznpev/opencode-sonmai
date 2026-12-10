import { test } from "node:test"
import assert from "node:assert/strict"
import { detectInstalled, isFontAvailable } from "./font-detect.ts"

/** A measurer that reports a distinct width for installed families. */
function measureWith(installed: Set<string>) {
  return (css: string) => {
    const family = /^16px "([^"]+)"/.exec(css)?.[1]
    if (!family) {
      if (css.includes("monospace")) return 100
      if (css.includes("serif")) return 110
      return 120
    }
    if (installed.has(family)) {
      if (css.includes("monospace")) return 130
      if (css.includes("serif")) return 140
      return 150
    }
    if (css.includes("monospace")) return 100
    if (css.includes("serif")) return 110
    return 120
  }
}

test("an installed family is detected", () => {
  assert.equal(isFontAvailable("Inter", measureWith(new Set(["Inter"]))), true)
})

test("a missing family is not detected", () => {
  assert.equal(isFontAvailable("Be Vietnam Pro", measureWith(new Set(["Inter"]))), false)
})

test("two of three fallbacks differing is enough", () => {
  const measure = (css: string) => {
    if (css.startsWith('16px "Odd"')) {
      // Differs under monospace and serif, coincides with sans-serif.
      if (css.includes("monospace")) return 200
      if (css.includes("serif")) return 200
      return 120
    }
    if (css.includes("monospace")) return 100
    if (css.includes("serif")) return 110
    return 120
  }
  assert.equal(isFontAvailable("Odd", measure), true)
})

test("a single coincidental fallback is not enough", () => {
  const measure = (css: string) => {
    if (css.startsWith('16px "Coincidence"')) {
      return css.includes("monospace") ? 200 : 110
    }
    return css.includes("monospace") ? 100 : 110
  }
  assert.equal(isFontAvailable("Coincidence", measure), false, "one match can be a metric coincidence")
})

test("a family matching no fallback is missing", () => {
  const flat = () => 100
  assert.equal(isFontAvailable("Ghost", flat), false)
})

test("detectInstalled maps catalog ids to availability", () => {
  const entries = [
    { id: "inter", stack: '"Inter", system-ui, sans-serif' },
    { id: "missing", stack: '"Be Vietnam Pro", sans-serif' },
    { id: "system", stack: "system-ui, -apple-system, sans-serif" },
  ]
  const installed = detectInstalled(entries, measureWith(new Set(["Inter"])))
  assert.equal(installed.has("inter"), true)
  assert.equal(installed.has("missing"), false)
  assert.equal(installed.has("system"), true, "a generic keyword always counts as available")
})

test("a stack starting with a generic keyword is always available", () => {
  const entries = [
    { id: "mono", stack: "ui-monospace, Menlo, monospace" },
    { id: "ui", stack: "system-ui, sans-serif" },
  ]
  const installed = detectInstalled(entries, () => 0)
  assert.equal(installed.size, 2)
})
