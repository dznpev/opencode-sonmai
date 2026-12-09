const FORBIDDEN = [";", "{", "}", "(", ")", "<", ">", "@", "\\", "\n", "\r"]

/**
 * Validates a CSS font stack before it is placed in a declaration.
 * Returns the trimmed stack, or null when the value could escape the rule.
 *
 * `:` is allowed: a font stack never needs one, but a vendored family name might carry
 * it, and the character cannot terminate a declaration on its own.
 */
export function cssFontStack(value: string): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  if (trimmed.length === 0) return null
  for (const ch of FORBIDDEN) {
    if (trimmed.includes(ch)) return null
  }
  return trimmed
}
