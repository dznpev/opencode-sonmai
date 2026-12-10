import { test } from "node:test"
import assert from "node:assert/strict"
import { createPointerLayer, type PointerLayerOptions } from "./pointer.ts"

interface Harness {
  root: HTMLElement
  appended: unknown[]
  removed: unknown[]
  listeners: string[]
  frames: (() => void)[]
  raf: (cb: () => void) => number
  created: number
}

function harness(): Harness {
  const appended: unknown[] = []
  const removed: unknown[] = []
  const listeners: string[] = []
  let created = 0
  const root = {
    append: (el: unknown) => appended.push(el),
    removeChild: (el: unknown) => removed.push(el),
    addEventListener: (t: string) => listeners.push(`+${t}`),
    removeEventListener: (t: string) => listeners.push(`-${t}`),
  } as unknown as HTMLElement
  const frames: (() => void)[] = []
  const raf = (cb: () => void) => frames.push(cb) as unknown as number
  return {
    root,
    appended,
    removed,
    listeners,
    frames,
    raf,
    get created() {
      return created
    },
    // eslint-disable-next-line
  } as Harness & { created: number } as unknown as Harness
}

function make(opts: { root: HTMLElement; raf: (cb: () => void) => number; trail?: number; onElement?: () => void }) {
  let created = 0
  const config: PointerLayerOptions = {
    root: opts.root,
    raf: opts.raf,
    cancel: () => {},
    createLight: () => {
      created++
      return { style: {} } as HTMLElement
    },
    createTrailNode: () => {
      created++
      return { style: {} } as HTMLElement
    },
    trail: opts.trail ?? 0,
  }
  return { layer: createPointerLayer(config), createdCount: () => created }
}

test("nothing runs before start", () => {
  const h = harness()
  const { layer } = make({ root: h.root, raf: h.raf })
  assert.deepEqual(h.listeners, [])
  assert.equal(h.appended.length, 0)
  void layer
})

test("start attaches one listener and appends one light element", () => {
  const h = harness()
  const { layer } = make({ root: h.root, raf: h.raf })
  layer.start()
  assert.deepEqual(h.listeners, ["+pointermove"])
  assert.equal(h.appended.length, 1, "trail is off, so only the light is appended")
})

test("start twice does not double-attach or duplicate the light", () => {
  const h = harness()
  const { layer } = make({ root: h.root, raf: h.raf })
  layer.start()
  layer.start()
  assert.deepEqual(h.listeners, ["+pointermove"])
  assert.equal(h.appended.length, 1)
})

test("stop removes the listener and leaves the element", () => {
  const h = harness()
  const { layer } = make({ root: h.root, raf: h.raf })
  layer.start()
  layer.stop()
  assert.deepEqual(h.listeners, ["+pointermove", "-pointermove"])
  assert.equal(h.removed.length, 0)
})

test("dispose removes every element it created", () => {
  const h = harness()
  const { layer } = make({ root: h.root, raf: h.raf, trail: 3 })
  layer.start()
  assert.equal(h.appended.length, 4, "light plus three trail nodes")
  layer.dispose()
  assert.equal(h.removed.length, 4)
})

test("stop then start reuses the light instead of stacking a second one", () => {
  const h = harness()
  const { layer } = make({ root: h.root, raf: h.raf })
  layer.start()
  layer.stop()
  layer.start()
  assert.equal(h.appended.length, 1, "a toggle must not leak a node")
})

test("a frame writes a transform on the light, never a root custom property", () => {
  const h = harness()
  const transforms: string[] = []
  const writes: string[] = []
  const light = {
    style: {
      set transform(v: string) {
        transforms.push(v)
      },
      setProperty(k: string) {
        writes.push(k)
      },
    },
  } as unknown as HTMLElement

  let handler: ((e: unknown) => void) | null = null
  const root = {
    ...h.root,
    addEventListener: (_t: string, cb: (e: unknown) => void) => {
      handler = cb
    },
    removeEventListener: () => {},
  } as unknown as HTMLElement

  const layer = createPointerLayer({
    root,
    raf: h.raf,
    cancel: () => {},
    createLight: () => light,
    createTrailNode: () => ({ style: {} }) as HTMLElement,
    trail: 0,
  })
  layer.start()

  handler!({ clientX: 120, clientY: 340 })
  assert.equal(h.frames.length, 1, "one frame scheduled per burst")
  h.frames[0]!()

  assert.deepEqual(transforms, ["translate3d(120px, 340px, 0)"])
  assert.deepEqual(writes, [], "a root custom property write would invalidate the whole style tree")
})

test("many moves in one burst schedule one frame and apply the last position", () => {
  const h = harness()
  const transforms: string[] = []
  const light = {
    style: {
      set transform(v: string) {
        transforms.push(v)
      },
    },
  } as unknown as HTMLElement

  let handler: ((e: unknown) => void) | null = null
  const root = {
    ...h.root,
    addEventListener: (_t: string, cb: (e: unknown) => void) => {
      handler = cb
    },
    removeEventListener: () => {},
  } as unknown as HTMLElement

  const layer = createPointerLayer({
    root,
    raf: h.raf,
    cancel: () => {},
    createLight: () => light,
    createTrailNode: () => ({ style: {} }) as HTMLElement,
    trail: 0,
  })
  layer.start()

  handler!({ clientX: 1, clientY: 1 })
  handler!({ clientX: 2, clientY: 2 })
  handler!({ clientX: 3, clientY: 3 })
  assert.equal(h.frames.length, 1)
  h.frames[0]!()
  assert.deepEqual(transforms, ["translate3d(3px, 3px, 0)"])
})

test("trail nodes are written behind the light, oldest last", () => {
  const h = harness()
  const transforms: string[][] = [[], [], []]
  let index = 0
  const node = () => {
    const i = index++
    return {
      style: {
        set transform(v: string) {
          transforms[i]!.push(v)
        },
      },
    } as unknown as HTMLElement
  }

  let handler: ((e: unknown) => void) | null = null
  const root = {
    ...h.root,
    addEventListener: (_t: string, cb: (e: unknown) => void) => {
      handler = cb
    },
    removeEventListener: () => {},
  } as unknown as HTMLElement

  const layer = createPointerLayer({
    root,
    raf: h.raf,
    cancel: () => {},
    createLight: node,
    createTrailNode: node,
    trail: 2,
  })
  layer.start()

  handler!({ clientX: 10, clientY: 10 })
  h.frames[0]!()
  handler!({ clientX: 20, clientY: 20 })
  h.frames[1]!()

  // index 0 is the light; 1 and 2 are the trail nodes.
  assert.deepEqual(transforms[0], ["translate3d(10px, 10px, 0)", "translate3d(20px, 20px, 0)"])
  assert.equal(transforms[1]!.at(-1), "translate3d(10px, 10px, 0)", "trail lags one sample behind")
})

test("trail length is clamped to 12", () => {
  const h = harness()
  const { layer } = make({ root: h.root, raf: h.raf, trail: 99 })
  layer.start()
  assert.equal(h.appended.length, 13, "light plus twelve trail nodes")
})
