# Sơn Mài

**English** · [Tiếng Việt](README.vi.md)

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
| Typography (Chữ) | A font catalog checked against your installed fonts, real previews, and an opt-in override for UI and code fonts, plus weight, line height, letter spacing, size scale |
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
  the catalog renders real previews instead of claiming a font exists.
- **Effects and cursor.** Generated CSS keyed to the app's own data attributes, gated by the
  app's Reduce motion setting. The pointer layer is one `pointermove` listener coalesced
  through `requestAnimationFrame`; positions are written as transforms so they stay on the
  compositor.
- **Presets.** A preset is a small JSON file validated before it is applied. Cursor images
  are data URLs, resized and size-capped in the window.
- **Language.** The picker changes Sơn Mài's own copy only. OpenCode's interface language
  stays where the app puts it.

## Privacy and safety

- No network requests, telemetry, analytics, or remote presets.
- The plugin reads its own store (`plugin.opencode-sonmai.preset`). It writes app-owned
  `opencode-theme-id` only when you click a theme card, never in the background.
- The settings page remembers its last tab in `localStorage["opencode-sonmai:tab"]`.
- It does not patch the app bundle or touch files outside the plugin store.
- Cursor images stay in the local store; nothing is uploaded.

## Limitations

- **The terminal font is copy-only.** The terminal reads its setting in code, not CSS, so
  Sơn Mài shows you the stack to paste into Settings › General rather than pretending to
  apply it.
- **Theme cards depend on app storage.** If the window blocks the write, use Settings ›
  Appearance.
- **Font detection is a measurement, not proof.** A family can be labelled "not installed"
  when a substitute has the same metrics. The preview shows the truth.
- **Experimental API.** Theme and layout CSS targets the app's internal attributes. An app
  update can make a cosmetic part stop working; it fails to "no effect", not to a crash.
- **One palette set.** There is no custom palette editor by design: five finished themes
  beat five plus a colour picker that needs contrast checking.

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| Sơn Mài does not appear in Settings | Check the path in `opencode.json`, restart the app, and confirm the plugin is listed under Settings › Extensions › Plugins |
| A theme card does nothing | The window blocked the storage write; pick the theme in Settings › Appearance |
| A font is labelled "not installed" | Install the family, then reopen the tab so detection runs again |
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

Before a release, run [`docs/manual-checklist.md`](docs/manual-checklist.md). It is the
manual gate for a GUI plugin.

Source layout:

```text
src/index.ts            server entry
src/gui.tsx             GUI entry: theme/style contributions, pointer layer
src/gui/settings/       settings page, tabs, and sections
src/gui/css/            generated stylesheets (typography, effects, cursor)
src/gui/preset.ts       preset schema, defaults, parsing
src/gui/themes/         the five theme JSON files
src/server/read-file.ts RPC used for preset import and cursor upload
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

- Design: [`docs/superpowers/specs/2026-12-10-sonmai-design.md`](docs/superpowers/specs/2026-12-10-sonmai-design.md)
- Settings tabs design: [`docs/superpowers/specs/2026-12-10-sonmai-settings-tabs-design.md`](docs/superpowers/specs/2026-12-10-sonmai-settings-tabs-design.md)
- Implementation plans: [`docs/superpowers/plans/`](docs/superpowers/plans/)
- Manual test checklist: [`docs/manual-checklist.md`](docs/manual-checklist.md)

## License

MIT © 2026 Dizeno. See [LICENSE](LICENSE).
