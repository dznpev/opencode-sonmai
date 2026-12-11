import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const SOURCE = readFileSync(join(process.cwd(), "src/gui/settings/typography-section.tsx"), "utf8")

/** The `Show` condition that immediately wraps a given rendered expression. */
function gateFor(expression: string): string {
  const at = SOURCE.indexOf(expression)
  assert.ok(at >= 0, `${expression} is not rendered`)
  const show = SOURCE.lastIndexOf("<Show when=", at)
  assert.ok(show >= 0, `${expression} is not inside a Show`)
  const start = SOURCE.indexOf("{", show)
  const end = SOURCE.indexOf("}", start)
  return SOURCE.slice(start + 1, end).trim()
}

test("the font page link is offered for every downloadable family, not only missing ones", () => {
  const gate = gateFor('t("typography.fontPage")')
  assert.equal(gate, "canDownload", "the licence link must not be hidden once a family is available")
})

test("the download button is still offered only when the family is missing", () => {
  assert.equal(gateFor('t("typography.download")'), "!available && canDownload")
})

test("numeric rows use the wide-row rule so their controls do not overflow the card", () => {
  for (const id of ["typography-weight", "typography-lineheight", "typography-spacing", "typography-scale"]) {
    assert.ok(
      SOURCE.includes(`wideRowCss("${id}")`),
      `${id} must wrap its control onto its own line`,
    )
  }
})

// The app puts `description` in a block div inside the copy slot. An inline span keeps
// `white-space: nowrap` but ignores `overflow`/`text-overflow`, so a long sample paints
// over the buttons; the preview must be a block box for the ellipsis to clip.
test("the font preview is a block box so a long sample cannot touch the buttons", () => {
  const at = SOURCE.indexOf('"font-family": entry.stack')
  assert.ok(at >= 0, "the preview style is not rendered")
  const style = SOURCE.slice(at - 300, at + 500)
  assert.match(style, /display:\s*"block"/)
})
