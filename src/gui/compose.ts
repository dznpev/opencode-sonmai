import type { Preset } from "./preset.ts"
import { typographyCss } from "./css/typography.ts"

export interface ComposeDeps {
  reduced: boolean
}

export function applyPreset(prev: Preset, patch: Partial<Preset>): Preset {
  return { ...prev, ...patch }
}

export function composeCss(preset: Preset, _deps: ComposeDeps): string {
  const parts = [typographyCss(preset)]
  return parts.filter((p) => p.length > 0).join("\n")
}
