export type BackgroundMode = "off" | "aurora" | "grain" | "drift"
export type MotionTier = "off" | "subtle" | "standard" | "expressive"
export type EffectSpeed = "slow" | "normal" | "fast"
export type BackgroundOpacity = "low" | "medium" | "high"
export type CursorShape = "dot" | "ring" | "cross"
export type FontRole = "ui" | "code" | "terminal"

export interface PresetTypography {
  uiFont: string | null
  codeFont: string | null
  weight: number | null
  lineHeight: number | null
  letterSpacing: number | null
  scale: number
}

export interface PresetEffects {
  enabled: boolean
  background: BackgroundMode
  intensity: number
  speed: EffectSpeed
  motionTier: MotionTier
  backgroundOpacity: BackgroundOpacity
  aura: boolean
  hover: boolean
  entrance: boolean
  panel: boolean
}

export interface PresetCursor {
  light: boolean
  lightSize: number
  shape: CursorShape
  image: string | null
  trail: boolean
  trailCount: number
}

export interface PresetRecommends {
  theme?: string
  uiFont?: string
  codeFont?: string
}

export type LanguagePreference = "auto" | "en" | "vi"

export interface Preset {
  version: number
  name: string
  author: string
  language: LanguagePreference
  recommends: PresetRecommends
  typography: PresetTypography
  effects: PresetEffects
  cursor: PresetCursor
}

export const CURRENT_VERSION = 1
export const PRESET_MAX_BYTES = 262144
export const CURSOR_MAX_BYTES = 32768

export const DEFAULT_PRESET: Preset = {
  version: CURRENT_VERSION,
  name: "Sơn Mài",
  author: "",
  language: "auto",
  recommends: {},
  typography: {
    uiFont: null,
    codeFont: null,
    weight: null,
    lineHeight: null,
    letterSpacing: null,
    scale: 1,
  },
  effects: {
    enabled: false,
    background: "off",
    intensity: 40,
    speed: "normal",
    motionTier: "standard",
    backgroundOpacity: "low",
    aura: false,
    hover: false,
    entrance: false,
    panel: false,
  },
  cursor: {
    light: false,
    lightSize: 220,
    shape: "dot",
    image: null,
    trail: false,
    trailCount: 8,
  },
}

export type ParseResult =
  | { ok: true; value: Preset; warnings: string[] }
  | { ok: false; error: string }

const BACKGROUNDS: readonly BackgroundMode[] = ["off", "aurora", "grain", "drift"]
const SPEEDS: readonly EffectSpeed[] = ["slow", "normal", "fast"]
const MOTION_TIERS: readonly MotionTier[] = ["off", "subtle", "standard", "expressive"]
const BACKGROUND_OPACITIES: readonly BackgroundOpacity[] = ["low", "medium", "high"]
const SHAPES: readonly CursorShape[] = ["dot", "ring", "cross"]
const LANGUAGES: readonly LanguagePreference[] = ["auto", "en", "vi"]
const CURSOR_IMAGE_RE = /^data:image\/(png|svg\+xml|webp);base64,[A-Za-z0-9+/=]+$/

export function isValidCursorImage(value: string | null): boolean {
  if (value === null) return true
  if (typeof value !== "string") return false
  if (value.length > CURSOR_MAX_BYTES) return false
  return CURSOR_IMAGE_RE.test(value)
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n))
}

class Reader {
  readonly warnings: string[] = []

  warn(path: string, reason: string): void {
    this.warnings.push(`${path}: ${reason}`)
  }

  bool(v: unknown, path: string, fallback: boolean): boolean {
    if (v === undefined) return fallback
    if (typeof v !== "boolean") {
      this.warn(path, "expected a boolean")
      return fallback
    }
    return v
  }

  num(v: unknown, path: string, fallback: number, lo: number, hi: number): number {
    if (v === undefined) return fallback
    if (typeof v !== "number" || !Number.isFinite(v)) {
      this.warn(path, "expected a number")
      return fallback
    }
    return clamp(v, lo, hi)
  }

  str(v: unknown, path: string, fallback: string): string {
    if (v === undefined) return fallback
    if (typeof v !== "string") {
      this.warn(path, "expected a string")
      return fallback
    }
    return v
  }

  nullableStr(v: unknown, path: string, fallback: string | null): string | null {
    if (v === undefined || v === null) return fallback
    if (typeof v !== "string") {
      this.warn(path, "expected a string or null")
      return fallback
    }
    return v
  }

  oneOf<T extends string>(v: unknown, path: string, allowed: readonly T[], fallback: T): T {
    if (v === undefined) return fallback
    if (typeof v !== "string" || !(allowed as readonly string[]).includes(v)) {
      this.warn(path, `expected one of ${allowed.join(", ")}`)
      return fallback
    }
    return v as T
  }

  object(v: unknown, path: string): Record<string, unknown> {
    if (v === undefined) return {}
    if (!isRecord(v)) {
      this.warn(path, "expected an object")
      return {}
    }
    return v
  }
}

export function parsePreset(raw: unknown): ParseResult {
  if (!isRecord(raw)) return { ok: false, error: "Preset must be a JSON object" }

  const versionRaw = raw.version
  let version = CURRENT_VERSION
  if (versionRaw !== undefined) {
    if (typeof versionRaw !== "number" || !Number.isInteger(versionRaw) || versionRaw < 1) {
      version = CURRENT_VERSION
    } else {
      version = versionRaw
    }
  }
  if (version > CURRENT_VERSION) {
    return {
      ok: false,
      error: `This preset was written by a newer version of Sơn Mài (preset v${version}, this build understands v${CURRENT_VERSION}).`,
    }
  }

  const r = new Reader()
  const d = DEFAULT_PRESET

  const rec = r.object(raw.recommends, "recommends")
  const recommends: PresetRecommends = {}
  if (rec.theme !== undefined) recommends.theme = r.str(rec.theme, "recommends.theme", "")
  if (rec.uiFont !== undefined) recommends.uiFont = r.str(rec.uiFont, "recommends.uiFont", "")
  if (rec.codeFont !== undefined) recommends.codeFont = r.str(rec.codeFont, "recommends.codeFont", "")

  const t = r.object(raw.typography, "typography")
  const typography: PresetTypography = {
    uiFont: r.nullableStr(t.uiFont, "typography.uiFont", d.typography.uiFont),
    codeFont: r.nullableStr(t.codeFont, "typography.codeFont", d.typography.codeFont),
    weight: t.weight === undefined || t.weight === null ? d.typography.weight : r.num(t.weight, "typography.weight", 440, 100, 900),
    lineHeight:
      t.lineHeight === undefined || t.lineHeight === null
        ? d.typography.lineHeight
        : r.num(t.lineHeight, "typography.lineHeight", 1.5, 1, 3),
    letterSpacing:
      t.letterSpacing === undefined || t.letterSpacing === null
        ? d.typography.letterSpacing
        : r.num(t.letterSpacing, "typography.letterSpacing", 0, -0.1, 0.1),
    scale: r.num(t.scale, "typography.scale", d.typography.scale, 0.5, 2),
  }

  const e = r.object(raw.effects, "effects")
  const effects: PresetEffects = {
    enabled: r.bool(e.enabled, "effects.enabled", d.effects.enabled),
    background: r.oneOf(e.background, "effects.background", BACKGROUNDS, d.effects.background),
    intensity: r.num(e.intensity, "effects.intensity", d.effects.intensity, 0, 100),
    speed: r.oneOf(e.speed, "effects.speed", SPEEDS, d.effects.speed),
    motionTier: r.oneOf(e.motionTier, "effects.motionTier", MOTION_TIERS, d.effects.motionTier),
    backgroundOpacity: r.oneOf(
      e.backgroundOpacity,
      "effects.backgroundOpacity",
      BACKGROUND_OPACITIES,
      d.effects.backgroundOpacity,
    ),
    aura: r.bool(e.aura, "effects.aura", d.effects.aura),
    hover: r.bool(e.hover, "effects.hover", d.effects.hover),
    entrance: r.bool(e.entrance, "effects.entrance", d.effects.entrance),
    panel: r.bool(e.panel, "effects.panel", d.effects.panel),
  }

  const c = r.object(raw.cursor, "cursor")
  let image = r.nullableStr(c.image, "cursor.image", d.cursor.image)
  if (!isValidCursorImage(image)) {
    r.warn("cursor.image", "not a small image data URI")
    image = null
  }
  const cursor: PresetCursor = {
    light: r.bool(c.light, "cursor.light", d.cursor.light),
    lightSize: r.num(c.lightSize, "cursor.lightSize", d.cursor.lightSize, 80, 400),
    shape: r.oneOf(c.shape, "cursor.shape", SHAPES, d.cursor.shape),
    image,
    trail: r.bool(c.trail, "cursor.trail", d.cursor.trail),
    trailCount: r.num(c.trailCount, "cursor.trailCount", d.cursor.trailCount, 0, 12),
  }

  const value: Preset = {
    version,
    name: r.str(raw.name, "name", d.name),
    author: r.str(raw.author, "author", d.author),
    language: r.oneOf(raw.language, "language", LANGUAGES, d.language),
    recommends,
    typography,
    effects,
    cursor,
  }

  return { ok: true, value, warnings: r.warnings }
}

export function parsePresetJson(text: string): ParseResult {
  if (typeof text !== "string") return { ok: false, error: "Preset must be text" }
  if (text.length > PRESET_MAX_BYTES) {
    return { ok: false, error: `Preset is too large (limit ${PRESET_MAX_BYTES} bytes)` }
  }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: "Preset is not valid JSON" }
  }
  return parsePreset(raw)
}
