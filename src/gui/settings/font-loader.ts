import { cacheKey, type CachedFont, type FontCache } from "./font-cache.ts"

export { cacheKey }
export type { CachedFont, FontCache }

export const FONT_CONSENT_KEY = "opencode-sonmai:font-consent"

export interface FontStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function readConsent(storage: FontStorage | null): boolean {
  try {
    return storage?.getItem(FONT_CONSENT_KEY) === "1"
  } catch {
    return false
  }
}

export function writeConsent(storage: FontStorage | null): void {
  try {
    storage?.setItem(FONT_CONSENT_KEY, "1")
  } catch {
    // Consent that cannot be stored is asked again next time.
  }
}

export interface FontDocument {
  head: { appendChild(node: Node): unknown }
  querySelector(selector: string): Element | null
  createElement(tag: "style"): HTMLStyleElement
}

function styleSelector(family: string): string {
  return `style[data-sonmai-web-font="${family.replace(/["\\]/g, "\\$&")}"]`
}

/** Injects one family's CSS once; a second call replaces the text instead of duplicating it. */
export function injectFontStyle(doc: FontDocument, family: string, css: string): void {
  const existing = doc.querySelector(styleSelector(family))
  if (existing) {
    existing.textContent = css
    return
  }
  const style = doc.createElement("style")
  style.setAttribute("data-sonmai-web-font", family)
  style.textContent = css
  doc.head.appendChild(style)
}

export interface FontLoaderDeps {
  cache: FontCache
  request: (family: string, weights: readonly number[]) => Promise<{ css: string; bytes: number }>
  document: FontDocument
}

/** Cache first, network second. Callers decide whether the network is allowed. */
export async function ensureWebFont(
  entry: { googleFamily: string; weights: readonly number[] },
  deps: FontLoaderDeps,
): Promise<{ css: string; from: "cache" | "network" }> {
  const cached = await deps.cache.get(entry.googleFamily, entry.weights)
  if (cached) {
    injectFontStyle(deps.document, entry.googleFamily, cached.css)
    return { css: cached.css, from: "cache" }
  }

  const fresh = await deps.request(entry.googleFamily, entry.weights)
  const stored: CachedFont = {
    family: entry.googleFamily,
    weights: entry.weights,
    css: fresh.css,
    bytes: fresh.bytes,
    savedAt: Date.now(),
  }
  await deps.cache.put(stored)
  injectFontStyle(deps.document, entry.googleFamily, fresh.css)
  return { css: fresh.css, from: "network" }
}
