# Typography Tab Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Type tab around three font roles, an editable preview sample, direct numeric fields, and on-demand Google Fonts downloads, while making weight and scale visibly affect the conversation.

**Architecture:** A pure catalog module owns expanded, bilingual font data and filters. Pure modules handle numeric parsing and the markdown CSS scope. A server RPC fetches an allowlisted Google Fonts family and returns one CSS string with data URLs; the renderer caches it in IndexedDB and injects `@font-face`. The tab wires these together, and the GUI entry restores cached fonts on startup.

**Tech Stack:** TypeScript, SolidJS, `@opencode/plugin/gui` 2.5.0, Node 24 `fetch`, IndexedDB, `node --test`, Vite.

**Spec:** `docs/superpowers/specs/2026-12-10-sonmai-typography-tab-design.md`

## Global Constraints

- No new npm dependencies.
- Network is allowed only after the user asks to download a specific font; never at startup or merely opening the tab without stored consent.
- Downloads are allowlisted to bundled Google Families, weights `[400, 500, 700]`, hosts `fonts.googleapis.com` / `fonts.gstatic.com`; 2 MiB per family, 512 KiB per file.
- Fonts are used in-app only. Do not write to the OS font directory, registry, or `fc-cache`.
- Cache lives in IndexedDB (`opencode-sonmai` / `fonts`), never in the preset.
- Every user-facing string goes in both `src/gui/i18n/en.ts` and `src/gui/i18n/vi.ts`.
- Tests: `node --test`, `npm test`, `npm run typecheck`, `npm run build` (ends with `verify-bundle: ok`).

## Review Focus

- A cached web font restores after restart with no network; a cache miss without consent never fetches.
- The RPC rejects an unknown family, a non-Google host, a weight outside the allowlist, and an oversized response.
- Weight, letter spacing, line height and scale reach `[data-component="markdown"]`; System clears the whole stylesheet.
- Status/language dropdowns never hide an available font wrongly, and installed detection that has not run counts as available.
- Numeric typing never applies an out-of-range intermediate (`5` while typing `530`), and Enter clamps.
- The sample is editable, follows the plugin language by default, and an empty sample falls back.

---

### Task 1: Expanded catalog, filters and samples

**Files:**
- Modify: `src/gui/fonts.ts`
- Test: `src/gui/fonts.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:

```ts
export type FontRole = "ui" | "code" | "terminal"
export type FontOrigin = "system" | "google" | "either"
export interface FontNote { en: string; vi: string }

export interface FontEntry {
  id: string
  label: string
  stack: string
  role: FontRole
  vietnamese: boolean
  mono: boolean
  origin: FontOrigin
  googleFamily?: string
  pageUrl?: string
  weights?: readonly number[]
  note: FontNote
}

export const FONTS: readonly FontEntry[]
export function fontsForRole(role: FontRole): FontEntry[]
export function downloadable(entry: FontEntry): entry is FontEntry & {
  googleFamily: string
  pageUrl: string
  weights: readonly number[]
}
export function webFontForStack(stack: string | null): FontEntry | null

export interface FontFilter {
  status: "all" | "available" | "missing"
  language: "all" | "vi" | "no-vi"
  query: string
}
export function filterFonts(
  fonts: readonly FontEntry[],
  filter: FontFilter,
  isAvailable: (entry: FontEntry) => boolean,
): FontEntry[]
export function defaultSample(language: "en" | "vi"): string
```

- [ ] **Step 1: Write the failing tests**

Replace `src/gui/fonts.test.ts` with tests asserting:

```ts
test("the catalog has the documented roles", () => {
  assert.equal(fontsForRole("ui").length, 11)
  assert.equal(fontsForRole("code").length, 9)
  assert.equal(fontsForRole("terminal").length, 2)
})

test("every downloadable entry carries what a download needs", () => {
  for (const entry of FONTS) {
    assert.ok(entry.note.en.length > 0 && entry.note.vi.length > 0)
    if (entry.origin === "system") continue
    assert.ok(downloadable(entry), `${entry.id} needs googleFamily, pageUrl and weights`)
    assert.ok(entry.googleFamily && entry.pageUrl)
    assert.ok(entry.weights && entry.weights.length > 0)
    for (const weight of entry.weights) assert.ok([400, 500, 700].includes(weight))
  }
})

test("only Fira Code claims no Vietnamese support", () => {
  const without = FONTS.filter((entry) => !entry.vietnamese).map((entry) => entry.id)
  assert.deepEqual(without, ["fira-code"])
})

test("filters combine status, language and query", () => {
  const available = new Set(["segoe-ui", "consolas"])
  const isAvailable = (entry: FontEntry) => available.has(entry.id)
  assert.deepEqual(
    filterFonts(fontsForRole("ui"), { status: "available", language: "all", query: "" }, isAvailable).map((e) => e.id),
    ["segoe-ui"],
  )
  const missingMono = filterFonts(FONTS, { status: "missing", language: "vi", query: "mono" }, isAvailable)
  assert.ok(missingMono.length > 0)
  assert.ok(missingMono.every((e) => e.mono && e.vietnamese))
})

test("a stack maps back to its web font", () => {
  assert.equal(webFontForStack('"Be Vietnam Pro", system-ui, sans-serif')?.id, "be-vietnam-pro")
  assert.equal(webFontForStack("Segoe UI, system-ui, sans-serif"), null)
})

test("the default sample follows the language", () => {
  assert.ok(defaultSample("vi").includes("Đặng"))
  assert.ok(defaultSample("en").includes("quick brown"))
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test src/gui/fonts.test.ts`
Expected: failures for missing `fontsForRole`, the new filter shape, and the expanded counts.

- [ ] **Step 3: Implement the catalog**

The role split:

| Role | Entries |
| --- | --- |
| Interface | system-ui, segoe-ui, tahoma, verdana, inter, be-vietnam-pro, noto-sans, source-sans-3, open-sans, roboto, nunito-sans |
| Code | consolas, cascadia-code, cascadia-mono, jetbrains-mono, ibm-plex-mono, source-code-pro, roboto-mono, inconsolata, fira-code |
| Terminal | openmono, terminal-mono |

- `origin`: `"system"` for system-ui, Segoe UI, Tahoma, Verdana, Consolas, OpenMono, Terminal mono; `"either"` for Cascadia Code and Cascadia Mono; `"google"` for the rest.
- Google entries: `googleFamily` is the exact Google Fonts family (`"Be Vietnam Pro"`, `"Source Sans 3"`, `"Fira Code"` …), `pageUrl` is `https://fonts.google.com/specimen/<Family+With+Plus>`, `weights` is `[400, 500, 700]`.
- `vietnamese` is true for every Google family except Fira Code; keep existing true/false for system entries.
- Notes are short bilingual sentences, e.g. `{ en: "Neutral UI face with full Vietnamese.", vi: "Font giao diện trung tính, đủ dấu tiếng Việt." }`.
- Keep the existing `stack` strings, including quote styles.
- `webFontForStack` takes the first family from the stack (strip quotes/space), compares case-insensitively to `googleFamily`, and returns that entry or `null`.
- `filterFonts` applies status through `isAvailable`, language through `vietnamese`, and query against `${label} ${stack}` lowercased.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test src/gui/fonts.test.ts`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/gui/fonts.ts src/gui/fonts.test.ts
git commit -m "feat: expand the font catalog with download metadata"
```

---

### Task 2: Numeric field parsing

**Files:**
- Create: `src/gui/settings/number-field.ts`
- Test: `src/gui/settings/number-field.test.ts`

**Interfaces:**
- Produces:

```ts
export interface NumberSpec {
  min: number
  max: number
  step: number
  decimals: number
  fallback: number
  toStored: (display: number) => number
  toDisplay: (stored: number) => number
}
export const WEIGHT_SPEC: NumberSpec
export const LINE_HEIGHT_SPEC: NumberSpec
export const LETTER_SPACING_SPEC: NumberSpec
export const SCALE_SPEC: NumberSpec

export function parseInRange(raw: string, spec: NumberSpec): number | null
export function parseClamped(raw: string, spec: NumberSpec): number | null
export function stepDisplay(value: number, spec: NumberSpec, direction: 1 | -1): number
export function formatDisplay(value: number, spec: NumberSpec): string
```

- [ ] **Step 1: Write the failing tests**

Create `src/gui/settings/number-field.test.ts`:

```ts
test("a partial or out-of-range value is not applied while typing", () => {
  assert.equal(parseInRange("5", WEIGHT_SPEC), null)
  assert.equal(parseInRange("", WEIGHT_SPEC), null)
  assert.equal(parseInRange("-", WEIGHT_SPEC), null)
  assert.equal(parseInRange("530", WEIGHT_SPEC), 530)
  assert.equal(parseInRange("950", WEIGHT_SPEC), null)
})

test("committing clamps instead of rejecting", () => {
  assert.equal(parseClamped("950", WEIGHT_SPEC), 900)
  assert.equal(parseClamped("5", WEIGHT_SPEC), 100)
  assert.equal(parseClamped("nope", WEIGHT_SPEC), null)
  assert.equal(parseClamped("-0.5", LETTER_SPACING_SPEC), -0.1)
})

test("steps clamp and round", () => {
  assert.equal(stepDisplay(440, WEIGHT_SPEC, 1), 490)
  assert.equal(stepDisplay(900, WEIGHT_SPEC, 1), 900)
  assert.equal(stepDisplay(1.0, LINE_HEIGHT_SPEC, -1), 1.0)
})

test("scale shows percent and stores a fraction", () => {
  assert.equal(SCALE_SPEC.toStored(105), 1.05)
  assert.equal(SCALE_SPEC.toDisplay(1.05), 105)
  assert.equal(formatDisplay(1.5, LINE_HEIGHT_SPEC), "1.50")
  assert.equal(formatDisplay(0.01, LETTER_SPACING_SPEC), "0.010")
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `node --test src/gui/settings/number-field.test.ts`
Expected: module not found.

- [ ] **Step 3: Implement**

Values: weight `100..900` step `50` fallback `440`; line height `1..3` step `.05` fallback `1.5`; spacing `-0.1..0.1` step `.01` fallback `0`; scale `85..130` step `5` fallback `100` with `toStored = v / 100`, `toDisplay = v * 100`.

`parseInRange` returns `null` for empty, `-`, `.`, non-finite, or outside `[min,max]`; otherwise rounds to `decimals`. `parseClamped` returns `null` only for non-finite input, else clamps and rounds. `stepDisplay` adds `direction * step`, clamps, rounds. `formatDisplay` uses `toFixed(decimals)`.

- [ ] **Step 4: Run to verify it passes**

Run: `node --test src/gui/settings/number-field.test.ts`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/gui/settings/number-field.ts src/gui/settings/number-field.test.ts
git commit -m "feat: numeric field parsing for typography controls"
```

---

### Task 3: Typography overrides reach the conversation

**Files:**
- Modify: `src/gui/css/typography.ts`
- Test: `src/gui/css/typography.test.ts`

**Interfaces:**
- Consumes: `Preset.typography`.
- Produces: `typographyCss` also emits a `[data-component="markdown"]` rule for the values that are set.

- [ ] **Step 1: Write the failing tests**

Add to `src/gui/css/typography.test.ts`:

```ts
test("weight reaches the reading surface", () => {
  const css = typographyCss({ ...DEFAULT_PRESET, typography: { ...DEFAULT_PRESET.typography, weight: 530 } })
  assert.match(css, /\[data-component="markdown"\]\s*\{[^}]*font-weight:\s*var\(--font-weight-regular\)/)
})

test("spacing, line height and scale reach the reading surface", () => {
  const css = typographyCss({
    ...DEFAULT_PRESET,
    typography: { ...DEFAULT_PRESET.typography, letterSpacing: 0.01, lineHeight: 1.6, scale: 1.1 },
  })
  assert.match(css, /letter-spacing:\s*var\(--letter-spacing-normal\)/)
  assert.match(css, /line-height:\s*var\(--line-height-base\)/)
  assert.match(css, /font-size:\s*calc\(1em \* 1\.1\)/)
})

test("system values emit no reading rule", () => {
  const css = typographyCss(DEFAULT_PRESET)
  assert.equal(css, "")
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `node --test src/gui/css/typography.test.ts`
Expected: the markdown assertions fail.

- [ ] **Step 3: Implement**

Build the existing `:root:root` declarations as today. Separately collect reading declarations only for set values: weight → `font-weight: var(--font-weight-regular)`; spacing → `letter-spacing: var(--letter-spacing-normal)`; line-height → `line-height: var(--line-height-base)`; scale ≠ 1 → `font-size: calc(1em * <scale>)`. When any exist, append:

```css
[data-component="markdown"] {
  <declarations>
}
```

Return the root block and the markdown block joined by a blank line; return `""` when both are empty.

- [ ] **Step 4: Run to verify it passes**

Run: `node --test src/gui/css/typography.test.ts`
Expected: all pass, including the pre-existing ordering tests.

- [ ] **Step 5: Commit**

```bash
git add src/gui/css/typography.ts src/gui/css/typography.test.ts
git commit -m "feat: apply weight and scale to the conversation"
```

---

### Task 4: Server-side font download

**Files:**
- Create: `src/server/font-css.ts`
- Test: `src/server/font-css.test.ts`
- Modify: `src/rpc.ts`, `src/index.ts`

**Interfaces:**
- Consumes: `downloadable`, `FONTS` from `src/gui/fonts.ts`.
- Produces:

```ts
export const FONT_WEIGHTS = [400, 500, 700] as const
export const FONT_CSS_MAX_BYTES = 200_000
export const FONT_FILE_MAX_BYTES = 524_288
export const FONT_TOTAL_MAX_BYTES = 2_097_152

export type FontErrorCode = "not_allowed" | "too_large" | "network"

export interface FetchLike {
  (url: string, init?: { headers?: Record<string, string>; redirect?: "error" }): Promise<{
    ok: boolean
    status: number
    text(): Promise<string>
    arrayBuffer(): Promise<ArrayBuffer>
  }>
}

export function googleFontCssUrl(family: string, weights: readonly number[]): string
export function fontUrls(css: string): string[]
export function loadWebFontCss(
  input: { family: string; weights: readonly number[] },
  fetchImpl: FetchLike,
): Promise<{ css: string; bytes: number }>
```

`loadWebFontCss` throws an `Error` with `code` set to one of `FontErrorCode`. Export a class:

```ts
export class FontLoadError extends Error { readonly code: FontErrorCode }
```

- [ ] **Step 1: Write the failing tests**

Create `src/server/font-css.test.ts` with a fake fetch:

```ts
const FIXTURE_CSS = `@font-face {
  font-family: 'Be Vietnam Pro';
  font-weight: 400;
  src: url(https://fonts.gstatic.com/s/bevietnampro/v12/a.woff2) format('woff2');
  unicode-range: U+0102-0103;
}
@font-face {
  font-family: 'Be Vietnam Pro';
  font-weight: 700;
  src: url(https://fonts.gstatic.com/s/bevietnampro/v12/b.woff2) format('woff2');
}`
```

Assertions:

- `googleFontCssUrl("Be Vietnam Pro", [400, 500, 700])` equals
  `https://fonts.googleapis.com/css2?family=Be%20Vietnam%20Pro:wght@400;500;700&display=swap`.
- `fontUrls(FIXTURE_CSS)` returns the two gstatic URLs.
- `loadWebFontCss({ family: "Be Vietnam Pro", weights: [400, 500, 700] }, fake)` returns CSS where every `fonts.gstatic.com` URL is replaced by `data:font/woff2;base64,` and the two blocks remain.
- An unknown family rejects with `code: "not_allowed"`.
- Weights `[300]` reject with `not_allowed`.
- A CSS containing a URL on another host rejects with `not_allowed`.
- A font response over `FONT_FILE_MAX_BYTES` rejects with `too_large`.
- A non-2xx CSS or font response rejects with `network`.
- The fake fetch records the URLs it was asked for; the CSS request must carry a desktop `User-Agent`.

- [ ] **Step 2: Run to verify it fails**

Run: `node --test src/server/font-css.test.ts`
Expected: module not found.

- [ ] **Step 3: Implement the loader**

- Find the entry: `FONTS.find((e) => e.googleFamily === input.family && downloadable(e))`; otherwise `not_allowed`.
- Require every requested weight in `FONT_WEIGHTS`; default to the entry's weights when empty.
- Fetch the CSS with `User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36`, `ok` required, text length ≤ `FONT_CSS_MAX_BYTES`.
- For each `url(<https://fonts.gstatic.com/...>)` in order: require host `fonts.gstatic.com`, fetch, require `ok`, size ≤ `FONT_FILE_MAX_BYTES`, accumulate; fail with `too_large` past `FONT_TOTAL_MAX_BYTES`.
- Replace the URL text in the CSS with `data:font/woff2;base64,<base64>`.
- Return `{ css, bytes }` where `bytes` is the summed decoded size.

- [ ] **Step 4: Add the RPC method**

In `src/rpc.ts`, add `loadWebFont` next to `readFile`:

```ts
loadWebFont: {
  input: {
    type: "object",
    properties: {
      family: { type: "string" },
      weights: { type: "array", items: { type: "number" } },
    },
    required: ["family", "weights"],
    additionalProperties: false,
  },
  output: {
    type: "object",
    properties: { css: { type: "string" }, bytes: { type: "number" } },
    required: ["css", "bytes"],
    additionalProperties: false,
  },
  errors: {
    not_allowed: { type: "object", properties: { family: { type: "string" } }, required: ["family"], additionalProperties: false },
    too_large: { type: "object", properties: { bytes: { type: "number" } }, required: ["bytes"], additionalProperties: false },
    network: { type: "object", properties: { message: { type: "string" } }, required: ["message"], additionalProperties: false },
  },
},
```

In `src/index.ts`, register a handler that calls `loadWebFontCss(input, fetch)` and maps `FontLoadError.code` through `context.error(code, message, details)`; unexpected errors map to `network`.

- [ ] **Step 5: Run tests and typecheck**

Run: `node --test src/server/font-css.test.ts`
Expected: all pass.

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/server/font-css.ts src/server/font-css.test.ts src/rpc.ts src/index.ts
git commit -m "feat: server RPC to download allowlisted web fonts"
```

---

### Task 5: IndexedDB cache, consent and style injection

**Files:**
- Create: `src/gui/settings/font-cache.ts`
- Create: `src/gui/settings/font-loader.ts`
- Test: `src/gui/settings/font-loader.test.ts`

**Interfaces:**
- Produces:

```ts
export interface CachedFont {
  family: string
  weights: readonly number[]
  css: string
  bytes: number
  savedAt: number
}
export interface FontCache {
  get(family: string, weights: readonly number[]): Promise<CachedFont | null>
  put(entry: CachedFont): Promise<void>
}
export function cacheKey(family: string, weights: readonly number[]): string
export function openFontCache(factory: IDBFactory | undefined): FontCache

export const FONT_CONSENT_KEY = "opencode-sonmai:font-consent"
export interface FontStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
export function readConsent(storage: FontStorage | null): boolean
export function writeConsent(storage: FontStorage | null): void

export interface FontDocument {
  head: { appendChild(node: Node): unknown }
  querySelector(selector: string): Element | null
  createElement(tag: "style"): HTMLStyleElement
}
export function injectFontStyle(doc: FontDocument, family: string, css: string): void

export interface FontLoaderDeps {
  cache: FontCache
  request: (family: string, weights: readonly number[]) => Promise<{ css: string; bytes: number }>
  document: FontDocument
}
export function ensureWebFont(
  entry: { googleFamily: string; weights: readonly number[] },
  deps: FontLoaderDeps,
): Promise<{ css: string; from: "cache" | "network" }>
```

- [ ] **Step 1: Write the failing tests**

Create `src/gui/settings/font-loader.test.ts`:

```ts
test("cache keys are stable and sorted", () => {
  assert.equal(cacheKey("Inter", [700, 400, 500]), "Inter@400;500;700")
})

test("injecting twice keeps one style element", () => {
  const nodes: any[] = []
  const doc = {
    head: { appendChild: (node: any) => nodes.push(node) },
    querySelector: (selector: string) => nodes.find((n) => n.attrs?.get("data-sonmai-web-font") === "Inter") ?? null,
    createElement: () => {
      const node: any = { textContent: "", attrs: new Map(), setAttribute: (k: string, v: string) => node.attrs.set(k, v) }
      return node
    },
  }
  injectFontStyle(doc as any, "Inter", "@font-face{font-family:Inter}")
  injectFontStyle(doc as any, "Inter", "@font-face{font-family:Inter}")
  assert.equal(nodes.length, 1)
})

test("a cache hit avoids the network", async () => {
  let requested = 0
  const deps = {
    cache: { get: async () => ({ family: "Inter", weights: [400], css: "CACHED", bytes: 1, savedAt: 1 }), put: async () => {} },
    request: async () => { requested++; return { css: "NET", bytes: 1 } },
    document: fakeDocument(),
  }
  const result = await ensureWebFont({ googleFamily: "Inter", weights: [400] }, deps as any)
  assert.equal(result.from, "cache")
  assert.equal(requested, 0)
})

test("a cache miss requests, stores and injects", async () => {
  let stored = 0
  const deps = {
    cache: { get: async () => null, put: async () => { stored++ } },
    request: async () => ({ css: "NET", bytes: 10 }),
    document: fakeDocument(),
  }
  const result = await ensureWebFont({ googleFamily: "Inter", weights: [400] }, deps as any)
  assert.equal(result.from, "network")
  assert.equal(stored, 1)
})

test("consent is stored and read", () => {
  const store = { value: null as string | null, getItem() { return this.value }, setItem(_k: string, v: string) { this.value = v } }
  assert.equal(readConsent(store), false)
  writeConsent(store)
  assert.equal(readConsent(store), true)
})
```

`fakeDocument` is a small local helper that records injected styles.

- [ ] **Step 2: Run to verify it fails**

Run: `node --test src/gui/settings/font-loader.test.ts`
Expected: module not found.

- [ ] **Step 3: Implement**

- `openFontCache`: open `opencode-sonmai` version 1 with object store `fonts` keyed by `key`; on any failure return a memory Map-backed cache. `get`/`put` use `cacheKey`.
- `injectFontStyle`: selector `style[data-sonmai-web-font="<family>"]`; if present, replace its text; else create a style, set the attribute to the family, set text, append to head.
- `ensureWebFont`: `cache.get`; if hit, inject and return `from: "cache"`; else `request`, build a `CachedFont` with `savedAt: Date.now()`, `put`, inject, return `from: "network"`.
- `readConsent` returns `storage?.getItem(FONT_CONSENT_KEY) === "1"`, swallowing storage errors; `writeConsent` sets `"1"` in try/catch.

- [ ] **Step 4: Run to verify it passes**

Run: `node --test src/gui/settings/font-loader.test.ts`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/gui/settings/font-cache.ts src/gui/settings/font-loader.ts src/gui/settings/font-loader.test.ts
git commit -m "feat: cache web fonts in IndexedDB and inject them"
```

---

### Task 6: Rebuild the Type tab

**Files:**
- Create: `src/gui/settings/role-bar.tsx`
- Create: `src/gui/settings/number-row.tsx`
- Rewrite: `src/gui/settings/typography-section.tsx`
- Modify: `src/gui/i18n/en.ts`, `src/gui/i18n/vi.ts`

**Interfaces:**
- Consumes: everything from Tasks 1, 2, 3, 5, and `Sonmai` RPC from Task 4.
- Produces: `RoleBar(props: { value: FontRole; onChange: (role: FontRole) => void; label: string; t: (key: string) => string })`; `NumberRow(props: { title: string; description: string; value: number | null; spec: NumberSpec; onChange: (value: number | null) => void; systemLabel: string; unit?: string })`; the rebuilt `TypographySection`.

- [ ] **Step 1: Add the copy**

Add keys in both dictionaries for: role labels and group label, sample label/note/reset, filter status label and three choices, filter language label and three choices, current overrides heading and empty text, use buttons (`Dùng cho giao diện`, `Dùng cho code`), release, download, font page, downloaded, missing, consent title/body/confirm, download failure title/body, loading, and the scope note. Use natural Vietnamese; keep "Settings/Appearance" in English inside Vietnamese copy.

- [ ] **Step 2: Build `RoleBar` and `NumberRow`**

`RoleBar` is the same button pattern as the settings tabs: three small `ctx.ui.Button`s, active `variant="contrast"`, others `ghost`, in a wrap row with `role="group"` and a translated `aria-label`.

`NumberRow`:
- local draft signal; sync it from `value` only when the stored value differs from the parsed draft, so typing is not reformatted mid-input;
- display string `value === null ? "" : formatDisplay(spec.toDisplay(value), spec)`;
- `onInput`: set draft; `parseInRange(raw, spec)`; when non-null, `onChange(spec.toStored(parsed))`;
- `onSubmit`: `parseClamped`; null resets to `value`; else commit stored;
- buttons call `stepDisplay(value === null ? spec.fallback : spec.toDisplay(value), spec, ±1)` then commit stored;
- `Mặc định` calls `onChange(null)` (scale uses `null` too; the CSS default is 1);
- render `[-] [TextInput] [unit] [+] [Mặc định]`, value and label translated by the caller.

- [ ] **Step 3: Rebuild `TypographySection`**

State: `role` (`"ui"`), `sample` (defaultSample of the plugin language), `query`, `status`, `languageFilter`, `installed` (`Set<string> | null`), `downloaded` (Set), `busy` (Set), `cache` (memo: `openFontCache(window.indexedDB)`), `storage` (try/catch localStorage).

Behaviour:
- `onMount`: detect installed via the existing canvas measurement; for each actionable web entry, check the cache once, inject any cached CSS so its preview renders, and mark it in `downloaded`.
- `isAvailable(entry)`: `installed()?.has(entry.id) ?? true` OR `downloaded().has(entry.id)`.
- `visible` = `filterFonts(fontsForRole(role()), { status, language: languageFilter, query }, isAvailable)`.
- **Sample row**: `TextInput` full width, `Mặc định` resets to `defaultSample(currentLanguage)`. Render `sample() || defaultSample(...)` in previews.
- **Filters row**: search `TextInput`, two `Ui.Select`s with the three options each.
- **Current overrides row**: show the applied UI and code labels (from the catalog entry matching the stack) with `Bỏ` buttons, or the empty text.
- **Font row** for each visible entry:
  - `title` = label plus badges (`VI` when `vietnamese`, `đã cài`/`đã tải`/`chưa có`);
  - `description` = a span with `fontFamily: entry.stack`, `fontSize: "15px"`, showing the sample;
  - control = `Đang dùng` badge when applied; `Bỏ dùng`; else `Dùng cho giao diện` / `Dùng cho code` when available; else `Tải font` + `Trang font ↗` for `downloadable(entry)`, otherwise `Copy`; terminal rows always `Copy`.
  - `Dùng` sets the stack for that role and changes nothing else; releasing the other role stays a separate `Bỏ` action.
  - `Tải font`: if no consent, await `ctx.dialogs.confirm` with the consent copy; on confirm, `writeConsent`; then `ensureWebFont` with `cache`, `request` = `ctx.client.rpc(Sonmai).loadWebFont`, and `document`; mark downloaded; toast success. On failure, toast with the failure copy. While busy, the button shows `Đang tải…` and is disabled.
  - `Trang font` calls `ctx.links.open({ href: entry.pageUrl })`; if it returns false, fall back to `window.open(entry.pageUrl, "_blank")`.
  - `Copy` uses `ctx.system.copy(entry.stack)` (existing).
- **Numeric sections**: weight, line height, letter spacing, scale using `NumberRow` and the specs; values read from `props.preset.typography`; patches via `props.onChange`. The scale row maps `null` from `NumberRow` back to `1` (scale is never nullable and its CSS default is 1).
- **Scope note** at the bottom.
- Add `wideRowCss` for the sample and filter rows (`data-action` ids `type-sample`, `type-filters`) like the theme row, so their controls wrap; render the two rules in a `<style>` inside the section.

- [ ] **Step 4: Typecheck, tests and build**

Run: `npm run typecheck`
Expected: no errors.

Run: `npm test`
Expected: all pass.

Run: `npm run build`
Expected: `verify-bundle: ok <bytes>`.

- [ ] **Step 5: Verify in the app**

Reload the window, open Settings › Sơn Mài › Chữ, and check: role switching, editable sample updates every row, dropdown filters, numeric typing and clamping, weight/scale visibly changing the conversation, a missing Google font downloads and applies, the cached font survives a restart, and an offline download shows the failure toast plus the font page link.

- [ ] **Step 6: Commit**

```bash
git add src/gui/settings/role-bar.tsx src/gui/settings/number-row.tsx src/gui/settings/typography-section.tsx src/gui/i18n/en.ts src/gui/i18n/vi.ts
git commit -m "feat: rebuild the Type tab around roles and direct input"
```

---

### Task 7: Restore downloaded fonts on startup

**Files:**
- Modify: `src/gui.tsx`
- Test: `src/gui/fonts.test.ts` (already covers `webFontForStack`)

**Interfaces:**
- Consumes: `webFontForStack`, `ensureWebFont`, `openFontCache`, `readConsent`, the `Sonmai` RPC.
- Produces: cached web fonts are injected when the app starts, before a cache miss is ever requested.

- [ ] **Step 1: Restore applied web fonts**

In `src/gui.tsx`, after the pointer setup:

- open the cache with `openFontCache(window.indexedDB)` and read consent from `localStorage`;
- read `ctx.stores.preset.value.typography.uiFont` and `codeFont`, map each through `webFontForStack`;
- skip when the family's first name is already available through `isFontAvailable` (a system copy must win over a download);
- always inject a cache hit, with or without consent;
- on a cache miss, fetch only when consent is true; without consent, leave the fallback and let the tab offer the download;
- call `ensureWebFont` for the fetch case with the cache and `request` = `ctx.client.rpc(Sonmai).loadWebFont`;
- keep a `Set` of families already started so the effect does not repeat a request;
- swallow failures (a missing web font must not break the app);
- run this in an effect that reads the typography fields, so an imported preset with a web font also restores.

Do not block setup on the promises; start them and keep the existing cleanup.

- [ ] **Step 2: Verify**

Run: `npm run typecheck` → no errors.
Run: `npm test` → all pass.
Run: `npm run build` → `verify-bundle: ok`.

- [ ] **Step 3: Commit**

```bash
git add src/gui.tsx
git commit -m "feat: restore cached web fonts on startup"
```

---

### Task 8: Documentation for the new typing behaviour

**Files:**
- Modify: `README.md`, `README.vi.md`, `CHANGELOG.md`, `docs/manual-checklist.md`

**Interfaces:**
- Consumes: the finished tab and download path.
- Produces: documentation that matches the code, including the network disclosure.

- [ ] **Step 1: Update the README pair**

- Typography row: roles, editable sample, numeric fields, downloadable fonts.
- Replace "No network requests" with: the plugin makes no network request until the user confirms a font download; that request goes to Google Fonts and the result is cached in IndexedDB; no telemetry.
- Update the Non-goals line "No network" to "no background network: the only request is a font download you ask for".
- Limitations: downloaded fonts live in the app cache and are lost if the cache is cleared; terminal stays copy-only; one family per role.
- Development: mention the `loadWebFont` RPC and the allowlist/caps.
- Keep both languages factually identical.

- [ ] **Step 2: Update CHANGELOG and the manual checklist**

CHANGELOG under Unreleased: expanded catalog, roles, editable sample, numeric input, markdown weight/scale, on-demand Google Fonts download with cache/consent, dropdown filters. Add manual checks: role switching, sample editing, dropdown filters, numeric Enter/clamp, weight/scale in chat, download + restart offline, failed download.

- [ ] **Step 3: Full verification**

Run: `npm test`, `npm run typecheck`, `npm run build`.
Expected: all green, `verify-bundle: ok`.

- [ ] **Step 4: Commit**

```bash
git add README.md README.vi.md CHANGELOG.md docs/manual-checklist.md
git commit -m "docs: typography roles, downloads and network disclosure"
```
