import type { Preset } from "./preset.ts"

export type EffectsRuntimeState = "idle" | "starting" | "running" | "complete" | "error"
export type EffectsPauseReason = "hidden" | "blur" | "reduced-motion" | "manual" | string

type ElementLike = Pick<HTMLElement, "appendChild" | "removeChild" | "setAttribute" | "getAttribute" | "hasAttribute" | "removeAttribute" | "addEventListener" | "removeEventListener" | "querySelector" | "querySelectorAll"> & {
  parentElement?: ElementLike | null
  matches?: (selector: string) => boolean
}
type DocumentLike = Pick<Document, "createElement" | "documentElement" | "body" | "querySelector" | "querySelectorAll">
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
  /** Retained for API compatibility; runtime effects are CSS/event driven and do not use a frame loop. */
  window?: Pick<Window, "matchMedia">
  /** Retained for API compatibility; no animation frame loop is installed. */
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

const DEFAULT_HOST_SELECTOR = "[data-slot=session-timeline-scroll]"
const DEFAULT_SELECTORS: Selectors = {
  conversation: "[data-component=user-message], [data-component=assistant-message], [data-component=message]",
  panel: "[data-slot=tabs-list]",
  backgroundLayer: "[data-sonmai-background-layer]",
}
const BACKGROUND_HOST = "data-sonmai-background-host"
const ENTRANCE = "data-sonmai-entrance"
const PANEL_ENTER = "data-sonmai-panel-enter"
const PANEL_EXIT = "data-sonmai-panel-exit"
const ENTRANCE_ANIMATION = "sonmai-enter"
const PANEL_ENTER_ANIMATION = "sonmai-panel-enter"
const MARKER_TIMEOUT = 700

export function createEffectsRuntime(options: EffectsRuntimeOptions = {}): EffectsRuntime {
  const doc = options.document ?? (typeof document === "undefined" ? undefined : document)
  const Observer = options.MutationObserver ?? (typeof MutationObserver === "undefined" ? undefined : MutationObserver)
  const setTimer = options.setTimeout ?? ((handler, timeout) => globalThis.setTimeout(handler, timeout))
  const clearTimer = options.clearTimeout ?? ((timer) => globalThis.clearTimeout(timer))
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
  const seenMessages = new WeakSet<object>()
  const markerTimers = new Map<ElementLike, Timer>()
  const panelTimers = new Map<ElementLike, Timer>()
  const markerListeners = new Map<ElementLike, EventListener>()
  const panelListeners = new Map<ElementLike, EventListener>()
  const observers: MutationObserverLike[] = []
  let layer: ElementLike | null = null
  let ownsLayer = false
  let host: ElementLike | null = null
  let ownsHostMarker = false

  const query = (root: ElementLike | DocumentLike, selector: string): ElementLike | null => {
    if (options.select) {
      try {
        return options.select(root, selector)
      } catch {
        return null
      }
    }
    try {
      return root.querySelector(selector) as ElementLike | null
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
      return Array.from(root.querySelectorAll(selector)) as ElementLike[]
    } catch {
      return []
    }
  }

  const resolveHost = (): ElementLike | null => {
    if (!doc) return null
    try {
      const configured = options.host
      if (typeof configured === "function") return configured()
      if (typeof configured === "string") return query(doc, configured)
      if (configured) return configured
      return query(doc, DEFAULT_HOST_SELECTOR) ?? doc.body ?? doc.documentElement ?? null
    } catch {
      return null
    }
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
      node.removeEventListener("animationend", listener)
      listenerMap.delete(node)
    }
    try {
      node.removeAttribute(attribute)
    } catch {
      // A detached or host-provided node may no longer support mutation.
    }
  }

  const cleanupMarkerState = (): void => {
    for (const timer of markerTimers.values()) clearTimer(timer)
    for (const timer of panelTimers.values()) clearTimer(timer)
    for (const [node, listener] of markerListeners) {
      node.removeEventListener("animationend", listener)
      node.removeAttribute(ENTRANCE)
    }
    for (const [node, listener] of panelListeners) {
      node.removeEventListener("animationend", listener)
      node.removeAttribute(PANEL_ENTER)
      node.removeAttribute(PANEL_EXIT)
    }
    markerTimers.clear()
    panelTimers.clear()
    markerListeners.clear()
    panelListeners.clear()
  }

  const markTemporarily = (node: ElementLike, attribute: string, animation: string, map: Map<ElementLike, Timer>): void => {
    if (attribute === PANEL_ENTER) removeMarker(node, PANEL_EXIT, panelTimers)
    if (attribute === PANEL_EXIT) removeMarker(node, PANEL_ENTER, panelTimers)
    removeMarker(node, attribute, map)
    const listenerMap = attribute === ENTRANCE ? markerListeners : panelListeners
    try {
      node.setAttribute(attribute, "")
      const onAnimationEnd: EventListener = (event) => {
        const name = (event as AnimationEvent).animationName
        if (!name || name === animation) removeMarker(node, attribute, map)
      }
      listenerMap.set(node, onAnimationEnd)
      node.addEventListener("animationend", onAnimationEnd)
      map.set(node, setTimer(() => removeMarker(node, attribute, map), MARKER_TIMEOUT))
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
    const changedPanels = records
      .filter((record) => record.type === "attributes" && record.attributeName === "data-state")
      .map((record) => record.target as unknown as ElementLike)
    const currentPanels = panelNodes()
    const actualChangedPanels = changedPanels.filter((panel) => currentPanels.includes(panel) || (() => {
      try {
        return typeof panel.matches === "function" && panel.matches(selectors.panel)
      } catch {
        return false
      }
    })())
    if (actualChangedPanels.length === 0) return
    const panels = currentPanels.length > 0 ? currentPanels : actualChangedPanels
    const active = actualChangedPanels.find((panel) => panel.getAttribute("data-state") === "active") ?? panels.find((panel) => panel.getAttribute("data-state") === "active")
    if (!active) return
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

  const disconnectObservers = (): void => {
    for (const observer of observers) observer.disconnect()
    observers.length = 0
  }

  const observe = (): void => {
    if (!host || !Observer || !preset?.effects.enabled || preset.effects.intensity <= 0) return
    if (!preset.effects.entrance && !preset.effects.panel) return
    try {
      for (const node of queryAll(host, selectors.conversation)) seenMessages.add(node as object)
      const observer = new Observer(onMutations)
      observer.observe(host as unknown as Node, {
        subtree: true,
        childList: true,
        attributes: preset.effects.panel,
        ...(preset.effects.panel ? { attributeFilter: ["data-state"] } : {}),
      })
      observers.push(observer)
    } catch {
      // A partial DOM implementation is allowed; runtime remains usable without observers.
    }
  }

  const ensureLayer = (): void => {
    if (!doc || !host || layer) return
    const existing = query(host, selectors.backgroundLayer)
    if (existing) {
      layer = existing
      ownsLayer = false
    } else {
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
        ownsLayer = false
      }
    }
    if (!host.hasAttribute(BACKGROUND_HOST)) {
      try {
        host.setAttribute(BACKGROUND_HOST, "")
        ownsHostMarker = true
      } catch {
        ownsHostMarker = false
      }
    }
  }

  const removeLayer = (): void => {
    if (layer && ownsLayer) {
      try {
        layer.parentElement?.removeChild(layer as unknown as Node)
      } catch {
        // The host may already have been detached.
      }
    }
    layer = null
    ownsLayer = false
    if (host && ownsHostMarker) {
      try {
        host.removeAttribute(BACKGROUND_HOST)
      } catch {
        // Host cleanup is best effort.
      }
    }
    ownsHostMarker = false
  }

  const sync = (next: Preset): void => {
    if (disposed) return
    preset = next
    const nextHost = resolveHost()
    if (nextHost !== host) {
      disconnectObservers()
      cleanupMarkerState()
      removeLayer()
      host = nextHost
    }

    const active = next.effects.enabled && next.effects.intensity > 0
    const needsObserver = active && (next.effects.entrance || next.effects.panel)
    if (!host || !active || !needsObserver) {
      disconnectObservers()
      cleanupMarkerState()
    } else if (observers.length === 0) {
      observe()
    }

    if (host && active && next.effects.background !== "off") ensureLayer()
    else removeLayer()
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

  const pause = (_reason: EffectsPauseReason): void => {
    // CSS animations and event-driven markers do not require a frame pause gate.
  }

  const resume = (): void => {
    // CSS animations and event-driven markers resume through the cascade/DOM events.
  }

  const dispose = (): void => {
    if (disposed) return
    disposed = true
    disconnectObservers()
    cleanupMarkerState()
    removeLayer()
    try {
      doc?.documentElement.removeAttribute("data-sonmai-state")
    } catch {
      // State cleanup is best effort when the host document is partial.
    }
    preset = null
    host = null
  }

  return { sync, setState, pause, resume, dispose }
}
