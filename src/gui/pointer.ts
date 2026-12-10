export interface PointerLayerOptions {
  root: HTMLElement
  raf: (cb: () => void) => number
  cancel: (id: number) => void
  /** Creates the light element. The caller supplies one that matches the emitted CSS. */
  createLight: () => HTMLElement
  /** Creates one trail node, given its index. */
  createTrailNode: (index: number) => HTMLElement
  /** Trail length, 0..12. */
  trail: number
}

export interface PointerLayer {
  start(): void
  stop(): void
  dispose(): void
  /** Rebuilds the trail nodes; call when the configured length changes. */
  setTrail(count: number): void
}

const MAX_TRAIL = 12

/**
 * One pointermove listener, coalesced through a single animation frame.
 *
 * Every position is written as a `transform` on its own element, never as a custom
 * property on `:root`. Changing a custom property on the root invalidates the whole
 * style tree, which is what made the pointer feel like input lag; transforms are
 * compositor-only.
 *
 * `start()` is idempotent, so toggling the effect cannot stack nodes.
 */
export function createPointerLayer(opts: PointerLayerOptions): PointerLayer {
  let running = false
  let pending = false
  let frameId: number | null = null
  let light: HTMLElement | null = null
  let trailNodes: HTMLElement[] = []
  let trailCount = 0
  let history: { x: number; y: number }[] = []
  let x = 0
  let y = 0

  const buildTrail = (count: number) => {
    for (const node of trailNodes) {
      if (typeof opts.root.removeChild === "function") opts.root.removeChild(node)
    }
    trailNodes = []
    trailCount = Math.max(0, Math.min(MAX_TRAIL, Math.floor(count)))
    for (let i = 0; i < trailCount; i++) {
      const node = opts.createTrailNode(i)
      opts.root.append(node)
      trailNodes.push(node)
    }
    history = Array.from({ length: trailCount }, () => ({ x: 0, y: 0 }))
  }

  const apply = () => {
    pending = false
    frameId = null
    if (light) light.style.transform = `translate3d(${x}px, ${y}px, 0)`
    for (let i = 0; i < trailNodes.length; i++) {
      const node = trailNodes[i]
      // Trail node i shows a sample `i + 1` moves back, so it visibly lags the light.
      const point = history[history.length - 2 - i] ?? history[0]
      if (!node || !point) continue
      node.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`
    }
  }

  const onMove = (event: PointerEvent) => {
    x = event.clientX
    y = event.clientY
    if (trailNodes.length > 0) {
      history.push({ x, y })
      while (history.length > trailNodes.length + 1) history.shift()
    }
    if (pending) return
    pending = true
    frameId = opts.raf(apply)
  }

  return {
    start() {
      if (running) return
      running = true
      if (!light) {
        light = opts.createLight()
        opts.root.append(light)
      }
      buildTrail(opts.trail)
      opts.root.addEventListener("pointermove", onMove as EventListener, { passive: true })
    },
    stop() {
      if (!running) return
      running = false
      opts.root.removeEventListener("pointermove", onMove as EventListener)
      if (frameId !== null) {
        opts.cancel(frameId)
        frameId = null
      }
      pending = false
    },
    setTrail(count: number) {
      if (!running) {
        trailCount = count
        return
      }
      buildTrail(count)
    },
    dispose() {
      this.stop()
      for (const node of trailNodes) {
        if (typeof opts.root.removeChild === "function") opts.root.removeChild(node)
      }
      trailNodes = []
      if (light) {
        if (typeof opts.root.removeChild === "function") opts.root.removeChild(light)
        light = null
      }
    },
  }
}
