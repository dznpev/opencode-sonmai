import type { Preset } from "./preset.ts"

export interface ComposeDeps {
  reduced: boolean
}

export function applyPreset(prev: Preset, patch: Partial<Preset>): Preset {
  return { ...prev, ...patch }
}

export function composeCss(preset: Preset, _deps: ComposeDeps): string {
  void preset
  return ""
}
