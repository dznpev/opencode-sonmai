export interface PointerLayerOptions {
  root: HTMLElement
  raf: (cb: () => void) => number
  cancel: (id: number) => void
  /** Creates the visual layer. The caller supplies one that matches the emitted CSS. */
  create: () => HTMLElement
}

export interface PointerLayer {
  start(): void
  stop(): void
  dispose(): void
}

/**
 * One pointermove listener, coalesced through a single animation frame, writing two
 * custom properties on the root. `start()` is idempotent: it attaches once and reuses the
 * element it already created, so toggling the effect cannot stack nodes.
 */
export function createPointerLayer(opts: PointerLayerOptions): PointerLayer {
  let running = false
  let pending = false
  let frameId: number | null = null
  let element: HTMLElement | null = null
  let x = 0
  let y = 0

  const apply = () => {
    pending = false
    frameId = null
    opts.root.style.setProperty("--sonmai-pointer-x", `${x}px`)
    opts.root.style.setProperty("--sonmai-pointer-y", `${y}px`)
  }

  const onMove = (event: PointerEvent) => {
    x = event.clientX
    y = event.clientY
    if (pending) return
    pending = true
    frameId = opts.raf(apply)
  }

  return {
    start() {
      if (running) return
      running = true
      if (!element) {
        element = opts.create()
        opts.root.append(element)
      }
      opts.root.addEventListener("pointermove", onMove as EventListener)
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
    dispose() {
      this.stop()
      if (element) {
        if (typeof opts.root.removeChild === "function") opts.root.removeChild(element)
        element = null
      }
    },
  }
}
