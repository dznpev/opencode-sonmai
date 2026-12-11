import type { Preset } from "../preset.ts"
import { cssFontStack } from "./sanitize.ts"

const BASE_SIZES = { small: 13, base: 14, large: 16, xLarge: 20 } as const

function px(n: number): string {
  return `${Math.round(n * 10) / 10}px`
}

export function typographyCss(p: Preset): string {
  const { typography: t } = p
  const decls: string[] = []

  const ui = t.uiFont === null ? null : cssFontStack(t.uiFont)
  if (ui) decls.push(`--font-family-sans: ${ui} !important`)

  const code = t.codeFont === null ? null : cssFontStack(t.codeFont)
  if (code) decls.push(`--font-family-mono: ${code} !important`)

  if (t.weight !== null) {
    decls.push(`--font-weight-regular: ${t.weight}`)
    decls.push(`--font-weight-medium: ${Math.min(900, Math.round(t.weight * 1.2))}`)
    decls.push(`--font-weight-bold: ${Math.min(900, Math.round(t.weight * 1.5))}`)
  }

  if (t.lineHeight !== null) {
    decls.push(`--line-height-base: ${t.lineHeight}`)
    decls.push(`--line-height-large: ${Math.round(t.lineHeight * 1.3 * 100) / 100}`)
  }

  if (t.letterSpacing !== null) {
    decls.push(`--letter-spacing-normal: ${t.letterSpacing}em`)
  }

  if (t.scale !== 1) {
    decls.push(`--font-size-small: ${px(BASE_SIZES.small * t.scale)}`)
    decls.push(`--font-size-base: ${px(BASE_SIZES.base * t.scale)}`)
    decls.push(`--font-size-large: ${px(BASE_SIZES.large * t.scale)}`)
    decls.push(`--font-size-x-large: ${px(BASE_SIZES.xLarge * t.scale)}`)
  }

  // The app's own chat text uses fixed sizes and weights, so the reading surface is set
  // explicitly. `1em` resolves against the parent's size, so the scale needs no hardcoded
  // 13px; `strong`/`b` keep their own bold token.
  const reading: string[] = []
  if (t.weight !== null) reading.push("font-weight: var(--font-weight-regular)")
  if (t.letterSpacing !== null) reading.push("letter-spacing: var(--letter-spacing-normal)")
  if (t.lineHeight !== null) reading.push("line-height: var(--line-height-base)")
  if (t.scale !== 1) reading.push(`font-size: calc(1em * ${Math.round(t.scale * 100) / 100})`)

  const blocks: string[] = []
  if (decls.length > 0) blocks.push(`:root:root {\n  ${decls.join(";\n  ")};\n}`)
  if (reading.length > 0) blocks.push(`[data-component="markdown"] {\n  ${reading.join(";\n  ")};\n}`)
  return blocks.join("\n\n")
}
