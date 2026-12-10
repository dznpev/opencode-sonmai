# Sơn Mài — design

Date: 2026-12-10
Status: historical design note — written before implementation; the README describes what ships
Target: OpenCode Desktop 2.5.0 (Windows dev box, Node 24, npm 11, no bun)

> **Historical.** This is the design as it was approved before implementation. It predates
> the settings-tab rework (`2026-12-10-sonmai-settings-tabs-design.md`) and the
> `opencode-sonmai` rename, so some details below no longer match the code: the old id
> `sonmai`, four stacked sections instead of five tabs, and the early rule against writing
> `opencode-theme-id`, which the one-click theme cards now do on a click. Kept for rationale.

## Intent

OpenCode Desktop ships a theme picker, three unlabelled font boxes, and not much else to
make the app feel like *yours*. Sơn Mài is a GUI plugin that adds one settings page for
colour, motion, typography, and cursor feel, and lets a look be exported as a file and
shared.

It is built to be published, not just used locally. That changes what "done" means: a
stranger's machine, a stranger's font, and an app update that renames a DOM node all have
to be survivable.

## Why now

Nothing like this exists for OpenCode Desktop. The community has terminal themes
(`cli.json` → `~/.config/opencode/themes/`), which do nothing for the desktop app.

Two gaps in the app itself drive this design:

- **Fonts are a guessing game.** Settings › General has three plain text inputs — UI Font,
  Code Font, Terminal Font. No list, no suggestions, no indication of which fonts are
  installed, and nothing about language coverage. The field previews itself in the font you
  type, so a typo silently falls back to the default. For Vietnamese and other diacritic-
  heavy languages this matters: many otherwise attractive fonts render tone marks badly.
- **Themes are a picker only.** Adding a theme means editing JSON in a config directory or
  installing something; there is no in-app way to see what a theme *does* before choosing.

## Goals

- One settings page, four sections, all writing to one preset.
- Five curated themes, light and dark, good enough to keep on install.
- Replace the font guessing game: a catalog, a real preview, and one click to copy a name.
- Adjustable motion, weight, spacing, and cursor feel, with one intensity dial.
- A preset is a portable JSON file: export from one machine, import on another.
- Survives an app update. Losing a cosmetic effect is fine; breaking the window is not.
- Never fights the app. Where the app owns a setting, Sơn Mài defers and explains.

## Non-goals

- Not a fork, not a bundle patch. No editing of `app.asar`.
- No TUI styling. That is `cli.json` and the terminal theme format.
- No network calls, no telemetry, no in-app marketplace. Sharing is a file.
- No per-session looks. One look, app-wide.
- Does not bundle font files. We point at fonts the system already has.

## Anti-goals

Failures even if the code works:

- A shipped theme below WCAG AA for body text (4.5:1) in either mode.
- Visible stutter, or idle CPU use, on a long session.
- Text that is hard to read, or that keeps moving while the user types.
- The window breaking when a selector disappears, instead of losing one effect.
- A preset format that cannot change without breaking files already shared.
- A control that looks live but does nothing, because the app overrides it.
- A preset that balloons into a binary blob and stops being shareable as text.

## Constraints found in the app

Verified by unpacking the installed 2.5.0 bundle and reading its renderer and main-process
code, plus the published `@opencode/plugin@2.5.0` type surface.

1. **Themes are a `:root` variable block.** The app writes
   `:root { color-scheme; --text-mix-blend-mode; …derived…; …theme… }` and sets
   `dataset.theme` / `dataset.colorScheme`. A theme maps onto ~1,500 CSS variables. The
   `Theme` registry accepts the app's file format (`palette` or `seeds`, plus
   `overrides`/`v2Overrides`) and its `palette` is 7 required colours + 4 optional.
2. **There is no API to select a theme.** `ctx.appearance` exposes only `font("mono")` and
   `mode()`. The choice lives in `localStorage["opencode-theme-id"]` with cached CSS under
   `opencode-theme-css-light|dark`; the scheme in `opencode-color-scheme`. Not API. Only
   the user, in Settings › Appearance, changes the theme.
3. **A theme choice persists across restarts**, so the one manual gesture is paid once.
4. **The app owns font family and size.** `appearance.sans`, `.mono`, `.terminal`, and a
   size value (default 14) feed `--font-family-sans`, `--font-family-mono`, and
   `--font-size-*`. The app writes them as inline styles on `documentElement`, so a
   stylesheet rule wins only with `!important`.
5. **Plugin settings cannot be written into the app.** The preload bridge exposes only
   `windowID`, `bootstrap`, `storageSnapshot`, `plugins`, `getPathForFile`. The app's
   `settings.v3` store is written through an internal `StorageUpdate` IPC that the bridge
   does not expose, and `ctx.storage` is namespaced to `plugin.<id>.*`, which the app never
   reads. Writing the `.dat` file behind the app's back is off the table: the store keeps
   revisions in memory and would overwrite or conflict, failing silently.
6. **The font inputs are free text with no list and no enumeration API.** No
   `queryLocalFonts`, no `document.fonts.check`, no built-in catalog anywhere in the
   renderer. Each row is a `TextInput` whose `placeholder` is a font stack and whose
   `style.font-family` is the current value, so you see the truth only after typing it.
7. **The app owns reduced motion.** Settings › Appearance has
   `Reduce motion: System / On / Off`, resolved onto
   `documentElement[data-motion="reduce"|"full"]`; its own CSS keys off that attribute, and
   a `prefers-reduced-motion` listener covers the case where the attribute is absent.
8. **Plugin `Style` is prepended to `<head>`.** At equal specificity the app wins; a rule
   that must beat it needs `:root:root`.
9. **The GUI reserved-id check is narrow, and only for GUI plugins.** It rejects an id that
   is exactly `opencode`, under it (`opencode.<x>`), or containing it (`<x>.opencode`).
   `opencode-sonmai` uses a hyphen, so it is allowed. Built-ins: `context, btw, debug,
   terminal, file, review, details, browser, pairing, updater, ssh, wsl, microsoft-office,
   sources, goal, mcp-app`.
10. **DOM hooks are internal.** `[data-component=…]`, `[data-slot=…]`, `[data-theme=dark]`,
    `[data-color-scheme=…]`, `[data-motion=reduce]`. Not an API; they move.
11. **`ctx.system.save`** opens a save dialog; **`ctx.desktop.pick`** returns absolute
    paths. Windows have no Node built-ins, so reading a picked file needs the server part
    over RPC.

## Naming

| Thing | Value |
| --- | --- |
| Repo / directory | `sonmai` |
| npm package | `opencode-sonmai` (free on npm) |
| Plugin id | `opencode-sonmai` (from the server part's `Plugin.define`) |
| Theme keys | `opencode-sonmai:<theme-id>` |
| Stored keys | `plugin.opencode-sonmai.*` |

Curated themes are named `Sơn Mài · <name>` so the app's alphabetical picker keeps them
together. The id must stay `opencode-sonmai` once published: it is baked into theme keys,
so changing it would orphan every shared preset.

## Approaches

**A. Own everything through CSS.** One stylesheet, colours included, beating the app with
`:root:root`. Uniform and powerful, but it re-implements the app's colour derivation, loses
the startup colour cache, and fights the app — including over fonts the user chose.

**B. Follow the app, fill the gaps — chosen.** Colours go through the `Theme` registry and
are chosen in the app's picker. Typography fills the discovery gap and, where CSS can reach
it, offers an explicit opt-in override that beats the app's inline style; everything else it
adds sits beside the app's own settings. Motion reads the app's resolved `data-motion`.
Effects and cursor are the only CSS that overrides the app, and they are cosmetic, optional,
and fail quietly.

**C. Effects and cursor only.** Safest, but drops the theme and typography work, which is
most of the visible pay-off.

B is chosen because it takes the app's decisions as the default and only overrides where the
user explicitly asks. The visible default is "the app decides"; the opt-in is one switch away,
labelled with what it takes over. The cost is that selecting a theme is a second gesture after
import. Accepted, and stated in the UI.

## Parts

```
opencode-sonmai
├── src/index.ts          server part: id sonmai, RPC readFile
├── src/rpc.ts            shared RPC contract
├── src/gui.tsx           ./gui-experimental entry
└── src/gui/
    ├── definition.ts     Plugin.define: stores, icons, i18n
    ├── store.ts          preset schema, defaults, migration
    ├── themes/           5 theme JSON files (light + dark each)
    ├── theme.ts          registers themes; reads the current selection (best effort)
    ├── fonts.ts          curated catalog + language metadata
    ├── css/typography.ts emits overrides (opt-in) and weight/spacing/size-scale CSS
    ├── css/effects.ts    emits effect CSS from preset + data-motion
    ├── css/cursor.ts     emits cursor CSS + the pointer layer
    ├── page.tsx          settings page, four sections
    └── i18n/{en,vi}.ts
```

## The settings page

A `SettingsPage` with id `opencode-sonmai`, four `SettingsSection`s in one page — the point is one
place, not four pages.

### Theme

Five curated themes, each rendered as a preview card: background, surface, text, accent, and
diff colours, at the size and proportions of a real message block. Clicking a card applies
the theme.

**Applying is one click, and it writes app state.** This is the one place the plugin writes
to something the app owns. The app already listens for a `storage` event on its own
`opencode-theme-id` key (its cross-window sync), and applies whatever id it finds. The
plugin therefore does what a second window would: `localStorage.setItem` the key, then
dispatch the same `storage` event. Without the dispatch, the write would only take effect on
the next restart, because a document never receives its own `storage` event.

The cards sit on their own full-width line below the description. Above 640px the app lays a
settings row out as one non-wrapping flex line and sizes the control to its content, so a
strip of five cards overflows the list and squeezes the copy to zero width. `Ui.SettingsRow`
has no prop for that, so the section styles its own row (`data-action="theme-picker"`) to
wrap; the selectors are pinned in `wide-row.test.ts`.

If the write throws (storage blocked, opaque origin) the section reports it and falls back to
the manual step below. It never claims success it did not achieve.

The manual path stays: a row explains that a theme can also be chosen in Settings ›
Appearance, with a button calling `ctx.layout.settings("appearance")`.

Selection detection is best effort: `localStorage["opencode-theme-id"]` when readable, else
`data-theme`/`data-color-scheme` on the root, else "unknown". Unknown shows no tick and no
error. The tick is re-read on a `MutationObserver` of the root attributes, which the app
rewrites on every theme switch.

No custom palette editor. Five well-made themes beat five plus a colour-picker that the user
has to make look good; and every custom palette would need contrast checking we cannot do
well in-app.

### Language

The plugin's own copy has a language picker: **Follow OpenCode**, English, or Tiếng Việt.

`ctx.t` follows the app's interface language, which a plugin cannot set, so the plugin
resolves its own copy with `pickLanguage(preference, ctx.locale.locale())`. The preference
lives in the preset, which means it travels with an exported preset and survives a restart.
It changes only this settings page; OpenCode's own interface language stays where the app
puts it.

### Typography

Two things happen here, and they have different mechanisms.

**Finding a font.** The app gives three empty text boxes with no list, no hints, and no
language info (constraint 6). Sơn Mài ships a catalog instead:

- A list per role (UI / code / terminal), each entry with the font stack, a
  Vietnamese-coverage flag, and a one-line note. Filter switches: *has Vietnamese*,
  *monospace only*, plus a search box.
- **Installed check.** Each entry is measured against the installed fonts (a family that is
  not installed renders at the fallback's width, so it can be told apart by measuring). An
  entry that is not installed is labelled `not installed` and its Use button is disabled:
  applying a missing family silently falls back, which reads as a broken feature. The
  measured set is unknown until mount, and an unknown set counts as available so nothing is
  hidden wrongly.
- **Real preview.** Every entry renders the same two samples — a Vietnamese paragraph with
  full diacritics (`Đặng Thuỳ Trâm — ắằẳẵặ ụỷỹỵ ơ ư ổ ộ`) and a code snippet — in the real
  font stack, so an installed family looks different from its neighbours.
- The catalog is ordered so families that ship with the operating system come first.

**Applying a font.** The app's settings cannot be written from a plugin (constraint 5), but
the app applies fonts as *inline styles* on the root element, which a stylesheet rule with
`!important` can beat. So Sơn Mài offers two modes per role:

| Role | Apply | Why |
| --- | --- | --- |
| UI font | `:root:root { --font-family-sans: … !important }` | beats the inline style |
| Code font | `:root:root { --font-family-mono: … !important }` | same |
| Terminal font | copy only, no apply | the terminal pane reads the setting in JS, so CSS cannot reach it |

When UI or code override is on, the page says so plainly — *"Sơn Mài is managing this font.
Settings › General has no effect on it while this is on."* — with a switch that hands
control back to the app. It never claims to manage the terminal font.

**What else Sơn Mài writes**, independent of the override: `--font-weight-*`,
`--line-height-*`, `--letter-spacing-*`, and, when the size slider leaves 1, a scaled
`--font-size-*` computed from the app's own base. Nothing is emitted while every control sits
at "system".

### Effects

Background motion (off / aurora / grain / drift), message entrance, hover response, panel
transition, and one intensity dial (0–100 %) scaling amplitude and duration together. A
master switch. No reduced-motion control — the app owns it (constraint 7) and this page says
so instead of duplicating it.

### Cursor

Three independent toggles: pointer light, custom cursor, pointer trail, each with
size/strength. The custom cursor can be generated (shape + colour from the theme palette) or
uploaded. Upload picks a file, resizes to 32×32 on a canvas in the window, and stores a small
PNG data URI in the preset:

- Source limit 512×512 and 2 MB; result capped at 32×32 and ~6 KB after encoding.
- A preview shows the cursor at 100 % on a checkered background.
- If the encoded result exceeds the cap, the UI says so and offers generation instead.
- Preset import rejects files over 256 KB with a clear message, not a crash.

## Preset format

Portable, versioned, independent of the store's internal layout.

```json
{
  "$schema": "https://sonmai.dev/preset.json",
  "version": 1,
  "name": "Sơn Mài · Mực",
  "author": "",
  "recommends": {
    "theme": "opencode-sonmai:muc",
    "uiFont": "Be Vietnam Pro, sans-serif",
    "codeFont": "JetBrains Mono, monospace"
  },
  "typography": { "uiFont": null, "codeFont": null, "weight": null, "lineHeight": null, "letterSpacing": null, "scale": 1 },
  "effects": { "enabled": true, "background": "aurora", "intensity": 40, "hover": true, "entrance": true, "panel": true },
  "cursor": { "light": true, "lightSize": 220, "shape": "dot", "image": null, "trail": false, "trailCount": 8 }
}
```

- `recommends` is advice, not a command. The app owns the theme, so import shows it with the
  Appearance deep-link and never pretends it applied it. For fonts, `recommends` is what the
  Import screen offers to apply; `typography.uiFont`/`codeFont` is what is actually overridden.
- `null` in typography means "leave the app's value alone" — for `uiFont`/`codeFont` that
  means no override, for the others no CSS at all.
- `cursor.image` is `null` or a `data:image/png;base64,…` string under the size cap.
- Unknown keys are ignored; a missing key takes its default; `version` above ours is refused
  with a message.

## How each layer is applied

**Colours.** Five theme files in the app's format, registered with `ctx.add(Theme, …)`.
`palette` per mode plus `overrides` only where derivation is wrong for that theme.

**Typography.** Two independent groups of writes:

- *Overrides* (only when the user turns them on): `--font-family-sans` and
  `--font-family-mono` under `:root:root` with `!important`, which beats the app's inline
  style. Turning one off removes the rule and the app's inline style applies again. The
  terminal font has no override because nothing in CSS reaches it.
- *Additions* (always, when set): `--font-weight-*`, `--line-height-*`,
  `--letter-spacing-*`, and scaled `--font-size-*` when `scale ≠ 1`.

**Effects.** Keyframes and variables on `:root:root`; rules anchored on
`[data-component=…]` / `[data-slot=…]` under a root attribute we set ourselves. Each effect
is its own rule set behind its own flag, so a vanished selector costs exactly one effect.
Motion is gated on `:root[data-motion="reduce"]` (the app's resolved answer); looping
effects also pause while the composer has focus. Entrance and hover keep running while
typing, because blocking those would make them never appear.

**Cursor.** Generated or uploaded SVGs/PNGs via `cursor`. Pointer light and trail are
`pointer-events: none` layers driven by one `pointermove` listener coalesced through
`requestAnimationFrame`.

Each position is written as a `transform` on the layer element, **never** as a custom
property on `:root`: changing a root custom property invalidates the whole style tree, which
made the pointer feel like input lag. The light and each trail node carry `contain: strict`
and `will-change: transform`, so moving them costs no layout and no style recalculation.
Trail length is capped at 12. `start()` is idempotent and reuses the element it created, so
toggling the effect cannot stack nodes.

**Files.** One RPC, `sonmai.readFile({ path, maxBytes })`, returns bytes as base64 for both
preset import and cursor upload. The window does the resizing and encoding, since it has a
canvas and the server does not need to.

## Stored state

One `Store.global` holding the preset plus a schema version, validated by an `effect`
`Schema`. Phase 0 verifies whether a persisted value failing its schema resets to `initial`;
if it does, `version` lives beside the validated object in a looser raw store.

## Accessibility

- Curated themes checked by hand for 4.5:1 body text in both modes before shipping.
- Motion follows the app's resolved setting, which already covers the OS preference.
- No effect moves text, and no looping effect runs while the user is typing.
- Every control in the page has an effect; nothing is decorative-but-inert.
- Vietnamese samples use full diacritics so a font that mangles tone marks is visible.

## Performance budget

- Idle cost: no timers, no listeners when every effect is off.
- Animation uses only `transform` and `opacity`.
- One `pointermove` listener, rAF-coalesced, paused on blur.
- Trail capped at 12 nodes.
- 500+ messages with every effect on must hold ~50 fps on the dev machine; otherwise the
  effect is cut, not tuned forever.

## Build and release

npm, not bun. `vite` + `vite-plugin-solid` + `gui()` from `@opencode/plugin/gui/vite`,
emitting the single CommonJS file the app loads. Dev loop is `vite build --watch` with the
repo registered as a local plugin directory in the global `opencode.json`. Pin
`@opencode/plugin` to 2.5.0 to match the installed app, because the GUI API is experimental.

Unit tests use `node --test` over the pure parts: preset validation and size limits,
migration, theme-file generation, font-catalog lookups, and CSS generation with each flag on
and off. The GUI has no automated harness, so a manual checklist ships with the repo.

## Phases

| Phase | Content | Ends when |
| --- | --- | --- |
| 0 | Scaffold: package, server part with id, `readFile` RPC, empty settings page, store round-trip; spike the store-schema reset question | plugin loads, page visible, a stored value survives restart |
| 1 | Themes: 5 curated light+dark, registered in the picker, guide panel with selection detection and deep-link | picking one in Appearance changes the window; the panel shows the right tick |
| 2 | Typography: catalog, filters, real preview, copy, UI/code override with switch, plus weight/spacing/scale CSS | a font can be found, judged, applied to UI and code, and handed back to the app; terminal shows copy only |
| 3 | Effects: background, entrance, hover, panel transition, intensity, `data-motion` gating | effects obey on/off/intensity and the app's reduce-motion setting |
| 4 | Cursor: light, generated cursor, uploaded cursor, trail | all four work, sizes are capped, none runs while idle |
| 5 | Export/import, docs, screenshots, publish | a stranger installs from npm, imports a preset, and lands on the right theme |

Phases 1 and 2 are the first release — they are the two that fix real gaps in the app.
3 and 4 follow as 1.1.

## Left to the builder

- The five palettes, their names, and which overrides each needs.
- The font catalog's contents: which families, in which roles, and each one's
  Vietnamese-coverage verdict (verified by eye on the diacritic sample).
- The exact CSS for "aurora", "grain", "drift".
- Which DOM selectors each effect targets, and its fallback when missing.
- Whether the pointer light sits above or below the timeline.
- Icon artwork; the settings-page and palette-entry copy.
- The manual test checklist's steps.
- Whether `$schema` is hosted or shipped inline.
