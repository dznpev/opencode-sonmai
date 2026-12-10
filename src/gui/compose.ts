import type { Preset } from "./preset.ts"
import { typographyCss } from "./css/typography.ts"
import { effectsCss } from "./css/effects.ts"
import { cursorCss } from "./css/cursor.ts"

/** Shallow-merge one level deep: a nested patch replaces that whole section. */
export function applyPreset(prev: Preset, patch: Partial<Preset>): Preset {
  return { ...prev, ...patch }
}

/**
 * Writes a patch into a store draft *in place*, section by section. The store hands
 * out a deep-mutable draft and expects the mutation to happen on it, so assigning a
 * freshly built object (as `Object.assign(draft, applyPreset(...))` does) would leave
 * nested objects pointing outside the draft.
 */
export function writePreset(draft: Preset, patch: Partial<Preset>): void {
  if (patch.version !== undefined) draft.version = patch.version
  if (patch.name !== undefined) draft.name = patch.name
  if (patch.author !== undefined) draft.author = patch.author
  if (patch.language !== undefined) draft.language = patch.language
  if (patch.recommends !== undefined) draft.recommends = { ...patch.recommends }
  if (patch.typography !== undefined) draft.typography = { ...draft.typography, ...patch.typography }
  if (patch.effects !== undefined) draft.effects = { ...draft.effects, ...patch.effects }
  if (patch.cursor !== undefined) draft.cursor = { ...draft.cursor, ...patch.cursor }
}

/**
 * The whole stylesheet. Reduce motion is not a parameter: it is gated in CSS on the
 * app's own `:root[data-motion]` attribute, so it can never go stale.
 */
export function composeCss(preset: Preset): string {
  const parts = [typographyCss(preset), effectsCss(preset), cursorCss(preset)]
  return parts.filter((p) => p.length > 0).join("\n")
}
