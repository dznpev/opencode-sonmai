# Sơn Mài — manual test checklist

Run before every release. A GUI plugin has no automated harness, so this list is the gate.

## Load

- [ ] **Settings › Extensions › Plugins** lists `opencode-sonmai` as loaded, not "not loaded".
- [ ] `opencode-sonmai` shows all three parts: server, RPC, GUI.
- [ ] Settings has a **Sơn Mài** page with five tabs: Appearance, Typography, Effects, Cursor, General.

## Tabs

- [ ] Only the selected tab's content renders.
- [ ] Reopening Settings returns to the last tab used.
- [ ] A search from Settings' header for a row in another tab opens that tab and highlights the row.
- [ ] With a narrow window, the tab row wraps and the theme cards stay inside the list.
- [ ] Changing the language in General updates the page's copy immediately, both ways.
- [ ] A preset exported in one language and imported in another applies its language.

## Theme

- [ ] **Settings › Appearance › Theme** lists five `Sơn Mài · …` entries, together alphabetically.
- [ ] Selecting one recolours the window immediately.
- [ ] The Sơn Mài Theme section ticks the selected theme.
- [ ] Selecting a built-in theme (e.g. `tokyonight`) shows **no** tick, and no error.
- [ ] The "Open Appearance" button lands on the Appearance settings tab.

## Typography

- [ ] The role bar switches the catalog between UI, code and terminal; each role lists only its own fonts.
- [ ] Every row previews the sample text in its own font, with correct Vietnamese diacritics on VI entries.
- [ ] Editing the sample updates every row; emptying it falls back to the language's default sample.
- [ ] The status dropdown (all / available / missing) and the language dropdown (all / VI / no VI) narrow the list and never hide an available font.
- [ ] The search field matches both label and stack.
- [ ] **Use for interface** on a UI font changes the interface immediately; **Stop using** (or **Clear** in the In use row) removes it.
- [ ] A code font applies to code blocks and monospace output; terminal entries have Copy and **no** Use button.
- [ ] **Copy** puts the stack on the clipboard and shows a toast naming Settings › General.
- [ ] Typing into weight, line height, letter spacing or scale applies only valid values; Enter clamps an out-of-range value and survives a restart.
- [ ] Weight, letter spacing, line height and scale visibly change chat text, not just the settings page.
- [ ] Setting every control back to System emits no CSS (typography block disappears).
- [ ] A missing downloadable font shows **Download font** and **Font page**; the first download asks for consent and then applies the font.
- [ ] After a successful download, restarting offline still shows the font applied (cache hit, no network).
- [ ] Cancelling the consent prompt makes no request; a failed/offline download shows the error toast and the font page link still works.
- [ ] Clearing the IndexedDB cache makes a downloaded font show as downloadable again.

## Effects

- [ ] Master off removes every animation and removes the owned background layer.
- [ ] Each background mode (aurora, grain, drift) appears behind the timeline; **Off** removes it.
- [ ] Intensity 0 stops all motion; 100 is the strongest visible result.
- [ ] Speed (**Slow / Normal / Fast**) changes effect timing without changing which effects are enabled.
- [ ] Motion tier (**Off / Subtle / Standard / Expressive**) changes motion amplitude; **Off** leaves the effects configured but still.
- [ ] Background opacity (**Low / Medium / High**) changes only the background layer's strength.
- [ ] Aura adds the active/streaming session glow and can be disabled independently.
- [ ] Entrance marks a new message once, and keeps playing while the composer has focus.
- [ ] Hover lifts/highlights a session surface without moving its text; panel transitions affect the tabs panel only.
- [ ] Turning the app's **Settings › Appearance › Reduce motion** to **On** stops motion while the master switch still reads enabled, and the section says so.
- [ ] Setting Reduce motion back to System resumes motion (assuming the OS allows it).
- [ ] Effects section shows "Reduced motion is on" when it is.

### Effects host limitations

- [ ] The runtime only targets the host's documented data attributes (`data-component`, `data-slot`, and the Sơn Mài background-layer marker); an app update that renames them may make one effect inert without making the window crash.
- [ ] If the conversation or panel host is replaced while the plugin is enabled, the old host has no leftover markers, listeners, observer, or owned background layer, and the new host can receive effects.
- [ ] A host that does not expose the expected selectors still opens safely; verify the controls remain editable and record the affected visual effect as unavailable rather than treating it as passed.

## Cursor

- [ ] Pointer light follows the pointer and does not block clicks.
- [ ] The light does not move while the window is blurred.
- [ ] **Generate** applies a shape-coloured cursor.
- [ ] **Upload** applies a small PNG, and it survives a restart.
- [ ] Uploading a 4000 px image is refused with a message and the previous cursor stays.
- [ ] **Use app cursor** removes the custom cursor.
- [ ] Trail never exceeds 12 nodes.

## Preset

- [ ] **Export** writes a JSON file.
- [ ] Changing three settings and importing that file shows a summary listing the changes; Apply restores them.
- [ ] Importing a file with `"version": 2` is refused with a readable message and nothing changes.
- [ ] Importing malformed JSON is refused with a message, not a crash.
- [ ] A preset naming a theme not in this build offers the Appearance link instead of pretending.

## Robustness

- [ ] Hand-corrupt the stored preset (set `plugin.opencode-sonmai.preset` to `null` or junk): the app still opens, with defaults.
- [ ] With every effect on at intensity 100, scroll a session of 500+ messages: roughly 50 fps, no visible stutter.
- [ ] Leave the app idle with every effect on: no animation frames, no measurable CPU.
- [ ] Disable the plugin in **Settings › Extensions › Plugins**: the window returns to its normal look, no leftover overlay or attribute.
- [ ] Re-enable it: the look returns.

## Accessibility

- [ ] Every shipped theme's body text meets 4.5:1 in both light and dark (covered by `npm test`, spot-check one).
- [ ] No effect moves text.
- [ ] No looping effect runs while the composer has focus.
