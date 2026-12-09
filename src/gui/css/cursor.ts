import type { CursorShape, Preset } from "../preset.ts"
import { isValidCursorImage } from "../preset.ts"
import { base64Utf8 } from "./base64.ts"

export const TRAIL_MAX = 12

export function trailCount(p: Preset): number {
  if (!p.cursor.trail) return 0
  return Math.max(0, Math.min(TRAIL_MAX, Math.floor(p.cursor.trailCount)))
}

const SHAPE_SVG: Record<CursorShape, (color: string) => string> = {
  dot: (c) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="7" fill="${c}"/></svg>`,
  ring: (c) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="9" fill="none" stroke="${c}" stroke-width="3"/></svg>`,
  cross: (c) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M16 4v24M4 16h24" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/></svg>`,
}

export function generateCursorSvg(shape: CursorShape, color: string): string {
  const svg = SHAPE_SVG[shape](color)
  return `data:image/svg+xml;base64,${base64Utf8(svg)}`
}

/**
 * The custom cursor has to beat the app's own descendant rules (`cursor: pointer` on
 * buttons, `cursor: text` on inputs). A declaration on `:root` alone loses, because the
 * app sets `cursor` on the descendants themselves. So the declaration is emitted for the
 * same broad element set, and inputs and text areas keep a text cursor — a dot over a
 * text field is worse than no custom cursor.
 */
const CURSOR_TARGETS = `:root:root[data-sonmai] *:not(input):not(textarea):not([contenteditable])`

export function cursorCss(p: Preset): string {
  const c = p.cursor
  const decls: string[] = []
  const blocks: string[] = []

  if (c.image !== null && isValidCursorImage(c.image)) {
    blocks.push(`${CURSOR_TARGETS} {
  cursor: url("${c.image}") 4 4, auto !important;
}`)
  }

  if (c.light) {
    const size = Math.max(80, Math.min(400, c.lightSize))
    decls.push(`--sonmai-pointer-size: ${size}px`)
    decls.push(`--sonmai-pointer-x: 50vw`)
    decls.push(`--sonmai-pointer-y: 50vh`)
    blocks.push(`[data-sonmai-pointer] {
  position: fixed;
  left: 0;
  top: 0;
  width: var(--sonmai-pointer-size);
  height: var(--sonmai-pointer-size);
  margin-left: calc(var(--sonmai-pointer-size) / -2);
  margin-top: calc(var(--sonmai-pointer-size) / -2);
  translate: var(--sonmai-pointer-x) var(--sonmai-pointer-y);
  pointer-events: none;
  z-index: 0;
  border-radius: 9999px;
  background: radial-gradient(circle, rgba(255,255,255,0.10) 0%, transparent 70%);
  will-change: translate;
}`)
  }

  const n = trailCount(p)
  for (let i = 0; i < n; i++) {
    const fade = Math.round((1 - i / (n + 1)) * 100) / 100
    decls.push(`--sonmai-trail-${i}-opacity: ${fade}`)
  }

  if (n > 0) {
    blocks.push(`[data-sonmai-pointer]::after {
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 9999px;
  background: currentColor;
  opacity: var(--sonmai-trail-0-opacity);
  pointer-events: none;
}`)
  }

  if (decls.length === 0 && blocks.length === 0) return ""

  const parts: string[] = []
  if (decls.length > 0) parts.push(`:root:root {\n  ${decls.join(";\n  ")};\n}`)
  parts.push(...blocks)
  return parts.join("\n")
}
