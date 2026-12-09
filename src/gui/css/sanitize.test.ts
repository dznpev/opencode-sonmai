import { test } from "node:test"
import assert from "node:assert/strict"
import { cssFontStack } from "./sanitize.ts"

test("accepts a normal CSS font stack verbatim", () => {
  assert.equal(cssFontStack('"Be Vietnam Pro", sans-serif'), '"Be Vietnam Pro", sans-serif')
  assert.equal(cssFontStack("JetBrains Mono, monospace"), "JetBrains Mono, monospace")
})

test("trims surrounding whitespace", () => {
  assert.equal(cssFontStack("  Inter, sans-serif  "), "Inter, sans-serif")
})

test("rejects anything that could leave the declaration", () => {
  for (const bad of ["x; } body { display: none }", "url(evil)", "", "   ", "Fira Code<script>", "a\\b", "x\n{}", "@import 'x'", "a>b"]) {
    assert.equal(cssFontStack(bad), null, JSON.stringify(bad))
  }
})

test("allows a colon, which cannot terminate a declaration on its own", () => {
  assert.equal(cssFontStack("Vendor:Display, sans-serif"), "Vendor:Display, sans-serif")
})
