# Sơn Mài settings tabs — design

2026-12-10

## Intent

The settings page is one long scroll of six stacked sections. To change the pointer trail
you scroll past the whole font catalog. The user asked for tabs above the content, one per
area, so a setting is two clicks away instead of a hunt.

Decided with the user: in-page tabs that show one area at a time (approach A), and the last
tab gathers the language picker with preset import/export.

## Goals

- A tab row above the sections: **Giao diện / Chữ / Hiệu ứng / Con trỏ / Chung**
  (EN: Appearance / Typography / Effects / Cursor / General).
- Only the selected tab's sections render.
- Language and preset import/export live together under **Chung**.
- The tab is remembered across opens.
- The app's own settings search still lands on the right row: each row keeps its
  `data-action` id, entries point at real ids, and search opens the tab that holds the row.

## Non-goals

- Splitting into several app settings pages (approach C).
- A search box inside the page; the app already has one.
- Tabs for individual fonts. The catalog stays one tab.

## Approaches considered

- **A. In-page filtering tabs — chosen.** One app settings entry, each screen short,
  matches the request. Costs a tab bar and a target→tab mapping.
- **B. Sticky jump links over one long page.** Lowest risk, search untouched, but the page
  stays long; it is navigation, not tabs.
- **C. Several app settings pages.** No custom tab UI, but five or six Sơn Mài entries
  appear in the app's settings nav, each with its own header.

## How it works

**Page and target.** `SettingsPage.render` receives `target`, the entry search is revealing.
`Page` maps it to a tab, so a search lands on the row's tab before the host scrolls to the
row. Without a target it uses the remembered tab, then `theme`.

The host mounts the page once and passes `target` as a reactive getter, so `Page` watches it
with a `createEffect`; that effect, not a remount, is what opens the row's tab while Settings
is already open. The reveal loop waits for the row to appear through a `MutationObserver`, so
a row that only exists after the tab switch is still found and highlighted.

**Tabs.** No tab component is exposed to plugins, so the row is built from
`ctx.ui.Button size="small"`: active uses `variant="contrast"`, the rest `ghost`. The SDK
exposes no `aria-pressed` prop, so the active button also carries a visually hidden
"current" label, which joins its accessible name. Buttons wrap on a narrow window. The row
is not sticky: the app's own pages scroll, and a sticky bar would need to copy the dialog's
background variable, which is a guess we do not need to make.

**State.** The last tab is stored under the plugin's own key
`opencode-sonmai:tab` in `localStorage`, validated against the known tab ids; a blocked or
corrupt value falls back to `theme`. It is UI state, not preset state, so it does not travel
with an exported preset.

**Unmounting.** Inactive sections are not rendered. The font catalog's installed-font
detection therefore runs when its tab opens, not at page load, and leaving the tab drops the
catalog's filter/search state. Both are acceptable: the detection is a canvas measurement
over ~14 families and the filters are transient.

**Search entries.** The current entries use ids (`theme`, `typography`, …) that no row has,
so search cannot reveal them today. They are replaced with one entry per real row:

`theme-picker`, `theme-manual`, `typography-filters`, `typography-manage`,
`typography-weight`, `typography-lineheight`, `typography-spacing`, `typography-scale`,
`effects-enabled`, `effects-background`, `effects-entrance`, `effects-hover`,
`effects-panel`, `effects-intensity`, `cursor-light`, `cursor-light-size`, `cursor-custom`,
`cursor-shape`, `cursor-trail`, `cursor-trail-count`, `preset-export`, `preset-import`,
`language`, plus one entry with the page id `opencode-sonmai` for the page itself.

## Fix included: the language picker does nothing

**Reported:** choosing English or Tiếng Việt leaves the copy following OpenCode.

**Root cause, confirmed by running it:** `writePreset` in `compose.ts` copies `version`,
`name`, `author`, `recommends`, `typography`, `effects`, `cursor` — every top-level field of
the preset except `language`. `SettingsPage.onChange` routes every patch through
`writePreset`, so `{ language: "vi" }` is dropped before the store sees it; the store stays
`"auto"` and `pickLanguage` keeps resolving from `ctx.locale.locale()`.

```
writePreset(d, { language: "vi" })  -> d.language === "auto"
writePreset(d, importedPreset)      -> d.language === "auto"   // import has the same bug
```

The picker's props are reactive (the compiled page reads `get preset()` per access), and
`useTranslate` resolves the language when it is called, so fixing the store is enough for
the copy to change; no extra UI plumbing is needed.

**Fix:** copy `language` in `writePreset`. One line, but the regression test matters, because
an optional field missing from a spread is invisible to the type checker.

**Test:** `writePreset(draft, { language: "vi" })` changes `draft.language`; applying an
imported preset keeps its language; a language-only patch leaves every other section alone.

**Also changed:** the page's search entries currently build their titles with `ctx.t`, which
follows the app's language. They should use `translate(pickLanguage(...))` so search results
match the copy the rest of the page is showing. The nav label stays `ctx.t`: that is the
host's settings nav, not the plugin's copy, and it follows the app on purpose.

## My calls

- The tab label is "Chung" / "General" rather than "Setting", to avoid a tab named
  "Setting" inside Settings. Trivial to rename.
- Tabs do not persist into the preset.
- Row-level search entries, not section-level ones.
- Filters inside a tab are not kept when switching tabs.

## Tests

- `tabForEntry` maps every entry id to the tab that renders it; unknown ids fall back to the
  stored tab.
- The stored tab is validated: a known id is kept, anything else falls back.
- Every `SettingEntry.id` (other than the page id) appears as a `SettingsRow id=` in the
  section sources, so a renamed row cannot silently break search.
- Existing theme/typography/effects/cursor/preset tests keep passing.
