import type { Theme } from "@opencode/plugin/gui"
import lacquer from "./themes/lacquer.json" with { type: "json" }
import ink from "./themes/ink.json" with { type: "json" }
import jade from "./themes/jade.json" with { type: "json" }
import cinnabar from "./themes/cinnabar.json" with { type: "json" }
import mist from "./themes/mist.json" with { type: "json" }

export type ThemeFile = Theme
export type { Theme }

export const CURATED: readonly ThemeFile[] = [lacquer, ink, jade, cinnabar, mist] as ThemeFile[]

export function themeKey(id: string): string {
  return `opencode-sonmai:${id}`
}

const THEME_PREFIX = "opencode-sonmai:"

export function readSelectedTheme(
  doc: Pick<Document, "documentElement">,
  storage: Pick<Storage, "getItem"> | null,
): string | null {
  let raw: string | null = null
  try {
    raw = storage?.getItem("opencode-theme-id") ?? null
  } catch {
    raw = null
  }
  if (raw === null) {
    try {
      raw = doc.documentElement.getAttribute("data-theme")
    } catch {
      raw = null
    }
  }
  if (typeof raw !== "string") return null
  return raw.startsWith(THEME_PREFIX) ? raw : null
}

function channel(v: number): number {
  const s = v / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const h = hex.replace("#", "")
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
}
