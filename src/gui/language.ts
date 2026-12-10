import type { LanguagePreference } from "./preset.ts"
import { en } from "./i18n/en.ts"
import { vi } from "./i18n/vi.ts"

const DICTIONARIES: Record<"en" | "vi", Record<string, string>> = { en, vi }

/**
 * Which dictionary to use. `auto` follows the app's interface language, so the plugin
 * matches whatever the user already chose in OpenCode; an explicit pick overrides it,
 * which the app itself cannot offer for a plugin's own copy.
 */
export function pickLanguage(preference: LanguagePreference, appLocale: string): "en" | "vi" {
  if (preference === "en" || preference === "vi") return preference
  return appLocale.toLowerCase().startsWith("vi") ? "vi" : "en"
}

/**
 * Looks a key up, interpolating `{{name}}` placeholders. A missing key returns the key
 * itself rather than an empty string, so a gap is visible instead of silent.
 */
export function translate(
  language: "en" | "vi",
  key: string,
  params?: Record<string, string | number | boolean>,
): string {
  const dictionary = DICTIONARIES[language]
  const template = dictionary[key] ?? en[key] ?? key
  if (!params) return template
  return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) => {
    const value = params[name]
    return value === undefined ? match : String(value)
  })
}
