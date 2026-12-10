# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] — unreleased

First pre-release. Not on npm yet; install from the repository.

### Added

- Five curated themes (Lacquer, Ink, Jade, Cinnabar, Mist) with light and dark palettes,
  registered in OpenCode Desktop's own theme picker.
- Theme preview cards that apply a theme in one click through the app's cross-window sync.
- A settings page with five tabs: Appearance, Typography, Effects, Cursor, General.
- A font catalog for UI, code and terminal roles, checked against the installed families,
  with real Vietnamese and code previews.
- Opt-in UI and code font overrides, plus weight, line height, letter spacing and text scale.
- Effects: background motion, message entrance, hover response, panel transitions, and one
  intensity dial, all following the app's Reduce motion setting.
- Cursor: pointer light, generated or uploaded cursor, and a trail capped at 12 nodes.
- Portable presets: export to JSON, preview an import, and apply it.
- Interface language for the plugin's own copy: follow OpenCode, English, or Tiếng Việt.
- Settings search entries that open the tab holding the row, and remember the last tab.

### Fixed

- Choosing a language is now stored, including when it arrives inside an imported preset.
- Theme cards stay inside the settings list by wrapping their row instead of overflowing it.
- A font that is not installed is labelled and cannot be applied, instead of silently
  falling back.
- The pointer layer writes transforms rather than root custom properties, so it no longer
  causes style recalculation on every frame.

[Unreleased]: https://github.com/dznpev/opencode-sonmai/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/dznpev/opencode-sonmai/releases/tag/v0.1.0
