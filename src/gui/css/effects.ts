import type { Preset } from "../preset.ts"

const KEYFRAMES: Record<string, string> = {
  aurora: `@keyframes sonmai-aurora {
  from { transform: translate3d(-2%, -1%, 0) scale(1.05); opacity: calc(0.18 * var(--sonmai-intensity)); }
  to   { transform: translate3d(2%, 1%, 0) scale(1.1); opacity: calc(0.32 * var(--sonmai-intensity)); }
}`,
  grain: `@keyframes sonmai-grain {
  from { transform: translate3d(0, 0, 0); }
  25%  { transform: translate3d(-1%, 1%, 0); }
  50%  { transform: translate3d(1%, -1%, 0); }
  75%  { transform: translate3d(-1%, -1%, 0); }
  to   { transform: translate3d(0, 0, 0); }
}`,
  drift: `@keyframes sonmai-drift {
  from { transform: translate3d(0, 0, 0) scale(1); }
  to   { transform: translate3d(3%, 0, 0) scale(1.08); }
}`,
}

const BACKGROUND_DURATION: Record<string, string> = {
  aurora: "26s",
  grain: "8s",
  drift: "34s",
}

export function effectsCss(p: Preset, reduced: boolean): string {
  const e = p.effects
  if (!e.enabled || e.intensity === 0) return ""

  const anyEffect = e.background !== "off" || e.hover || e.entrance || e.panel
  if (!anyEffect) return ""

  const k = e.intensity / 100
  const blocks: string[] = [`:root:root {\n  --sonmai-intensity: ${k};\n}`]

  if (e.background !== "off") {
    const frames = KEYFRAMES[e.background]
    const duration = BACKGROUND_DURATION[e.background]
    if (frames && duration) {
      blocks.push(frames)
      blocks.push(`:root:root[data-sonmai] [data-component=session-timeline]::before {
  content: "";
  position: absolute;
  inset: -10%;
  pointer-events: none;
  z-index: 0;
  will-change: transform, opacity;
  animation: sonmai-${e.background} ${duration} ease-in-out infinite alternate;
}`)
    }
  }

  if (e.entrance) {
    blocks.push(`@keyframes sonmai-enter {
  from { opacity: 0; transform: translate3d(0, calc(6px * var(--sonmai-intensity)), 0); }
  to   { opacity: 1; transform: none; }
}`)
    blocks.push(`:root:root[data-sonmai] [data-component=user-message],
:root:root[data-sonmai] [data-slot=session-turn-message-container] {
  animation: sonmai-enter calc(260ms * var(--sonmai-intensity, 1)) cubic-bezier(.22,1,.36,1) both;
}`)
  }

  if (e.hover) {
    blocks.push(`:root:root[data-sonmai] [data-component=user-message]:hover,
:root:root[data-sonmai] [data-slot=session-turn-message-container]:hover {
  transition: box-shadow calc(180ms * var(--sonmai-intensity, 1)) ease;
  box-shadow: 0 0 calc(18px * var(--sonmai-intensity, 1)) rgba(255,255,255,0.06);
}`)
  }

  if (e.panel) {
    blocks.push(`:root:root[data-sonmai] [data-component=tabs] [data-slot=tabs-list] {
  transition: opacity calc(140ms * var(--sonmai-intensity, 1)) ease;
}`)
  }

  if (reduced) {
    blocks.push(`:root[data-motion=reduce] * {
  animation: none !important;
  transition: none !important;
}`)
  }

  return blocks.join("\n")
}
