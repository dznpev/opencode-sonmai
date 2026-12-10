# Sơn Mài Settings Tabs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split the Sơn Mài settings page into five in-page tabs, make the app's settings search land on the right row, and fix the language picker that is silently discarded.

**Architecture:** A pure `tabs.ts` module owns tab ids, labels, storage, entry→tab mapping and section grouping. `Page` renders a tab bar and only the selected tab's sections. `SettingsPage.render` forwards the host's search `target` into `Page`, and `SettingsPage.entries` is generated from real row ids so search can reveal them. `writePreset` learns to copy `language`.

**Tech Stack:** TypeScript, SolidJS, `@opencode/plugin/gui` (2.5.0), `node --test`, Vite.

**Spec:** `docs/superpowers/specs/2026-12-10-sonmai-settings-tabs-design.md`

## Global Constraints

- Plugin id stays `opencode-sonmai`; theme keys stay `opencode-sonmai:<theme-id>`.
- No new npm dependencies.
- Every user-facing string goes through `translate` with a key present in both `src/gui/i18n/en.ts` and `src/gui/i18n/vi.ts`.
- UI state is not preset state: the remembered tab lives under `opencode-sonmai:tab` in `localStorage`, never in the preset.
- Tests run with `node --test`; typecheck with `npm run typecheck`; bundle with `npm run build`, which must end with `verify-bundle: ok`.
- Follow the existing file style: plain `.ts` for testable logic, `.tsx` for Solid components, comments explain why.

## Review Focus

- A picked language must change the page's copy immediately, in both directions, without a reload.
- Importing a preset that carries `language` must apply that language, not only the visual fields.
- Settings search for a row that lives in a non-default tab must open that tab before the host scrolls to the row.
- Reopening Settings must return to the last tab, and corrupt or blocked `localStorage` must not break the page.
- At a narrow window the tab row must wrap without horizontal overflow, and the theme cards must keep wrapping inside their row.

---

### Task 1: Persist the language choice

**Files:**
- Modify: `src/gui/compose.ts`
- Test: `src/gui/compose.test.ts`

**Interfaces:**
- Consumes: `Preset.language: "auto" | "en" | "vi"`.
- Produces: `writePreset(draft, patch)` now copies `patch.language`, which every later task relies on when the language picker or an imported preset calls `onChange`.

- [ ] **Step 1: Write the failing tests**

Append to `src/gui/compose.test.ts`:

```ts
test("writePreset copies a language change", () => {
  const d = draft()
  writePreset(d, { language: "vi" })
  assert.equal(d.language, "vi")
  assert.equal(d.effects.intensity, DEFAULT_PRESET.effects.intensity, "a language-only patch must not touch other sections")
})

test("writePreset keeps the language of an imported preset", () => {
  const d = draft()
  writePreset(d, { ...DEFAULT_PRESET, language: "en" })
  assert.equal(d.language, "en")
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test src/gui/compose.test.ts`
Expected: two failures, both `actual: 'auto'` where `'vi'`/`'en'` was expected.

- [ ] **Step 3: Copy `language` in `writePreset`**

In `src/gui/compose.ts`, next to the `author` line:

```ts
if (patch.language !== undefined) draft.language = patch.language
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test src/gui/compose.test.ts`
Expected: all tests pass, including the two new ones.

- [ ] **Step 5: Commit**

```bash
git add src/gui/compose.ts src/gui/compose.test.ts
git commit -m "fix: persist the language choice through writePreset"
```

---

### Task 2: Tabs data module

**Files:**
- Create: `src/gui/settings/tabs.ts`
- Test: `src/gui/settings/tabs.test.ts`
- Modify: `src/gui/i18n/en.ts`, `src/gui/i18n/vi.ts`

**Interfaces:**
- Produces, all exported from `src/gui/settings/tabs.ts`:

```ts
export type SettingsTab = "theme" | "type" | "effects" | "cursor" | "general"
export type PageSection = "theme" | "typography" | "effects" | "cursor" | "language" | "preset"

export const TAB_IDS: readonly SettingsTab[]
export const TAB_LABEL_KEYS: Record<SettingsTab, string>
export const TAB_SECTIONS: Record<SettingsTab, readonly PageSection[]>
export const TAB_STORAGE_KEY = "opencode-sonmai:tab"
export const PAGE_ENTRY_ID = "opencode-sonmai"

export interface EntrySpec {
  readonly id: string
  readonly tab: SettingsTab | null
  readonly titleKey: string
  readonly keywords?: string
}
export const ENTRY_SPECS: readonly EntrySpec[]

export function tabForEntry(id: string): SettingsTab | null
export function searchEntries(language: "en" | "vi"): readonly { id: string; title: string; keywords?: string }[]

export interface TabStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
export function isTab(value: unknown): value is SettingsTab
export function initialTab(target: string | undefined, storage: TabStorage | null): SettingsTab
export function storeTab(storage: TabStorage | null, tab: SettingsTab): void
```

- [ ] **Step 1: Add the two new copy keys to both dictionaries**

In `src/gui/i18n/en.ts`, after `"section.language"`:

```ts
  "tab.theme": "Appearance",
  "tab.general": "General",
  "tab.groupLabel": "Settings sections",
```

In `src/gui/i18n/vi.ts`, in the same position:

```ts
  "tab.theme": "Giao diện",
  "tab.general": "Chung",
  "tab.groupLabel": "Các mục cài đặt",
```

- [ ] **Step 2: Write the failing test file**

Create `src/gui/settings/tabs.test.ts`:

```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import {
  ENTRY_SPECS,
  PAGE_ENTRY_ID,
  TAB_IDS,
  TAB_LABEL_KEYS,
  TAB_SECTIONS,
  TAB_STORAGE_KEY,
  initialTab,
  isTab,
  searchEntries,
  storeTab,
  tabForEntry,
} from "./tabs.ts"
import { en } from "../i18n/en.ts"
import { vi } from "../i18n/vi.ts"

test("every tab has a label key and at least one section", () => {
  for (const tab of TAB_IDS) {
    assert.ok(TAB_LABEL_KEYS[tab] in en, `missing en label for ${tab}`)
    assert.ok(TAB_LABEL_KEYS[tab] in vi, `missing vi label for ${tab}`)
    assert.ok(TAB_SECTIONS[tab].length > 0, `${tab} renders nothing`)
  }
})

test("every page section belongs to exactly one tab", () => {
  const all = TAB_IDS.flatMap((tab) => TAB_SECTIONS[tab])
  assert.deepEqual(
    all.toSorted(),
    ["cursor", "effects", "language", "preset", "theme", "typography"],
    "each section must appear once, and no section may be dropped",
  )
})

test("each entry maps to the tab that renders its row", () => {
  for (const spec of ENTRY_SPECS) {
    if (spec.id === PAGE_ENTRY_ID) {
      assert.equal(spec.tab, null, "the page entry describes the page, not a tab")
      continue
    }
    assert.ok(spec.tab, `${spec.id} must name a tab`)
    assert.equal(tabForEntry(spec.id), spec.tab)
  }
  assert.equal(tabForEntry("does-not-exist"), null)
})

test("every entry id exists as a SettingsRow in the section sources", () => {
  const dir = join(process.cwd(), "src/gui/settings")
  const sources = readdirSync(dir)
    .filter((name) => name.endsWith(".tsx"))
    .map((name) => readFileSync(join(dir, name), "utf8"))
    .join("\n")
  const rowIds = new Set([...sources.matchAll(/SettingsRow\s+id="([^"]+)"/g)].map((m) => m[1]))
  for (const spec of ENTRY_SPECS) {
    if (spec.id === PAGE_ENTRY_ID) continue
    assert.ok(rowIds.has(spec.id), `no SettingsRow id="${spec.id}" backs this search entry`)
  }
})

test("every entry and tab label exists in both dictionaries", () => {
  for (const spec of ENTRY_SPECS) {
    assert.ok(spec.titleKey in en, `missing en title for ${spec.id}`)
    assert.ok(spec.titleKey in vi, `missing vi title for ${spec.id}`)
  }
})

test("search entries use the chosen language", () => {
  const languageEntry = (language: "en" | "vi") => searchEntries(language).find((e) => e.id === "language")
  assert.equal(languageEntry("en")?.title, en["language.title"])
  assert.equal(languageEntry("vi")?.title, vi["language.title"])
})

test("a search target wins over the remembered tab", () => {
  let stored = "effects"
  const storage = {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value
    },
  }
  assert.equal(initialTab("cursor-trail", storage), "cursor")
  assert.equal(initialTab(undefined, storage), "effects")
})

test("a corrupt or missing stored tab falls back to theme", () => {
  assert.equal(initialTab(undefined, { getItem: () => "nope", setItem: () => {} }), "theme")
  assert.equal(initialTab(undefined, null), "theme")
  assert.equal(initialTab("cursor-trail", null), "cursor")
})

test("a blocked storage never throws", () => {
  const blocked = {
    getItem: () => { throw new Error("blocked") },
    setItem: () => { throw new Error("blocked") },
  }
  assert.equal(initialTab(undefined, blocked), "theme")
  assert.doesNotThrow(() => storeTab(blocked, "cursor"))
})

test("isTab accepts only known tab ids", () => {
  assert.equal(isTab("cursor"), true)
  assert.equal(isTab("preset"), false)
  assert.equal(isTab(TAB_STORAGE_KEY), false)
})
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `node --test src/gui/settings/tabs.test.ts`
Expected: FAIL, module `./tabs.ts` not found.

- [ ] **Step 4: Implement `tabs.ts`**

Write the module with these exact values:

- `TAB_IDS = ["theme", "type", "effects", "cursor", "general"]`.
- `TAB_LABEL_KEYS = { theme: "tab.theme", type: "section.typography", effects: "section.effects", cursor: "section.cursor", general: "tab.general" }`.
- `TAB_SECTIONS = { theme: ["theme"], type: ["typography"], effects: ["effects"], cursor: ["cursor"], general: ["language", "preset"] }`.
- `ENTRY_SPECS`, in this order, with these ids, tabs and title keys:

| id | tab | titleKey |
| --- | --- | --- |
| `opencode-sonmai` | `null` | `title` |
| `theme-picker` | `theme` | `theme.choose` |
| `theme-manual` | `theme` | `theme.manualTitle` |
| `typography-filters` | `type` | `typography.filters` |
| `typography-manage` | `type` | `typography.manage` |
| `typography-weight` | `type` | `typography.weight` |
| `typography-lineheight` | `type` | `typography.lineHeight` |
| `typography-spacing` | `type` | `typography.letterSpacing` |
| `typography-scale` | `type` | `typography.scale` |
| `effects-enabled` | `effects` | `effects.enabled` |
| `effects-background` | `effects` | `effects.background` |
| `effects-entrance` | `effects` | `effects.entrance` |
| `effects-hover` | `effects` | `effects.hover` |
| `effects-panel` | `effects` | `effects.panel` |
| `effects-intensity` | `effects` | `effects.intensity` |
| `cursor-light` | `cursor` | `cursor.light` |
| `cursor-light-size` | `cursor` | `cursor.lightSize` |
| `cursor-custom` | `cursor` | `cursor.custom` |
| `cursor-shape` | `cursor` | `cursor.shape` |
| `cursor-trail` | `cursor` | `cursor.trail` |
| `cursor-trail-count` | `cursor` | `cursor.trailCount` |
| `preset-export` | `general` | `preset.exportTitle` |
| `preset-import` | `general` | `preset.importTitle` |
| `language` | `general` | `language.title` |

Give the `theme-picker`, `typography-*`, `cursor-*`, `preset-*` and `language` entries keywords that include both the English and Vietnamese word for the thing (for example `"font chữ type"`), so search matches either interface language.

Implement the helpers:

- `tabForEntry(id)` returns the matching spec's `tab`, or `null`.
- `searchEntries(language)` maps specs to `{ id, title: translate(language, titleKey), keywords }`, using `translate` from `../language.ts`.
- `isTab(value)` is a membership check over `TAB_IDS`.
- `initialTab(target, storage)` returns `tabForEntry(target)` when the target names a tab; else the stored value when `isTab`; else `"theme"`. Wrap storage reads in `try/catch`.
- `storeTab(storage, tab)` writes `TAB_STORAGE_KEY` inside `try/catch`; a `null` storage is a no-op.

- [ ] **Step 5: Run the test to verify it passes**

Run: `node --test src/gui/settings/tabs.test.ts`
Expected: all tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/gui/settings/tabs.ts src/gui/settings/tabs.test.ts src/gui/i18n/en.ts src/gui/i18n/vi.ts
git commit -m "feat: tab ids, search entries and stored tab state"
```

---

### Task 3: Tab bar, filtered page and search wiring

**Files:**
- Create: `src/gui/settings/tab-bar.tsx`
- Modify: `src/gui/settings/page.tsx`
- Modify: `src/gui.tsx`
- Test: `src/gui/settings/tabs.test.ts` (already covers the data this task consumes)

**Interfaces:**
- Consumes: everything Task 2 produces.
- Produces: `TabBar(props: { active: SettingsTab; onSelect: (tab: SettingsTab) => void; label: string; t: (key: string) => string })`; `Page(props: { target?: string })`.

- [ ] **Step 1: Create the tab bar**

`src/gui/settings/tab-bar.tsx`:

```tsx
import { For } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import { TAB_IDS, TAB_LABEL_KEYS, type SettingsTab } from "./tabs.ts"

export function TabBar(props: {
  active: SettingsTab
  onSelect: (tab: SettingsTab) => void
  label: string
  t: (key: string) => string
}) {
  const ctx = usePlugin<typeof definition>()
  return (
    <div role="group" aria-label={props.label} style={{ display: "flex", "flex-wrap": "wrap", gap: "8px" }}>
      <For each={TAB_IDS}>
        {(tab) => (
          <ctx.ui.Button
            size="small"
            variant={props.active === tab ? "contrast" : "ghost"}
            onClick={() => props.onSelect(tab)}
          >
            {props.t(TAB_LABEL_KEYS[tab])}
          </ctx.ui.Button>
        )}
      </For>
    </div>
  )
}
```

`Ui.Button` has no prop for `aria-pressed`, so the active tab is shown by `variant="contrast"` only; do not invent a wrapper with `role="tab"` around a button.

- [ ] **Step 2: Rewrite `page.tsx` around the active tab**

`src/gui/settings/page.tsx` keeps `onChange` and the `preset` accessor, and adds:

- a local storage helper typed `TabStorage | null` (try/catch around `window.localStorage`);
- `const t = useTranslate(preset)`;
- `const [tab, setTab] = createSignal(initialTab(props.target, safeStorage()))`;
- `const select = (next: SettingsTab) => { setTab(next); storeTab(safeStorage(), next) }`;
- `createEffect(() => { const next = props.target ? tabForEntry(props.target) : null; if (next) setTab(next) })` — adopting a search target must not overwrite the remembered tab;
- `SettingsLayout title="Sơn Mài"` containing `<TabBar active={tab()} onSelect={select} label={t("tab.groupLabel")} t={t} />` and then, per section in `TAB_SECTIONS[tab()]`, the component: `theme` → `ThemeSection`, `typography` → `TypographySection`, `effects` → `EffectsSection`, `cursor` → `CursorSection`, `language` → `LanguageSection`, `preset` → `PresetSection`.

Render the section list with `<For each={TAB_SECTIONS[tab()]}>` and one `<Show when={section === "..."}>` per section, so `TAB_SECTIONS` remains the single source of truth. Every section component still receives `preset={preset()}` and `onChange={onChange}`. Do not add a new key unless it is added to both dictionaries.

- [ ] **Step 3: Wire the host search in `gui.tsx`**

In `src/gui.tsx`:

```ts
import { searchEntries } from "./gui/settings/tabs.ts"
import { pickLanguage } from "./gui/language.ts"
```

Change the settings page contribution to:

```ts
get entries() {
  return searchEntries(pickLanguage(ctx.stores.preset.value.language, ctx.locale.locale()))
},
render: (input) => <Page target={input.target} />,
```

Remove the old section-level entries (`theme`, `typography`, `effects`, `cursor`, `preset`): their ids match no row, which is why search could not reveal anything. The page entry (`opencode-sonmai`) from `searchEntries` covers the page itself.

- [ ] **Step 4: Typecheck, test and build**

Run: `npm run typecheck`
Expected: no errors.

Run: `npm test`
Expected: all tests pass, including `tabs.test.ts` and `compose.test.ts`.

Run: `npm run build`
Expected: build succeeds and the last line is `verify-bundle: ok <bytes>`.

- [ ] **Step 5: Verify in the app**

Reload the desktop window (or restart the app) so the new bundle loads, then open Settings › Sơn Mài and confirm:

1. Five tabs show; the first is Giao diện and only its content is below the bar.
2. Clicking Chữ, Hiệu ứng, Con trỏ, Chung swaps the content; the bar stays put; the theme cards still wrap in their row.
3. Close and reopen Settings: the last tab is still selected.
4. In Settings search, search a phrase from a non-default tab, e.g. "Trail length" / "Độ dài vệt": the page opens the Con trỏ tab and the row is highlighted.
5. In Chung, pick English, then Tiếng Việt: every label on the page changes immediately without a reload, and the Select keeps the picked value.
6. Export a preset, switch the language, import the preset back: the imported language is applied.

If step 4 fails while the page is already open, note it and stop; that is the documented fallback case (keep sections mounted and scroll), not something to patch inside this task.

- [ ] **Step 6: Commit**

```bash
git add src/gui/settings/tab-bar.tsx src/gui/settings/page.tsx src/gui.tsx
git commit -m "feat: tabbed settings page with search-aware tabs"
```

---

### Task 4: Documentation and full verification

**Files:**
- Modify: `README.md`
- Modify: `docs/manual-checklist.md`

**Interfaces:**
- Consumes: the finished page from Task 3.
- Produces: no code.

- [ ] **Step 1: Update the README's settings table**

Replace the "six sections" wording with a tab row: `Giao diện / Chữ / Hiệu ứng / Con trỏ / Chung`, and state that "Chung" holds the interface language and preset import/export. Mention that the app's settings search finds individual rows and opens their tab.

- [ ] **Step 2: Add the manual checklist items**

Append to `docs/manual-checklist.md`:

```md
- [ ] A search from Settings' header for a row in another tab opens that tab and highlights the row.
- [ ] The settings page reopens on the last tab used.
- [ ] Changing the interface language updates the page's copy immediately, both ways.
- [ ] A preset exported in one language and imported in another applies its language.
- [ ] With a narrow window, the tab row wraps and the theme cards stay inside the list.
```

- [ ] **Step 3: Run the full verification**

Run: `npm test`
Expected: all tests pass.

Run: `npm run typecheck`
Expected: no errors.

Run: `npm run build`
Expected: `verify-bundle: ok <bytes>`.

- [ ] **Step 4: Commit**

```bash
git add README.md docs/manual-checklist.md
git commit -m "docs: settings tabs and the language fix"
```
