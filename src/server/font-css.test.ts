import { test } from "node:test"
import assert from "node:assert/strict"
import {
  FONT_FILE_MAX_BYTES,
  FontLoadError,
  fontUrls,
  googleFontCssUrl,
  loadWebFontCss,
  type FetchLike,
} from "./font-css.ts"

const CSS = `@font-face {
  font-family: 'Be Vietnam Pro';
  font-weight: 400;
  src: url(https://fonts.gstatic.com/s/bevietnampro/v12/a.woff2) format('woff2');
  unicode-range: U+0102-0103;
}
@font-face {
  font-family: 'Be Vietnam Pro';
  font-weight: 700;
  src: url(https://fonts.gstatic.com/s/bevietnampro/v12/b.woff2) format('woff2');
}`

interface Reply {
  status?: number
  text?: string
  bytes?: Uint8Array
}

function fakeFetch(replies: Record<string, Reply>) {
  const calls: { url: string; init?: { headers?: Record<string, string>; redirect?: "error" } }[] = []
  const fn: FetchLike = async (url, init) => {
    calls.push({ url, init })
    const reply = replies[url]
    if (!reply) throw new Error("unexpected url " + url)
    const status = reply.status ?? 200
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => reply.text ?? "",
      arrayBuffer: async () => (reply.bytes ?? new Uint8Array()).buffer,
    }
  }
  return { fetch: fn, calls }
}

const font = () => new Uint8Array([1, 2, 3, 4])

test("the CSS URL encodes the family and weights", () => {
  assert.equal(
    googleFontCssUrl("Be Vietnam Pro", [400, 500, 700]),
    "https://fonts.googleapis.com/css2?family=Be%20Vietnam%20Pro:wght@400;500;700&display=swap",
  )
})

test("weights are sorted in the URL", () => {
  assert.equal(
    googleFontCssUrl("Inter", [700, 400]),
    "https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap",
  )
})

test("font URLs are extracted in order", () => {
  assert.deepEqual(fontUrls(CSS), [
    "https://fonts.gstatic.com/s/bevietnampro/v12/a.woff2",
    "https://fonts.gstatic.com/s/bevietnampro/v12/b.woff2",
  ])
})

test("a family is inlined as data URLs", async () => {
  const cssUrl = googleFontCssUrl("Be Vietnam Pro", [400, 500, 700])
  const fake = fakeFetch({
    [cssUrl]: { text: CSS },
    "https://fonts.gstatic.com/s/bevietnampro/v12/a.woff2": { bytes: font() },
    "https://fonts.gstatic.com/s/bevietnampro/v12/b.woff2": { bytes: font() },
  })

  const result = await loadWebFontCss({ family: "Be Vietnam Pro", weights: [400, 500, 700] }, fake.fetch)

  assert.equal(result.bytes, 8)
  assert.equal(result.css.includes("fonts.gstatic.com"), false)
  assert.equal((result.css.match(/data:font\/woff2;base64,/g) ?? []).length, 2)
  assert.match(result.css, /font-weight: 400/)
  assert.match(result.css, /font-weight: 700/)
  assert.equal(fake.calls[0]?.init?.headers?.["User-Agent"]?.includes("Mozilla"), true)
  assert.equal(fake.calls[0]?.init?.redirect, "error")
})

test("an unknown family is refused", async () => {
  await assert.rejects(
    loadWebFontCss({ family: "Not A Font", weights: [400] }, fakeFetch({}).fetch),
    (error: unknown) => error instanceof FontLoadError && error.code === "not_allowed",
  )
})

test("a weight outside the allowlist is refused", async () => {
  await assert.rejects(
    loadWebFontCss({ family: "Inter", weights: [300] }, fakeFetch({}).fetch),
    (error: unknown) => error instanceof FontLoadError && error.code === "not_allowed",
  )
})

test("a font URL on another host is refused", async () => {
  const cssUrl = googleFontCssUrl("Inter", [400])
  const hostile = CSS.replace("https://fonts.gstatic.com/s/bevietnampro/v12/a.woff2", "https://evil.example/a.woff2")
  await assert.rejects(
    loadWebFontCss({ family: "Inter", weights: [400] }, fakeFetch({ [cssUrl]: { text: hostile } }).fetch),
    (error: unknown) => error instanceof FontLoadError && error.code === "not_allowed",
  )
})

test("a non-https font URL is refused instead of passed through", async () => {
  const cssUrl = googleFontCssUrl("Inter", [400])
  const hostile = CSS.replace("https://fonts.gstatic.com/s/bevietnampro/v12/a.woff2", "http://fonts.gstatic.com/s/bevietnampro/v12/a.woff2")
  const fake = fakeFetch({
    [cssUrl]: { text: hostile },
    "https://fonts.gstatic.com/s/bevietnampro/v12/b.woff2": { bytes: font() },
  })
  await assert.rejects(
    loadWebFontCss({ family: "Inter", weights: [400] }, fake.fetch),
    (error: unknown) => error instanceof FontLoadError && error.code === "not_allowed",
  )
})

test("a protocol-relative font URL is refused", async () => {
  const cssUrl = googleFontCssUrl("Inter", [400])
  const hostile = CSS.replace("https://fonts.gstatic.com/s/bevietnampro/v12/a.woff2", "//fonts.gstatic.com/s/bevietnampro/v12/a.woff2")
  await assert.rejects(
    loadWebFontCss({ family: "Inter", weights: [400] }, fakeFetch({ [cssUrl]: { text: hostile } }).fetch),
    (error: unknown) => error instanceof FontLoadError && error.code === "not_allowed",
  )
})

test("an oversized font is refused", async () => {
  const cssUrl = googleFontCssUrl("Inter", [400])
  const fake = fakeFetch({
    [cssUrl]: { text: CSS },
    "https://fonts.gstatic.com/s/bevietnampro/v12/a.woff2": { bytes: new Uint8Array(FONT_FILE_MAX_BYTES + 1) },
  })
  await assert.rejects(
    loadWebFontCss({ family: "Inter", weights: [400] }, fake.fetch),
    (error: unknown) => error instanceof FontLoadError && error.code === "too_large",
  )
})

test("a failed request is a network error", async () => {
  await assert.rejects(
    loadWebFontCss(
      { family: "Inter", weights: [400] },
      fakeFetch({ [googleFontCssUrl("Inter", [400])]: { status: 503 } }).fetch,
    ),
    (error: unknown) => error instanceof FontLoadError && error.code === "network",
  )
})
