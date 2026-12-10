import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET, type Preset } from "../preset.ts"
import { typographyCss } from "./typography.ts"

const withTypography = (t: Partial<Preset["typography"]>): Preset => ({
  ...DEFAULT_PRESET,
  typography: { ...DEFAULT_PRESET.typography, ...t },
})

test("an all-defaults preset emits nothing", () => {
  assert.equal(typographyCss(DEFAULT_PRESET), "")
})

test("weights land on the root", () => {
  const css = typographyCss(withTypography({ weight: 530 }))
  assert.match(css, /:root:root/)
  assert.match(css, /--font-weight-regular:\s*530/)
})

test("line height emits no !important", () => {
  const css = typographyCss(withTypography({ lineHeight: 1.6 }))
  assert.match(css, /--line-height-base:/)
  assert.equal(css.includes("!important"), false)
})

test("scale is applied to the app's own base size", () => {
  assert.match(typographyCss(withTypography({ scale: 1.15 })), /--font-size-base:\s*16\.1px/)
  assert.equal(typographyCss(withTypography({ scale: 1 })).includes("--font-size-"), false)
})

test("font families are emitted only when set, and always !important", () => {
  assert.match(
    typographyCss(withTypography({ uiFont: '"Be Vietnam Pro", sans-serif' })),
    /--font-family-sans:\s*"Be Vietnam Pro", sans-serif\s*!important/,
  )
  assert.match(
    typographyCss(withTypography({ codeFont: '"JetBrains Mono", monospace' })),
    /--font-family-mono:\s*"JetBrains Mono", monospace\s*!important/,
  )
})

test("a hostile font value emits no font-family declaration at all", () => {
  const css = typographyCss(withTypography({ uiFont: "x; } body { display: none }" }))
  assert.equal(css.includes("body"), false)
  assert.equal(css.includes("--font-family-sans"), false)
})

test("letter spacing is expressed in em", () => {
  assert.match(typographyCss(withTypography({ letterSpacing: 0.01 })), /--letter-spacing-normal:\s*0\.01em/)
})

test("weight reaches the reading surface", () => {
  const css = typographyCss(withTypography({ weight: 530 }))
  assert.match(css, /\[data-component="markdown"\]\s*\{[^}]*font-weight:\s*var\(--font-weight-regular\)/)
})

test("spacing, line height and scale reach the reading surface", () => {
  const css = typographyCss(withTypography({ letterSpacing: 0.01, lineHeight: 1.6, scale: 1.1 }))
  assert.match(css, /\[data-component="markdown"\]\s*\{[^}]*letter-spacing:\s*var\(--letter-spacing-normal\)/)
  assert.match(css, /\[data-component="markdown"\]\s*\{[^}]*line-height:\s*var\(--line-height-base\)/)
  assert.match(css, /font-size:\s*calc\(1em \* 1\.1\)/)
})

test("system values emit no reading rule", () => {
  const css = typographyCss(withTypography({ weight: null, lineHeight: null, letterSpacing: null, scale: 1 }))
  assert.equal(css.includes('[data-component="markdown"]'), false)
})
