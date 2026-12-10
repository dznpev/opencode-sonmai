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

- [ ] The catalog lists UI, code and terminal fonts.
- [ ] The **Has Vietnamese** chip narrows the list; every remaining entry shows correct diacritics in its preview.
- [ ] The **Monospace** chip narrows to code fonts.
- [ ] Search matches both label and stack.
- [ ] **Copy** puts the stack on the clipboard and shows a toast naming Settings › General.
- [ ] **Use** on a UI font changes the interface immediately.
- [ ] While a UI font is applied, the "managed by Sơn Mài" note is visible.
- [ ] Changing the UI Font in Settings › General while an override is active has no visible effect, as the note says.
- [ ] **Hand back to app** removes the override and the app's own font returns.
- [ ] The terminal entries have a Copy button and **no** Use button.
- [ ] Weight, line height, letter spacing and scale each change the window and survive a restart.
- [ ] Setting every control back to System emits no CSS (typography block disappears).

## Effects

- [ ] Master off removes every animation.
- [ ] Each background mode (aurora, grain, drift) animates behind the timeline.
- [ ] Intensity 0 stops all motion; 100 is the strongest.
- [ ] Entrance plays on a new message, and keeps playing while the composer has focus.
- [ ] Turning the app's **Settings › Appearance › Reduce motion** to **On** stops motion while the master switch still reads enabled, and the section says so.
- [ ] Setting Reduce motion back to System resumes motion (assuming the OS allows it).
- [ ] Effects section shows "Reduced motion is on" when it is.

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
