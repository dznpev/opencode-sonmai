import { Schema } from "effect"
import { Plugin, Store } from "@opencode/plugin/gui"
import { DEFAULT_PRESET, type Preset } from "./preset.ts"
import { en } from "./i18n/en.ts"
import { vi } from "./i18n/vi.ts"

const Recommends = Schema.Struct({
  theme: Schema.optional(Schema.String),
  uiFont: Schema.optional(Schema.String),
  codeFont: Schema.optional(Schema.String),
})

const Typography = Schema.Struct({
  uiFont: Schema.NullOr(Schema.String),
  codeFont: Schema.NullOr(Schema.String),
  weight: Schema.NullOr(Schema.Number),
  lineHeight: Schema.NullOr(Schema.Number),
  letterSpacing: Schema.NullOr(Schema.Number),
  scale: Schema.Number,
})

const Effects = Schema.Struct({
  enabled: Schema.Boolean,
  background: Schema.Literals(["off", "aurora", "grain", "drift"]),
  intensity: Schema.Number,
  speed: Schema.Literals(["slow", "normal", "fast"]),
  motionTier: Schema.Literals(["off", "subtle", "standard", "expressive"]),
  backgroundOpacity: Schema.Literals(["low", "medium", "high"]),
  aura: Schema.Boolean,
  hover: Schema.Boolean,
  entrance: Schema.Boolean,
  panel: Schema.Boolean,
})

const Cursor = Schema.Struct({
  light: Schema.Boolean,
  lightSize: Schema.Number,
  shape: Schema.Literals(["dot", "ring", "cross"]),
  image: Schema.NullOr(Schema.String),
  trail: Schema.Boolean,
  trailCount: Schema.Number,
})

export const PresetSchema = Schema.Struct({
  version: Schema.Number,
  name: Schema.String,
  author: Schema.String,
  // Required here on purpose: the host store fills a field that is missing from an older
  // stored value with the store's `initial` (documented on `StoreDeclaration.schema`), and
  // `parsePreset` fills it for imports. Adding the field therefore cannot wipe an existing
  // preset. `store-compat.test.ts` pins both halves of that.
  language: Schema.Literals(["auto", "en", "vi"]),
  recommends: Recommends,
  typography: Typography,
  effects: Effects,
  cursor: Cursor,
})

export const definition = Plugin.define({
  stores: {
    // `from` migrates a preset saved under the plugin's pre-1.0 id, so an early
    // tester does not lose their look when the id changes.
    preset: Store.global(PresetSchema, DEFAULT_PRESET as Preset, "plugin.sonmai.preset"),
  },
  i18n: { en, vi },
})
