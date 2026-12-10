import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import type { Preset } from "../preset.ts"
import { pickLanguage, translate } from "../language.ts"

/**
 * The plugin's own copy, in the language the preset asks for. `ctx.t` follows the app's
 * interface language, which a plugin cannot change, so an explicit pick has to be
 * resolved here instead.
 *
 * Takes an accessor rather than a value: reading `preset().language` inside the returned
 * function is what keeps the page reactive when the language picker changes.
 */
export function useTranslate(
  preset: () => Preset,
): (key: string, params?: Record<string, string | number | boolean>) => string {
  const ctx = usePlugin<typeof definition>()
  return (key, params) => translate(pickLanguage(preset().language, ctx.locale.locale()), key, params)
}
