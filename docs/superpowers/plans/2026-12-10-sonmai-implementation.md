# Sơn Mài Implementation Plan

> **Status: executed, historical in places.** The plugin id was later changed from `sonmai`
> to `opencode-sonmai` while the project was still unpublished, the settings page later
> gained five tabs, and the theme cards later began writing `opencode-theme-id` on a click.
> The `sonmai` ids and the read-only rule in the task text below are the historical values
> this plan was executed with; the README describes what ships.
>
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a published OpenCode Desktop GUI plugin that adds one settings page for five curated colour themes, a font catalog with real previews and an opt-in UI/code font override, motion effects, cursor feel, and a portable JSON preset.

**Architecture:** One package with two exports: a thin server part (`src/index.ts`, `id: "opencode-sonmai"`) that supplies the plugin id and one RPC (`readFile`) for reading picked files, and a GUI part (`src/gui.tsx`) bundled by Vite into a single CommonJS file. Everything that can be pure (parsing, CSS generation, filtering, geometry) lives in plain modules under `src/gui/` and is unit-tested with `node --test`; the GUI only wires those modules to the SDK.

**Tech Stack:** TypeScript, Solid 1.x JSX only (the app provides `solid-js`, `effect`, and `@opencode/*` at runtime — never bundle them), Vite + `@opencode/plugin/gui/vite`, `effect` `Schema` for the store, `node --test` for unit tests.

**Spec:** `docs/superpowers/specs/2026-12-10-sonmai-design.md`

## Global Constraints

- Plugin id is `sonmai`, declared in the server part's `Plugin.define({ id: "sonmai" })`. It must never change after publishing.
- npm package name is `opencode-sonmai`; theme keys are `sonmai:<theme-id>`; stored keys are `plugin.sonmai.<name>`.
- `@opencode/plugin` pinned to exactly `2.5.0`. `solid-js` is `^1.9.0` — the app ships Solid 1.x, so no Solid 2 APIs. `effect` is a peer, never bundled.
- The GUI bundle is one CommonJS file at `dist/gui-experimental.cjs`, built with `gui()` from `@opencode/plugin/gui/vite`. The build must fail rather than bundle `effect`, `solid-js`, or `@opencode/*`.
- The store-schema question the spec left open is already answered by the SDK: "a value that fails as a whole reads as `initial`" (`core.d.ts`, `StoreDeclaration.schema`). So the schema version lives **inside** the validated preset object, and no spike is needed.
- Never write `--font-family-*` without `!important`; never write it at all unless the user turned that override on.
- Never write to app-owned `localStorage` keys (`opencode-theme-id`, `opencode-color-scheme`, `opencode-theme-css-*`). Read only.
- Never set `documentElement[data-motion]`; only read it.
- No network access, no telemetry, no `fetch` at runtime.
- Every CSS rule that must beat the app uses `:root:root` specificity.
- Preset JSON is capped at 262144 bytes on import; cursor images at 32768 bytes encoded and 32×32 px.
- Vietnamese sample text, verbatim in previews and tests: `Đặng Thuỳ Trâm — ắằẳẵặ ụỷỹỵ ơ ư ổ ộ`
- Tests use `node:test` and `assert` from `node:assert/strict`. Test blocks in this plan are real code, not pseudocode.

## Review Focus

Failure modes the spec implies but no happy-path test covers. Each is pinned by a test in the task noted.

1. **A hand-edited or corrupted stored preset.** Expectation: defaults load, no blank page, no throw. Task 2.
2. **A preset from a newer version.** Expectation: refused with a readable message, existing preset kept. Task 2.
3. **A font stack containing quotes, commas, or CSS syntax** (`"Be Vietnam Pro", sans-serif`, or `x; } body { display: none }`). Expectation: one valid declaration, no escape. Tasks 7 and 5.
4. **A cursor payload that is not an image, or is over the cap.** Expectation: rejected with a message, cursor falls back to the app's. Tasks 2 and 12.
5. **`data-motion` absent** because the app did not set it. Expectation: follow the OS preference; reduced motion still suppresses animation. Task 10.

---

## File Structure

```
sonmai/
├─ package.json            exports ".", "./gui-experimental", "./rpc"
├─ tsconfig.json           strict, bundler resolution, jsx preserve
├─ vite.config.ts          gui() preset
├─ README.md               (exists)
├─ docs/superpowers/{specs,plans}/
├─ scripts/verify-bundle.mjs
└─ src/
   ├─ index.ts             server part: Plugin.define id sonmai, registers readFile
   ├─ rpc.ts               Rpc.define for readFile
   ├─ server/read-file.ts  checkReadFile(input, stat) — pure, no fs
   ├─ gui.tsx              ./gui-experimental entry
   └─ gui/
      ├─ definition.ts     Plugin.define({ stores, i18n })
      ├─ preset.ts         Preset, DEFAULT_PRESET, parsePreset, isValidCursorImage, limits
      ├─ theme.ts          CURATED, themeKey, contrastRatio, readSelectedTheme
      ├─ themes/*.json     5 theme files
      ├─ fonts.ts          FONTS, filterFonts
      ├─ motion.ts         readMotion
      ├─ compose.ts        composeCss, applyPreset
      ├─ pointer.ts        createPointerLayer
      ├─ css/sanitize.ts   cssFontStack
      ├─ css/typography.ts typographyCss
      ├─ css/effects.ts    effectsCss
      ├─ css/cursor.ts     cursorCss, generateCursorSvg, trailCount
      ├─ settings/page.tsx
      ├─ settings/{theme,typography,effects,cursor,preset}-section.tsx
      ├─ settings/cursor-upload.ts
      └─ i18n/{en,vi}.ts
```

Tests sit beside sources as `*.test.ts`.

---

### Task 1: Package scaffold and a build that proves itself

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `scripts/verify-bundle.mjs`
- Create: `src/index.ts`, `src/gui.tsx`

**Interfaces:**
- Consumes: nothing.
- Produces: `npm run build` (build + verify), `npm test` (`node --test`), `npm run typecheck` (`tsc --noEmit`), `npm run dev` (`vite build --watch`).

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "opencode-sonmai",
  "version": "0.0.1",
  "type": "module",
  "license": "MIT",
  "files": ["src", "dist"],
  "exports": {
    ".": "./src/index.ts",
    "./gui-experimental": "./dist/gui-experimental.cjs",
    "./rpc": "./src/rpc.ts"
  },
  "scripts": {
    "build": "vite build && node scripts/verify-bundle.mjs",
    "dev": "vite build --watch",
    "test": "node --test \"src/**/*.test.ts\"",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": { "@opencode/plugin": "2.5.0" },
  "peerDependencies": { "effect": "^4.1.0", "solid-js": "^1.9.0" },
  "devDependencies": {
    "solid-js": "^1.9.0",
    "typescript": "^5.0.0",
    "vite": "^7.0.0",
    "vite-plugin-solid": "^2.11.0"
  }
}
```

- [ ] **Step 2: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "jsxImportSource": "solid-js",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "types": ["vite/client"]
  },
  "include": ["src", "scripts", "vite.config.ts"]
}
```

- [ ] **Step 3: Write `vite.config.ts`**

```ts
import { defineConfig } from "vite"
import { gui } from "@opencode/plugin/gui/vite"

export default defineConfig({ plugins: [gui()] })
```

- [ ] **Step 4: Write `src/index.ts`** — the id is the point; the GUI cannot load without it.

```ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "sonmai",
  async setup() {},
})
```

- [ ] **Step 5: Write `src/gui.tsx`** — minimal GUI proving the wiring.

```tsx
import { Plugin, Slot } from "@opencode/plugin/gui"

export default Plugin.define({
  i18n: { en: { loaded: "Sơn Mài loaded" } },
  setup(ctx) {
    ctx.add(Slot, { at: "window.bottom", render: () => <span>{ctx.t("loaded")}</span> })
  },
})
```

- [ ] **Step 6: Write `scripts/verify-bundle.mjs`**

Assert: `dist/gui-experimental.cjs` exists; size < 200000 bytes (an inlined `effect` or Solid blows past it); the text contains `module.exports` (CommonJS); the text does not contain `createRoot` together with `createSignal` as definitions (Solid internals inlined). On any failure print the reason and `process.exit(1)`; on success print `verify-bundle: ok <bytes>`.

- [ ] **Step 7: Install and build**

Run: `npm install`
Then: `npm run build`
Expected: `verify-bundle: ok` with a byte count well under 200000.

- [ ] **Step 8: Load it in the app**

Add the directory to `plugins` in the global `opencode.json`. Open Desktop. Confirm **Settings › Extensions › Plugins** lists `sonmai` as loaded, and the bottom strip shows `Sơn Mài loaded`.

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts scripts src
git commit -m "chore: scaffold sonmai plugin package and build"
```

---

### Task 2: Preset type, defaults, and a parser that never throws

**Files:**
- Create: `src/gui/preset.ts`
- Test: `src/gui/preset.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `type BackgroundMode = "off" | "aurora" | "grain" | "drift"`
  - `type CursorShape = "dot" | "ring" | "cross"`
  - `interface Preset` with the spec's exact JSON fields.
  - `const CURRENT_VERSION = 1`, `const PRESET_MAX_BYTES = 262144`, `const CURSOR_MAX_BYTES = 32768`
  - `const DEFAULT_PRESET: Preset`
  - `type ParseResult = { ok: true; value: Preset; warnings: string[] } | { ok: false; error: string }`
  - `function parsePreset(raw: unknown): ParseResult`
  - `function parsePresetJson(text: string): ParseResult`
  - `function isValidCursorImage(value: string | null): boolean`

- [ ] **Step 1: Write the failing tests**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET, PRESET_MAX_BYTES, isValidCursorImage, parsePresetJson } from "./preset.ts"

test("a minimal document takes defaults for everything omitted", () => {
  const r = parsePresetJson('{"version":1}')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.value, { ...DEFAULT_PRESET, version: 1 })
  assert.deepEqual(r.warnings, [])
})

test("unknown keys are ignored, not fatal", () => {
  const r = parsePresetJson('{"version":1,"nonsense":true}')
  assert.equal(r.ok, true)
})

test("a newer version is refused with a readable message", () => {
  const r = parsePresetJson('{"version":2}')
  assert.equal(r.ok, false)
  if (r.ok) return
  assert.match(r.error, /newer/i)
})

test("a non-object document is refused, never thrown", () => {
  const r = parsePresetJson("[]")
  assert.equal(r.ok, false)
})

test("invalid JSON is refused, never thrown", () => {
  const r = parsePresetJson("not json at all")
  assert.equal(r.ok, false)
  if (r.ok) return
  assert.ok(r.error.length > 0)
})

test("a bad enum falls back to its default and warns", () => {
  const r = parsePresetJson('{"version":1,"effects":{"background":"plasma"}}')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.effects.background, "off")
  assert.ok(r.warnings.some((w) => w.includes("effects.background")))
})

test("numbers are clamped, not trusted", () => {
  const hi = parsePresetJson('{"version":1,"effects":{"intensity":900}}')
  assert.equal(hi.ok, true)
  if (hi.ok) assert.equal(hi.value.effects.intensity, 100)
  const lo = parsePresetJson('{"version":1,"typography":{"scale":0}}')
  assert.equal(lo.ok, true)
  if (lo.ok) assert.equal(lo.value.typography.scale, 0.5)
})

test("a missing version is treated as 1", () => {
  const r = parsePresetJson("{}")
  assert.equal(r.ok, true)
})

test("input over the byte cap is refused without parsing", () => {
  const r = parsePresetJson("x".repeat(PRESET_MAX_BYTES + 1))
  assert.equal(r.ok, false)
  if (r.ok) return
  assert.match(r.error, /large/i)
})

test("cursor payloads must be small images", () => {
  assert.equal(isValidCursorImage(null), true)
  assert.equal(isValidCursorImage("data:image/png;base64,iVBORw0KGgo="), true)
  assert.equal(isValidCursorImage("data:image/svg+xml;base64,PHN2Zz4="), true)
  assert.equal(isValidCursorImage("https://example.com/c.png"), false)
  assert.equal(isValidCursorImage("javascript:alert(1)"), false)
  assert.equal(isValidCursorImage("data:text/html;base64,PHNjcmlwdD4="), false)
  assert.equal(isValidCursorImage("data:image/png;base64," + "A".repeat(40000)), false)
})

test("an invalid cursor image degrades to null with a warning", () => {
  const r = parsePresetJson('{"version":1,"cursor":{"image":"javascript:alert(1)"}}')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.value.cursor.image, null)
  assert.ok(r.warnings.some((w) => w.includes("cursor.image")))
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — cannot find module `./preset.ts`.

- [ ] **Step 3: Implement `src/gui/preset.ts`**

Hand-written validation, no schema library, so tests stay dependency-free and cannot import `effect`. Rules: unknown keys ignored; a wrong-typed known key falls back to its default *and* pushes a warning naming the dotted path; enums fall back with a warning; `intensity` clamps 0–100; `scale` clamps 0.5–2; `version > CURRENT_VERSION` returns `ok: false` with an error containing `newer`; a missing or non-positive-integer version is treated as `1`; text over `PRESET_MAX_BYTES` is refused with an error containing `large`.

`isValidCursorImage` accepts `null`, or a string matching `^data:image/(png|svg\+xml|webp);base64,[A-Za-z0-9+/=]+$` whose length is at most `CURSOR_MAX_BYTES`.

- [ ] **Step 4: Run to verify pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/gui/preset.ts src/gui/preset.test.ts
git commit -m "feat: preset schema, defaults, non-throwing parser, cursor guard"
```

---

### Task 3: Five curated themes, with a test that enforces contrast

**Files:**
- Create: `src/gui/themes/{lacquer,ink,jade,cinnabar,mist}.json`
- Create: `src/gui/theme.ts`
- Test: `src/gui/theme.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `interface ThemeFile { name: string; id: string; light: ThemeVariant; dark: ThemeVariant }` (`ThemeVariant` imported as a type from `@opencode/plugin/gui`); `const CURATED: readonly ThemeFile[]`; `function themeKey(id: string): string`; `function contrastRatio(a: string, b: string): number`.

- [ ] **Step 1: Write the failing tests**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { CURATED, contrastRatio, themeKey } from "./theme.ts"

test("every theme is valid in the app's format", () => {
  for (const t of CURATED) {
    assert.ok(t.name.startsWith("Sơn Mài · "), t.id)
    assert.match(t.id, /^[a-z0-9-]+$/)
    for (const mode of ["light", "dark"] as const) {
      const v = t[mode]
      const hasPalette = "palette" in v && v.palette !== undefined
      const hasSeeds = "seeds" in v && v.seeds !== undefined
      assert.ok(hasPalette !== hasSeeds, `${t.id}/${mode} must use exactly one of palette or seeds`)
      if (hasPalette) {
        for (const k of ["neutral", "ink", "primary", "success", "warning", "error", "info"] as const) {
          assert.match(v.palette[k], /^#[0-9a-fA-F]{6}$/)
        }
      }
    }
  }
})

test("body text meets AA in both modes of every theme", () => {
  for (const t of CURATED) {
    for (const mode of ["light", "dark"] as const) {
      const v = t[mode]
      assert.ok("palette" in v && v.palette)
      assert.ok(contrastRatio(v.palette.neutral, v.palette.ink) >= 4.5, `${t.id}/${mode} below 4.5:1`)
    }
  }
})

test("contrastRatio is correct on known values", () => {
  assert.equal(contrastRatio("#000000", "#ffffff"), 21)
  assert.equal(contrastRatio("#ffffff", "#ffffff"), 1)
})

test("ids are unique and keys are namespaced", () => {
  assert.equal(new Set(CURATED.map((t) => t.id)).size, 5)
  assert.equal(themeKey("ink"), "sonmai:ink")
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `theme.ts`**

`contrastRatio` is WCAG relative luminance over sRGB, rounded to two decimals. `themeKey(id)` is `` `sonmai:${id}` ``. `CURATED` re-exports the five JSON files.

- [ ] **Step 4: Author the five theme files**

Each: `name` (`Sơn Mài · <Vietnamese word>`), `id`, and `light`/`dark`, each with a 7-colour `palette`, plus `overrides` only where derivation is wrong. Themes are named for materials: `lacquer` (gold on charcoal), `ink`, `jade`, `cinnabar`, `mist`. Constraint: Step 1's contrast test must pass for all ten variants.

- [ ] **Step 5: Run to verify pass**

Run: `npm test`
Expected: PASS. If a theme fails contrast, adjust its palette — do not lower the threshold.

- [ ] **Step 6: Commit**

```bash
git add src/gui/themes src/gui/theme.ts src/gui/theme.test.ts
git commit -m "feat: five curated themes with a contrast gate"
```

---

### Task 4: Read the app's selected theme, read-only

**Files:**
- Modify: `src/gui/theme.ts`
- Test: `src/gui/theme.test.ts`

**Interfaces:**
- Consumes: `themeKey`.
- Produces: `function readSelectedTheme(doc: Pick<Document, "documentElement">, storage: Pick<Storage, "getItem"> | null): string | null`.

- [ ] **Step 1: Write the failing tests**

```ts
function fakeDoc(attrs: Record<string, string> = {}, throwOnRead = false) {
  return {
    documentElement: {
      getAttribute(name: string) {
        if (throwOnRead) throw new Error("boom")
        return attrs[name] ?? null
      },
    },
  } as unknown as Document
}

function fakeStorage(values: Record<string, string>, throwOnRead = false) {
  const writes: string[] = []
  return {
    writes,
    storage: {
      getItem(key: string) {
        if (throwOnRead) throw new Error("boom")
        return values[key] ?? null
      },
      setItem(key: string) {
        writes.push(key)
      },
    } as unknown as Storage,
  }
}

test("the app's own key wins when readable", () => {
  const s = fakeStorage({ "opencode-theme-id": "sonmai:ink" })
  assert.equal(readSelectedTheme(fakeDoc(), s.storage), "sonmai:ink")
  assert.deepEqual(s.writes, [])
})

test("a theme that is not ours reads as null", () => {
  const s = fakeStorage({ "opencode-theme-id": "tokyonight" })
  assert.equal(readSelectedTheme(fakeDoc(), s.storage), null)
})

test("storage that throws falls through to the DOM", () => {
  const s = fakeStorage({}, true)
  assert.equal(readSelectedTheme(fakeDoc({ "data-theme": "sonmai:jade" }), s.storage), "sonmai:jade")
})

test("nothing readable at all is null, never a throw", () => {
  assert.equal(readSelectedTheme(fakeDoc(), null), null)
})

test("a DOM read failure still returns null", () => {
  const s = fakeStorage({})
  assert.equal(readSelectedTheme(fakeDoc({}, true), s.storage), null)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 3: Implement `readSelectedTheme`**

Order: `storage?.getItem("opencode-theme-id")` in `try/catch`; else `doc.documentElement.getAttribute("data-theme")` in `try/catch`; else `null`. Return the value only when it starts with `sonmai:`. Never call `setItem`.

- [ ] **Step 4: Run to verify pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/gui/theme.ts src/gui/theme.test.ts
git commit -m "feat: read the app's selected theme, read-only"
```

---

### Task 5: Preset store, `composeCss`, and the settings page shell

Every later section needs a `preset` and an `onChange`, so the store lands before the sections. `composeCss` starts with no generators and gains one per feature task, so each task's build stays green.

**Files:**
- Create: `src/gui/compose.ts`
- Create: `src/gui/settings/page.tsx`
- Create: `src/gui/definition.ts`
- Create: `src/gui/i18n/en.ts` (starter keys only; Task 15 completes it)
- Modify: `src/gui.tsx`
- Test: `src/gui/compose.test.ts`

**Interfaces:**
- Consumes: `Preset`, `DEFAULT_PRESET`.
- Produces:
  - `function composeCss(preset: Preset, deps: { reduced: boolean }): string`
  - `function applyPreset(prev: Preset, patch: Partial<Preset>): Preset`
  - `const PresetSchema` (`effect` `Schema.Struct`)
  - `export const definition = Plugin.define({ stores: { preset: Store.global(PresetSchema, DEFAULT_PRESET) }, i18n: { en } })`
  - `export const en: Record<string, string>` — created here with just `{ title: "Sơn Mài" }` so `ctx.t` works from the start; Task 15 fills it out and adds `vi`.

- [ ] **Step 1: Write the failing tests**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET } from "./preset.ts"
import { applyPreset, composeCss } from "./compose.ts"

test("an all-defaults preset emits nothing", () => {
  assert.equal(composeCss(DEFAULT_PRESET, { reduced: false }), "")
})

test("applyPreset merges one level deep and leaves the rest alone", () => {
  const next = applyPreset(DEFAULT_PRESET, {
    typography: { ...DEFAULT_PRESET.typography, scale: 1.2 },
  })
  assert.equal(next.typography.scale, 1.2)
  assert.equal(next.effects, DEFAULT_PRESET.effects)
})

test("applyPreset returns a new object and mutates nothing", () => {
  const snapshot = JSON.stringify(DEFAULT_PRESET)
  applyPreset(DEFAULT_PRESET, { effects: { ...DEFAULT_PRESET.effects, intensity: 10 } })
  assert.equal(JSON.stringify(DEFAULT_PRESET), snapshot)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `compose.ts`**

`applyPreset` returns `{ ...prev, ...patch }` with nested objects merged one level. `composeCss` joins the outputs of its generator list with `"\n"`, skipping empty strings; today the list is empty, so it returns `""`. Leave a single `generators(preset, deps)` array so later tasks append to it in one place.

- [ ] **Step 4: Write `definition.ts` and the page**

`definition.ts` builds `PresetSchema` with `effect`'s `Schema` (one `Struct` mirroring `Preset`) and exports `definition`. `page.tsx` renders `ui.SettingsLayout` with `ctx.t("title")` and an empty `ui.SettingsSection` for now, reading `ctx.stores.preset.value` and exposing `onChange: (patch) => ctx.stores.preset.update((draft) => void Object.assign(draft, applyPreset(draft as Preset, patch)))`.

- [ ] **Step 5: Wire `gui.tsx`**

`export default Plugin.define({ ...definition, setup })`, with `setup` doing `ctx.add(SettingsPage, { id: "sonmai", icon: "appearance", get title() { return ctx.t("title") }, get entries() { return [] }, render: () => <Page /> })`, plus the reactive Style emission:

```ts
ctx.add(Style, () => composeCss(ctx.stores.preset.value, { reduced: false }))
```

and the `data-sonmai` attribute on `document.documentElement`, removed in the returned cleanup. `reduced` is wired to `readMotion` in Task 10.

- [ ] **Step 6: Run tests, build, typecheck**

Run: `npm test` && `npm run build` && `npm run typecheck`
Expected: all pass; in the app the Sơn Mài settings page opens and shows its header.

- [ ] **Step 7: Commit**

```bash
git add src/gui/compose.ts src/gui/compose.test.ts src/gui/settings/page.tsx src/gui/definition.ts src/gui.tsx
git commit -m "feat: persisted preset store and settings page shell"
```

---

### Task 6: Theme section and registration

**Files:**
- Create: `src/gui/settings/theme-section.tsx`
- Modify: `src/gui.tsx`, `src/gui/settings/page.tsx`

**Interfaces:**
- Consumes: `CURATED`, `themeKey`, `readSelectedTheme`.
- Produces: `export function ThemeSection(): JSX.Element`.

- [ ] **Step 1: Build the section**

One `ui.SettingsRow` per curated theme: name, a two-tone swatch built from `light.palette.neutral` and `dark.palette.neutral`, and a `ui.Icon name="check"` on the selected one. Selection comes from `readSelectedTheme(document, safeStorage())`, re-read when `ctx.appearance.mode()` changes. `safeStorage()` returns `window.localStorage` or `null` inside `try/catch`. A footer row holds a `ui.Button` calling `ctx.layout.settings("appearance")` and copy naming the manual step.

- [ ] **Step 2: Register the themes**

In `setup`: `for (const t of CURATED) ctx.add(Theme, t)`.

- [ ] **Step 3: Add the section to the page**

Render `<ThemeSection />` in the page's section list.

- [ ] **Step 4: Build, look, typecheck**

Run: `npm run build` && `npm run typecheck`. In the app: **Settings › Appearance › Theme** lists five `Sơn Mài · …` entries alphabetically together; selecting one recolours the window; the Theme section ticks it.

- [ ] **Step 5: Commit**

```bash
git add src/gui/settings/theme-section.tsx src/gui.tsx src/gui/settings/page.tsx
git commit -m "feat: register curated themes and add the theme section"
```

---

### Task 7: Typography CSS with the injection guard (Review Focus 3)

**Files:**
- Create: `src/gui/css/sanitize.ts`, `src/gui/css/typography.ts`
- Modify: `src/gui/compose.ts`
- Test: `src/gui/css/sanitize.test.ts`, `src/gui/css/typography.test.ts`

**Interfaces:**
- Consumes: `Preset`.
- Produces: `function cssFontStack(value: string): string | null`; `function typographyCss(p: Preset): string`.

- [ ] **Step 1: Write the failing sanitizer tests**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { cssFontStack } from "./sanitize.ts"

test("accepts a normal CSS font stack verbatim", () => {
  assert.equal(cssFontStack('"Be Vietnam Pro", sans-serif'), '"Be Vietnam Pro", sans-serif')
  assert.equal(cssFontStack("JetBrains Mono, monospace"), "JetBrains Mono, monospace")
})

test("rejects anything that could leave the declaration", () => {
  for (const bad of ["x; } body { display: none }", "url(evil)", "", "   ", "Fira Code<script>", "a\\b", "x\n{}"]) {
    assert.equal(cssFontStack(bad), null, JSON.stringify(bad))
  }
})
```

- [ ] **Step 2: Write the failing generator tests**

```ts
import { DEFAULT_PRESET } from "../preset.ts"
import { typographyCss } from "./typography.ts"

const withTypography = (t: Partial<typeof DEFAULT_PRESET.typography>) => ({
  ...DEFAULT_PRESET,
  typography: { ...DEFAULT_PRESET.typography, ...t },
})

test("an all-defaults preset emits nothing", () => {
  assert.equal(typographyCss(DEFAULT_PRESET), "")
})

test("weights land on the root", () => {
  const css = typographyCss(withTypography({ weight: 530 }))
  assert.match(css, /:root:root/)
  assert.match(css, /--font-weight-regular:\s*530/)
})

test("line height emits no !important", () => {
  const css = typographyCss(withTypography({ lineHeight: 1.6 }))
  assert.match(css, /--line-height-base:/)
  assert.equal(css.includes("!important"), false)
})

test("scale is applied to the app's own base size", () => {
  assert.match(typographyCss(withTypography({ scale: 1.15 })), /--font-size-base:\s*16\.1px/)
  assert.equal(typographyCss(withTypography({ scale: 1 })).includes("--font-size-"), false)
})

test("font families are emitted only when set, and always !important", () => {
  assert.match(
    typographyCss(withTypography({ uiFont: '"Be Vietnam Pro", sans-serif' })),
    /--font-family-sans:\s*"Be Vietnam Pro", sans-serif\s*!important/,
  )
  assert.match(
    typographyCss(withTypography({ codeFont: '"JetBrains Mono", monospace' })),
    /--font-family-mono:\s*"JetBrains Mono", monospace\s*!important/,
  )
})

test("a hostile font value emits no font-family declaration at all", () => {
  const css = typographyCss(withTypography({ uiFont: "x; } body { display: none }" }))
  assert.equal(css.includes("body"), false)
  assert.equal(css.includes("--font-family-sans"), false)
})
```

- [ ] **Step 3: Run to verify both fail**

Run: `npm test`
Expected: FAIL — modules not found.

- [ ] **Step 4: Implement `sanitize.ts`**

Reject any value containing `;`, `{`, `}`, `(`, `)`, `<`, `>`, `@`, `\`, or a newline. Otherwise return it trimmed.

- [ ] **Step 5: Implement `typography.ts`**

Emit one `:root:root { … }` block. Font families only when the field is non-null **and** `cssFontStack` accepts it, always with `!important`. Weights, line-height, letter-spacing when non-null. `--font-size-base`/`-small`/`-large`/`-x-large` only when `scale !== 1`, from the app's bases 14/13/16/20 times `scale`, one decimal. Return `""` when nothing is emitted.

- [ ] **Step 6: Add it to `composeCss` and run**

Append `typographyCss(preset)` to the generator list. Add to `compose.test.ts`:

```ts
test("a hostile font cannot escape into another rule", () => {
  const hostile = applyPreset(DEFAULT_PRESET, {
    typography: { ...DEFAULT_PRESET.typography, uiFont: "x; } body { display:none }" },
  })
  assert.equal(composeCss(hostile, { reduced: false }), composeCss(DEFAULT_PRESET, { reduced: false }))
})
```

Run: `npm test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/gui/css src/gui/compose.ts src/gui/compose.test.ts
git commit -m "feat: typography CSS with a font-stack injection guard"
```

---

### Task 8: Font catalog and filtering

**Files:**
- Create: `src/gui/fonts.ts`
- Test: `src/gui/fonts.test.ts`

**Interfaces:**
- Consumes: `cssFontStack`.
- Produces: `interface FontEntry { id: string; label: string; stack: string; role: "ui" | "code" | "terminal"; vietnamese: boolean; mono: boolean; note: string }`; `const FONTS: readonly FontEntry[]`; `interface FontFilter { vietnamese: boolean; mono: boolean; query: string }`; `function filterFonts(fonts: readonly FontEntry[], filter: FontFilter): FontEntry[]`; `const VI_SAMPLE` (the Vietnamese sample string from Global Constraints); `const CODE_SAMPLE` (`const answer = 42 // tổng của 6 và 7`).

- [ ] **Step 1: Write the failing tests**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { FONTS, filterFonts } from "./fonts.ts"
import { cssFontStack } from "./css/sanitize.ts"

const NONE: import("./fonts.ts").FontFilter = { vietnamese: false, mono: false, query: "" }

test("no filter returns everything in declaration order", () => {
  assert.deepEqual(filterFonts(FONTS, NONE), [...FONTS])
})

test("the Vietnamese chip keeps only covered fonts", () => {
  const got = filterFonts(FONTS, { ...NONE, vietnamese: true })
  assert.ok(got.length > 0)
  assert.ok(got.every((f) => f.vietnamese))
})

test("the mono chip keeps only monospace families", () => {
  assert.ok(filterFonts(FONTS, { ...NONE, mono: true }).every((f) => f.mono))
})

test("the query matches label and stack, case-insensitively", () => {
  const got = filterFonts(FONTS, { ...NONE, query: "MONO" })
  assert.ok(got.every((f) => `${f.label} ${f.stack}`.toLowerCase().includes("mono")))
})

test("chips combine as AND", () => {
  assert.ok(filterFonts(FONTS, { ...NONE, vietnamese: true, mono: true }).every((f) => f.vietnamese && f.mono))
})

test("the catalog is well formed and CSS-safe", () => {
  assert.equal(new Set(FONTS.map((f) => f.id)).size, FONTS.length)
  for (const role of ["ui", "code", "terminal"] as const) assert.ok(FONTS.some((f) => f.role === role))
  for (const f of FONTS) assert.notEqual(cssFontStack(f.stack), null, `${f.id} stack is not CSS-safe`)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 3: Implement `filterFonts` and author `FONTS`**

Filtering is a plain AND. The catalog covers at least: UI candidates (`Inter`, `Be Vietnam Pro`, the system stack), code candidates (`JetBrains Mono`, `Fira Code`, `Cascadia Code`, `IBM Plex Mono`, `Source Code Pro`), and terminal candidates. Set `vietnamese: true` only for families verified against the Step-0 sample; say what each is good for in `note`.

- [ ] **Step 4: Run to verify pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/gui/fonts.ts src/gui/fonts.test.ts
git commit -m "feat: curated font catalog with language and role filters"
```

---

### Task 9: Typography section — catalog, preview, apply switch

**Files:**
- Create: `src/gui/settings/typography-section.tsx`
- Modify: `src/gui/settings/page.tsx`

**Interfaces:**
- Consumes: `FONTS`, `filterFonts`, `Preset`.
- Produces: `export function TypographySection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }): JSX.Element`. It imports `VI_SAMPLE` and `CODE_SAMPLE` from `fonts.ts` rather than re-typing the sample strings.

- [ ] **Step 1: Build the catalog**

Three groups by role. Each entry renders its label, its stack in small mono text, `VI_SAMPLE` and `CODE_SAMPLE` with `style={{ "font-family": f.stack }}`. Filter chips are `ui.Switch`es bound to a local `FontFilter` signal, plus a `ui.TextInput` for `query`.

- [ ] **Step 2: Add the apply switch, UI and code roles only**

A `ui.Switch` labelled `ctx.t("typography.manage")`. On: set `typography.uiFont`/`codeFont` to the chosen stack and call `onChange`. Off: set it to `null`. While on, a muted line reads `ctx.t("typography.managingNote")`. The terminal role renders the copy button and **no** switch.

- [ ] **Step 3: Add numeric controls**

Rows for weight (400–700, step 10), line height (1.2–1.8, step 0.05), letter spacing (−0.02–0.05 em), size scale (0.85–1.3). Each has a "system" position writing `null` (and `1` for scale). Any change calls `onChange`.

- [ ] **Step 4: Copy helper**

`copyFontStack` uses `ctx.system.copy`, then `ctx.ui.toast.show` with `ctx.t("typography.copied")` naming Settings › General.

- [ ] **Step 5: Build, look, typecheck**

Run: `npm run build` && `npm run typecheck`. In the app: the catalog lists fonts, the Vietnamese chip narrows it, previews show diacritics, and the UI switch changes the interface font immediately.

- [ ] **Step 6: Commit**

```bash
git add src/gui/settings/typography-section.tsx src/gui/settings/page.tsx
git commit -m "feat: typography catalog, preview, and opt-in font override"
```

---

### Task 10: Motion reader and effects CSS (Review Focus 5)

**Files:**
- Create: `src/gui/motion.ts`, `src/gui/css/effects.ts`
- Modify: `src/gui/compose.ts`, `src/gui.tsx`
- Test: `src/gui/motion.test.ts`, `src/gui/css/effects.test.ts`

**Interfaces:**
- Consumes: `Preset`.
- Produces: `function readMotion(doc: Pick<Document, "documentElement">, matchMedia: (q: string) => { matches: boolean }): boolean` (`true` = reduced); `function effectsCss(p: Preset, reduced: boolean): string`.

- [ ] **Step 1: Write the failing motion tests**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { readMotion } from "./motion.ts"

const doc = (attrs: Record<string, string> = {}, throwOnRead = false) =>
  ({
    documentElement: {
      getAttribute(n: string) {
        if (throwOnRead) throw new Error("boom")
        return attrs[n] ?? null
      },
    },
  }) as unknown as Document

const mm = (matches: boolean) => () => ({ matches })

test("the app's explicit reduce wins", () => {
  assert.equal(readMotion(doc({ "data-motion": "reduce" }), mm(false)), true)
})

test("the app's explicit full wins over an OS that asks for reduce", () => {
  assert.equal(readMotion(doc({ "data-motion": "full" }), mm(true)), false)
})

test("with no attribute, the OS preference decides", () => {
  assert.equal(readMotion(doc(), mm(true)), true)
  assert.equal(readMotion(doc(), mm(false)), false)
})

test("a read failure is not reduced, and never throws", () => {
  assert.equal(readMotion(doc({}, true), mm(false)), false)
})
```

- [ ] **Step 2: Write the failing effects tests**

```ts
import { DEFAULT_PRESET } from "../preset.ts"
import { effectsCss } from "./effects.ts"

const on = (e: Partial<typeof DEFAULT_PRESET.effects>) => ({
  ...DEFAULT_PRESET,
  effects: { ...DEFAULT_PRESET.effects, enabled: true, ...e },
})

test("a disabled preset emits nothing", () => {
  assert.equal(effectsCss(DEFAULT_PRESET, false), "")
})

test("every effect off emits nothing", () => {
  const p = on({ background: "off", hover: false, entrance: false, panel: false })
  assert.equal(effectsCss(p, false), "")
})

test("intensity zero emits no animation", () => {
  assert.equal(effectsCss(on({ intensity: 0, background: "aurora" }), false).includes("animation:"), false)
})

test("an enabled background emits keyframes and an animation", () => {
  const css = effectsCss(on({ background: "aurora" }), false)
  assert.match(css, /@keyframes sonmai-aurora/)
  assert.match(css, /animation:/)
})

test("only the chosen effects appear", () => {
  assert.equal(effectsCss(on({ background: "off", entrance: false }), false).includes(":hover"), false)
  assert.equal(effectsCss(on({ entrance: false }), false).includes("sonmai-enter"), false)
  assert.match(effectsCss(on({ entrance: true }), false), /sonmai-enter/)
})

test("reduced motion adds a neutraliser and changes nothing else that matters", () => {
  const css = effectsCss(on({ background: "aurora" }), true)
  assert.match(css, /:root\[data-motion=reduce\]/)
  assert.match(css, /animation:\s*none\s*!important/)
})

test("our rules cannot leak outside the plugin's own attribute", () => {
  const css = effectsCss(on({ background: "aurora" }), false)
  assert.ok(css.split(":root:root").length > 1)
})
```

- [ ] **Step 3: Run to verify failure**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 4: Implement `motion.ts`**

Read `documentElement.getAttribute("data-motion")` in `try/catch`; `"reduce"` → true, `"full"` → false; else `matchMedia("(prefers-reduced-motion: reduce)").matches` in `try/catch`; a throw anywhere returns false.

- [ ] **Step 5: Implement `effects.ts`**

Return `""` when `!enabled`, or `intensity === 0`, or every effect is off. Otherwise emit: (a) a `:root:root` block with `--sonmai-intensity: <intensity / 100>`; (b) `@keyframes` for the chosen background only; (c) effect rules anchored on `:root[data-sonmai] [data-component=…]`; (d) when `reduced`, a final `:root[data-motion=reduce] …{ animation: none !important }` neutraliser for the selectors used. Durations and amplitudes multiply by `var(--sonmai-intensity)`.

- [ ] **Step 6: Wire it in, and run**

Append `effectsCss(preset, deps.reduced)` to `composeCss`'s generator list. In `gui.tsx`, change the Style call to pass `reduced: readMotion(document, (q) => window.matchMedia(q))`. Add to `compose.test.ts`:

```ts
test("order is typography, then effects", () => {
  const p = applyPreset(DEFAULT_PRESET, {
    typography: { ...DEFAULT_PRESET.typography, weight: 530 },
    effects: { ...DEFAULT_PRESET.effects, enabled: true, background: "aurora" },
  })
  const css = composeCss(p, { reduced: false })
  assert.ok(css.indexOf("--font-weight-regular") < css.indexOf("@keyframes"))
})
```

Run: `npm test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/gui/motion.ts src/gui/css/effects.ts src/gui/motion.test.ts src/gui/css/effects.test.ts src/gui/compose.ts src/gui/compose.test.ts src/gui.tsx
git commit -m "feat: effects CSS gated on the app's resolved motion setting"
```

---

### Task 11: Effects section UI

**Files:**
- Create: `src/gui/settings/effects-section.tsx`
- Modify: `src/gui/settings/page.tsx`

**Interfaces:**
- Consumes: `readMotion`, `Preset`.
- Produces: `export function EffectsSection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }): JSX.Element`.

- [ ] **Step 1: Build the section**

Master `ui.Switch` on `effects.enabled`; `ui.Select` for `background` (`off`/`aurora`/`grain`/`drift`); switches for `hover`, `entrance`, `panel`; an intensity slider 0–100 showing its value. A muted footer states that motion follows the app's **Reduce motion** setting and that Sơn Mài has no switch of its own.

- [ ] **Step 2: Show the resolved state honestly**

When `readMotion(document, (q) => window.matchMedia(q))` is true, render `ctx.t("effects.reducedActive")` and disable the intensity slider, leaving the switches enabled.

- [ ] **Step 3: Build, look, typecheck**

Run: `npm run build` && `npm run typecheck`. In the app: master off removes every animation; intensity 0 does the same; setting the app's **Reduce motion** to On stops motion while the preset still reads enabled.

- [ ] **Step 4: Commit**

```bash
git add src/gui/settings/effects-section.tsx src/gui/settings/page.tsx
git commit -m "feat: effects section"
```

---

### Task 12: Cursor CSS and the pointer layer (Review Focus 4)

**Files:**
- Create: `src/gui/css/cursor.ts`, `src/gui/pointer.ts`
- Modify: `src/gui/compose.ts`, `src/gui.tsx`
- Test: `src/gui/css/cursor.test.ts`, `src/gui/pointer.test.ts`

**Interfaces:**
- Consumes: `Preset`, `isValidCursorImage`.
- Produces: `const TRAIL_MAX = 12`; `function trailCount(p: Preset): number`; `function cursorCss(p: Preset): string`; `function generateCursorSvg(shape: CursorShape, color: string): string`; `function createPointerLayer(opts: { root: HTMLElement; raf: (cb: () => void) => number; cancel: (id: number) => void }): { start(): void; stop(): void; dispose(): void }`.

- [ ] **Step 1: Write the failing cursor tests**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_PRESET } from "../preset.ts"
import { TRAIL_MAX, cursorCss, generateCursorSvg, trailCount } from "./cursor.ts"

const withCursor = (c: Partial<typeof DEFAULT_PRESET.cursor>) => ({
  ...DEFAULT_PRESET,
  cursor: { ...DEFAULT_PRESET.cursor, ...c },
})

test("no cursor options emit nothing", () => {
  assert.equal(cursorCss(DEFAULT_PRESET), "")
})

test("a valid custom image becomes a cursor declaration", () => {
  const css = cursorCss(withCursor({ image: "data:image/png;base64,iVBORw0KGgo=" }))
  assert.match(css, /cursor:\s*url\("data:image\/png;base64,iVBORw0KGgo="\)\s*4 4,\s*auto/)
})

test("an invalid image emits no cursor declaration", () => {
  assert.equal(cursorCss(withCursor({ image: "javascript:alert(1)" })).includes("cursor:"), false)
})

test("the pointer light emits non-interactive styling", () => {
  const css = cursorCss(withCursor({ light: true }))
  assert.match(css, /--sonmai-pointer-x/)
  assert.match(css, /pointer-events:\s*none/)
})

test("trail count is clamped", () => {
  assert.equal(trailCount(withCursor({ trail: false, trailCount: 8 })), 0)
  assert.equal(trailCount(withCursor({ trail: true, trailCount: 8 })), 8)
  assert.equal(trailCount(withCursor({ trail: true, trailCount: 99 })), TRAIL_MAX)
})

test("generated artwork is a base64 SVG data URI", () => {
  const uri = generateCursorSvg("dot", "#ff0000")
  assert.match(uri, /^data:image\/svg\+xml;base64,/)
  const decoded = atob(uri.split(",")[1]!)
  assert.match(decoded, /<svg/)
})
```

- [ ] **Step 2: Write the failing pointer tests**

```ts
function harness() {
  const appended: unknown[] = []
  const removed: unknown[] = []
  const listeners: string[] = []
  const root = {
    append: (el: unknown) => appended.push(el),
    remove: (el: unknown) => removed.push(el),
    addEventListener: (t: string) => listeners.push(`+${t}`),
    removeEventListener: (t: string) => listeners.push(`-${t}`),
    style: { setProperty: () => {} },
  } as unknown as HTMLElement
  const frames: (() => void)[] = []
  const raf = (cb: () => void) => frames.push(cb) as unknown as number
  return { root, appended, removed, listeners, frames, raf, cancel: () => {} }
}

test("start attaches one listener and appends one layer", () => {
  const h = harness()
  const p = createPointerLayer({ root: h.root, raf: h.raf, cancel: h.cancel })
  p.start()
  assert.deepEqual(h.listeners, ["+pointermove"])
  assert.equal(h.appended.length, 1)
})

test("start twice does not double-attach", () => {
  const h = harness()
  const p = createPointerLayer({ root: h.root, raf: h.raf, cancel: h.cancel })
  p.start()
  p.start()
  assert.deepEqual(h.listeners, ["+pointermove"])
})

test("stop removes the listener and leaves the element", () => {
  const h = harness()
  const p = createPointerLayer({ root: h.root, raf: h.raf, cancel: h.cancel })
  p.start()
  p.stop()
  assert.deepEqual(h.listeners, ["+pointermove", "-pointermove"])
  assert.equal(h.removed.length, 0)
})

test("dispose removes the element too", () => {
  const h = harness()
  const p = createPointerLayer({ root: h.root, raf: h.raf, cancel: h.cancel })
  p.start()
  p.dispose()
  assert.equal(h.removed.length, 1)
})
```

- [ ] **Step 3: Run to verify failure**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 4: Implement `cursor.ts`**

`generateCursorSvg` returns a base64 data URI. Use a tiny local encoder (`btoa(unescape(encodeURIComponent(svg)))` is not safe for Unicode; write a 12-line UTF-8 → base64 function in the module) rather than `Buffer`, which the window does not have. `cursorCss` emits, under `:root:root`, a `--sonmai-cursor` property and a `cursor:` declaration only when `isValidCursorImage` accepts the value; `null` uses `generateCursorSvg`. Pointer-layer styles (`position: fixed`, `pointer-events: none`, reading `--sonmai-pointer-x`/`-y`) and trail rules appear only when `light`/`trail` are on.

- [ ] **Step 5: Implement `pointer.ts`**

One `pointermove` listener storing the last coordinates; one `raf` per burst writing the two custom properties and offsetting trail nodes. `stop()` removes the listener and cancels a pending frame. Nothing runs before `start()`.

- [ ] **Step 6: Wire it in, and run**

Append `cursorCss(preset)` as the last generator. Start and stop the pointer layer in a reactive scope in `setup`, driven by `preset.cursor.light || preset.cursor.trail`. Add the ordering assertion:

```ts
test("order is typography, then effects, then cursor", () => {
  const p = applyPreset(DEFAULT_PRESET, {
    typography: { ...DEFAULT_PRESET.typography, weight: 530 },
    effects: { ...DEFAULT_PRESET.effects, enabled: true, background: "aurora" },
    cursor: { ...DEFAULT_PRESET.cursor, light: true },
  })
  const css = composeCss(p, { reduced: false })
  assert.ok(css.indexOf("--font-weight-regular") < css.indexOf("@keyframes"))
  assert.ok(css.indexOf("@keyframes") < css.indexOf("--sonmai-pointer-x"))
})
```

Run: `npm test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/gui/css/cursor.ts src/gui/pointer.ts src/gui/css/cursor.test.ts src/gui/pointer.test.ts src/gui/compose.ts src/gui/compose.test.ts src/gui.tsx
git commit -m "feat: cursor CSS, generated artwork, and a coalesced pointer layer"
```

---

### Task 13: `readFile` RPC and the preset export/import section

The cursor upload needs this RPC, so it lands first.

**Files:**
- Create: `src/rpc.ts`, `src/server/read-file.ts`
- Modify: `src/index.ts`
- Create: `src/gui/settings/preset-section.tsx`
- Modify: `src/gui/settings/page.tsx`
- Test: `src/server/read-file.test.ts`

**Interfaces:**
- Consumes: `parsePresetJson`, `PRESET_MAX_BYTES`.
- Produces: `const Sonmai = Rpc.define({...})`; `type ReadFileInput = { path: string; maxBytes: number }`; `type ReadFileOutput = { dataBase64: string; bytes: number }`; `function checkReadFile(input: unknown, stat: { size: number; isFile: boolean }): { ok: true; path: string; maxBytes: number } | { ok: false; reason: "bad_input" | "not_file" | "too_large" }`; `export function PresetSection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }): JSX.Element`.

- [ ] **Step 1: Write the failing guard tests**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { checkReadFile } from "./read-file.ts"
import { PRESET_MAX_BYTES } from "../gui/preset.ts"

const file = { size: 10, isFile: true }

test("a normal request is accepted", () => {
  assert.deepEqual(checkReadFile({ path: "C:\\a.json", maxBytes: 1024 }, file), {
    ok: true, path: "C:\\a.json", maxBytes: 1024,
  })
})

test("an empty path is bad input", () => {
  assert.equal(checkReadFile({ path: "", maxBytes: 1024 }, file).ok, false)
})

test("a non-positive maxBytes is bad input", () => {
  assert.equal(checkReadFile({ path: "C:\\a.json", maxBytes: 0 }, file).ok, false)
})

test("a directory is not a file", () => {
  const r = checkReadFile({ path: "C:\\a", maxBytes: 1024 }, { size: 10, isFile: false })
  assert.deepEqual(r, { ok: false, reason: "not_file" })
})

test("a file larger than maxBytes is refused", () => {
  assert.deepEqual(checkReadFile({ path: "C:\\a", maxBytes: 1024 }, { size: 999999, isFile: true }), {
    ok: false, reason: "too_large",
  })
})

test("maxBytes above the preset cap is bad input, so this cannot read arbitrary files", () => {
  assert.equal(checkReadFile({ path: "C:\\a", maxBytes: PRESET_MAX_BYTES + 1 }, file).ok, false)
})

test("a non-object input is bad input, never a throw", () => {
  assert.equal(checkReadFile(null, file).ok, false)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 3: Implement the guard and the RPC**

`read-file.ts` holds only `checkReadFile` — no `fs`, so it is testable. `src/index.ts` registers `Sonmai` in `setup`: validate with `checkReadFile` after `stat`, return `context.error("too_large", …)` on oversize, else `readFile` and base64. `rpc.ts` declares the input/output JSON Schemas and the `too_large` error.

- [ ] **Step 4: Build the preset section**

Rows: **Export** → `ctx.system.save({ name: "sonmai-preset.json", content: JSON.stringify(preset, null, 2) })`. **Import** → `ctx.desktop.pick({ extensions: ["json"] })`, RPC, `parsePresetJson`, then a summary of what would change with an Apply button calling `onChange`. When `preset.recommends.theme` is set and not selected, a row offering the Appearance deep-link. On web (`ctx.desktop` undefined) Import shows a `ui.TextInput` for pasted JSON instead.

- [ ] **Step 5: Run tests, build, typecheck**

Run: `npm test` && `npm run build` && `npm run typecheck`

- [ ] **Step 6: Manual round trip**

Export a preset, change three settings, import the file: the summary lists exactly those three changes and Apply restores them. Then import `"version": 2`: a readable refusal, nothing changed.

- [ ] **Step 7: Commit**

```bash
git add src/rpc.ts src/server src/index.ts src/gui/settings/preset-section.tsx src/gui/settings/page.tsx
git commit -m "feat: size-capped readFile RPC and preset export/import"
```

---

### Task 14: Cursor section with upload and resize

**Files:**
- Create: `src/gui/settings/cursor-section.tsx`, `src/gui/settings/cursor-upload.ts`
- Modify: `src/gui/settings/page.tsx`
- Test: `src/gui/settings/cursor-upload.test.ts`

**Interfaces:**
- Consumes: `ctx.desktop.pick`, the `Sonmai` RPC, `CURSOR_MAX_BYTES`, `TRAIL_MAX`.
- Produces: `async function resizeCursor(source: { naturalWidth: number; naturalHeight: number; drawTo: (ctx: unknown, w: number, h: number) => void }, encode: (w: number, h: number) => string): Promise<string | null>`; `export function CursorSection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }): JSX.Element`.

- [ ] **Step 1: Write the failing resize tests**

The function takes injected `drawTo`/`encode` so it needs no real canvas:

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { CURSOR_MAX_BYTES } from "../preset.ts"
import { resizeCursor } from "./cursor-upload.ts"

const ok = "data:image/png;base64,iVBORw0KGgo="

test("a large source is drawn into 32x32", async () => {
  const sizes: [number, number][] = []
  const r = await resizeCursor(
    { naturalWidth: 512, naturalHeight: 512, drawTo: (_c, w, h) => sizes.push([w, h]) },
    () => ok,
  )
  assert.deepEqual(sizes, [[32, 32]])
  assert.equal(r, ok)
})

test("a small source is not upscaled", async () => {
  const sizes: [number, number][] = []
  await resizeCursor(
    { naturalWidth: 12, naturalHeight: 12, drawTo: (_c, w, h) => sizes.push([w, h]) },
    () => ok,
  )
  assert.deepEqual(sizes, [[12, 12]])
})

test("a source over 512px is rejected before drawing", async () => {
  let drew = false
  const r = await resizeCursor(
    { naturalWidth: 4000, naturalHeight: 100, drawTo: () => (drew = true) },
    () => ok,
  )
  assert.equal(r, null)
  assert.equal(drew, false)
})

test("an encoding over the cap is refused", async () => {
  const big = "data:image/png;base64," + "A".repeat(CURSOR_MAX_BYTES)
  const r = await resizeCursor(
    { naturalWidth: 32, naturalHeight: 32, drawTo: () => {} },
    () => big,
  )
  assert.equal(r, null)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 3: Implement `resizeCursor`**

Reject `naturalWidth`/`naturalHeight` over 512 (return `null` without drawing). Target is `min(32, naturalWidth)`. Call `drawTo`, then `encode`. Return `null` when the result length exceeds `CURSOR_MAX_BYTES`. The section wraps this with a real canvas: load the picked bytes into an `Image`, draw, `toDataURL("image/png")`.

- [ ] **Step 4: Build the section**

Switches for `light` (with a size slider), `trail` (count slider capped by `TRAIL_MAX`), and a `ui.Select` for cursor mode (`off` / `generated` / `uploaded`) with a shape `ui.Select` and a colour swatch read from the active theme's `primary`. Uploaded mode shows a `ui.Button` → `ctx.desktop.pick` → RPC → `resizeCursor` → write `preset.cursor.image`; failure shows a toast and keeps the previous value.

- [ ] **Step 5: Run tests, build, look**

Run: `npm test` && `npm run build` && `npm run typecheck`. In the app: a generated dot cursor applies; a small PNG uploads and survives restart; a 4000 px image is refused with a message.

- [ ] **Step 6: Commit**

```bash
git add src/gui/settings/cursor-section.tsx src/gui/settings/cursor-upload.ts src/gui/settings/cursor-upload.test.ts src/gui/settings/page.tsx
git commit -m "feat: cursor section with capped upload and resize"
```

---

### Task 15: Bilingual copy, README, and the manual checklist

**Files:**
- Modify: `src/gui/i18n/en.ts`
- Create: `src/gui/i18n/vi.ts`
- Modify: `src/gui/definition.ts`, `README.md`
- Create: `docs/manual-checklist.md`
- Test: `src/gui/i18n/i18n.test.ts`

**Interfaces:**
- Consumes: every `ctx.t(...)` key used so far.
- Produces: two locale objects with identical key sets.

- [ ] **Step 1: Write the failing test**

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { en } from "./en.ts"
import { vi } from "./vi.ts"

test("both locales have the same keys", () => {
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(en).sort())
})

test("no locale value is empty", () => {
  for (const v of [...Object.values(en), ...Object.values(vi)]) assert.ok(v.trim().length > 0)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — modules not found.

- [ ] **Step 3: Write both locales**

Collect every key used across the sections. English is the source of truth. Vietnamese must read naturally, not word-for-word. The two strings that matter most in Vietnamese are the typography note and the "managing this font" line.

- [ ] **Step 4: Run to verify pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Write the manual checklist**

`docs/manual-checklist.md`, at minimum: plugin loads; five themes appear; selecting one recolours the window; the Theme section ticks it; the UI font override changes the interface and shows its note; turning it off hands control back; the terminal row offers no apply; the Vietnamese chip filters; effects obey the master switch and **Reduce motion**; intensity 0 stops all motion; a generated cursor applies; an oversized image is refused; trail never exceeds 12; export/import round-trips; a `version: 2` import is refused; the app still opens after corrupting the stored preset by hand.

Add a performance pass: with all effects on at intensity 100, a session of 500+ messages must hold roughly 50 fps while scrolling, and the app must sit at zero animation frames when idle. Record the observation in the checklist, and cut the offending effect from the release rather than tuning it indefinitely.

- [ ] **Step 6: Update the README**

Replace the status line, add the install line (`plugins` entry in the global `opencode.json`), the two manual gestures (choose the theme; copy the terminal font if wanted), and a screenshot placeholder.

- [ ] **Step 7: Commit**

```bash
git add src/gui/i18n src/gui/definition.ts README.md docs/manual-checklist.md
git commit -m "feat: bilingual copy, README, and a manual test checklist"
```

---

### Task 16: Publish readiness

**Files:**
- Modify: `package.json`

**Interfaces:**
- Consumes: the built bundle.
- Produces: a tarball containing `dist/gui-experimental.cjs` and `src/`.

- [ ] **Step 1: Verify the tarball contents**

Run: `npm pack --dry-run`
Expected: includes `dist/gui-experimental.cjs`, `src/**`, `README.md`; excludes `node_modules`, `docs`, tests.

- [ ] **Step 2: Verify a clean install path**

Run `npm pack`, install the tarball into a throwaway project, confirm `@opencode/plugin` resolves and `dist/gui-experimental.cjs` is present.

- [ ] **Step 3: Set the version and confirm the id**

`version` → `1.0.0`. Assert `src/index.ts` still declares `id: "sonmai"` — changing it orphans every theme key.

- [ ] **Step 4: Commit and tag**

```bash
git add package.json
git commit -m "chore: release 1.0.0"
git tag v1.0.0
```

---

## Phase Boundaries

- **First release (Tasks 1–9, 15, 16):** themes and typography. This is the work that fixes real gaps in the app.
- **1.1 (Tasks 10–14):** motion, cursor, and preset sharing. These depend on DOM hooks and file I/O, and are the parts an app update can break.

Each task's build is green on its own, so 1.1 can start before 1.0 ships without leaving the branch broken.
