import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET, type Preset } from "../preset.ts"
import { effectsCss } from "./effects.ts"

const on = (e: Partial<Preset["effects"]>): Preset => ({
  ...DEFAULT_PRESET,
  effects: { ...DEFAULT_PRESET.effects, enabled: true, ...e },
})

test("a disabled preset emits nothing", () => {
  assert.equal(effectsCss(DEFAULT_PRESET, false), "")
})

test("every effect off emits nothing", () => {
  const p = on({ background: "off", hover: false, entrance: false, panel: false })
  assert.equal(effectsCss(p, false), "")
})

test("intensity zero emits no animation", () => {
  assert.equal(effectsCss(on({ intensity: 0, background: "aurora" }), false).includes("animation:"), false)
})

test("an enabled background emits keyframes and an animation", () => {
  const css = effectsCss(on({ background: "aurora" }), false)
  assert.match(css, /@keyframes sonmai-aurora/)
  assert.match(css, /animation:/)
})

test("only the chosen effects appear", () => {
  assert.equal(effectsCss(on({ background: "off", entrance: false, hover: false }), false).includes(":hover"), false)
  assert.equal(effectsCss(on({ entrance: false }), false).includes("sonmai-enter"), false)
  assert.match(effectsCss(on({ entrance: true }), false), /sonmai-enter/)
})

test("reduced motion adds a neutraliser", () => {
  const css = effectsCss(on({ background: "aurora" }), true)
  assert.match(css, /:root\[data-motion=reduce\]/)
  assert.match(css, /animation:\s*none\s*!important/)
})

test("no neutraliser when motion is allowed", () => {
  assert.equal(effectsCss(on({ background: "aurora" }), false).includes("data-motion"), false)
})

test("our rules are anchored on our own root attribute", () => {
  const css = effectsCss(on({ background: "aurora" }), false)
  assert.ok(css.includes(":root:root"))
  assert.ok(css.includes("[data-sonmai]"))
})

test("intensity is expressed as a custom property the rules read", () => {
  const css = effectsCss(on({ background: "aurora", intensity: 60 }), false)
  assert.match(css, /--sonmai-intensity:\s*0?\.6/)
})
