import { CURSOR_MAX_BYTES } from "../preset.ts"

export interface CursorSource {
  naturalWidth: number
  naturalHeight: number
  drawTo(context: unknown, width: number, height: number): void
}

const SOURCE_MAX = 512
const TARGET_MAX = 32

/**
 * Draws a source image into a cursor-sized canvas and returns its data URI, or null
 * when the source is unusable or the encoded result would blow the preset budget.
 * The canvas is injected so this stays testable without a DOM.
 */
export async function resizeCursor(
  source: CursorSource,
  encode: (width: number, height: number) => string,
): Promise<string | null> {
  const w = source.naturalWidth
  const h = source.naturalHeight

  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null
  if (w > SOURCE_MAX || h > SOURCE_MAX) return null

  const target = Math.min(TARGET_MAX, w, h)
  source.drawTo(null, target, target)

  const encoded = encode(target, target)
  if (typeof encoded !== "string" || encoded.length === 0) return null
  if (encoded.length > CURSOR_MAX_BYTES) return null
  return encoded
}
