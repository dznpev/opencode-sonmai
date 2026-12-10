# Contributing

Thanks for taking the time. This is a small plugin with one runtime dependency, the OpenCode
plugin SDK; the bar is tests, a typecheck, and a manual pass in the desktop app.

## Requirements

- Node.js 24+ (the test suite runs TypeScript directly through `node --test`).
- OpenCode Desktop 2.5.0 for manual checks.
- npm 10+.

## Setup

```bash
npm install
npm run dev      # rebuild the GUI bundle on change
```

Point your global `opencode.json` at this folder while developing (see the README's install
section), and restart the app after the first build.

## Before opening a pull request

```bash
npm test
npm run typecheck
npm run build
```

All three must pass. `npm run build` also runs `scripts/verify-bundle.mjs`, which checks the
bundle the app will actually load.

For anything a user can see or feel, run the relevant sections of
[`docs/manual-checklist.md`](docs/manual-checklist.md) in the desktop app. A GUI plugin has
no automated harness for layout or host integration; the checklist is the gate.

## Rules of the codebase

- **Tests first.** Write the failing test, watch it fail, then implement. The pure modules
  under `src/gui/` are testable without a DOM; keep logic there rather than in components.
- **No new runtime dependencies** without a reason that survives review.
- **New copy lives in both dictionaries.** Add a key to `src/gui/i18n/en.ts` and
  `src/gui/i18n/vi.ts`; `npm test` checks key parity across the two. It does not yet prove
  every string is keyed: the background and cursor-shape option labels and the font notes are
  still literals. Keying those is a known gap, not a pattern to copy.
- **Do not write app-owned state in the background.** The only app-owned key the plugin writes
  is `opencode-theme-id`, on a theme-card click. Everything else is the plugin's own store.
- **Presets stay backward compatible.** A stored preset that lacks a newer field must still
  load with its defaults.
- **Selectors that reach into the app are documented** with why they exist, so an app update
  is a known maintenance point rather than a mystery.

## Commits and pull requests

- One concern per commit. Prefer `fix:`, `feat:`, `docs:`, `chore:` prefixes.
- Describe the user-visible change and how you verified it. Mention the checklist sections
  you ran.
- Update `CHANGELOG.md` under `[Unreleased]` for behaviour changes.
- Update the README (both languages) when install steps, features, or limitations change.

## Reporting a bug

Include:

- OpenCode Desktop version and operating system.
- Sơn Mài version (Settings › Extensions › Plugins).
- What you did, what you expected, and what happened.
- Any error from the window's developer console, if you have it open.

Please do not paste preset files that contain personal cursor images; they are data URLs and
can be large.
