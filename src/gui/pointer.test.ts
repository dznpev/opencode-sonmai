import { test } from "node:test"
import assert from "node:assert/strict"
import { createPointerLayer } from "./pointer.ts"

interface Harness {
  root: HTMLElement
  appended: unknown[]
  removed: unknown[]
  listeners: string[]
  frames: (() => void)[]
  raf: (cb: () => void) => number
  style: Record<string, string>
}

function harness(): Harness {
  const appended: unknown[] = []
  const removed: unknown[] = []
  const listeners: string[] = []
  const style: Record<string, string> = {}
  const root = {
    append: (el: unknown) => appended.push(el),
    removeChild: (el: unknown) => removed.push(el),
    addEventListener: (t: string) => listeners.push(`+${t}`),
    removeEventListener: (t: string) => listeners.push(`-${t}`),
    style: { setProperty: (k: string, v: string) => (style[k] = v) },
  } as unknown as HTMLElement
  const frames: (() => void)[] = []
  const raf = (cb: () => void) => frames.push(cb) as unknown as number
  return { root, appended, removed, listeners, frames, raf, style }
}

test("start attaches one listener and appends one layer", () => {
  const h = harness()
  const p = createPointerLayer({ root: h.root, raf: h.raf, cancel: () => {}, create: () => ({}) as HTMLElement })
  p.start()
  assert.deepEqual(h.listeners, ["+pointermove"])
  assert.equal(h.appended.length, 1)
})

test("start twice does not double-attach", () => {
  const h = harness()
  const p = createPointerLayer({ root: h.root, raf: h.raf, cancel: () => {}, create: () => ({}) as HTMLElement })
  p.start()
  p.start()
  assert.deepEqual(h.listeners, ["+pointermove"])
})

test("stop removes the listener and leaves the element", () => {
  const h = harness()
  const p = createPointerLayer({ root: h.root, raf: h.raf, cancel: () => {}, create: () => ({}) as HTMLElement })
  p.start()
  p.stop()
  assert.deepEqual(h.listeners, ["+pointermove", "-pointermove"])
  assert.equal(h.removed.length, 0)
})

test("dispose removes the element too", () => {
  const h = harness()
  const p = createPointerLayer({ root: h.root, raf: h.raf, cancel: () => {}, create: () => ({}) as HTMLElement })
  p.start()
  p.dispose()
  assert.equal(h.removed.length, 1)
})

test("nothing runs before start", () => {
  const h = harness()
  createPointerLayer({ root: h.root, raf: h.raf, cancel: () => {}, create: () => ({}) as HTMLElement })
  assert.deepEqual(h.listeners, [])
  assert.equal(h.appended.length, 0)
})

test("stop then start reuses the element instead of stacking a second one", () => {
  const h = harness()
  const p = createPointerLayer({ root: h.root, raf: h.raf, cancel: () => {}, create: () => ({}) as HTMLElement })
  p.start()
  p.stop()
  p.start()
  assert.equal(h.appended.length, 1, "a toggle must not leak a node")
})

test("start creates the element through the supplied factory", () => {
  const h = harness()
  let created = 0
  const p = createPointerLayer({
    root: h.root,
    raf: h.raf,
    cancel: () => {},
    create: () => {
      created++
      return {} as HTMLElement
    },
  })
  p.start()
  assert.equal(created, 1)
})

test("a frame writes the last pointer position", () => {
  const h = harness()
  let handler: ((e: unknown) => void) | null = null
  const root = {
    ...h.root,
    addEventListener: (_t: string, cb: (e: unknown) => void) => {
      handler = cb
    },
    removeEventListener: () => {},
  } as unknown as HTMLElement

  const p = createPointerLayer({ root, raf: h.raf, cancel: () => {}, create: () => ({}) as HTMLElement })
  p.start()

  handler!({ clientX: 120, clientY: 340 })
  assert.equal(h.frames.length, 1, "one frame scheduled per burst")
  h.frames[0]!()

  assert.equal(h.style["--sonmai-pointer-x"], "120px")
  assert.equal(h.style["--sonmai-pointer-y"], "340px")
})

test("many moves in one burst schedule one frame", () => {
  const h = harness()
  let handler: ((e: unknown) => void) | null = null
  const root = {
    ...h.root,
    addEventListener: (_t: string, cb: (e: unknown) => void) => {
      handler = cb
    },
    removeEventListener: () => {},
  } as unknown as HTMLElement

  const p = createPointerLayer({ root, raf: h.raf, cancel: () => {}, create: () => ({}) as HTMLElement })
  p.start()
  handler!({ clientX: 1, clientY: 1 })
  handler!({ clientX: 2, clientY: 2 })
  handler!({ clientX: 3, clientY: 3 })
  assert.equal(h.frames.length, 1)
  h.frames[0]!()
  assert.equal(h.style["--sonmai-pointer-x"], "3px")
})
