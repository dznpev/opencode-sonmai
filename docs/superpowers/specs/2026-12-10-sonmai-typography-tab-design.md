# Typography tab redesign — design

2026-12-10

## Intent

The Type tab is the weakest screen in the plugin: fourteen font rows in one long list, a
fixed Vietnamese sample nobody can change, a "Use" button that never says which role it
sets, and four numeric controls whose effect is hard to see. The user wants to type their
own sample, see what each font is for, change weights and sizes by typing a number, and get
fonts that are not installed **without leaving the app**.

## What the current build actually does

Measured against the installed app's own stylesheet, not guessed:

- A `:root:root` override of `--font-weight-regular`, `--font-size-*`,
  `--letter-spacing-normal` and `--line-height-base` does work: computed styles followed the
  override at 700 / 20px / 0.1em / 2.
- The app still uses fixed values beside those tokens: 30 rules use the weight token against
  99 rules with a literal `440`/`530`; 36 rules use a size token against 91 with a literal
  `13px`/`14px`/`16px`. So overrides reach token-based components only.
- `--letter-spacing-normal` is used in 42 rules and never duplicated as a literal, so it does
  reach everything it can. The step was the problem: `0.005em` is 0.07px at 14px.
- Weight stepped by 10 around 440, and scale by 5%, both below what most fonts make visible.
- The renderer cannot load a remote font: the app's CSP is
  `font-src 'self' data: blob:`, `connect-src` only for declared domains. The plugin's server
  entry is plain Node and can fetch. Google Fonts' CSS endpoint works without an API key:
  three weights of Be Vietnam Pro return nine woff2 subset files, about 11 KB each.

## Goals

- A sample field the user can edit; every row previews with that text.
- Three explicit roles instead of one list: Interface, Code, Terminal.
- Each row states what it is for and what is currently applied.
- Numeric fields for weight, line height, letter spacing and text scale, with +/- as fine
  adjustment.
- Weight and scale visibly change the conversation text, not just token-based chrome.
- Fonts that are missing can be **downloaded and used inside the app** on demand, cached
  locally, with a link to the font page for a system install.
- Font notes and UI labels follow the plugin language.

## Non-goals

- Writing fonts into the operating system: no registry keys, no font directories, no
  `fc-cache`. The user installs system-wide only through the font's own page.
- A global `!important` rewrite of every literal font size in the app.
- Per-font weight or spacing settings.
- Persisting the sample text across restarts (it is a scratch preview, not a setting).
- Listing every one of Google Fonts' ~1,960 families. The catalog is curated.

## Approaches considered

- **A. Keep the four controls, make them visible and honest — chosen.** Bigger steps and
  numeric entry; token overrides stay; the four properties are additionally set on
  `[data-component="markdown"]` so chat text responds.
- **B. Remove weight and scale.** Keeps only what the app tokenises fully (family,
  line-height, letter-spacing). Honest, but drops features the user asked for.
- **C. Force literals with `!important` on many selectors.** Rejected: fragile against app
  updates and can flatten emphasis or break layouts.
- **D. Install fonts into the OS.** Rejected by the user: too invasive, platform-specific and
  risky. The in-app download reaches the same outcome for UI and code.

## The tab

```text
Chữ
[ Giao diện ] [ Code ] [ Terminal ]

Đang dùng
  Giao diện   Inter              [Bỏ]
  Code        JetBrains Mono     [Bỏ]

Chữ xem trước  [ The quick brown fox — Đặng Thuỳ Trâm 0123  ] [Mặc định]
Tìm font  [............]   Hiện: [Tất cả font v]   Ngôn ngữ: [Tất cả v]

Inter                    VI  đã tải                     [Đang dùng] [Bỏ]
The quick brown fox — Đặng Thuỳ Trâm 0123
...
Noto Sans                VI  chưa có        [Tải font] [Trang font ↗] [Copy]
```

- **Roles.** A three-way segmented control filters the catalog: Interface (11 entries), Code
  (9), Terminal (2). The list never mixes roles.
- **Sample.** A text field at the top feeds every row. Default follows the plugin language
  (Vietnamese phrase for `vi`, English phrase for `en`). "Mặc định" restores it. Empty input
  falls back to the default.
- **Rows.** Compact by using the row's description slot for the preview, so the action stays
  on the right: title with VI/state badges, preview in the candidate font, then the action.
  The action depends on state:
  - system font: `Dùng cho giao diện` / `Dùng cho code` / `Copy`;
  - downloaded web font: same, marked `đã tải`;
  - missing but downloadable: `Tải font`, `Trang font ↗`, `Copy`;
  - terminal: `Copy` only.
  An applied row shows `Đang dùng` and `Bỏ dùng`.
- **Current choice.** The old bottom "fonts managed" row moves to the top as `Đang dùng`,
  showing the interface and code overrides with their release buttons, or "Chưa ghi đè font
  nào".
- **Filters.** Search plus two dropdowns instead of switches:
  - **Hiện:** `Tất cả font` / `Chỉ font đã có` / `Chỉ font chưa có`;
  - **Ngôn ngữ:** `Tất cả ngôn ngữ` / `Có tiếng Việt` / `Không cần tiếng Việt`.
  Defaults are `Tất cả font` and `Tất cả ngôn ngữ`, so downloadable fonts remain discoverable.
- **Notes.** Each entry gets `note: { en, vi }`; the row shows the current language.

## Font source and downloads

### Catalog

The catalog is curated from Google Fonts metadata, limited to families that ship a
`vietnamese` subset unless noted. It is bundled as data, not discovered at runtime, so the
list works offline and cannot drift silently.

| Role | Bundled/system | Google Fonts (downloadable) |
| --- | --- | --- |
| Interface | System UI, Segoe UI, Tahoma, Verdana | Inter, Be Vietnam Pro, Noto Sans, Source Sans 3, Open Sans, Roboto, Nunito Sans |
| Code | Consolas, Cascadia Code, Cascadia Mono | JetBrains Mono, IBM Plex Mono, Source Code Pro, Roboto Mono, Inconsolata, Fira Code\* |
| Terminal | OpenMono, Terminal mono | — (copy-only) |

\* Fira Code has no Vietnamese subset; it carries the `no Vietnamese` badge and the language
filter can hide it.

Cascadia Code/Mono are marked "system or download": used when installed, downloadable
otherwise. Segoe UI, Tahoma and Verdana are Microsoft system fonts with no download source;
they are labelled as system fonts when absent.

### Download model

- **Only on a click.** Nothing is fetched at startup or when the tab opens. The first
  `Tải font` asks once whether Sơn Mài may download fonts from Google Fonts; the answer is
  stored in `localStorage["opencode-sonmai:font-consent"]`. Later downloads show a toast, not
  a dialog.
- **Server-side fetch.** A new RPC, `loadWebFont({ family, weights })`, runs in the plugin's
  Node entry. It validates the family against the bundled allowlist and the weights against
  `[400, 500, 700]`, fetches the Google Fonts CSS with a desktop user agent, fetches each
  woff2, and returns one CSS string with every `url(...)` replaced by a `data:font/woff2`
  URL. Caps: 2 MiB per family, 512 KiB per file, and only `fonts.googleapis.com` /
  `fonts.gstatic.com` hosts.
- **Used inside the app.** The renderer appends a `<style data-sonmai-web-font="<family>">`
  with the CSS. `@font-face` makes the family available to the app's CSS, so the existing
  font-stack override picks it up. The font is not installed system-wide.
- **Cached.** The CSS is stored in IndexedDB (database `opencode-sonmai`, store `fonts`, key
  `<family>@400;500;700`) with its byte size and timestamp. On startup, any family in the
  preset that is a cached web font is injected before the first paint of text. A cache miss
  triggers a download only if consent exists and the network is available.
- **Offline.** A failed fetch shows a toast with the reason and the `Trang font ↗` link; no
  partial state is applied.
- **After download.** The row switches to `đã tải` and the use button becomes available. The
  sample preview updates because the `@font-face` is live.
- **Licence.** The font page link is always shown. Downloaded families are open source
  (OFL/Apache); the UI links to the family page for the licence text. The plugin does not
  redistribute font files; it fetches them for the user on request.

## Numeric controls

One row per value. The control is `[-] [ field ] [+] [Mặc định]`:

| Value | Range | Step | Display |
| --- | --- | --- | --- |
| Weight | 100–900 | 50 | integer |
| Line height | 1.00–3.00 | 0.05 | two decimals |
| Letter spacing | −0.10–0.10em | 0.01 | three decimals + `em` |
| Text scale | 85–130% | 5 | percent, stored as 0.85–1.30 |

The field is a host `TextInput`. A parsed value inside the range applies immediately as the
user types; an intermediate value outside the range is ignored, so typing `530` never applies
`5` or `53`. Out-of-range commits are clamped, and `Mặc định` returns the value to `null`
(System) or `1.00` for scale. The step buttons keep working for fine adjustment. The scale
row shows `105%`, not `1.05`.

## CSS scope

`typographyCss` keeps the token block and adds the reading surface when a value is set:

```css
:root:root { /* existing token declarations */ }

[data-component="markdown"] {
  font-weight: var(--font-weight-regular);
  letter-spacing: var(--letter-spacing-normal);
  line-height: var(--line-height-base);
  font-size: calc(1em * <scale>);
}
```

- `1em` in `font-size` resolves against the parent's size, so the chat text scales without
  hardcoding the app's 13px.
- `strong`/`b` keep their own `--font-weight-bold`, so emphasis survives.
- The rule is emitted only for the properties the user set, and the whole block only when at
  least one applies. With everything on System the stylesheet stays empty, as today.
- The UI carries one line of copy: some app chrome uses fixed sizes, so weight and scale are
  guaranteed in the conversation and in components that use the design tokens.

## Copy and disclosure

New keys in both dictionaries: role names, sample label/reset, filter dropdowns, current
overrides row, action labels (`Dùng cho giao diện`, `Dùng cho code`, `Bỏ dùng`, `Tải font`,
`Trang font`, `đã tải`, `chưa có`), units, the scope note, and the download consent text.
Font notes become bilingual data on `FontEntry`.

The README and privacy section change from "no network requests" to: the plugin makes no
network requests until the user asks to download a font; that request goes to Google Fonts
and is cached locally. The changelog records the new network path.

## Tests

- `typographyCss` emits the markdown scope for weight, letter spacing, line height and scale,
  and emits nothing when all are unset or scale is 1.
- A pure `parseNumberField` helper (range, clamp, intermediate rejection) tested for all four
  values, including `-`, `.`, empty and out-of-range input.
- `fontsForRole(role)` returns the bundled role split; `filterFonts` covers the two
  dropdown values and the query.
- `defaultSample(language)` returns the right default; an empty string falls back to it.
- Google CSS inlining: a fixture CSS with three faces yields a CSS string whose URLs are all
  `data:font/woff2`, in the same order, with the original weights and `unicode-range`.
- The RPC allowlist rejects an unknown family, a non-Google host, weights outside
  `[400,500,700]`, and a response over the cap.
- Cache keys round-trip through the IndexedDB codec; a missing entry is a miss.
- i18n key parity keeps passing for every new key.
- The existing font-detection and compose tests keep passing.

## My calls

- Sample text is not persisted and is not part of a preset.
- Filters default to "all" rather than installed-only, because downloadable fonts are now the
  point of the screen.
- Only weights 400/500/700 are downloaded; other weights are synthesised by the browser.
- The download consent is one stored flag, not a dialog per font.
- Cache is IndexedDB, not the preset store and not `localStorage`, because font CSS is large.
- Terminal stays copy-only; web fonts do not change that.
- The markdown scope is the only extra surface overridden; other chrome is documented, not
  forced.
