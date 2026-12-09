# Sơn Mài

A customization suite for **OpenCode Desktop** — colour, motion, typography, and cursor feel, in one place.

> Status: design written, awaiting approval. Not yet built.

## The idea

OpenCode Desktop ships a theme picker and not much else to make the app feel like *yours*.
Sơn Mài adds one settings page that feeds a single, portable preset:

| Panel | What it controls |
| --- | --- |
| Theme | Five curated colour themes, registered in the app's own picker |
| Effects | Background motion, message entrance, hover, panel transitions, one intensity dial |
| Typography | A font catalog with real previews, copy, and an opt-in override for UI and code fonts, plus weight, line height, letter spacing, size scale |
| Cursor | Pointer light, generated or uploaded cursor, pointer trail |

A preset is plain JSON, so a look is shared as a file and imported back.

## The gap it fills

Two things in the app are harder than they should be, and both are addressed here:

- **Fonts are a guessing game.** Settings › General gives you three empty text boxes with no
  list and no hints. Type a name that isn't installed and it silently falls back — and
  nothing tells you which fonts actually support the language you need. Sơn Mài ships a
  catalog with real previews (including a full-diacritic Vietnamese sample) and one-click
  copy.
- **Themes are a picker only.** You cannot see what a theme does before choosing it, and
  adding one means editing JSON. Sơn Mài registers five finished themes into the app's own
  picker.

## Three things it deliberately does not do

The app owns the settings below, and fighting them blindly produces controls that look live
but do nothing. Sơn Mài either defers or takes over only when asked:

- **Choosing the theme.** There is no API for it. Sơn Mài registers its themes and points you
  at Settings › Appearance; the choice then persists.
- **Font family and text size.** Settings › General already has UI Font, Code Font, and
  Terminal Font. Sơn Mài helps you pick one, and can take over the UI and code fonts with an
  explicit switch that is labelled as taking over. The terminal font stays the app's, because
  the terminal reads its setting in JS and CSS cannot reach it.
- **Reduced motion.** The app has System / On / Off and resolves it onto `[data-motion]`.
  Sơn Mài reads that attribute instead of duplicating the switch.

Nothing Sơn Mài sets is a stored app setting — the app's settings are closed to plugins — so
the page states which values it is overriding and which it is only advising on.

## Naming

| Thing | Value |
| --- | --- |
| Project / repo | `sonmai` |
| npm package | `opencode-sonmai` |
| Plugin id | `sonmai` |
| Theme keys | `sonmai:<theme-id>` |
| Stored keys | `plugin.sonmai.*` |

`sonmai` and `opencode-sonmai` are both free on npm.

The id must stay `sonmai` once published: it is baked into theme keys, so dropping the
server part (which supplies the id) would orphan every preset already shared.

## Non-goals

- Not a fork of the app, not a patch of its bundle.
- Does not restyle the terminal UI — that is `cli.json` territory.
- No network, no telemetry, no remote preset marketplace.

## Design

`docs/superpowers/specs/2026-12-10-sonmai-design.md`
