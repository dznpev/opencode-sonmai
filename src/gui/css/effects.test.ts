import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET, type Preset } from "../preset.ts"
import { effectsCss } from "./effects.ts"

const on = (e: Partial<Preset["effects"]>): Preset => ({
  ...DEFAULT_PRESET,
  effects: { ...DEFAULT_PRESET.effects, enabled: true, ...e },
})

test("a disabled preset emits nothing", () => {
  assert.equal(effectsCss(DEFAULT_PRESET), "")
})

test("every effect off emits nothing", () => {
  const p = on({ background: "off", hover: false, entrance: false, panel: false })
  assert.equal(effectsCss(p), "")
})

test("intensity zero emits no animation", () => {
  assert.equal(effectsCss(on({ intensity: 0, background: "aurora" })).includes("animation:"), false)
})

test("an enabled background emits keyframes and an animation", () => {
  const css = effectsCss(on({ background: "aurora" }))
  assert.match(css, /@keyframes sonmai-aurora/)
  assert.match(css, /animation:/)
})

test("only the chosen effects appear", () => {
  assert.equal(effectsCss(on({ background: "off", entrance: false, hover: false })).includes(":hover"), false)
  assert.equal(effectsCss(on({ entrance: false })).includes("sonmai-enter"), false)
  assert.match(effectsCss(on({ entrance: true })), /sonmai-enter/)
})

test("the background targets a selector that exists in the app", () => {
  // data-component=session-timeline does not exist in 2.5.0; the scroll slot does.
  const css = effectsCss(on({ background: "aurora" }))
  assert.match(css, /\[data-slot=session-timeline-scroll\]/)
  assert.equal(css.includes("[data-component=session-timeline]"), false)
})

test("entrance and hover target components that exist in the app", () => {
  const css = effectsCss(on({ entrance: true, hover: true }))
  assert.match(css, /\[data-component=user-message\]/)
  assert.match(css, /\[data-component=session-turn\]/)
})

test("the reduce-motion neutraliser is always emitted and never uses a universal selector", () => {
  const css = effectsCss(on({ background: "aurora" }))
  assert.match(css, /:root\[data-motion=reduce\]\[data-sonmai\]/)
  // A universal selector would freeze the app's own spinners. `*` inside calc() is fine.
  assert.equal(/[{,]\s*\*/.test(css), false, "a universal selector would freeze the app's own spinners")
})

test("the neutraliser covers exactly the rules that were emitted", () => {
  const css = effectsCss(on({ background: "off", hover: false, entrance: true, panel: false }))
  const neutraliser = css.slice(css.indexOf(":root[data-motion=reduce]"))
  assert.match(neutraliser, /user-message/)
  assert.equal(neutraliser.includes("tabs-list"), false)
})

test("our rules are anchored on our own root attribute", () => {
  const css = effectsCss(on({ background: "aurora" }))
  assert.ok(css.includes(":root:root[data-sonmai]"))
})

test("intensity is expressed as a custom property the rules read", () => {
  const css = effectsCss(on({ background: "aurora", intensity: 60 }))
  assert.match(css, /--sonmai-intensity:\s*0?\.6/)
})

test("every emitted declaration is inside a rule, not floating", () => {
  const css = effectsCss(on({ background: "aurora", entrance: true, hover: true, panel: true }))
  const opens = (css.match(/{/g) ?? []).length
  const closes = (css.match(/}/g) ?? []).length
  assert.equal(opens, closes, "unbalanced braces would break the whole stylesheet")
})
