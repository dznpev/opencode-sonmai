import { test } from "node:test"
import assert from "node:assert/strict"
import { CURSOR_MAX_BYTES } from "../preset.ts"
import { resizeCursor } from "./cursor-upload.ts"

const ok = "data:image/png;base64,iVBORw0KGgo="

test("a large source is drawn into 32x32", async () => {
  const sizes: [number, number][] = []
  const r = await resizeCursor(
    { naturalWidth: 512, naturalHeight: 512, drawTo: (_c, w, h) => sizes.push([w, h]) },
    () => ok,
  )
  assert.deepEqual(sizes, [[32, 32]])
  assert.equal(r, ok)
})

test("a small source is not upscaled", async () => {
  const sizes: [number, number][] = []
  await resizeCursor(
    { naturalWidth: 12, naturalHeight: 12, drawTo: (_c, w, h) => sizes.push([w, h]) },
    () => ok,
  )
  assert.deepEqual(sizes, [[12, 12]])
})

test("a source over 512px is rejected before drawing", async () => {
  let drew = false
  const r = await resizeCursor(
    { naturalWidth: 4000, naturalHeight: 100, drawTo: () => (drew = true) },
    () => ok,
  )
  assert.equal(r, null)
  assert.equal(drew, false)
})

test("an encoding over the cap is refused", async () => {
  const big = "data:image/png;base64," + "A".repeat(CURSOR_MAX_BYTES)
  const r = await resizeCursor(
    { naturalWidth: 32, naturalHeight: 32, drawTo: () => {} },
    () => big,
  )
  assert.equal(r, null)
})

test("a zero-sized source is refused", async () => {
  const r = await resizeCursor({ naturalWidth: 0, naturalHeight: 0, drawTo: () => {} }, () => ok)
  assert.equal(r, null)
})
