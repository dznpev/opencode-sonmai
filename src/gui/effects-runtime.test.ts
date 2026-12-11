import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET, type Preset } from "./preset.ts"
import { createEffectsRuntime, type EffectsRuntimeOptions } from "./effects-runtime.ts"

type Listener = (event: { type: string; animationName?: string }) => void

class FakeElement {
  readonly children: FakeElement[] = []
  readonly attributes = new Map<string, string>()
  readonly listeners = new Map<string, Set<Listener>>()
  parentElement: FakeElement | null = null
  textContent = ""

  readonly tagName: string

  constructor(tagName = "div") {
    this.tagName = tagName
  }

  appendChild(child: FakeElement): FakeElement {
    child.parentElement = this
    this.children.push(child)
    return child
  }

  removeChild(child: FakeElement): FakeElement {
    const index = this.children.indexOf(child)
    if (index >= 0) this.children.splice(index, 1)
    child.parentElement = null
    return child
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value)
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null
  }

  hasAttribute(name: string): boolean {
    return this.attributes.has(name)
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name)
  }

  addEventListener(type: string, listener: Listener): void {
    let listeners = this.listeners.get(type)
    if (!listeners) this.listeners.set(type, (listeners = new Set()))
    listeners.add(listener)
  }

  removeEventListener(type: string, listener: Listener): void {
    this.listeners.get(type)?.delete(listener)
  }

  dispatch(type: string, animationName?: string): void {
    for (const listener of this.listeners.get(type) ?? []) listener({ type, animationName })
  }

  matches(selector: string): boolean {
    return selector.split(",").some((part) => {
      const trimmed = part.trim()
      const component = /\[data-component=["']?([^\]"']+)/.exec(trimmed)?.[1]
      if (component && this.getAttribute("data-component") !== component) return false
      const slot = /\[data-slot=["']?([^\]"']+)/.exec(trimmed)?.[1]
      if (slot && this.getAttribute("data-slot") !== slot) return false
      const state = /\[data-state=["']?([^\]"']+)/.exec(trimmed)?.[1]
      if (state && this.getAttribute("data-state") !== state) return false
      if (trimmed.includes("[data-sonmai-background-layer]") && !this.hasAttribute("data-sonmai-background-layer")) return false
      return Boolean(component || slot || state || trimmed === "[data-sonmai-background-layer]")
    })
  }

  querySelector<T extends FakeElement = FakeElement>(selector: string): T | null {
    return this.querySelectorAll<T>(selector)[0] ?? null
  }

  querySelectorAll<T extends FakeElement = FakeElement>(selector: string): T[] {
    const found: FakeElement[] = []
    const visit = (node: FakeElement) => {
      for (const child of node.children) {
        if (child.matches(selector)) found.push(child)
        visit(child)
      }
    }
    visit(this)
    return found as T[]
  }
}

class FakeDocument extends FakeElement {
  readonly documentElement = new FakeElement("html")
  readonly body = new FakeElement("body")
  hidden = false

  constructor() {
    super("document")
    this.appendChild(this.documentElement)
    this.documentElement.appendChild(this.body)
  }

  createElement(tagName: string): FakeElement {
    return new FakeElement(tagName)
  }
}

class FakeMutationObserver {
  static instances: FakeMutationObserver[] = []
  callback: (records: Array<{ addedNodes: FakeElement[]; target: FakeElement; type?: string; attributeName?: string }>) => void
  target: FakeElement | null = null
  disconnected = false

  constructor(callback: (records: Array<{ addedNodes: FakeElement[]; target: FakeElement; type?: string; attributeName?: string }>) => void) {
    this.callback = callback
    FakeMutationObserver.instances.push(this)
  }

  observe(target: FakeElement): void {
    this.target = target
  }

  disconnect(): void {
    this.disconnected = true
  }

  emit(...records: Array<{ addedNodes: FakeElement[]; target: FakeElement; type?: string; attributeName?: string }>): void {
    this.callback(records)
  }
}

class FakeMediaQuery {
  matches = false
  readonly listeners = new Set<(event: { matches: boolean }) => void>()
  addEventListener(_type: string, listener: (event: { matches: boolean }) => void): void {
    this.listeners.add(listener)
  }
  removeEventListener(_type: string, listener: (event: { matches: boolean }) => void): void {
    this.listeners.delete(listener)
  }
}

function preset(effects: Partial<Preset["effects"]>): Preset {
  return { ...DEFAULT_PRESET, effects: { ...DEFAULT_PRESET.effects, enabled: true, ...effects } }
}

function fixture() {
  FakeMutationObserver.instances.length = 0
  const document = new FakeDocument()
  const windowListeners = new Map<string, Set<() => void>>()
  const media = new FakeMediaQuery()
  const window = {
    addEventListener(type: string, listener: () => void) {
      let set = windowListeners.get(type)
      if (!set) windowListeners.set(type, (set = new Set()))
      set.add(listener)
    },
    removeEventListener(type: string, listener: () => void) {
      windowListeners.get(type)?.delete(listener)
    },
    matchMedia: () => media,
    emit(type: string) {
      for (const listener of windowListeners.get(type) ?? []) listener()
    },
  }
  let nextFrame = 1
  const frames = new Map<number, FrameRequestCallback>()
  const options: EffectsRuntimeOptions = {
    document: document as unknown as Document,
    window: window as unknown as Window,
    MutationObserver: FakeMutationObserver as unknown as typeof MutationObserver,
    raf: (callback) => {
      const id = nextFrame++
      frames.set(id, callback)
      return id
    },
    cancelRaf: (id) => frames.delete(id),
    now: () => 1000,
  }
  return {
    document,
    window,
    media,
    options,
    flushFrames() {
      for (const [id, callback] of frames) {
        frames.delete(id)
        callback(1016)
      }
    },
    frameCount: () => frames.size,
  }
}

test("sync creates one owned background layer and dispose removes it", () => {
  const f = fixture()
  const runtime = createEffectsRuntime(f.options)
  runtime.sync(preset({ background: "aurora" }))
  runtime.sync(preset({ background: "drift" }))
  assert.equal(f.document.body.querySelectorAll("[data-sonmai-background-layer]").length, 1)
  const layer = f.document.body.querySelector("[data-sonmai-background-layer]")
  assert.equal(layer?.getAttribute("aria-hidden"), "true")
  runtime.dispose()
  assert.equal(f.document.body.querySelector("[data-sonmai-background-layer]"), null)
})

test("new conversation messages receive one temporary entrance marker", () => {
  const f = fixture()
  const runtime = createEffectsRuntime(f.options)
  runtime.sync(preset({ entrance: true }))
  const oldMessage = new FakeElement()
  oldMessage.setAttribute("data-component", "user-message")
  f.document.body.appendChild(oldMessage)
  const observer = FakeMutationObserver.instances.at(-1)
  observer?.emit({ addedNodes: [oldMessage], target: f.document.body })
  assert.equal(oldMessage.hasAttribute("data-sonmai-entrance"), true)
  oldMessage.dispatch("animationend", "sonmai-enter")
  assert.equal(oldMessage.hasAttribute("data-sonmai-entrance"), false)

  const newMessage = new FakeElement()
  newMessage.setAttribute("data-component", "user-message")
  f.document.body.appendChild(newMessage)
  observer?.emit({ addedNodes: [newMessage], target: f.document.body })
  assert.equal(newMessage.hasAttribute("data-sonmai-entrance"), true)
  newMessage.dispatch("animationend", "sonmai-enter")
  assert.equal(newMessage.hasAttribute("data-sonmai-entrance"), false)
  observer?.emit({ addedNodes: [newMessage], target: f.document.body })
  assert.equal(newMessage.hasAttribute("data-sonmai-entrance"), false)
  runtime.dispose()
})

test("panel transitions replace stale markers without touching scrollTop", () => {
  const f = fixture()
  const runtime = createEffectsRuntime(f.options)
  const panelA = new FakeElement()
  panelA.setAttribute("data-slot", "tabs-list")
  panelA.setAttribute("data-state", "active")
  const panelB = new FakeElement()
  panelB.setAttribute("data-slot", "tabs-list")
  panelB.setAttribute("data-state", "inactive")
  f.document.body.appendChild(panelA)
  f.document.body.appendChild(panelB)
  const scroll = new FakeElement()
  let scrollTop = 42
  Object.defineProperty(scroll, "scrollTop", { get: () => scrollTop, set: (value) => { scrollTop = value } })
  scroll.setAttribute("data-slot", "session-timeline-scroll")
  f.document.body.appendChild(scroll)
  runtime.sync(preset({ panel: true }))
  const observer = FakeMutationObserver.instances.at(-1)
  panelA.setAttribute("data-state", "inactive")
  panelB.setAttribute("data-state", "active")
  observer?.emit({ addedNodes: [], target: panelB, type: "attributes", attributeName: "data-state" })
  assert.equal(panelB.hasAttribute("data-sonmai-panel-enter"), true)
  assert.equal(panelA.hasAttribute("data-sonmai-panel-exit"), true)
  assert.equal(scrollTop, 42)
  panelB.dispatch("animationend", "sonmai-panel-enter")
  assert.equal(panelB.hasAttribute("data-sonmai-panel-enter"), false)
  runtime.dispose()
})

test("state changes are idempotent and environmental pauses gate rAF", () => {
  const f = fixture()
  const runtime = createEffectsRuntime(f.options)
  runtime.setState("running")
  runtime.setState("running")
  assert.equal(f.document.documentElement.getAttribute("data-sonmai-state"), "running")
  runtime.sync(preset({ background: "aurora" }))
  assert.equal(f.frameCount(), 1)
  f.window.emit("blur")
  f.flushFrames()
  runtime.resume()
  assert.equal(f.frameCount(), 0)
  f.window.emit("focus")
  runtime.resume()
  assert.equal(f.frameCount(), 1)
  runtime.dispose()
  assert.equal(f.frameCount(), 0)
})
