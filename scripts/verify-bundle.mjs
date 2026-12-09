// Fails the build when the GUI bundle is missing, is not CommonJS, or has a
// shared module inlined. The app provides `effect`, `solid-js` and
// `@opencode/*` at runtime; a bundled copy would not share their instances.
import { readFileSync, statSync } from "node:fs"
import { fileURLToPath } from "node:url"

const MAX_BYTES = 200_000

const bundlePath = fileURLToPath(new URL("../dist/gui-experimental.cjs", import.meta.url))

function fail(reason) {
  console.error(`verify-bundle: FAIL ${reason}`)
  process.exit(1)
}

let bytes
try {
  bytes = statSync(bundlePath).size
} catch {
  fail(`${bundlePath} does not exist — run vite build first`)
}

if (bytes >= MAX_BYTES) fail(`bundle is ${bytes} bytes, over the ${MAX_BYTES} cap (a shared module was inlined)`)

const text = readFileSync(bundlePath, "utf8")

// Vite's CJS output assigns `exports.default`, not `module.exports`.
if (!text.includes("module.exports") && !text.includes("exports.default")) {
  fail("bundle exports nothing CommonJS-style (no module.exports / exports.default)")
}

// Solid's internals inlined means solid-js was bundled rather than required.
if (text.includes("createRoot") && text.includes("createSignal")) {
  fail("solid-js internals appear inlined (createRoot + createSignal)")
}

console.log(`verify-bundle: ok ${bytes}`)
