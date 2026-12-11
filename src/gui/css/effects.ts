import type { Preset } from "../preset.ts"

const AURORA = `@keyframes sonmai-aurora {
  from { background-position: 0% 50%; }
  to   { background-position: 100% 50%; }
}`

const DRIFT = `@keyframes sonmai-drift {
  from { background-position: 0% 50%; }
  to   { background-position: 100% 50%; }
}`

const PANEL_ENTER = `@keyframes sonmai-panel-enter {
  from { opacity: 0; transform: translateY(2px); }
  to   { opacity: 1; transform: none; }
}`

const PANEL_EXIT = `@keyframes sonmai-panel-exit {
  from { opacity: 1; transform: none; }
  to   { opacity: 0; transform: translateY(-2px); }
}`

const SPEED_DURATION: Record<Preset["effects"]["speed"], number> = {
  slow: 1.35,
  normal: 1,
  fast: 0.7,
}

const MOTION_TIER: Record<Preset["effects"]["motionTier"], number> = {
  off: 0,
  subtle: 0.55,
  standard: 1,
  expressive: 1.35,
}

const BACKGROUND_OPACITY: Record<Preset["effects"]["backgroundOpacity"], number> = {
  low: 0.12,
  medium: 0.2,
  high: 0.3,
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

  const anyEffect = e.background !== "off" || e.hover || e.entrance || e.panel || e.aura
  if (!anyEffect) return ""

  const intensity = e.intensity / 100
  const tier = MOTION_TIER[e.motionTier]
  const speed = SPEED_DURATION[e.speed]
  const opacity = BACKGROUND_OPACITY[e.backgroundOpacity]
  const animated = tier > 0
  const tierValue = tier > 0 ? "var(--sonmai-motion-tier)" : "0"
  const blocks: string[] = [
    `:root:root[data-sonmai] {\n  --sonmai-intensity: ${intensity};\n  --sonmai-speed-duration: ${speed};\n  --sonmai-background-opacity: ${opacity};\n  --sonmai-motion-tier: ${tier};\n}`,
  ]
  const rules: OwnRule[] = []
  const keyframes: string[] = []

  const addBackground = (name: string, gradient: string, frames: string, duration: string) => {
    if (animated) keyframes.push(frames)
    rules.push({
      target: " [data-sonmai-background-host]",
      body: "position: relative; isolation: isolate;",
    })
    rules.push({
      target: " [data-sonmai-background-host] > :not([data-sonmai-background-layer])",
      body: "position: relative; z-index: 1;",
    })
    rules.push({
      target: " [data-sonmai-background-layer]",
      body: [
        "position: absolute;",
        "inset: 0;",
        "pointer-events: none;",
        "contain: paint;",
        "z-index: 0;",
        `background: ${gradient};`,
        "background-repeat: no-repeat;",
        "background-size: 200% 200%;",
        `opacity: calc(var(--sonmai-background-opacity) * var(--sonmai-intensity) * ${tierValue});`,
        animated
          ? `animation: sonmai-${name} calc(${duration} * var(--sonmai-speed-duration)) ease-in-out infinite alternate;`
          : "",
      ]
        .filter(Boolean)
        .join("\n  "),
    })
  }

  if (e.background === "aurora") {
    addBackground(
      "aurora",
      "radial-gradient(circle at 15% 20%, rgba(215, 175, 90, .5), transparent 48%), radial-gradient(circle at 85% 80%, rgba(80, 145, 135, .35), transparent 52%)",
      AURORA,
      "26s",
    )
  } else if (e.background === "grain") {
    rules.push({
      target: " [data-sonmai-background-host]",
      body: "position: relative; isolation: isolate;",
    })
    rules.push({
      target: " [data-sonmai-background-host] > :not([data-sonmai-background-layer])",
      body: "position: relative; z-index: 1;",
    })
    rules.push({
      target: " [data-sonmai-background-layer]",
      body: [
        "position: absolute;",
        "inset: 0;",
        "pointer-events: none;",
        "contain: paint;",
        "z-index: 0;",
        "background: repeating-radial-gradient(circle at 0 0, rgba(255,255,255,.08) 0, rgba(255,255,255,.08) 1px, transparent 1px, transparent 3px);",
        "background-size: 4px 4px;",
        "opacity: calc(var(--sonmai-background-opacity) * var(--sonmai-intensity) * var(--sonmai-motion-tier));",
      ].join("\n  "),
    })
  } else if (e.background === "drift") {
    addBackground(
      "drift",
      "linear-gradient(110deg, transparent 0%, rgba(208, 166, 83, .08) 38%, rgba(208, 166, 83, .28) 50%, rgba(208, 166, 83, .08) 62%, transparent 100%)",
      DRIFT,
      "34s",
    )
  }

  if (e.entrance) {
    if (animated) keyframes.push(`@keyframes sonmai-enter {
  from { opacity: 0; transform: translate3d(0, calc(6px * var(--sonmai-intensity) * var(--sonmai-motion-tier)), 0); }
  to   { opacity: 1; transform: none; }
}`)
    rules.push({
      target: " [data-sonmai-entrance]",
      body: animated
        ? "animation: sonmai-enter calc(260ms * var(--sonmai-speed-duration)) cubic-bezier(.22,1,.36,1) both;"
        : "",
    })
  }

  if (e.hover) {
    rules.push({
      target: " [data-component=session-turn]:hover",
      body: [
        "transition: transform calc(180ms * var(--sonmai-speed-duration)) ease, background-color calc(180ms * var(--sonmai-speed-duration)) ease, border-color calc(180ms * var(--sonmai-speed-duration)) ease, box-shadow calc(180ms * var(--sonmai-speed-duration)) ease;",
        "transform: translateY(calc(-1px * var(--sonmai-intensity) * var(--sonmai-motion-tier)));",
        "background-color: color-mix(in srgb, var(--v2-text-text-accent, currentColor) 5%, transparent);",
        "border-color: var(--v2-text-text-accent, currentColor);",
        "box-shadow: 0 0 calc(18px * var(--sonmai-intensity) * var(--sonmai-motion-tier)) color-mix(in srgb, var(--v2-text-text-accent, currentColor) 18%, transparent);",
      ].join("\n  "),
    })
  }

  if (e.panel) {
    if (animated) keyframes.push(PANEL_ENTER, PANEL_EXIT)
    rules.push({
      target: " [data-slot=tabs-list]",
      body: "transition: opacity calc(140ms * var(--sonmai-speed-duration)) ease, background-color calc(140ms * var(--sonmai-speed-duration)) ease;",
    })
    rules.push({
      target: " [data-sonmai-panel-enter]",
      body: animated ? "animation: sonmai-panel-enter calc(140ms * var(--sonmai-speed-duration)) ease-out both;" : "",
    })
    rules.push({
      target: " [data-sonmai-panel-exit]",
      body: animated ? "animation: sonmai-panel-exit calc(140ms * var(--sonmai-speed-duration)) ease-out both;" : "",
    })
    rules.push({
      target: " [data-slot=tabs-list][data-state=active]",
      body: "opacity: calc(.9 + (.1 * var(--sonmai-motion-tier)));",
    })
  }

  if (e.aura) {
    for (const state of ["active", "streaming"]) {
      rules.push({
        target: ` [data-component=session-turn][data-state=${state}]`,
        body: "box-shadow: 0 0 calc(24px * var(--sonmai-intensity) * var(--sonmai-motion-tier)) color-mix(in srgb, var(--v2-text-text-accent, currentColor) 24%, transparent);",
      })
    }
  }

  blocks.push(...keyframes)

  for (const rule of rules) {
    blocks.push(`:root:root[data-sonmai]${rule.target} {\n  ${rule.body}\n}`)
  }

  // Reduce motion comes from the cascade, not from JavaScript. Name only our own
  // targets so the app's spinners and feedback animations continue to run.
  if (rules.length > 0) {
    const reduced = rules.map((r) => `:root[data-motion=reduce][data-sonmai]${r.target}`).join(",\n")
    const reducedTransform = rules
      .filter((r) => r.target.includes(":hover"))
      .map((r) => `:root[data-motion=reduce][data-sonmai]${r.target}`)
      .join(",\n")
    blocks.push(`${reduced} {\n  animation: none !important;\n  transition: none !important;\n}`)
    if (reducedTransform) blocks.push(`${reducedTransform} {\n  transform: none !important;\n}`)
  }

  return blocks.join("\n")
}
