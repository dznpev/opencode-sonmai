import { test } from "node:test"
import assert from "node:assert/strict"
import {
  FONT_CONSENT_KEY,
  cacheKey,
  ensureWebFont,
  injectFontStyle,
  readConsent,
  writeConsent,
  type FontDocument,
  type FontStorage,
} from "./font-loader.ts"

interface FakeStyle {
  textContent: string
  attrs: Map<string, string>
  setAttribute(name: string, value: string): void
}

function fakeDocument(): { doc: FontDocument; nodes: FakeStyle[] } {
  const nodes: FakeStyle[] = []
  const doc = {
    head: { appendChild: (node: FakeStyle) => nodes.push(node) },
    querySelector: (selector: string) => {
      const match = /data-sonmai-web-font="([^"]+)"/.exec(selector)
      const family = match?.[1]
      return nodes.find((node) => node.attrs.get("data-sonmai-web-font") === family) ?? null
    },
    createElement: () => {
      const node: FakeStyle = {
        textContent: "",
        attrs: new Map(),
        setAttribute: (name, value) => node.attrs.set(name, value),
      }
      return node
    },
  }
  return { doc: doc as unknown as FontDocument, nodes }
}

test("cache keys are stable and sorted", () => {
  assert.equal(cacheKey("Inter", [700, 400, 500]), "Inter@400;500;700")
  assert.equal(cacheKey("Inter", [400, 400]), "Inter@400")
})

test("injecting twice keeps one style element", () => {
  const { doc, nodes } = fakeDocument()
  injectFontStyle(doc, "Inter", "FIRST")
  injectFontStyle(doc, "Inter", "SECOND")
  assert.equal(nodes.length, 1)
  assert.equal(nodes[0]?.textContent, "SECOND")
})

test("a cache hit avoids the network", async () => {
  const { doc } = fakeDocument()
  let requested = 0
  const result = await ensureWebFont(
    { googleFamily: "Inter", weights: [400] },
    {
      cache: {
        get: async () => ({ family: "Inter", weights: [400], css: "CACHED", bytes: 1, savedAt: 1 }),
        put: async () => {},
      },
      request: async () => {
        requested++
        return { css: "NET", bytes: 1 }
      },
      document: doc,
    },
  )
  assert.equal(result.from, "cache")
  assert.equal(requested, 0)
})

test("a cache miss requests, stores and injects", async () => {
  const { doc, nodes } = fakeDocument()
  let stored = 0
  const result = await ensureWebFont(
    { googleFamily: "Inter", weights: [400] },
    {
      cache: {
        get: async () => null,
        put: async () => {
          stored++
        },
      },
      request: async () => ({ css: "NET", bytes: 10 }),
      document: doc,
    },
  )
  assert.equal(result.from, "network")
  assert.equal(stored, 1)
  assert.equal(nodes.length, 1)
})

test("consent is stored and read", () => {
  let value: string | null = null
  const storage: FontStorage = {
    getItem: (key) => (key === FONT_CONSENT_KEY ? value : null),
    setItem: (key, next) => {
      if (key === FONT_CONSENT_KEY) value = next
    },
  }
  assert.equal(readConsent(storage), false)
  writeConsent(storage)
  assert.equal(readConsent(storage), true)
  assert.equal(readConsent(null), false)
})
