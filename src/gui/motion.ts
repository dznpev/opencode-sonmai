export type MotionMatcher = (query: string) => { readonly matches: boolean }

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)"

/**
 * True means "reduced motion". The app resolves its own System/On/Off setting onto
 * `documentElement[data-motion]`, so that attribute is authoritative when present.
 * With no attribute, the OS preference decides.
 *
 * A read failure returns `true` (reduced): for an accessibility gate, failing closed
 * means a user never gets motion they asked to suppress.
 */
export function readMotion(doc: Pick<Document, "documentElement">, matchMedia: MotionMatcher): boolean {
  let attr: string | null = null
  try {
    attr = doc.documentElement.getAttribute("data-motion")
  } catch {
    attr = null
  }

  if (attr === "reduce") return true
  if (attr === "full") return false

  try {
    return matchMedia(REDUCE_QUERY).matches === true
  } catch {
    return true
  }
}
