import { FONTS, downloadable } from "../gui/fonts.ts"

export const FONT_WEIGHTS = [400, 500, 700] as const
export const FONT_CSS_MAX_BYTES = 200_000
export const FONT_FILE_MAX_BYTES = 524_288
export const FONT_TOTAL_MAX_BYTES = 2_097_152

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"

export type FontErrorCode = "not_allowed" | "too_large" | "network"

export class FontLoadError extends Error {
  readonly code: FontErrorCode
  readonly bytes?: number

  constructor(code: FontErrorCode, message: string, bytes?: number) {
    super(message)
    this.name = "FontLoadError"
    this.code = code
    this.bytes = bytes
  }
}

export interface FetchLike {
  (
    url: string,
    init?: { headers?: Record<string, string>; redirect?: "error" },
  ): Promise<{
    ok: boolean
    status: number
    text(): Promise<string>
    arrayBuffer(): Promise<ArrayBufferLike>
  }>
}

/** The Google Fonts CSS endpoint; no API key is involved. */
export function googleFontCssUrl(family: string, weights: readonly number[]): string {
  const sorted = [...new Set(weights)].sort((a, b) => a - b).join(";")
  return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${sorted}&display=swap`
}

export function fontUrls(css: string): string[] {
  const urls: string[] = []
  for (const match of css.matchAll(/url\(\s*['"]?([^)'"]+)['"]?\s*\)/g)) {
    if (match[1]) urls.push(match[1].trim())
  }
  return urls
}

async function once(fetchImpl: FetchLike, url: string): Promise<Awaited<ReturnType<FetchLike>>> {
  try {
    return await fetchImpl(url, { headers: { "User-Agent": DESKTOP_UA }, redirect: "error" })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new FontLoadError("network", message)
  }
}

/**
 * Fetches one whole family and returns its CSS with every font file inlined as a data URL,
 * so the renderer can inject it without a remote `font-src`.
 */
export async function loadWebFontCss(
  input: { family: string; weights: readonly number[] },
  fetchImpl: FetchLike,
): Promise<{ css: string; bytes: number }> {
  const entry = FONTS.find((candidate) => candidate.googleFamily === input.family)
  if (!entry || !downloadable(entry)) {
    throw new FontLoadError("not_allowed", `Sơn Mài does not offer a download for ${input.family}`)
  }

  const weights = input.weights.length > 0 ? [...new Set(input.weights)].sort((a, b) => a - b) : [...entry.weights]
  const allowed = FONT_WEIGHTS as readonly number[]
  if (weights.length === 0 || weights.some((weight) => !allowed.includes(weight))) {
    throw new FontLoadError("not_allowed", "That weight is not offered for download")
  }

  const cssResponse = await once(fetchImpl, googleFontCssUrl(entry.googleFamily, weights))
  if (!cssResponse.ok) throw new FontLoadError("network", `Google Fonts answered ${cssResponse.status}`)

  let css = await cssResponse.text()
  if (css.length > FONT_CSS_MAX_BYTES) throw new FontLoadError("too_large", "The font stylesheet is too large", css.length)

  const urls = fontUrls(css)
  if (urls.length === 0) throw new FontLoadError("network", "Google Fonts returned no font files")

  let bytes = 0
  for (const url of urls) {
    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      throw new FontLoadError("not_allowed", "That font URL is not valid")
    }
    if (parsed.protocol !== "https:" || parsed.hostname !== "fonts.gstatic.com") {
      throw new FontLoadError("not_allowed", "That font file is not on Google Fonts")
    }

    const fileResponse = await once(fetchImpl, url)
    if (!fileResponse.ok) throw new FontLoadError("network", `Google Fonts answered ${fileResponse.status}`)

    const buffer = new Uint8Array(await fileResponse.arrayBuffer())
    if (buffer.byteLength > FONT_FILE_MAX_BYTES) {
      throw new FontLoadError("too_large", "A font file is too large", buffer.byteLength)
    }
    bytes += buffer.byteLength
    if (bytes > FONT_TOTAL_MAX_BYTES) {
      throw new FontLoadError("too_large", "That font family is too large", bytes)
    }

    const data = `data:font/woff2;base64,${Buffer.from(buffer).toString("base64")}`
    css = css.split(url).join(data)
  }

  return { css, bytes }
}
