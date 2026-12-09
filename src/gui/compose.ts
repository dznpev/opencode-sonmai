import type { Preset } from "./preset.ts"
import { typographyCss } from "./css/typography.ts"
import { effectsCss } from "./css/effects.ts"
import { cursorCss } from "./css/cursor.ts"

export interface ComposeDeps {
  reduced: boolean
}

export function applyPreset(prev: Preset, patch: Partial<Preset>): Preset {
  return { ...prev, ...patch }
}

export function composeCss(preset: Preset, deps: ComposeDeps): string {
  const parts = [typographyCss(preset), effectsCss(preset, deps.reduced), cursorCss(preset)]
  return parts.filter((p) => p.length > 0).join("\n")
}
