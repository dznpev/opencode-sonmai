import type { Preset } from "../preset.ts"

const AURORA = `@keyframes sonmai-aurora {
  from { transform: translate3d(-2%, -1%, 0) scale(1.02); opacity: calc(0.12 * var(--sonmai-intensity)); }
  to   { transform: translate3d(2%, 1%, 0) scale(1.06); opacity: calc(0.22 * var(--sonmai-intensity)); }
}`

const GRAIN = `@keyframes sonmai-grain {
  from { transform: translate3d(0, 0, 0); }
  25%  { transform: translate3d(-0.6%, 0.6%, 0); }
  50%  { transform: translate3d(0.6%, -0.6%, 0); }
  75%  { transform: translate3d(-0.6%, -0.6%, 0); }
  to   { transform: translate3d(0, 0, 0); }
}`

const DRIFT = `@keyframes sonmai-drift {
  from { transform: translate3d(0, 0, 0) scale(1); }
  to   { transform: translate3d(0, 1.5%, 0) scale(1.04); }
}`

const BACKGROUNDS: Record<string, { frames: string; duration: string }> = {
  aurora: { frames: AURORA, duration: "26s" },
  grain: { frames: GRAIN, duration: "8s" },
  drift: { frames: DRIFT, duration: "34s" },
}

/** A rule the plugin emits: the target inside our root, and the declarations. */
interface OwnRule {
  /** A selector relative to `:root:root[data-sonmai]`, e.g. ` [data-slot=tabs-list]`. */
  target: string
  body: string
}

export function effectsCss(p: Preset): string {
  const e = p.effects
  if (!e.enabled || e.intensity === 0) return ""

  const anyEffect = e.background !== "off" || e.hover || e.entrance || e.panel
  if (!anyEffect) return ""

  const k = e.intensity / 100
  const blocks: string[] = [`:root:root[data-sonmai] {\n  --sonmai-intensity: ${k};\n}`]
  const rules: OwnRule[] = []
  const keyframes: string[] = []

  const background = BACKGROUNDS[e.background]
  if (background) {
    keyframes.push(background.frames)
    rules.push({
      // The timeline scroll container paints its own background, so animating the
      // background gradient needs no extra element, no stacking, and no overflow change.
      target: " [data-slot=session-timeline-scroll]",
      body: `animation: sonmai-${e.background} ${background.duration} ease-in-out infinite alternate;`,
    })
  }

  if (e.entrance) {
    keyframes.push(`@keyframes sonmai-enter {
  from { opacity: 0; transform: translate3d(0, calc(6px * var(--sonmai-intensity)), 0); }
  to   { opacity: 1; transform: none; }
}`)
    rules.push({
      target: " [data-component=user-message]",
      body: `animation: sonmai-enter calc(260ms * var(--sonmai-intensity)) cubic-bezier(.22,1,.36,1) both;`,
    })
  }

  if (e.hover) {
    rules.push({
      target: " [data-component=session-turn]:hover",
      body: `transition: box-shadow calc(180ms * var(--sonmai-intensity)) ease;
  box-shadow: 0 0 calc(18px * var(--sonmai-intensity)) rgba(128,128,128,0.10);`,
    })
  }

  if (e.panel) {
    rules.push({
      target: " [data-slot=tabs-list]",
      body: `transition: opacity calc(140ms * var(--sonmai-intensity)) ease;`,
    })
  }

  blocks.push(...keyframes)

  for (const rule of rules) {
    blocks.push(`:root:root[data-sonmai]${rule.target} {\n  ${rule.body}\n}`)
  }

  // Reduce motion comes from the cascade, not from JavaScript: the app resolves its own
  // System/On/Off setting onto `:root[data-motion]`, so this neutraliser follows it with
  // no observer and no stale state. It names only our own targets, so the app's spinners
  // and feedback animations keep running.
  if (rules.length > 0) {
    const reduced = rules.map((r) => `:root[data-motion=reduce][data-sonmai]${r.target}`).join(",\n")
    blocks.push(`${reduced} {\n  animation: none !important;\n  transition: none !important;\n}`)
  }

  return blocks.join("\n")
}
