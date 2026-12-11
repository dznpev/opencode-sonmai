import type { Preset } from "./preset.ts"

export type EffectsRuntimeState = "idle" | "starting" | "running" | "complete" | "error"
export type EffectsPauseReason = "hidden" | "blur" | "reduced-motion" | "manual" | string

type ElementLike = Pick<HTMLElement, "appendChild" | "removeChild" | "setAttribute" | "getAttribute" | "hasAttribute" | "removeAttribute" | "addEventListener" | "removeEventListener" | "querySelector" | "querySelectorAll"> & {
  parentElement?: ElementLike | null
  matches?: (selector: string) => boolean
}
type DocumentLike = Pick<Document, "createElement" | "documentElement" | "body" | "querySelector" | "querySelectorAll" | "addEventListener" | "removeEventListener"> & { hidden?: boolean }
type WindowLike = Pick<Window, "addEventListener" | "removeEventListener" | "matchMedia">
type Timer = ReturnType<typeof globalThis.setTimeout>
type MutationRecordLike = Pick<MutationRecord, "addedNodes" | "target" | "type" | "attributeName">
type MutationObserverLike = {
  observe(target: Node, options?: MutationObserverInit): void
  disconnect(): void
}
type MutationObserverFactory = new (callback: (records: MutationRecordLike[]) => void) => MutationObserverLike

type Selectors = {
  conversation: string
  panel: string
  backgroundLayer: string
}

export interface EffectsRuntimeOptions {
  document?: DocumentLike
  window?: WindowLike
  raf?: (callback: FrameRequestCallback) => number
  cancelRaf?: (id: number) => void
  now?: () => number
  setTimeout?: (handler: () => void, timeout: number) => Timer
  clearTimeout?: (timer: Timer) => void
  MutationObserver?: MutationObserverFactory
  /** The element under which runtime-owned nodes and observers are scoped. */
  host?: ElementLike | (() => ElementLike | null) | string
  /** Optional selector/query hooks for hosts with a non-standard DOM. */
  select?: (root: ElementLike | DocumentLike, selector: string) => ElementLike | null
  queryAll?: (root: ElementLike | DocumentLike, selector: string) => ElementLike[]
  selectors?: Partial<Selectors>
  conversationSelector?: string
  panelSelector?: string
  backgroundLayerSelector?: string
}

export interface EffectsRuntime {
  sync(preset: Preset): void
  setState(state: EffectsRuntimeState): void
  pause(reason: EffectsPauseReason): void
  resume(): void
  dispose(): void
}

const DEFAULT_SELECTORS: Selectors = {
  conversation: "[data-component=user-message], [data-component=assistant-message], [data-component=message]",
  panel: "[data-slot=tabs-list]",
  backgroundLayer: "[data-sonmai-background-layer]",
}
const ENTRANCE = "data-sonmai-entrance"
const PANEL_ENTER = "data-sonmai-panel-enter"
const PANEL_EXIT = "data-sonmai-panel-exit"
const ENTRANCE_ANIMATION = "sonmai-enter"
const PANEL_ENTER_ANIMATION = "sonmai-panel-enter"
const MARKER_TIMEOUT = 700

function defaultRaf(callback: FrameRequestCallback): number {
  return typeof requestAnimationFrame === "function" ? requestAnimationFrame(callback) : 0
}

function defaultCancelRaf(id: number): void {
  if (typeof cancelAnimationFrame === "function" && id !== 0) cancelAnimationFrame(id)
}

function defaultMatchMedia(query: string): MediaQueryList {
  return typeof matchMedia === "function" ? matchMedia(query) : ({ matches: false } as MediaQueryList)
}

function contains(root: ElementLike, node: Node): boolean {
  if (typeof (root as unknown as Element).contains === "function") return (root as unknown as Element).contains(node)
  return true
}

export function createEffectsRuntime(options: EffectsRuntimeOptions = {}): EffectsRuntime {
  const doc = options.document ?? (typeof document === "undefined" ? undefined : document)
  const win = options.window ?? (typeof window === "undefined" ? undefined : window)
  const raf = options.raf ?? defaultRaf
  const cancelRaf = options.cancelRaf ?? defaultCancelRaf
  const now = options.now ?? (() => Date.now())
  const setTimer = options.setTimeout ?? ((handler, timeout) => globalThis.setTimeout(handler, timeout))
  const clearTimer = options.clearTimeout ?? ((timer) => globalThis.clearTimeout(timer))
  const Observer = options.MutationObserver ?? (typeof MutationObserver === "undefined" ? undefined : MutationObserver)
  const selectors: Selectors = {
    ...DEFAULT_SELECTORS,
    ...(options.selectors ?? {}),
    ...(options.conversationSelector ? { conversation: options.conversationSelector } : {}),
    ...(options.panelSelector ? { panel: options.panelSelector } : {}),
    ...(options.backgroundLayerSelector ? { backgroundLayer: options.backgroundLayerSelector } : {}),
  }

  let state: EffectsRuntimeState = "idle"
  let preset: Preset | null = null
  let disposed = false
  let rafId: number | null = null
  let lastFrame = 0
  const pauseReasons = new Set<EffectsPauseReason>()
  const seenMessages = new WeakSet<object>()
  const markerTimers = new Map<ElementLike, Timer>()
  const panelTimers = new Map<ElementLike, Timer>()
  const markerListeners = new Map<ElementLike, () => void>()
  const panelListeners = new Map<ElementLike, () => void>()
  const listeners: Array<() => void> = []
  const observers: MutationObserverLike[] = []
  let layer: ElementLike | null = null
  let host: ElementLike | null = null

  const query = (root: ElementLike | DocumentLike, selector: string): ElementLike | null => {
    if (options.select) {
      try {
        return options.select(root, selector)
      } catch {
        return null
      }
    }
    try {
      return ("querySelector" in root ? root.querySelector(selector) : null) as ElementLike | null
    } catch {
      return null
    }
  }

  const queryAll = (root: ElementLike | DocumentLike, selector: string): ElementLike[] => {
    if (options.queryAll) {
      try {
        return options.queryAll(root, selector)
      } catch {
        return []
      }
    }
    try {
      return Array.from("querySelectorAll" in root ? root.querySelectorAll(selector) : []) as ElementLike[]
    } catch {
      return []
    }
  }

  const resolveHost = (): ElementLike | null => {
    if (!doc) return null
    const configured = options.host
    if (typeof configured === "function") return configured()
    if (typeof configured === "string") return query(doc, configured)
    if (configured) return configured
    return doc.body ?? doc.documentElement ?? null
  }

  const removeTimer = (map: Map<ElementLike, Timer>, node: ElementLike): void => {
    const timer = map.get(node)
    if (timer !== undefined) {
      clearTimer(timer)
      map.delete(node)
    }
  }

  const removeMarker = (node: ElementLike, attribute: string, map: Map<ElementLike, Timer>): void => {
    removeTimer(map, node)
    const listenerMap = attribute === ENTRANCE ? markerListeners : panelListeners
    const listener = listenerMap.get(node)
    if (listener) {
      node.removeEventListener("animationend", listener as EventListener)
      listenerMap.delete(node)
    }
    try {
      node.removeAttribute(attribute)
    } catch {
      // A detached or host-provided node may no longer support mutation.
    }
  }

  const markTemporarily = (node: ElementLike, attribute: string, animation: string, map: Map<ElementLike, Timer>): void => {
    if (attribute === PANEL_ENTER) removeMarker(node, PANEL_EXIT, panelTimers)
    if (attribute === PANEL_EXIT) removeMarker(node, PANEL_ENTER, panelTimers)
    removeMarker(node, attribute, map)
    const listenerMap = attribute === ENTRANCE ? markerListeners : panelListeners
    try {
      node.setAttribute(attribute, "")
      const onAnimationEnd = (event: Event): void => {
        const name = (event as AnimationEvent).animationName
        if (!name || name === animation) removeMarker(node, attribute, map)
      }
      listenerMap.set(node, onAnimationEnd as unknown as () => void)
      node.addEventListener("animationend", onAnimationEnd as EventListener)
      const timer = setTimer(() => removeMarker(node, attribute, map), MARKER_TIMEOUT)
      map.set(node, timer)
    } catch {
      // Marker hooks are best-effort when the host has no mutable DOM.
    }
  }

  const isConversationNode = (node: Node): boolean => {
    const element = node as unknown as ElementLike
    try {
      return typeof element.matches === "function" && element.matches(selectors.conversation)
    } catch {
      return false
    }
  }

  const markAddedMessages = (records: MutationRecordLike[]): void => {
    if (!preset?.effects.entrance) return
    for (const record of records) {
      for (const node of Array.from(record.addedNodes)) {
        const element = node as unknown as ElementLike
        if (seenMessages.has(element as object)) continue
        seenMessages.add(element as object)
        if (isConversationNode(node)) markTemporarily(element, ENTRANCE, ENTRANCE_ANIMATION, markerTimers)
        for (const nested of queryAll(element, selectors.conversation)) {
          if (!seenMessages.has(nested as object)) {
            seenMessages.add(nested as object)
            markTemporarily(nested, ENTRANCE, ENTRANCE_ANIMATION, markerTimers)
          }
        }
      }
    }
  }

  const panelNodes = (): ElementLike[] => (host ? queryAll(host, selectors.panel) : [])

  const updatePanels = (records: MutationRecordLike[]): void => {
    if (!preset?.effects.panel) return
    const changed = records.some((record) => record.type === "attributes" && record.attributeName === "data-state")
    if (!changed) return
    const changedPanels = records
      .filter((record) => record.type === "attributes" && record.attributeName === "data-state")
      .map((record) => record.target as unknown as ElementLike)
    const currentPanels = panelNodes()
    const actualChangedPanels = changedPanels.filter((panel) => currentPanels.includes(panel))
    const panels = currentPanels
    const active = actualChangedPanels.find((panel) => panel.getAttribute("data-state") === "active") ?? currentPanels.find((panel) => panel.getAttribute("data-state") === "active")
    if (!active) return
    removeTimer(panelTimers, active)
    markTemporarily(active, PANEL_ENTER, PANEL_ENTER_ANIMATION, panelTimers)
    for (const panel of panels) {
      if (panel !== active && (panel.hasAttribute(PANEL_ENTER) || panel.getAttribute("data-state") !== "active")) {
        markTemporarily(panel, PANEL_EXIT, "sonmai-panel-exit", panelTimers)
      }
    }
  }

  const onMutations = (records: MutationRecordLike[]): void => {
    if (disposed) return
    markAddedMessages(records)
    updatePanels(records)
  }

  const observe = (): void => {
    if (!host || !Observer) return
    try {
      for (const node of queryAll(host, selectors.conversation)) seenMessages.add(node as object)
      for (const node of queryAll(host, selectors.panel)) seenMessages.add(node as object)
      const observer = new Observer(onMutations)
      observer.observe(host as unknown as Node, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-state"],
      })
      observers.push(observer)
    } catch {
      // A partial DOM implementation is allowed; runtime remains usable without observers.
    }
  }

  const reducedMotion = (): boolean => {
    if (doc?.documentElement.getAttribute("data-motion") === "reduce") return true
    if (doc?.documentElement.getAttribute("data-motion") === "full") return false
    try {
      return win?.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
    } catch {
      return true
    }
  }

  const blocked = (): boolean => pauseReasons.size > 0 || Boolean(doc?.hidden) || reducedMotion()

  const stopFrame = (): void => {
    if (rafId !== null) {
      cancelRaf(rafId)
      rafId = null
    }
  }

  const frame = (time: number): void => {
    rafId = null
    if (disposed || blocked() || !preset?.effects.enabled || preset.effects.motionTier === "off") return
    lastFrame = time || now()
    rafId = raf(frame)
  }

  const startFrame = (): void => {
    if (disposed || rafId !== null || blocked() || !preset?.effects.enabled || preset.effects.motionTier === "off") return
    rafId = raf(frame)
  }

  const onVisibility = (): void => {
    if (doc?.hidden) pause("hidden")
    else {
      pauseReasons.delete("hidden")
      startFrame()
    }
  }
  const onBlur = (): void => pause("blur")
  const onFocus = (): void => {
    pauseReasons.delete("blur")
    startFrame()
  }
  const onReducedMotionChange = (event: MediaQueryListEvent): void => {
    if (event.matches) pause("reduced-motion")
    else {
      pauseReasons.delete("reduced-motion")
      startFrame()
    }
  }

  const addListener = <T extends { addEventListener: (type: string, listener: EventListener) => void; removeEventListener: (type: string, listener: EventListener) => void }>(target: T | undefined, type: string, listener: EventListener): void => {
    if (!target) return
    try {
      target.addEventListener(type, listener)
      listeners.push(() => target.removeEventListener(type, listener))
    } catch {
      // Optional host/window hooks are not required to implement event targets.
    }
  }

  if (doc) addListener(doc, "visibilitychange", onVisibility as EventListener)
  addListener(win, "blur", onBlur as EventListener)
  addListener(win, "focus", onFocus as EventListener)
  let media: MediaQueryList | undefined
  try {
    media = win?.matchMedia?.("(prefers-reduced-motion: reduce)")
    media?.addEventListener("change", onReducedMotionChange)
    if (media) listeners.push(() => media?.removeEventListener("change", onReducedMotionChange))
  } catch {
    media = undefined
  }

  let ownsLayer = false

  const ensureLayer = (): void => {
    if (!doc || !host || layer) return
    const existing = query(host, selectors.backgroundLayer)
    if (existing) {
      layer = existing
      ownsLayer = false
      return
    }
    try {
      const created = doc.createElement("div") as unknown as ElementLike
      created.setAttribute("data-sonmai-background-layer", "")
      created.setAttribute("aria-hidden", "true")
      created.setAttribute("style", "pointer-events: none;")
      host.appendChild(created as unknown as Node)
      layer = created
      ownsLayer = true
    } catch {
      layer = null
    }
  }

  const removeLayer = (): void => {
    if (!layer) return
    if (!ownsLayer) {
      layer = null
      return
    }
    try {
      layer.parentElement?.removeChild(layer as unknown as Node)
    } catch {
      // The host may already have been detached.
    }
    layer = null
    ownsLayer = false
  }

  const sync = (next: Preset): void => {
    if (disposed) return
    preset = next
    const nextHost = resolveHost()
    if (nextHost !== host) {
      for (const observer of observers) observer.disconnect()
      observers.length = 0
      removeLayer()
      markerTimers.clear()
      panelTimers.clear()
      host = nextHost
    }
    if (!host) {
      stopFrame()
      return
    }
    const shouldHaveLayer = next.effects.enabled && next.effects.background !== "off" && next.effects.intensity > 0
    if (shouldHaveLayer) ensureLayer()
    else removeLayer()
    if (observers.length === 0) observe()
    if (next.effects.enabled && next.effects.motionTier !== "off") startFrame()
    else stopFrame()
  }

  const setState = (next: EffectsRuntimeState): void => {
    if (disposed || state === next) return
    state = next
    try {
      doc?.documentElement.setAttribute("data-sonmai-state", next)
    } catch {
      // State attributes are semantic enhancements, not a runtime prerequisite.
    }
  }

  const pause = (reason: EffectsPauseReason): void => {
    if (disposed) return
    pauseReasons.add(reason)
    stopFrame()
  }

  const resume = (): void => {
    if (disposed) return
    // Visibility, focus, and reduced-motion gates are owned by their matching
    // environment events; resume only releases an explicit/manual pause.
    pauseReasons.delete("manual")
    if (!blocked()) startFrame()
  }

  const dispose = (): void => {
    if (disposed) return
    disposed = true
    stopFrame()
    for (const observer of observers) observer.disconnect()
    observers.length = 0
    for (const unlisten of listeners) unlisten()
    for (const timer of markerTimers.values()) clearTimer(timer)
    for (const timer of panelTimers.values()) clearTimer(timer)
    for (const [node, listener] of markerListeners) node.removeEventListener("animationend", listener as EventListener)
    for (const [node, listener] of panelListeners) node.removeEventListener("animationend", listener as EventListener)
    for (const node of markerListeners.keys()) node.removeAttribute(ENTRANCE)
    for (const node of panelListeners.keys()) {
      node.removeAttribute(PANEL_ENTER)
      node.removeAttribute(PANEL_EXIT)
    }
    markerTimers.clear()
    panelTimers.clear()
    markerListeners.clear()
    panelListeners.clear()
    removeLayer()
    preset = null
    host = null
  }

  void lastFrame
  return { sync, setState, pause, resume, dispose }
}
