# Sơn Mài

A customization suite for **OpenCode Desktop** — colour, motion, typography, and cursor feel, in one place.

> Status: v1 built and tested locally. Not yet published.

## Install

Add the package to the global `opencode.json`:

```jsonc
{
  "plugins": ["opencode-sonmai"],
}
```

Then open **Settings › Sơn Mài**.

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

## The gap it fills

- **Fonts are a guessing game.** Settings › General gives you three empty text boxes with no
  list and no hints. Type a name that isn't installed and it silently falls back — and
  nothing tells you which fonts actually support the language you need. Sơn Mài ships a
  catalog with real previews (including a full-diacritic Vietnamese sample) and one-click
  copy.
- **Themes are a picker only.** You cannot see what a theme does before choosing it, and
  adding one means editing JSON. Sơn Mài registers five finished themes into the app's own
  picker.

## One thing you do by hand

- **The terminal font.** UI and code fonts can be taken over by Sơn Mài with a switch. The
  terminal font cannot, because the terminal reads its setting in code rather than CSS — so
  the terminal row offers copy, not apply.

Themes apply in one click. That works because the app syncs its chosen theme between windows
through a `storage` event; Sơn Mài writes the same key and dispatches the same event, which is
exactly what a second window would do. If the write is blocked the section says so and offers
Settings › Appearance instead.

Motion follows the app's own **Reduce motion** setting rather than duplicating it.

The font catalog is checked against the fonts actually installed, so a family you do not have
is labelled and cannot be applied — applying it would only fall back silently and look broken.

## Naming

| Thing | Value |
| --- | --- |
| Project / repo | `sonmai` |
| npm package | `opencode-sonmai` |
| Plugin id | `opencode-sonmai` |
| Theme keys | `opencode-sonmai:<theme-id>` |
| Stored keys | `plugin.opencode-sonmai.*` |

The id must stay `opencode-sonmai` once published: it is baked into theme keys, so changing it
would orphan every preset already shared.

## Development

```bash
npm install
npm run build      # vite build + bundle verification
npm test           # node --test over the pure modules
npm run typecheck
npm run dev        # vite build --watch
```

Before a release, run `docs/manual-checklist.md`.

## Non-goals

- Not a fork of the app, not a patch of its bundle.
- Does not restyle the terminal UI — that is `cli.json` territory.
- No network, no telemetry, no remote preset marketplace.

## Design

- Spec: `docs/superpowers/specs/2026-12-10-sonmai-design.md`
- Plan: `docs/superpowers/plans/2026-12-10-sonmai-implementation.md`
