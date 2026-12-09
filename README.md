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

One settings page with five sections, all feeding a single portable preset:

| Section | What it controls |
| --- | --- |
| Theme | Five curated colour themes, registered in the app's own picker |
| Typography | A font catalog with real previews, a Vietnamese-coverage filter, and an opt-in override for UI and code fonts, plus weight, line height, letter spacing, size scale |
| Effects | Background motion, message entrance, hover, panel transitions, one intensity dial |
| Cursor | Pointer light, generated or uploaded cursor, pointer trail |
| Preset | Export the look to JSON, import one back |

## The gap it fills

- **Fonts are a guessing game.** Settings › General gives you three empty text boxes with no
  list and no hints. Type a name that isn't installed and it silently falls back — and
  nothing tells you which fonts actually support the language you need. Sơn Mài ships a
  catalog with real previews (including a full-diacritic Vietnamese sample) and one-click
  copy.
- **Themes are a picker only.** You cannot see what a theme does before choosing it, and
  adding one means editing JSON. Sơn Mài registers five finished themes into the app's own
  picker.

## Two things you do by hand

The app owns these, and no plugin can change that:

- **Choosing a theme.** Sơn Mài registers its themes and points you at Settings ›
  Appearance. The choice is remembered.
- **The terminal font.** UI and code fonts can be taken over by Sơn Mài with a switch. The
  terminal font cannot, because the terminal reads its setting in code rather than CSS — so
  the terminal row offers copy, not apply.

Motion follows the app's own **Reduce motion** setting rather than duplicating it.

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
