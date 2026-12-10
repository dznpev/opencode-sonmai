/**
 * The app lays a settings row out as a single flex line and, from 640px up, sizes the
 * control slot to its content and stops it shrinking (`flex-shrink: 0; width: auto`).
 * A control wider than the row - five theme preview cards, say - therefore overflows
 * the list and squeezes the title into one short word per line, because the copy slot
 * is the only thing that can shrink.
 *
 * `Ui.SettingsRow` has no prop for this, so the row is identified by the `id` the app
 * renders as `data-action`, and its control is moved onto a line of its own. The copy
 * keeps the full first line and the control gets the full width below it, where its
 * own wrapping can work. The selectors repeat `data-component` so they outrank the
 * app's rules regardless of stylesheet order.
 */
export function wideRowCss(id: string): string {
  const row = `[data-component="settings-row"][data-action="${id}"]`
  return [
    `${row} { flex-wrap: wrap; }`,
    `${row} [data-slot="settings-row-control"] { flex-shrink: 1; width: 100%; min-width: 0; }`,
  ].join("\n")
}
