# Sơn Mài

**English** · [Tiếng Việt](https://github.com/dznpev/opencode-sonmai/blob/master/README.vi.md)

A customisation suite for [OpenCode Desktop](https://opencode.ai): five curated colour
themes, typography, motion, and cursor feel — one settings page, one portable preset.

> **Status:** pre-release `0.1.0`. Built and tested against OpenCode Desktop 2.5.0 on
> Windows. Not published to npm yet; install from this repository.

## Why

OpenCode Desktop gives you a theme picker and three free-text font fields. That leaves gaps:

- **Fonts are guesswork.** Type a family that is not installed and it silently falls back.
  Nothing tells you which fonts support Vietnamese, or what a stack will look like.
- **Themes are a picker only.** You cannot preview one before choosing it, and adding one
  means writing JSON.
- **Motion and pointer feel have no settings at all.**

Sơn Mài fills those gaps without patching the app.

## What it does

Five tabs over one portable preset:

| Tab | What it controls |
| --- | --- |
| Appearance (Giao diện) | Five curated colour themes as preview cards; click one to apply it |
| Typography (Chữ) | UI, code and terminal roles over one catalog: installed detection, downloadable Google Fonts, an editable preview sample, status and language filters, plus weight, line height, letter spacing and size scale |
| Effects (Hiệu ứng) | Background motion, message entrance, hover, panel transitions, one intensity dial |
| Cursor (Con trỏ) | Pointer light, generated or uploaded cursor, pointer trail |
| General (Chung) | The page's own language, plus preset export and import |

Settings' own search indexes the rows above: picking a result opens its tab and highlights
the row.

The five themes are **Lacquer**, **Ink**, **Jade**, **Cinnabar**, and **Mist**, each with a
light and a dark palette. They are registered into the app's own theme picker, so they work
anywhere a built-in theme does.

## Requirements

- **OpenCode Desktop 2.5.0.** The GUI plugin API is experimental
  (`./gui-experimental` in this package) and can change between app releases.
- **Node.js 24+** to build and test the plugin. Not needed to use it once installed.

Tested on Windows 11. The code avoids platform-specific APIs, but macOS and Linux are not
verified yet.

## Install

### From npm (after the first publish)

Add the plugin to the global `opencode.json`:

```jsonc
{
  "plugins": ["opencode-sonmai"]
}
```

### From this repository (today)

Clone it, build once, then point the config at the folder:

```bash
git clone https://github.com/dznpev/opencode-sonmai.git
cd opencode-sonmai
npm install
npm run build
```

```jsonc
{
  "plugins": ["C:/Users/you/src/opencode-sonmai"]
}
```

Use an absolute path with forward slashes on Windows. The config lives at:

| Platform | Path |
| --- | --- |
| Windows | `%USERPROFILE%\.config\opencode\opencode.json` |
| macOS / Linux | `~/.config/opencode/opencode.json` |

Restart the app, then open **Settings › Sơn Mài**. If it is not listed, check
**Settings › Extensions › Plugins** and the [Troubleshooting](#troubleshooting) section.

## How it works

- **Themes.** Each theme is a normal app theme contributed by the plugin, so it appears in
  Settings › Appearance. Clicking a card writes the app's own
  `localStorage["opencode-theme-id"]` key and dispatches the `storage` event the app already
  listens to for cross-window sync. That is why one click is enough, with no restart. If the
  write is blocked, the card says so and points at Appearance.
- **Typography.** Overrides are CSS custom properties applied with `!important`, because the
  app writes its own font inline. Installed families are detected by measuring a sample;
  the catalog renders real previews, using the sample text you type, instead of claiming a
  font exists. A family the system does not have can be downloaded on request: the server
  fetches its CSS from Google Fonts, inlines the files as data URLs, and the renderer caches
  the result in IndexedDB and injects `@font-face`. On startup a cached family is restored
  with no network; a system copy always wins over a download.
- **Effects.** Generated CSS keyed to the app's own data attributes, gated by the app's
  Reduce motion setting.
- **Cursor.** One `pointermove` listener coalesced through `requestAnimationFrame`;
  positions are written as transforms so they stay on the compositor. The pointer does not
  currently honour Reduce motion; see [Limitations](#limitations).
- **Language.** The picker changes Sơn Mài's own copy only. OpenCode's interface language
  stays where the app puts it.
- **Presets.** See [Presets](#presets) below.

## Presets

A preset is a JSON file holding the visual settings. Export writes it wherever you choose;
import shows the preset's name, warnings and theme advice before applying it.

- Preset files are capped at 256 KiB; a cursor image inside one is capped at 32 KiB.
- A cursor image is drawn from a source no larger than 512×512 at 32×32.
- A preset whose `version` is above 1 is refused; this build understands version 1.
- `recommends.theme` is advice, not applied automatically — the import shows a link to
  Appearance instead.
- The interface language travels with the preset.

## Privacy and safety

- **No background network.** The plugin makes no network request until you confirm a font
  download; that request goes to Google Fonts and the result is cached in IndexedDB. There is
  no telemetry, analytics, or remote preset fetching.
- **Reads:** its own store (`plugin.opencode-sonmai.preset`), the app's
  `opencode-theme-id`/`data-theme` to show which theme is selected, only files you pick for
  import or a cursor image, and its own IndexedDB font cache
  (`opencode-sonmai`/`fonts`) plus the download consent flag
  (`localStorage["opencode-sonmai:font-consent"]`).
- **Writes:** its own store, its last settings tab (`localStorage["opencode-sonmai:tab"]`),
  the download consent flag after you confirm, the IndexedDB font cache, the preset file you
  choose to export, and app-owned `opencode-theme-id` only when you click a theme card —
  never in the background.
- It does not patch the app bundle or edit the app's config.
- Nothing is uploaded; cursor images stay in the local store.

## Limitations

- **The terminal font is copy-only.** The terminal reads its setting in code, not CSS, so
  Sơn Mài shows you the stack to paste into Settings › General rather than pretending to
  apply it.
- **Theme cards depend on app storage.** If the window blocks the write, use Settings ›
  Appearance.
- **Font detection is a measurement, not proof.** A family can be labelled "not installed"
  when a substitute has the same metrics. The preview shows the truth.
- **Downloaded fonts live in the app cache.** They are stored in IndexedDB, not installed on
  the system, and are lost if the cache is cleared or the window opens in a profile that
  blocks storage. The family then shows as downloadable again. Only the bundled catalog
  families can be downloaded, at weights 400, 500 and 700.
- **One family per role.** UI and code each apply a single stack, and the sample is a preview
  only: it is not saved with the preset and is not per-element typography.
- **Experimental API.** Theme and layout CSS targets the app's internal attributes. An app
  update can make a cosmetic part stop working; it fails to "no effect", not to a crash.
- **One palette set.** There is no custom palette editor by design: five finished themes
  beat five plus a colour picker that needs contrast checking.
- **The pointer ignores Reduce motion.** Effects stop, but the pointer light and trail keep
  following the pointer. Making them stop is a known gap, not a setting.

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| Sơn Mài does not appear in Settings | Check the path in `opencode.json`, restart the app, and confirm the plugin is listed under Settings › Extensions › Plugins |
| A theme card does nothing | The window blocked the storage write; pick the theme in Settings › Appearance |
| A font is labelled "not installed" | Install the family, download it from the row, or reopen the tab so detection runs again |
| A font download fails | The request goes to Google Fonts: check the connection and retry; the font page link opens the family's site |
| A downloaded font disappeared | The IndexedDB cache was cleared or blocked; open the tab and download it again |
| Effects do not animate | Check the master switch and the app's Reduce motion setting |
| A settings search result does not open | Only indexed rows are listed; the page still opens on its last tab |
| The window looks wrong after an app update | Disable the plugin under Extensions; internal selectors may have moved |

## Development

```bash
npm install
npm run build      # vite build + bundle verification
npm test           # node --test over the pure modules
npm run typecheck
npm run dev        # vite build --watch
```

Before a release, run [`docs/manual-checklist.md`](https://github.com/dznpev/opencode-sonmai/blob/master/docs/manual-checklist.md). It is the
manual gate for a GUI plugin.

Font downloads go through the `loadWebFont` RPC (`src/server/font-css.ts`). It only accepts
the bundled Google families, weights `400`/`500`/`700`, and hosts `fonts.googleapis.com` /
`fonts.gstatic.com`; it caps the CSS at 200 KiB, each file at 512 KiB and the whole family at
2 MiB, then returns one CSS string with the font files inlined as data URLs. The renderer's
`ensureWebFont` checks the IndexedDB cache first (`src/gui/settings/font-cache.ts`) and only
calls the RPC when the user has consented.

Source layout:

```text
src/index.ts            server entry
src/gui.tsx             GUI entry: theme/style contributions, pointer layer
src/gui/settings/       settings page, tabs, and sections
src/gui/css/            generated stylesheets (typography, effects, cursor)
src/gui/preset.ts       preset schema, defaults, parsing
src/gui/themes/         the five theme JSON files
src/server/read-file.ts RPC used for preset import and cursor upload
src/server/font-css.ts  loadWebFont RPC: Google Fonts allowlist, caps, data URLs
scripts/verify-bundle.mjs  post-build sanity check
```

## Naming

| Thing | Value |
| --- | --- |
| Project / repository | `opencode-sonmai` |
| npm package | `opencode-sonmai` |
| Plugin id | `opencode-sonmai` |
| Theme keys | `opencode-sonmai:<theme-id>` |
| Plugin store | `plugin.opencode-sonmai.preset` |
| Settings tab state | `opencode-sonmai:tab` |
| App theme key (written on click only) | `opencode-theme-id` |
| Author | Dizeno ([@dznpev](https://github.com/dznpev)) |

The plugin id must stay `opencode-sonmai` once published: it is baked into theme keys, so
renaming it would orphan every preset already shared.

## Documentation

- Current design (settings tabs): [`docs/superpowers/specs/2026-12-10-sonmai-settings-tabs-design.md`](https://github.com/dznpev/opencode-sonmai/blob/master/docs/superpowers/specs/2026-12-10-sonmai-settings-tabs-design.md)
- Manual test checklist: [`docs/manual-checklist.md`](https://github.com/dznpev/opencode-sonmai/blob/master/docs/manual-checklist.md)
- Historical notes: the [original design](https://github.com/dznpev/opencode-sonmai/blob/master/docs/superpowers/specs/2026-12-10-sonmai-design.md)
  and its [implementation plan](https://github.com/dznpev/opencode-sonmai/blob/master/docs/superpowers/plans/2026-12-10-sonmai-implementation.md)
  were written before the tab rework and the `opencode-sonmai` rename. They are kept for
  rationale, not as a description of what ships.

## Contributing

See [CONTRIBUTING.md](https://github.com/dznpev/opencode-sonmai/blob/master/CONTRIBUTING.md)
for setup, the pre-PR gates, and the codebase rules. Before a release, run the
[manual checklist](https://github.com/dznpev/opencode-sonmai/blob/master/docs/manual-checklist.md).

## Changelog

See [CHANGELOG.md](https://github.com/dznpev/opencode-sonmai/blob/master/CHANGELOG.md).

## License

MIT © 2026 Dizeno. See [LICENSE](https://github.com/dznpev/opencode-sonmai/blob/master/LICENSE).
