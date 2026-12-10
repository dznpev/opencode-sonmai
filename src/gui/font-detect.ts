export interface Measured {
  width: number
}

/**
 * Detects whether a font family is actually available, without any enumeration API.
 *
 * A family that is not installed renders with the fallback, so its measured width
 * equals the width of the same text in the fallback alone. Testing against two
 * different generic fallbacks catches fonts that happen to match one.
 *
 * `measure` returns the rendered width of a monospace-ish sample; the caller supplies it
 * (`canvas.measureText` in the window, a stub in tests).
 */
export function isFontAvailable(family: string, measure: (css: string) => number): boolean {
  const sample = "mmmmmmmmmmlliWWQ@"
  const fallbacks = ["monospace", "serif", "sans-serif"]

  let differs = 0
  for (const fallback of fallbacks) {
    const withFamily = measure(`16px "${family}", ${fallback}`)
    const baseline = measure(`16px ${fallback}`)
    if (Math.abs(withFamily - baseline) > 0.01) differs++
  }

  // Two of three is enough: one generic may coincide with the family by chance.
  return differs >= 2
}

/** The subset of a catalog entry this module needs. */
export interface Detectable {
  id: string
  stack: string
}

/**
 * The first family in a CSS stack is the one being requested; the rest are fallbacks.
 * Returns the set of ids whose requested family is present.
 */
export function detectInstalled<T extends Detectable>(
  entries: readonly T[],
  measure: (css: string) => number,
): Set<string> {
  const installed = new Set<string>()
  for (const entry of entries) {
    const first = entry.stack.split(",")[0]?.trim().replace(/^["']|["']$/g, "")
    if (!first) continue
    // A generic keyword as the first family means "whatever the system has".
    if (["system-ui", "ui-monospace", "ui-sans-serif", "sans-serif", "monospace", "serif"].includes(first)) {
      installed.add(entry.id)
      continue
    }
    if (isFontAvailable(first, measure)) installed.add(entry.id)
  }
  return installed
}
