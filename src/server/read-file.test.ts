import { test } from "node:test"
import assert from "node:assert/strict"
import { checkReadFile } from "./read-file.ts"
import { PRESET_MAX_BYTES } from "../gui/preset.ts"

const file = { size: 10, isFile: true }

test("a normal request is accepted", () => {
  assert.deepEqual(checkReadFile({ path: "C:\\a.json", maxBytes: 1024 }, file), {
    ok: true,
    path: "C:\\a.json",
    maxBytes: 1024,
  })
})

test("an empty path is bad input", () => {
  assert.equal(checkReadFile({ path: "", maxBytes: 1024 }, file).ok, false)
})

test("a non-positive maxBytes is bad input", () => {
  assert.equal(checkReadFile({ path: "C:\\a.json", maxBytes: 0 }, file).ok, false)
})

test("a directory is not a file", () => {
  const r = checkReadFile({ path: "C:\\a", maxBytes: 1024 }, { size: 10, isFile: false })
  assert.deepEqual(r, { ok: false, reason: "not_file" })
})

test("a file larger than maxBytes is refused", () => {
  assert.deepEqual(checkReadFile({ path: "C:\\a", maxBytes: 1024 }, { size: 999999, isFile: true }), {
    ok: false,
    reason: "too_large",
  })
})

test("maxBytes above the preset cap is bad input, so this cannot read arbitrary files", () => {
  assert.equal(checkReadFile({ path: "C:\\a", maxBytes: PRESET_MAX_BYTES + 1 }, file).ok, false)
})

test("a non-object input is bad input, never a throw", () => {
  assert.equal(checkReadFile(null, file).ok, false)
  assert.equal(checkReadFile(undefined, file).ok, false)
  assert.equal(checkReadFile("x", file).ok, false)
})

test("a non-string path is bad input", () => {
  assert.equal(checkReadFile({ path: 42, maxBytes: 1024 }, file).ok, false)
})
