export interface NumberSpec {
  min: number
  max: number
  step: number
  decimals: number
  /** What the field starts from when the stored value is System (`null`). */
  fallback: number
  toStored: (display: number) => number
  toDisplay: (stored: number) => number
}

const identity = (value: number) => value

export const WEIGHT_SPEC: NumberSpec = {
  min: 100,
  max: 900,
  step: 50,
  decimals: 0,
  fallback: 440,
  toStored: identity,
  toDisplay: identity,
}

export const LINE_HEIGHT_SPEC: NumberSpec = {
  min: 1,
  max: 3,
  step: 0.05,
  decimals: 2,
  fallback: 1.5,
  toStored: identity,
  toDisplay: identity,
}

export const LETTER_SPACING_SPEC: NumberSpec = {
  min: -0.1,
  max: 0.1,
  step: 0.01,
  decimals: 3,
  fallback: 0,
  toStored: identity,
  toDisplay: identity,
}

export const SCALE_SPEC: NumberSpec = {
  min: 85,
  max: 130,
  step: 5,
  decimals: 0,
  fallback: 100,
  toStored: (display) => Math.round(display) / 100,
  toDisplay: (stored) => Math.round(stored * 100),
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

/** A complete number a user typed: no empty field, no lone sign, no exponent. */
function typedNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed.length === 0) return null
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed)) return null
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : null
}

/** For each keystroke: apply only a complete value already inside the range. */
export function parseInRange(raw: string, spec: NumberSpec): number | null {
  const value = typedNumber(raw)
  if (value === null || value < spec.min || value > spec.max) return null
  return round(value, spec.decimals)
}

/** For Enter or leaving the field: clamp a complete value instead of dropping it. */
export function parseClamped(raw: string, spec: NumberSpec): number | null {
  const value = typedNumber(raw)
  if (value === null) return null
  return round(Math.min(spec.max, Math.max(spec.min, value)), spec.decimals)
}

export function stepDisplay(value: number, spec: NumberSpec, direction: 1 | -1): number {
  const next = value + direction * spec.step
  return round(Math.min(spec.max, Math.max(spec.min, next)), spec.decimals)
}

export function formatDisplay(value: number, spec: NumberSpec): string {
  return value.toFixed(spec.decimals)
}
