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
  const p = on({ background: "off", hover: false, entrance: false, panel: false, aura: false })
  assert.equal(effectsCss(p), "")
})

test("intensity zero emits no active animation", () => {
  const css = effectsCss(on({ intensity: 0, background: "aurora" }))
  assert.equal(/animation:\s*(?!none)/.test(css), false)
})

test("motion tier off emits no active animation", () => {
  const css = effectsCss(on({ background: "aurora", motionTier: "off" }))
  assert.equal(css.includes("animation: sonmai-"), false)
})

test("effect controls are emitted as independent custom properties", () => {
  const css = effectsCss(on({ background: "aurora", intensity: 60, speed: "fast", backgroundOpacity: "high", motionTier: "expressive" }))
  assert.match(css, /--sonmai-intensity:\s*0?\.6/)
  assert.match(css, /--sonmai-speed-duration:\s*0?\.7/)
  assert.match(css, /--sonmai-background-opacity:\s*0?\.3/)
  assert.match(css, /--sonmai-motion-tier:\s*1\.35/)
  assert.match(css, /var\(--sonmai-speed-duration\)/)
  assert.match(css, /var\(--sonmai-background-opacity\)/)
  assert.match(css, /var\(--sonmai-motion-tier\)/)
})

test("aurora uses a gradient on the owned background layer", () => {
  const css = effectsCss(on({ background: "aurora" }))
  assert.match(css, /@keyframes sonmai-aurora/)
  assert.match(css, /radial-gradient/)
  assert.match(css, /\[data-sonmai-background-layer\]/)
  assert.match(css, /\[data-sonmai-background-host\]/)
  assert.match(css, /isolation:\s*isolate/)
  assert.match(css, /z-index:\s*1/)
  assert.match(css, /animation:/)
})

test("grain uses a non-shaking texture pattern", () => {
  const css = effectsCss(on({ background: "grain" }))
  assert.match(css, /repeating-(?:radial|linear)-gradient/)
  assert.equal(css.includes("translate3d"), false)
})

test("drift uses a moving gradient band", () => {
  const css = effectsCss(on({ background: "drift" }))
  assert.match(css, /linear-gradient/)
  assert.match(css, /background-position/)
  assert.match(css, /@keyframes sonmai-drift/)
})

test("background never animates the timeline scroll container", () => {
  const css = effectsCss(on({ background: "aurora" }))
  assert.equal(css.includes("[data-slot=session-timeline-scroll]"), false)
  assert.match(css, /position:\s*absolute/)
  assert.match(css, /pointer-events:\s*none/)
  assert.match(css, /inset:\s*0/)
  assert.match(css, /\[data-sonmai-background-host\]/)
})

test("entrance targets a temporary marker attribute", () => {
  const css = effectsCss(on({ background: "off", entrance: true }))
  assert.match(css, /\[data-sonmai-entrance\]/)
  assert.equal(css.includes("[data-component=user-message]"), false)
  assert.match(css, /sonmai-enter/)
})

test("hover lifts the surface and transitions its accent", () => {
  const css = effectsCss(on({ background: "off", hover: true }))
  assert.match(css, /transform:\s*translateY\(/)
  assert.match(css, /background(?:-color)?:/)
  assert.match(css, /border-color:/)
  assert.match(css, /accent/i)
  assert.match(css, /\[data-component=session-turn\]:hover/)
})

test("aura and panel rules expose state selectors and visible panel keyframes", () => {
  const css = effectsCss(on({ background: "off", aura: true, panel: true }))
  assert.match(css, /\[data-state=active\]/)
  assert.match(css, /\[data-state=streaming\]/)
  assert.match(css, /\[data-slot=tabs-list\]/)
  assert.match(css, /@keyframes sonmai-panel-enter/)
  assert.match(css, /@keyframes sonmai-panel-exit/)
  assert.match(css, /\[data-sonmai-panel-enter\]/)
  assert.match(css, /\[data-sonmai-panel-exit\]/)
})

test("reduced motion neutralizes hover transforms", () => {
  const css = effectsCss(on({ background: "off", hover: true }))
  const neutraliser = css.slice(css.indexOf(":root[data-motion=reduce]"))
  assert.match(neutraliser, /transform:\s*none\s*!important/)
})

test("the reduce-motion neutraliser covers plugin rules without a universal selector", () => {
  const css = effectsCss(on({ background: "aurora", entrance: true, hover: true, aura: true, panel: true }))
  const neutraliser = css.slice(css.indexOf(":root[data-motion=reduce]"))
  assert.match(neutraliser, /data-sonmai-background-layer/)
  assert.match(neutraliser, /data-sonmai-entrance/)
  assert.match(neutraliser, /session-turn/)
  assert.match(neutraliser, /tabs-list/)
  assert.equal(/(?:^|[,{]\s*)\*(?:\s|\{)/m.test(css), false, "a universal selector would freeze the app's own spinners")
})

test("our rules are anchored on our own root attribute", () => {
  const css = effectsCss(on({ background: "aurora" }))
  assert.ok(css.includes(":root:root[data-sonmai]"))
})

test("every emitted declaration is inside a rule, not floating", () => {
  const css = effectsCss(on({ background: "aurora", entrance: true, hover: true, panel: true, aura: true }))
  const opens = (css.match(/{/g) ?? []).length
  const closes = (css.match(/}/g) ?? []).length
  assert.equal(opens, closes, "unbalanced braces would break the whole stylesheet")
})
